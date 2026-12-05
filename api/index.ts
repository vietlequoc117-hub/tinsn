import 'dotenv/config';
import express from 'express';
import type { NextFunction, Request, Response } from 'express';
import { GoogleGenAI, ThinkingLevel } from '@google/genai';

const PRIMARY_MODEL = 'gemini-4-hydrogen';
const FALLBACK_MODEL = 'gemini-3.1-flash-lite';
const ALLOWED_MODELS = new Set<string>([PRIMARY_MODEL, FALLBACK_MODEL]);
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
  const cleaned = headerVal.replace(/[\s\u200B-\u200D\uFEFF]/g, '');
  if (cleaned.length < 10 || cleaned.length > 512) {
    return null;
  }
  if (!/^[\x21-\x7E]+$/.test(cleaned)) {
    return null;
  }
  return cleaned;
}

function isAqFormatKey(apiKey: string): boolean {
  return apiKey.startsWith('AQ.');
}

function extractPreferredMode(req: Request, userApiKey: string): ApiKeyMode {
  const raw = req.headers['x-gemini-api-mode'];
  const val = (Array.isArray(raw) ? raw[0] : raw)?.trim().toLowerCase();
  if (val === 'vertex') return 'vertex';
  if (val === 'standard') return 'standard';
  return isAqFormatKey(userApiKey) ? 'vertex' : 'standard';
}

function extractPreferredModel(req: Request): string {
  const raw = req.headers['x-gemini-model'];
  const val = (Array.isArray(raw) ? raw[0] : raw)?.trim();
  if (val && ALLOWED_MODELS.has(val)) {
    return val;
  }
  return PRIMARY_MODEL;
}

function extractRawErrorText(error: unknown): string {
  const errObj = error as { status?: number; message?: string; error?: { message?: string } } | null;
  const raw =
    typeof errObj?.message === 'string'
      ? errObj.message
      : typeof errObj?.error?.message === 'string'
        ? errObj.error.message
        : String(error ?? '');

  // If SDK wraps JSON payload inside Error.message, pull the human-readable nested message
  const trimmed = raw.trim();
  if (trimmed.startsWith('{')) {
    try {
      const parsed = JSON.parse(trimmed) as { error?: { message?: string; status?: string } };
      if (parsed?.error?.message) {
        return parsed.error.status
          ? `${parsed.error.status}: ${parsed.error.message}`
          : parsed.error.message;
      }
    } catch {
      // Keep original text
    }
  }
  return trimmed;
}

function sanitizeErrorSnippet(rawMessage: string, userApiKey?: string): string {
  let safe = rawMessage.replace(/\s+/g, ' ').trim();
  if (userApiKey && userApiKey.length >= 8) {
    safe = safe.split(userApiKey).join('[REDACTED]');
  }
  safe = safe.replace(/(AIza[0-9A-Za-z_-]{10,}|AQ\.[0-9A-Za-z._-]{10,})/g, '[REDACTED]');
  if (safe.length > 180) {
    safe = `${safe.slice(0, 177)}...`;
  }
  return safe;
}

function isAuthModeMismatchError(error: unknown): boolean {
  const errObj = error as { status?: number } | null;
  const upper = extractRawErrorText(error).toUpperCase();
  return (
    errObj?.status === 400 ||
    errObj?.status === 401 ||
    errObj?.status === 403 ||
    upper.includes('UNAUTHENTICATED') ||
    upper.includes('API_KEY_INVALID') ||
    upper.includes('API KEY') ||
    upper.includes('API KEYS ARE NOT SUPPORTED') ||
    upper.includes('PERMISSION_DENIED') ||
    upper.includes('CREDENTIALS')
  );
}

function isModelNotFoundError(error: unknown): boolean {
  const errObj = error as { status?: number } | null;
  const upper = extractRawErrorText(error).toUpperCase();
  return (
    errObj?.status === 404 ||
    upper.includes('NOT_FOUND') ||
    upper.includes('IS NOT FOUND') ||
    upper.includes('NOT SUPPORTED FOR GENERATECONTENT') ||
    upper.includes('PUBLISHER MODEL')
  );
}

function isRetryableTransientError(error: unknown): boolean {
  const errObj = error as { status?: number } | null;
  const upper = extractRawErrorText(error).toUpperCase();
  return (
    errObj?.status === 429 ||
    errObj?.status === 503 ||
    errObj?.status === 504 ||
    upper.includes('429') ||
    upper.includes('RESOURCE_EXHAUSTED') ||
    upper.includes('503') ||
    upper.includes('UNAVAILABLE') ||
    upper.includes('DEADLINE_EXCEEDED')
  );
}

