import { GoogleGenAI, ThinkingLevel } from '@google/genai';

const DEFAULT_MODEL = 'gemini-4-hydrogen';
const MAX_ATTEMPTS = 4;

let cachedClient: GoogleGenAI | null = null;
let cachedApiKey: string | undefined;

export interface ClassifiedGeminiError {
  status: number;
  code: string;
  message: string;
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function createGeminiClient(apiKeyOverride?: string): GoogleGenAI {
  const apiKey = (apiKeyOverride ?? process.env.GEMINI_API_KEY)?.trim();
  if (!apiKey) {
    const err = new Error(
      apiKeyOverride !== undefined
        ? 'Tài khoản chưa nhập Gemini API Key cá nhân.'
        : 'Server API key is not configured. Please check your API key in Settings > Secrets.'
    ) as Error & { status?: number; code?: string };
    err.status = apiKeyOverride !== undefined ? 403 : 500;
    err.code = apiKeyOverride !== undefined ? 'TEACHER_API_KEY_REQUIRED' : 'MISSING_API_KEY';
    throw err;
  }

  // Reuse cached client only for the default server key; always instantiate fresh client for per-user keys
  if (apiKeyOverride === undefined) {
    if (!cachedClient || cachedApiKey !== apiKey) {
      cachedClient = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          },
        },
      });
      cachedApiKey = apiKey;
    }
    return cachedClient;
  }

  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

export function classifyGeminiError(error: unknown, isPersonalKey = false): ClassifiedGeminiError {
  const errObj = error as { status?: number; code?: string; message?: string } | null;
  const rawMessage = typeof errObj?.message === 'string' ? errObj.message : String(error ?? '');
  const upper = rawMessage.toUpperCase();

  if (errObj?.code === 'TEACHER_API_KEY_REQUIRED') {
    return {
      status: 403,
      code: 'TEACHER_API_KEY_REQUIRED',
      message: 'Bạn cần nhập Gemini API Key cá nhân trước khi tạo đề.',
    };
  }

  if (errObj?.code === 'MISSING_API_KEY') {
    return {
      status: 500,
      code: 'MISSING_API_KEY',
      message: 'Chưa cấu hình khóa API trên máy chủ. Vui lòng nhập Gemini API Key của bạn hoặc kiểm tra trong phần Settings > Secrets.',
    };
  }

  if (errObj?.status === 429 || upper.includes('429') || upper.includes('RESOURCE_EXHAUSTED')) {
    return {
      status: 429,
      code: 'RESOURCE_EXHAUSTED',
      message: isPersonalKey
        ? 'Gemini API Key cá nhân của bạn đã hết hạn mức (quota) hoặc đang bị giới hạn tốc độ. Vui lòng chờ giây lát hoặc đổi sang API Key khác.'
        : 'Hệ thống đang quá tải hoặc hết hạn mức gọi API. Vui lòng thử lại sau giây lát hoặc kiểm tra hạn mức trong Settings > Secrets.',
    };
  }

  if (
    errObj?.status === 403 ||
    upper.includes('PERMISSION_DENIED') ||
    upper.includes('API_KEY_INVALID') ||
    (errObj?.status === 400 && upper.includes('API KEY'))
  ) {
    return {
      status: errObj?.status === 400 ? 400 : 403,
      code: upper.includes('API_KEY_INVALID') ? 'API_KEY_INVALID' : 'PERMISSION_DENIED',
      message: isPersonalKey
        ? 'Gemini API Key cá nhân của bạn không hợp lệ hoặc không có quyền truy cập. Vui lòng kiểm tra và cập nhật lại API Key.'
        : 'Khóa API không hợp lệ hoặc không có quyền truy cập. Vui lòng kiểm tra khóa API trong phần Settings > Secrets.',
    };
  }

  if (errObj?.status === 404 || upper.includes('NOT_FOUND')) {
    return {
      status: 404,
      code: 'NOT_FOUND',
      message: 'Không tìm thấy mô hình AI được yêu cầu trên máy chủ.',
    };
  }

  if (errObj?.status === 503 || upper.includes('503') || upper.includes('UNAVAILABLE')) {
    return {
      status: 503,
      code: 'SERVICE_UNAVAILABLE',
      message: 'Dịch vụ AI tạm thời bận. Vui lòng thử lại sau vài giây.',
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
    message: 'Không thể kết nối tới dịch vụ AI. Vui lòng thử lại sau.',
  };
}

export async function generateTextWithRetry(prompt: string, apiKeyOverride?: string): Promise<string> {
  const ai = createGeminiClient(apiKeyOverride);
  let attempts = 0;

  while (attempts < MAX_ATTEMPTS) {
    try {
      const response = await ai.models.generateContent({
        model: DEFAULT_MODEL,
        contents: prompt,
        config: {
          thinkingConfig: {
            thinkingLevel: ThinkingLevel.MEDIUM,
          },
        },
      });
      return response.text || '';
    } catch (error: unknown) {
      attempts++;
      const errObj = error as { status?: number; message?: string } | null;
      const errorStr = `${errObj?.message ?? ''} ${String(error)}`.toUpperCase();
      const isRetryable =
        errObj?.status === 429 ||
        errObj?.status === 503 ||
        errObj?.status === 504 ||
        errorStr.includes('429') ||
        errorStr.includes('RESOURCE_EXHAUSTED') ||
        errorStr.includes('503') ||
        errorStr.includes('UNAVAILABLE') ||
        errorStr.includes('DEADLINE_EXCEEDED');

      if (isRetryable && attempts < MAX_ATTEMPTS) {
        console.warn(`Gemini transient error, retrying attempt ${attempts + 1}...`);
        await delay(3000 * attempts);
        continue;
      }

      throw error;
    }
  }

  return '';
}

export async function verifyGeminiApiKeyLive(apiKey: string): Promise<{ ok: boolean; error?: string }> {
  try {
    const ai = createGeminiClient(apiKey);
    await ai.models.generateContent({
      model: DEFAULT_MODEL,
      contents: 'Reply with OK',
      config: {
        thinkingConfig: {
          thinkingLevel: ThinkingLevel.LOW,
        },
      },
    });
    return { ok: true };
  } catch (error: unknown) {
    const classified = classifyGeminiError(error, true);
    if (classified.code === 'API_KEY_INVALID' || classified.code === 'PERMISSION_DENIED') {
      return { ok: false, error: classified.message };
    }
    // Transient errors (e.g. 503) shouldn't permanently reject a valid-format key if rate-limited
    return { ok: false, error: classified.message };
  }
}
