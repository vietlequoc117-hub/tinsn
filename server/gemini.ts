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

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    const err = new Error(
      'Server API key is not configured. Please check your API key in Settings > Secrets.'
    ) as Error & { status?: number; code?: string };
    err.status = 500;
    err.code = 'MISSING_API_KEY';
    throw err;
  }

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

export function classifyGeminiError(error: unknown): ClassifiedGeminiError {
  const errObj = error as { status?: number; code?: string; message?: string } | null;
  const rawMessage = typeof errObj?.message === 'string' ? errObj.message : String(error ?? '');
  const upper = rawMessage.toUpperCase();

  if (errObj?.code === 'MISSING_API_KEY') {
    return {
      status: 500,
      code: 'MISSING_API_KEY',
      message: 'Chưa cấu hình khóa API trên máy chủ. Vui lòng kiểm tra trong phần Settings > Secrets.',
    };
  }

  if (errObj?.status === 429 || upper.includes('429') || upper.includes('RESOURCE_EXHAUSTED')) {
    return {
      status: 429,
      code: 'RESOURCE_EXHAUSTED',
      message: 'Hệ thống đang quá tải hoặc hết hạn mức gọi API. Vui lòng thử lại sau giây lát hoặc kiểm tra hạn mức trong Settings > Secrets.',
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
      message: 'Khóa API không hợp lệ hoặc không có quyền truy cập. Vui lòng kiểm tra khóa API trong phần Settings > Secrets.',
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

export async function generateTextWithRetry(prompt: string): Promise<string> {
  const ai = getGeminiClient();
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