function maskApiKey(apiKey: string): string {
  if (apiKey.length <= 10) return '••••••••';
  return `${apiKey.slice(0, 6)}••••••${apiKey.slice(-4)}`;
}

// Always instantiate a fresh client strictly from the requesting user's personal API key.
// NEVER reads or falls back to process.env.GEMINI_API_KEY.
function createPersonalGeminiClient(userApiKey: string, mode: ApiKeyMode): GoogleGenAI {
  return new GoogleGenAI({
    apiKey: userApiKey,
    ...(mode === 'vertex' ? { vertexai: true } : {}),
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function classifyPersonalGeminiError(error: unknown, userApiKey?: string): ClassifiedGeminiError {
  const errObj = error as { status?: number } | null;
  const rawMessage = extractRawErrorText(error);
  const upper = rawMessage.toUpperCase();
  const detail = sanitizeErrorSnippet(rawMessage, userApiKey);
  const detailSuffix = detail ? ` (${detail})` : '';

  if (errObj?.status === 429 || upper.includes('429') || upper.includes('RESOURCE_EXHAUSTED')) {
    return {
      status: 429,
      code: 'RESOURCE_EXHAUSTED',
      message:
        'Gemini API Key cá nhân của bạn đã hết hạn mức (quota) hoặc đang bị giới hạn tốc độ. Vui lòng chờ giây lát hoặc đổi sang API Key khác.',
    };
  }

  if (
    upper.includes('API_KEY_SERVICE_BLOCKED') ||
    upper.includes('SERVICE_DISABLED') ||
    upper.includes('HAS NOT BEEN USED IN PROJECT') ||
    upper.includes('API_KEY_HTTP_REFERRER_BLOCKED') ||
    upper.includes('API_KEY_IP_ADDRESS_BLOCKED')
  ) {
    return {
      status: 403,
      code: 'PERMISSION_DENIED',
      message: `API Key này đang bị giới hạn quyền hoặc Project chưa bật dịch vụ Gemini/Vertex AI. Bạn hãy tạo khóa mới tại aistudio.google.com/apikey (dạng AIza...).${detailSuffix}`,
    };
  }

  if (upper.includes('BILLING')) {
    return {
      status: 403,
      code: 'PERMISSION_DENIED',
      message: `Project chứa API Key này yêu cầu bật thanh toán (Billing) trên Google Cloud. Bạn hãy dùng khóa miễn phí tạo tại aistudio.google.com/apikey.${detailSuffix}`,
    };
  }

  if (
    errObj?.status === 401 ||
    errObj?.status === 403 ||
    upper.includes('UNAUTHENTICATED') ||
    upper.includes('PERMISSION_DENIED') ||
    upper.includes('API_KEY_INVALID') ||
    upper.includes('API KEY NOT VALID') ||
    (errObj?.status === 400 && upper.includes('API KEY'))
  ) {
    const aqHint =
      userApiKey && isAqFormatKey(userApiKey)
        ? ' Lưu ý: khóa dạng AQ. từ Google Cloud/Vertex Express có thể đã hết hạn dùng thử hoặc chưa bật quyền Vertex AI — hãy thử tạo khóa dạng AIza... tại aistudio.google.com/apikey.'
        : '';
    return {
      status: errObj?.status === 400 ? 400 : errObj?.status === 401 ? 401 : 403,
      code:
        upper.includes('API_KEY_INVALID') || upper.includes('API KEY NOT VALID')
          ? 'API_KEY_INVALID'
          : 'PERMISSION_DENIED',
      message: `Gemini API Key cá nhân không hợp lệ hoặc không có quyền truy cập.${aqHint}${detailSuffix}`,
    };
  }

  if (isModelNotFoundError(error)) {
    return {
      status: 404,
      code: 'NOT_FOUND',
      message: `API Key của bạn không truy cập được mô hình AI được yêu cầu.${detailSuffix}`,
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
      message: `Yêu cầu gửi lên không hợp lệ.${detailSuffix}`,
    };
  }

  return {
    status: 502,
    code: 'UPSTREAM_ERROR',
    message: `Không thể kết nối tới dịch vụ Gemini. Vui lòng kiểm tra lại API Key và thử lại.${detailSuffix}`,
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

function getCandidateRoutes(
  preferredMode: ApiKeyMode,
  preferredModel: string
): Array<{ mode: ApiKeyMode; model: string }> {
  const alternateMode: ApiKeyMode = preferredMode === 'vertex' ? 'standard' : 'vertex';
  const alternateModel = preferredModel === PRIMARY_MODEL ? FALLBACK_MODEL : PRIMARY_MODEL;
  return [
    { mode: preferredMode, model: preferredModel },
    { mode: preferredMode, model: alternateModel },
    { mode: alternateMode, model: preferredModel },
    { mode: alternateMode, model: alternateModel },
  ];
}

async function openGeminiStream(
  prompt: string,
  userApiKey: string,
  thinkingLevel: ThinkingLevel,
  preferredMode: ApiKeyMode,
  preferredModel: string
) {
  const routes = getCandidateRoutes(preferredMode, preferredModel);
  let lastError: unknown = null;

  for (let routeIdx = 0; routeIdx < routes.length; routeIdx++) {
    const route = routes[routeIdx];
    let attempts = 0;

    while (attempts < MAX_ATTEMPTS) {
      try {
        const ai = createPersonalGeminiClient(userApiKey, route.mode);
        const stream = await ai.models.generateContentStream({
          model: route.model,
          contents: prompt,
          config: {
            thinkingConfig: { thinkingLevel },
          },
        });
        const iterator = stream[Symbol.asyncIterator]();
        const firstResult = await iterator.next();
        return { iterator, firstResult, mode: route.mode, model: route.model };
      } catch (error: unknown) {
        lastError = error;
        attempts++;

        if (isRetryableTransientError(error) && attempts < MAX_ATTEMPTS) {
          await delay(1500);
          continue;
        }

        // Only try alternate model/mode on 404 or auth/mode mismatch; otherwise stop immediately
        if (isModelNotFoundError(error) || isAuthModeMismatchError(error)) {
          break;
        }

        throw error;
      }
    }
  }

  throw lastError ?? new Error('Không thể khởi tạo luồng phản hồi từ Gemini.');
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

  const preferredMode = extractPreferredMode(req, userApiKey);
  const preferredModel = extractPreferredModel(req);

  let startedStreaming = false;
  try {
    const { iterator, firstResult } = await openGeminiStream(
      validation.prompt,
      userApiKey,
      thinkingLevel,
      preferredMode,
      preferredModel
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
    const classified = classifyPersonalGeminiError(error, userApiKey);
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

  // Try Vertex Express first for AQ. keys and Standard Gemini API first for AIza... keys,
  // with automatic fallback across endpoint mode and free-tier models.
  // Always use ThinkingLevel.LOW (ThinkingLevel.MINIMAL is unsupported on gemini-4-hydrogen).
  const initialMode: ApiKeyMode = isAqFormatKey(userApiKey) ? 'vertex' : 'standard';
  const routes = getCandidateRoutes(initialMode, PRIMARY_MODEL);

  let primaryError: unknown = null;
  let lastError: unknown = null;

  for (let i = 0; i < routes.length; i++) {
    const route = routes[i];
    try {
      const ai = createPersonalGeminiClient(userApiKey, route.mode);
      await ai.models.generateContent({
        model: route.model,
        contents: 'Reply with OK',
        config: {
          thinkingConfig: {
            thinkingLevel: ThinkingLevel.LOW,
          },
        },
      });
      res.json({
        ok: true,
        maskedApiKey: maskApiKey(userApiKey),
        mode: route.mode,
        model: route.model,
      });
      return;
    } catch (error: unknown) {
      if (i === 0) primaryError = error;
      lastError = error;

      // Quota/rate-limit or transient server error proves the key/endpoint exists; no need to probe further
      if (isRetryableTransientError(error)) {
        break;
      }

      // If it failed with auth error on this mode, skip trying another model on the SAME failing mode
      if (isAuthModeMismatchError(error) && !isModelNotFoundError(error)) {
        const nextIdx = routes.findIndex((r, idx) => idx > i && r.mode !== route.mode);
        if (nextIdx === -1) {
          break;
        }
        i = nextIdx - 1;
      }
    }
  }

  // Report the primary route's error (most relevant for the key's native endpoint) if available
  const classified = classifyPersonalGeminiError(primaryError ?? lastError, userApiKey);
  res.status(classified.status).json({
    error: classified.message,
    code: classified.code,
  });
});

// Use ThinkingLevel.LOW for both generation and translation (valid on both gemini-4-hydrogen and gemini-3.1-flash-lite)
app.post('/api/gemini/generate', (req: Request, res: Response) => {
  void handleGeminiStreamRequest(req, res, ThinkingLevel.LOW);
});
app.post('/api/gemini/translate', (req: Request, res: Response) => {
  void handleGeminiStreamRequest(req, res, ThinkingLevel.LOW);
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
