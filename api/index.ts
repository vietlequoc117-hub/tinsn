import 'dotenv/config';
import express from 'express';
import type { NextFunction, Request, Response } from 'express';
import { GoogleGenAI, ThinkingLevel } from '@google/genai';

const PRIMARY_MODEL = 'gemini-4-hydrogen';
const SECONDARY_MODEL = 'gemini-3.1-flash-lite';
const LEGACY_COMPAT_MODEL = 'gemini-2.5-flash';
const ALLOWED_MODELS = new Set<string>([PRIMARY_MODEL, SECONDARY_MODEL, LEGACY_COMPAT_MODEL]);
const MAX_ATTEMPTS = 2;
const MAX_PROMPT_LENGTH = 250_000;

type ApiKeyMode = 'standard' | 'vertex';
type ApiVersionOption = 'default' | 'v1beta';

interface ProbeRoute {
  mode: ApiKeyMode;
  model: string;
  apiVersion: ApiVersionOption;
}

interface ClassifiedGeminiError {
  status: number;
  code: string;
  message: string;
  enableApiUrl?: string;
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

function extractPreferredMode(req: Request): ApiKeyMode {
  const raw = req.headers['x-gemini-api-mode'];
  const val = (Array.isArray(raw) ? raw[0] : raw)?.trim().toLowerCase();
  return val === 'vertex' ? 'vertex' : 'standard';
}

function extractPreferredModel(req: Request): string {
  const raw = req.headers['x-gemini-model'];
  const val = (Array.isArray(raw) ? raw[0] : raw)?.trim();
  if (val && ALLOWED_MODELS.has(val)) {
    return val;
  }
  return PRIMARY_MODEL;
}

function extractPreferredApiVersion(req: Request): ApiVersionOption {
  const raw = req.headers['x-gemini-api-version'];
  const val = (Array.isArray(raw) ? raw[0] : raw)?.trim().toLowerCase();
  return val === 'v1beta' ? 'v1beta' : 'default';
}

function extractRawErrorText(error: unknown): string {
  const errObj = error as { status?: number; message?: string; error?: { message?: string } } | null;
  const raw =
    typeof errObj?.message === 'string'
      ? errObj.message
      : typeof errObj?.error?.message === 'string'
        ? errObj.error.message
        : String(error ?? '');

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

function extractSafeGoogleConsoleUrl(rawMessage: string): string | undefined {
  const match = rawMessage.match(
    /https:\/\/console\.(?:developers|cloud)\.google\.com\/[^\s"'<>)\]]+/i
  );
  if (!match) return undefined;
  const candidate = match[0].replace(/[.,;]+$/, '');
  try {
    const parsed = new URL(candidate);
    if (
      parsed.protocol === 'https:' &&
      (parsed.hostname === 'console.developers.google.com' ||
        parsed.hostname === 'console.cloud.google.com')
    ) {
      return parsed.toString();
    }
  } catch {
    return undefined;
  }
  return undefined;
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

function isStrictAuthOrKeyError(error: unknown): boolean {
  const errObj = error as { status?: number } | null;
  const upper = extractRawErrorText(error).toUpperCase();
  if (errObj?.status === 401 || errObj?.status === 403) {
    return true;
  }
  return (
    upper.includes('UNAUTHENTICATED') ||
    upper.includes('API_KEY_INVALID') ||
    upper.includes('API KEY NOT VALID') ||
    upper.includes('API KEYS ARE NOT SUPPORTED') ||
    upper.includes('PERMISSION_DENIED') ||
    upper.includes('CREDENTIALS') ||
    upper.includes('HAS NOT BEEN USED IN PROJECT') ||
    upper.includes('SERVICE_DISABLED') ||
    upper.includes('API_KEY_SERVICE_BLOCKED')
  );
}

function isModelOrSchemaCompatibilityError(error: unknown): boolean {
  const errObj = error as { status?: number } | null;
  const upper = extractRawErrorText(error).toUpperCase();
  if (errObj?.status === 404) return true;
  if (
    upper.includes('NOT_FOUND') ||
    upper.includes('IS NOT FOUND') ||
    upper.includes('NOT SUPPORTED FOR GENERATECONTENT') ||
    upper.includes('PUBLISHER MODEL')
  ) {
    return true;
  }
  // Non-auth 400 errors (e.g. thinkingLevel / API version / parameter schema differences)
  if (errObj?.status === 400 && !isStrictAuthOrKeyError(error)) {
    return true;
  }
  return false;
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
function createPersonalGeminiClient(
  userApiKey: string,
  mode: ApiKeyMode,
  apiVersion: ApiVersionOption = 'default'
): GoogleGenAI {
  return new GoogleGenAI({
    apiKey: userApiKey,
    ...(mode === 'vertex' ? { vertexai: true } : {}),
    ...(mode === 'standard' && apiVersion === 'v1beta' ? { apiVersion: 'v1beta' } : {}),
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function buildGenerationConfig(model: string, thinkingLevel?: ThinkingLevel) {
  if (!thinkingLevel) return undefined;
  // thinkingLevel is only supported on Gemini 3 and Gemini 4 series models
  if (model === PRIMARY_MODEL || model === SECONDARY_MODEL) {
    return {
      thinkingConfig: { thinkingLevel },
    };
  }
  return undefined;
}

function classifyPersonalGeminiError(error: unknown, userApiKey?: string): ClassifiedGeminiError {
  const errObj = error as { status?: number } | null;
  const rawMessage = extractRawErrorText(error);
  const upper = rawMessage.toUpperCase();
  const detail = sanitizeErrorSnippet(rawMessage, userApiKey);
  const detailSuffix = detail ? ` (${detail})` : '';
  const enableApiUrl = extractSafeGoogleConsoleUrl(rawMessage);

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
    const isAgentPlatformDisabled =
      upper.includes('AGENT PLATFORM API') || upper.includes('AIPLATFORM.GOOGLEAPIS.COM');
    const guide = isAgentPlatformDisabled
      ? 'Project chứa khóa API này chưa bật dịch vụ AI trên Google Cloud. Bạn hãy bấm nút bên dưới để bật API trong 1 chạm (đợi 1–2 phút rồi thử lại), hoặc tạo khóa miễn phí mới tại Google AI Studio (aistudio.google.com/apikey).'
      : 'API Key này đang bị giới hạn quyền hoặc Project chưa bật Generative Language API. Bạn hãy bấm nút bật API bên dưới hoặc tạo khóa mới tại aistudio.google.com/apikey.';
    return {
      status: 403,
      code: 'PERMISSION_DENIED',
      message: `${guide}${detailSuffix}`,
      enableApiUrl,
    };
  }

  if (upper.includes('BILLING')) {
    return {
      status: 403,
      code: 'PERMISSION_DENIED',
      message: `Project chứa API Key này yêu cầu bật thanh toán (Billing) trên Google Cloud. Bạn hãy tạo khóa miễn phí trực tiếp tại aistudio.google.com/apikey.${detailSuffix}`,
      enableApiUrl,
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
        ? ' Lưu ý: nếu khóa dạng AQ. được tạo trong Google Cloud mà chưa bật quyền API, hãy bấm "Lấy Key miễn phí" tại aistudio.google.com/apikey hoặc kiểm tra mục API Restrictions chọn Generative Language API.'
        : '';
    return {
      status: errObj?.status === 400 ? 400 : errObj?.status === 401 ? 401 : 403,
      code:
        upper.includes('API_KEY_INVALID') || upper.includes('API KEY NOT VALID')
          ? 'API_KEY_INVALID'
          : 'PERMISSION_DENIED',
      message: `Gemini API Key cá nhân không hợp lệ hoặc không có quyền truy cập.${aqHint}${detailSuffix}`,
      enableApiUrl,
    };
  }

  if (
    errObj?.status === 404 ||
    upper.includes('NOT_FOUND') ||
    upper.includes('IS NOT FOUND') ||
    upper.includes('PUBLISHER MODEL')
  ) {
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

function buildProbeRoutes(
  preferredMode: ApiKeyMode,
  preferredModel: string,
  preferredApiVersion: ApiVersionOption
): ProbeRoute[] {
  const models = Array.from(
    new Set<string>([preferredModel, PRIMARY_MODEL, SECONDARY_MODEL, LEGACY_COMPAT_MODEL])
  );
  const standardVersions: ApiVersionOption[] =
    preferredApiVersion === 'v1beta' ? ['v1beta', 'default'] : ['v1beta', 'default'];

  const standardRoutes: ProbeRoute[] = [];
  for (const model of models) {
    for (const apiVersion of standardVersions) {
      standardRoutes.push({ mode: 'standard', model, apiVersion });
    }
  }

  const vertexRoutes: ProbeRoute[] = models.map((model) => ({
    mode: 'vertex',
    model,
    apiVersion: 'default',
  }));

  // If the caller explicitly verified as vertex, keep vertex first;
  // otherwise ALWAYS try standard Gemini Developer API (generativelanguage.googleapis.com) first
  // because Google AI Studio now issues both AIza... and AQ.Ab8... keys for generativelanguage.googleapis.com.
  return preferredMode === 'vertex'
    ? [...vertexRoutes, ...standardRoutes]
    : [...standardRoutes, ...vertexRoutes];
}

async function openGeminiStream(
  prompt: string,
  userApiKey: string,
  thinkingLevel: ThinkingLevel,
  preferredMode: ApiKeyMode,
  preferredModel: string,
  preferredApiVersion: ApiVersionOption
) {
  const routes = buildProbeRoutes(preferredMode, preferredModel, preferredApiVersion);
  let lastError: unknown = null;
  let transientError: unknown = null;
  let standardAuthError: unknown = null;

  for (let i = 0; i < routes.length; i++) {
    const route = routes[i];
    let attempts = 0;

    while (attempts < MAX_ATTEMPTS) {
      try {
        const ai = createPersonalGeminiClient(userApiKey, route.mode, route.apiVersion);
        const config = buildGenerationConfig(route.model, thinkingLevel);
        const stream = await ai.models.generateContentStream({
          model: route.model,
          contents: prompt,
          ...(config ? { config } : {}),
        });
        const iterator = stream[Symbol.asyncIterator]();
        const firstResult = await iterator.next();
        return { iterator, firstResult, route };
      } catch (error: unknown) {
        lastError = error;
        attempts++;

        if (isRetryableTransientError(error) && attempts < MAX_ATTEMPTS) {
          await delay(1000);
          continue;
        }

        if (isRetryableTransientError(error)) {
          // Record the overload/rate-limit error and immediately fail over to the NEXT distinct model
          // on the SAME mode (each Gemini model has its own capacity & rate-limit pool).
          if (!transientError) transientError = error;
          const nextModelIdx = routes.findIndex(
            (r, idx) => idx > i && r.mode === route.mode && r.model !== route.model
          );
          if (nextModelIdx === -1) {
            throw transientError;
          }
          i = nextModelIdx - 1;
          break;
        }

        if (isStrictAuthOrKeyError(error)) {
          if (route.mode === 'standard' && !standardAuthError) {
            standardAuthError = error;
          }
          // Skip remaining models on this failing mode and switch to the alternate mode
          const nextModeIdx = routes.findIndex((r, idx) => idx > i && r.mode !== route.mode);
          if (nextModeIdx === -1) {
            throw transientError ?? error;
          }
          i = nextModeIdx - 1;
          break;
        }

        if (isModelOrSchemaCompatibilityError(error)) {
          break;
        }

        throw error;
      }
    }
  }

  throw transientError ?? lastError ?? standardAuthError ?? new Error('Không thể khởi tạo luồng phản hồi từ Gemini.');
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

  const preferredMode = extractPreferredMode(req);
  const preferredModel = extractPreferredModel(req);
  const preferredApiVersion = extractPreferredApiVersion(req);

  let startedStreaming = false;
  try {
    const { iterator, firstResult } = await openGeminiStream(
      validation.prompt,
      userApiKey,
      thinkingLevel,
      preferredMode,
      preferredModel,
      preferredApiVersion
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
        ...(classified.enableApiUrl ? { enableApiUrl: classified.enableApiUrl } : {}),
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

  // Always try standard Gemini Developer API (generativelanguage.googleapis.com) first for ALL keys
  // (including newer AQ.Ab8... keys issued by Google AI Studio), then fall back to Vertex Express
  // only if standard rejects the key.
  const routes = buildProbeRoutes('standard', PRIMARY_MODEL, 'v1beta');

  let standardError: unknown = null;
  let vertexError: unknown = null;
  let transientError: unknown = null;
  let lastError: unknown = null;

  for (let i = 0; i < routes.length; i++) {
    const route = routes[i];
    try {
      const ai = createPersonalGeminiClient(userApiKey, route.mode, route.apiVersion);
      const config = buildGenerationConfig(route.model, ThinkingLevel.LOW);
      await ai.models.generateContent({
        model: route.model,
        contents: 'Reply with OK',
        ...(config ? { config } : {}),
      });
      res.json({
        ok: true,
        maskedApiKey: maskApiKey(userApiKey),
        mode: route.mode,
        model: route.model,
        apiVersion: route.apiVersion,
      });
      return;
    } catch (error: unknown) {
      lastError = error;
      if (route.mode === 'standard' && !standardError) standardError = error;
      if (route.mode === 'vertex' && !vertexError) vertexError = error;

      // If this model is temporarily overloaded (503) or rate-limited (429), immediately try
      // the next distinct model on the same mode before returning a transient error.
      if (isRetryableTransientError(error)) {
        if (!transientError) transientError = error;
        const nextModelIdx = routes.findIndex(
          (r, idx) => idx > i && r.mode === route.mode && r.model !== route.model
        );
        if (nextModelIdx === -1) {
          const classified = classifyPersonalGeminiError(transientError, userApiKey);
          res.status(classified.status).json({
            error: classified.message,
            code: classified.code,
          });
          return;
        }
        i = nextModelIdx - 1;
        continue;
      }

      // If auth/key is rejected on this mode, skip other models on the same mode and try the alternate mode
      if (isStrictAuthOrKeyError(error)) {
        const nextModeIdx = routes.findIndex((r, idx) => idx > i && r.mode !== route.mode);
        if (nextModeIdx === -1) {
          break;
        }
        i = nextModeIdx - 1;
      }
    }
  }

  // Choose the most informative error to show the user:
  // If Vertex reported a specific Google Cloud project console URL (API disabled on that project),
  // surface that actionable error with the 1-click enable URL; otherwise surface the standard API error.
  const vertexMsg = vertexError ? extractRawErrorText(vertexError) : '';
  const standardMsg = standardError ? extractRawErrorText(standardError) : '';
  const chosenError =
    transientError
      ? transientError
      : extractSafeGoogleConsoleUrl(standardMsg)
        ? standardError
        : extractSafeGoogleConsoleUrl(vertexMsg)
          ? vertexError
          : standardError ?? vertexError ?? lastError;

  const classified = classifyPersonalGeminiError(chosenError, userApiKey);
  res.status(classified.status).json({
    error: classified.message,
    code: classified.code,
    ...(classified.enableApiUrl ? { enableApiUrl: classified.enableApiUrl } : {}),
  });
});

// Use ThinkingLevel.LOW for both generation and translation (fast, streaming NDJSON, avoids 504 on Vercel)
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
