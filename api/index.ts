import 'dotenv/config';
import express from 'express';
import type { NextFunction, Request, Response } from 'express';
import { GoogleGenAI, ThinkingLevel } from '@google/genai';

const DEFAULT_MODEL = 'gemini-4-hydrogen';
const MAX_ATTEMPTS = 2;
const MAX_PROMPT_LENGTH = 250_000;

type ApiKeyMode = 'standard' | 'vertex';

interface ClassifiedGeminiError {
  status: number;
  code: string;
  message: string;
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function extractUserApiKey(req: Request): string | null {
  const raw = req.headers['x-gemini-api-key'];
  const headerVal = Array.isArray(raw) ? raw[0] : raw;
  if (typeof headerVal !== 'string') return null;
  const trimmed = headerVal.trim();
  if (trimmed.length < 10 || trimmed.length > 512 || /\s/.test(trimmed)) {
    return null;
  }
  if (!/^[\x21-\x7E]+$/.test(trimmed)) {
    return null;
  }
  return trimmed;
}

function extractPreferredMode(req: Request): ApiKeyMode {
  const raw = req.headers['x-gemini-api-mode'];
  const val = (Array.isArray(raw) ? raw[0] : raw)?.trim().toLowerCase();
  return val === 'vertex' ? 'vertex' : 'standard';
}

function isAqFormatKey(apiKey: string): boolean {
  return apiKey.startsWith('AQ.');
}

function isAuthModeMismatchError(error: unknown): boolean {
  const errObj = error as { status?: number; message?: string } | null;
  const upper = `${errObj?.message ?? ''} ${String(error ?? '')}`.toUpperCase();
  return (
    errObj?.status === 400 ||
    errObj?.status === 401 ||
    errObj?.status === 403 ||
    upper.includes('UNAUTHENTICATED') ||
    upper.includes('API_KEY_INVALID') ||
    upper.includes('API KEY') ||
    upper.includes('API KEYS ARE NOT SUPPORTED') ||
    upper.includes('PERMISSION_DENIED')
  );
}

function isRetryableTransientError(error: unknown): boolean {
  const errObj = error as { status?: number; message?: string } | null;
  const errorStr = `${errObj?.message ?? ''} ${String(error ?? '')}`.toUpperCase();
  return (
    errObj?.status === 429 ||
    errObj?.status === 503 ||
    errObj?.status === 504 ||
    errorStr.includes('429') ||
    errorStr.includes('RESOURCE_EXHAUSTED') ||
    errorStr.includes('503') ||
    errorStr.includes('UNAVAILABLE') ||
    errorStr.includes('DEADLINE_EXCEEDED')
  );
}

function maskApiKey(apiKey: string): string {
  if (apiKey.length <= 10) return '••••••••';
  return `${apiKey.slice(0, 6)}••••••${apiKey.slice(-4)}`;
}

// Always instantiate a fresh client strictly from the requesting user's personal API key.
// NEVER reads or falls back to process.env.GEMINI_API_KEY.
function createPersonalGeminiClient(userApiKey: string, useVertexExpress = false): GoogleGenAI {
  return new GoogleGenAI({
    apiKey: userApiKey,
    ...(useVertexExpress ? { vertexai: true } : {}),
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function classifyPersonalGeminiError(error: unknown): ClassifiedGeminiError {
  const errObj = error as { status?: number; code?: string; message?: string } | null;
  const rawMessage = typeof errObj?.message === 'string' ? errObj.message : String(error ?? '');
  const upper = rawMessage.toUpperCase();

  if (errObj?.status === 429 || upper.includes('429') || upper.includes('RESOURCE_EXHAUSTED')) {
    return {
      status: 429,
      code: 'RESOURCE_EXHAUSTED',
      message:
        'Gemini API Key cá nhân của bạn đã hết hạn mức (quota) hoặc đang bị giới hạn tốc độ. Vui lòng chờ giây lát hoặc đổi sang API Key khác.',
    };
  }

  if (
    errObj?.status === 401 ||
    errObj?.status === 403 ||
    upper.includes('UNAUTHENTICATED') ||
    upper.includes('PERMISSION_DENIED') ||
    upper.includes('API_KEY_INVALID') ||
    (errObj?.status === 400 && upper.includes('API KEY'))
  ) {
    return {
      status: errObj?.status === 400 ? 400 : errObj?.status === 401 ? 401 : 403,
      code: upper.includes('API_KEY_INVALID') ? 'API_KEY_INVALID' : 'PERMISSION_DENIED',
      message:
        'Gemini API Key cá nhân của bạn không hợp lệ hoặc không có quyền truy cập. Vui lòng kiểm tra và nhập lại API Key đúng.',
    };
  }

  if (errObj?.status === 404 || upper.includes('NOT_FOUND')) {
    return {
      status: 404,
      code: 'NOT_FOUND',
      message: 'API Key của bạn không truy cập được mô hình AI được yêu cầu.',
    };
  }

  if (errObj?.status === 503 || upper.includes('503') || upper.includes('UNAVAILABLE')) {
    return {
      status: 503,
      code: 'SERVICE_UNAVAILABLE',
      message: 'Dịch vụ Gemini tạm thời bận. Vui lòng thử lại sau vài giây.',
    };
  }

  if (errObj?.status === 504 || upper.includes('DEADLINE_EXCEEDED')) {
    return {
      status: 504,
      code: 'TIMEOUT',
      message: 'Yêu cầu tạo đề mất quá nhiều thời gian phản hồi. Vui lòng thử lại (nên tạo 1 đề/lần).',
    };
  }

  if (errObj?.status === 400) {
    return {
      status: 400,
      code: 'BAD_REQUEST',
      message: 'Yêu cầu gửi lên không hợp lệ. Vui lòng kiểm tra lại dữ liệu ma trận.',
    };
  }

  return {
    status: 502,
    code: 'UPSTREAM_ERROR',
    message: 'Không thể kết nối tới dịch vụ Gemini. Vui lòng kiểm tra lại API Key và thử lại.',
  };
}

function validatePromptPayload(body: unknown): { prompt?: string; error?: string } {
  if (!body || typeof body !== 'object') {
    return { error: 'Dữ liệu gửi lên không hợp lệ.' };
  }
  const { prompt } = body as { prompt?: unknown };
  if (typeof prompt !== 'string' || prompt.trim().length === 0) {
    return { error: 'Nội dung yêu cầu không được để trống.' };
  }
  if (prompt.length > MAX_PROMPT_LENGTH) {
    return { error: 'Nội dung yêu cầu vượt quá giới hạn cho phép.' };
  }
  return { prompt };
}

async function openGeminiStream(
  prompt: string,
  userApiKey: string,
  thinkingLevel: ThinkingLevel,
  useVertexExpress: boolean
) {
  let attempts = 0;
  while (attempts < MAX_ATTEMPTS) {
    try {
      const ai = createPersonalGeminiClient(userApiKey, useVertexExpress);
      const stream = await ai.models.generateContentStream({
        model: DEFAULT_MODEL,
        contents: prompt,
        config: {
          thinkingConfig: { thinkingLevel },
        },
      });
      const iterator = stream[Symbol.asyncIterator]();
      const firstResult = await iterator.next();
      return { iterator, firstResult };
    } catch (error: unknown) {
      if (!useVertexExpress && isAqFormatKey(userApiKey) && isAuthModeMismatchError(error)) {
        return openGeminiStream(prompt, userApiKey, thinkingLevel, true);
      }
      attempts++;
      if (isRetryableTransientError(error) && attempts < MAX_ATTEMPTS) {
        await delay(1500);
        continue;
      }
      throw error;
    }
  }
  throw new Error('Không thể khởi tạo luồng phản hồi từ Gemini.');
}

async function handleGeminiStreamRequest(
  req: Request,
  res: Response,
  thinkingLevel: ThinkingLevel
): Promise<void> {
  const userApiKey = extractUserApiKey(req);
  if (!userApiKey) {
    res.status(401).json({
      error:
        'Bạn bắt buộc phải nhập Gemini API Key cá nhân của riêng mình để tạo hoặc dịch đề. Hệ thống không sử dụng API Key của Admin.',
      code: 'USER_API_KEY_REQUIRED',
    });
    return;
  }

  const validation = validatePromptPayload(req.body);
  if (validation.error || !validation.prompt) {
    res.status(400).json({
      error: validation.error || 'Dữ liệu gửi lên không hợp lệ.',
      code: 'INVALID_INPUT',
    });
    return;
  }

  const useVertexExpress = extractPreferredMode(req) === 'vertex';

  let startedStreaming = false;
  try {
    const { iterator, firstResult } = await openGeminiStream(
      validation.prompt,
      userApiKey,
      thinkingLevel,
      useVertexExpress
    );

    startedStreaming = true;
    res.status(200);
    res.setHeader('Content-Type', 'application/x-ndjson; charset=utf-8');
    res.setHeader('Cache-Control', 'no-store, no-transform');
    res.setHeader('X-Accel-Buffering', 'no');
    res.flushHeaders?.();
    res.write(JSON.stringify({ k: 1 }) + '\n');

    if (!firstResult.done) {
      const firstPiece = firstResult.value?.text || '';
      if (firstPiece) {
        res.write(JSON.stringify({ t: firstPiece }) + '\n');
      }
      while (true) {
        const next = await iterator.next();
        if (next.done) break;
        const piece = next.value?.text || '';
        if (piece) {
          res.write(JSON.stringify({ t: piece }) + '\n');
        }
      }
    }

    res.write(JSON.stringify({ done: true }) + '\n');
    res.end();
  } catch (error: unknown) {
    const classified = classifyPersonalGeminiError(error);
    console.error(`Gemini API route error [${classified.code}]`);
    if (!startedStreaming && !res.headersSent) {
      res.status(classified.status).json({
        error: classified.message,
        code: classified.code,
      });
    } else {
      res.write(JSON.stringify({ error: classified.message, code: classified.code }) + '\n');
      res.end();
    }
  }
}

const app = express();
app.disable('x-powered-by');
app.use(express.json({ limit: '1mb' }));

app.use('/api', (_req: Request, res: Response, next: NextFunction) => {
  res.setHeader('Cache-Control', 'no-store');
  next();
});

app.get('/api/health', (_req: Request, res: Response) => {
  res.json({ status: 'ok', mode: 'byok_required' });
});

app.post('/api/gemini/verify', async (req: Request, res: Response) => {
  const userApiKey = extractUserApiKey(req);
  if (!userApiKey) {
    res.status(400).json({
      error:
        'Gemini API Key không hợp lệ (cần dài tối thiểu 10 ký tự và không chứa khoảng trắng).',
      code: 'INVALID_API_KEY_FORMAT',
    });
    return;
  }

  const pingWithClient = async (useVertexExpress: boolean) => {
    const ai = createPersonalGeminiClient(userApiKey, useVertexExpress);
    await ai.models.generateContent({
      model: DEFAULT_MODEL,
      contents: 'Reply with OK',
      config: {
        thinkingConfig: {
          thinkingLevel: ThinkingLevel.MINIMAL,
        },
      },
    });
  };

  try {
    await pingWithClient(false);
    res.json({ ok: true, maskedApiKey: maskApiKey(userApiKey), mode: 'standard' as ApiKeyMode });
  } catch (error: unknown) {
    if (isAqFormatKey(userApiKey) && isAuthModeMismatchError(error)) {
      try {
        await pingWithClient(true);
        res.json({ ok: true, maskedApiKey: maskApiKey(userApiKey), mode: 'vertex' as ApiKeyMode });
        return;
      } catch (vertexErr: unknown) {
        const classified = classifyPersonalGeminiError(vertexErr);
        res.status(classified.status).json({
          error: classified.message,
          code: classified.code,
        });
        return;
      }
    }
    const classified = classifyPersonalGeminiError(error);
    res.status(classified.status).json({
      error: classified.message,
      code: classified.code,
    });
  }
});

// Use LOW thinking for exam generation and MINIMAL for translation + streaming NDJSON to prevent 504 timeouts on Vercel
app.post('/api/gemini/generate', (req: Request, res: Response) => {
  void handleGeminiStreamRequest(req, res, ThinkingLevel.LOW);
});
app.post('/api/gemini/translate', (req: Request, res: Response) => {
  void handleGeminiStreamRequest(req, res, ThinkingLevel.MINIMAL);
});

app.use('/api', (_req: Request, res: Response) => {
  res.status(404).json({ error: 'API endpoint not found.' });
});

app.use((err: unknown, _req: Request, res: Response, next: NextFunction) => {
  if (err instanceof SyntaxError && 'body' in err) {
    res.status(400).json({ error: 'Định dạng JSON không hợp lệ.', code: 'INVALID_JSON' });
    return;
  }
  next(err);
});

export default app;
