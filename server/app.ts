import express from 'express';
import type { Express, NextFunction, Request, Response } from 'express';
import {
  authenticateUser,
  bootstrapAdminAccount,
  checkLoginRateLimit,
  clearFailedLogin,
  createTeacherAccount,
  deleteTeacherAccount,
  getAuthStatus,
  getDecryptedUserApiKey,
  getStorageMode,
  listTeacherAccounts,
  recordFailedLogin,
  removeUserGeminiApiKey,
  saveUserGeminiApiKey,
  toPublicProfile,
  updateTeacherAccount,
  validateGeminiApiKey,
  verifySessionToken,
  type StoredAccount,
} from './auth.ts';
import {
  classifyGeminiError,
  generateTextWithRetry,
  verifyGeminiApiKeyLive,
} from './gemini.ts';

const MAX_PROMPT_LENGTH = 250_000;

interface AuthenticatedRequest extends Request {
  account?: StoredAccount;
}

interface PromptValidationResult {
  prompt?: string;
  error?: string;
}

function validatePromptPayload(body: unknown): PromptValidationResult {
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

function getClientKey(req: Request, emailRaw: unknown): string {
  const forwarded = req.headers['x-forwarded-for'];
  const forwardedIp =
    typeof forwarded === 'string' ? forwarded.split(',')[0]?.trim() : undefined;
  const ip = forwardedIp || req.ip || req.socket.remoteAddress || 'unknown';
  const emailPart = typeof emailRaw === 'string' ? emailRaw.trim().toLowerCase() : '';
  return `${ip}::${emailPart}`;
}

async function requireAuth(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const account = await verifySessionToken(req.headers.authorization);
    if (!account) {
      res.status(401).json({
        error: 'Phiên đăng nhập đã hết hạn hoặc không hợp lệ. Vui lòng đăng nhập lại.',
        code: 'UNAUTHORIZED',
      });
      return;
    }
    req.account = account;
    next();
  } catch (err) {
    console.error('Auth verification error:', err);
    res.status(500).json({
      error: 'Lỗi xác thực máy chủ. Vui lòng kiểm tra cấu hình lưu trữ.',
      code: 'AUTH_STORAGE_ERROR',
    });
  }
}

function requireAdmin(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  if (!req.account || req.account.role !== 'admin') {
    res.status(403).json({
      error: 'Chỉ tài khoản Admin mới có quyền thực hiện thao tác này.',
      code: 'FORBIDDEN',
    });
    return;
  }
  next();
}

async function handleGeminiTextRequest(req: AuthenticatedRequest, res: Response): Promise<void> {
  const account = req.account;
  if (!account) {
    res.status(401).json({ error: 'Vui lòng đăng nhập lại.', code: 'UNAUTHORIZED' });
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

  const personalApiKey = getDecryptedUserApiKey(account);

  // Strict isolation: teachers MUST use their own personal Gemini API key and NEVER fall back to server/Admin key
  if (account.role === 'teacher') {
    if (!personalApiKey) {
      res.status(403).json({
        error: 'Bạn cần nhập Gemini API Key cá nhân trước khi tạo hoặc dịch đề.',
        code: 'TEACHER_API_KEY_REQUIRED',
      });
      return;
    }
  }

  const isUsingPersonalKey = account.role === 'teacher' || Boolean(personalApiKey);

  try {
    const text =
      account.role === 'teacher'
        ? await generateTextWithRetry(validation.prompt, personalApiKey as string)
        : await generateTextWithRetry(validation.prompt, personalApiKey ?? undefined);
    res.json({ text });
  } catch (error: unknown) {
    const classified = classifyGeminiError(error, isUsingPersonalKey);
    console.error(
      `Gemini API route error [${classified.code}]:`,
      (error as { message?: string })?.message || 'Unknown error'
    );
    res.status(classified.status).json({
      error: classified.message,
      code: classified.code,
    });
  }
}

export function createApiApp(options?: { includeApiNotFound?: boolean }): Express {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '1mb' }));

  app.use('/api', (_req: Request, res: Response, next: NextFunction) => {
    res.setHeader('Cache-Control', 'no-store');
    next();
  });

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ status: 'ok', storageMode: getStorageMode() });
  });

  // Auth routes
  app.get('/api/auth/status', async (_req: Request, res: Response) => {
    try {
      const status = await getAuthStatus();
      res.json(status);
    } catch (err) {
      console.error('Error in /api/auth/status:', err);
      res.status(500).json({ error: 'Không thể kết nối cơ sở dữ liệu tài khoản.' });
    }
  });

  app.post('/api/auth/bootstrap-admin', async (req: Request, res: Response) => {
    try {
      const body = (req.body && typeof req.body === 'object' ? req.body : {}) as {
        email?: unknown;
        password?: unknown;
        name?: unknown;
      };
      const result = await bootstrapAdminAccount(
        typeof body.email === 'string' ? body.email : '',
        typeof body.password === 'string' ? body.password : '',
        typeof body.name === 'string' ? body.name : undefined
      );
      if (result.error) {
        res.status(result.status || 400).json({ error: result.error });
        return;
      }
      res.status(201).json({ user: result.user, token: result.token });
    } catch (err) {
      console.error('Error in /api/auth/bootstrap-admin:', err);
      res.status(500).json({ error: 'Lỗi máy chủ khi thiết lập tài khoản Admin.' });
    }
  });

  app.post('/api/auth/login', async (req: Request, res: Response) => {
    try {
      const body = (req.body && typeof req.body === 'object' ? req.body : {}) as {
        email?: unknown;
        password?: unknown;
      };
      const rateKey = getClientKey(req, body.email);
      if (!checkLoginRateLimit(rateKey)) {
        res.status(429).json({
          error: 'Bạn đã đăng nhập sai quá nhiều lần. Vui lòng thử lại sau 10 phút.',
          code: 'RATE_LIMITED',
        });
        return;
      }

      const result = await authenticateUser(
        typeof body.email === 'string' ? body.email : '',
        typeof body.password === 'string' ? body.password : ''
      );
      if (result.error) {
        recordFailedLogin(rateKey);
        res.status(result.status || 401).json({ error: result.error });
        return;
      }

      clearFailedLogin(rateKey);
      res.json({ user: result.user, token: result.token });
    } catch (err) {
      console.error('Error in /api/auth/login:', err);
      res.status(500).json({ error: 'Lỗi máy chủ khi đăng nhập.' });
    }
  });

  app.get('/api/auth/me', requireAuth, (req: AuthenticatedRequest, res: Response) => {
    res.json({ user: toPublicProfile(req.account as StoredAccount) });
  });

  // Personal Gemini API key routes
  app.post('/api/account/gemini-key', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
    try {
      const account = req.account as StoredAccount;
      const body = (req.body && typeof req.body === 'object' ? req.body : {}) as {
        apiKey?: unknown;
        verify?: unknown;
      };

      const validKey = validateGeminiApiKey(body.apiKey);
      if (!validKey) {
        res.status(400).json({
          error:
            'Gemini API Key không đúng định dạng (phải bắt đầu bằng "AIza", dài tối thiểu 20 ký tự, không có khoảng trắng).',
          code: 'INVALID_API_KEY_FORMAT',
        });
        return;
      }

      const shouldVerify = body.verify !== false;
      if (shouldVerify) {
        const check = await verifyGeminiApiKeyLive(validKey);
        if (!check.ok) {
          res.status(400).json({
            error: check.error || 'Không thể xác thực Gemini API Key này. Vui lòng kiểm tra lại.',
            code: 'API_KEY_VERIFICATION_FAILED',
          });
          return;
        }
      }

      const saved = await saveUserGeminiApiKey(account.id, account.role, validKey);
      if (saved.error) {
        res.status(saved.status || 400).json({ error: saved.error });
        return;
      }

      res.json({ user: saved.user, verified: shouldVerify });
    } catch (err) {
      console.error('Error in POST /api/account/gemini-key:', err);
      res.status(500).json({ error: 'Lỗi máy chủ khi lưu Gemini API Key.' });
    }
  });

  app.delete('/api/account/gemini-key', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
    try {
      const account = req.account as StoredAccount;
      const result = await removeUserGeminiApiKey(account.id, account.role);
      if (result.error) {
        res.status(result.status || 400).json({ error: result.error });
        return;
      }
      res.json({ user: result.user });
    } catch (err) {
      console.error('Error in DELETE /api/account/gemini-key:', err);
      res.status(500).json({ error: 'Lỗi máy chủ khi xóa Gemini API Key.' });
    }
  });

  // Admin teacher management routes
  app.get('/api/admin/teachers', requireAuth, requireAdmin, async (_req: AuthenticatedRequest, res: Response) => {
    try {
      const teachers = await listTeacherAccounts();
      res.json({ teachers, storageMode: getStorageMode() });
    } catch (err) {
      console.error('Error in GET /api/admin/teachers:', err);
      res.status(500).json({ error: 'Không thể tải danh sách giáo viên.' });
    }
  });

  app.post('/api/admin/teachers', requireAuth, requireAdmin, async (req: AuthenticatedRequest, res: Response) => {
    try {
      const body = (req.body && typeof req.body === 'object' ? req.body : {}) as {
        email?: unknown;
        password?: unknown;
        name?: unknown;
      };
      const result = await createTeacherAccount(
        typeof body.email === 'string' ? body.email : '',
        typeof body.password === 'string' ? body.password : '',
        typeof body.name === 'string' ? body.name : undefined
      );
      if (result.error) {
        res.status(result.status || 400).json({ error: result.error });
        return;
      }
      res.status(201).json({ teacher: result.teacher, storageMode: getStorageMode() });
    } catch (err) {
      console.error('Error in POST /api/admin/teachers:', err);
      res.status(500).json({ error: 'Lỗi máy chủ khi tạo tài khoản giáo viên.' });
    }
  });

  app.patch('/api/admin/teachers/:id', requireAuth, requireAdmin, async (req: AuthenticatedRequest, res: Response) => {
    try {
      const teacherId = String(req.params.id || '').trim();
      const body = (req.body && typeof req.body === 'object' ? req.body : {}) as {
        name?: unknown;
        password?: unknown;
        active?: unknown;
      };
      const result = await updateTeacherAccount(teacherId, body);
      if (result.error) {
        res.status(result.status || 400).json({ error: result.error });
        return;
      }
      res.json({ teacher: result.teacher });
    } catch (err) {
      console.error('Error in PATCH /api/admin/teachers/:id:', err);
      res.status(500).json({ error: 'Lỗi máy chủ khi cập nhật tài khoản giáo viên.' });
    }
  });

  app.delete('/api/admin/teachers/:id', requireAuth, requireAdmin, async (req: AuthenticatedRequest, res: Response) => {
    try {
      const teacherId = String(req.params.id || '').trim();
      const result = await deleteTeacherAccount(teacherId);
      if (result.error) {
        res.status(result.status || 400).json({ error: result.error });
        return;
      }
      res.json({ deleted: true });
    } catch (err) {
      console.error('Error in DELETE /api/admin/teachers/:id:', err);
      res.status(500).json({ error: 'Lỗi máy chủ khi xóa tài khoản giáo viên.' });
    }
  });

  // Protected Gemini proxy routes
  app.post('/api/gemini/generate', requireAuth, handleGeminiTextRequest);
  app.post('/api/gemini/translate', requireAuth, handleGeminiTextRequest);

  if (options?.includeApiNotFound !== false) {
    app.use('/api', (_req: Request, res: Response) => {
      res.status(404).json({ error: 'API endpoint not found.' });
    });
  }

  app.use((err: unknown, _req: Request, res: Response, next: NextFunction) => {
    if (err instanceof SyntaxError && 'body' in err) {
      res.status(400).json({ error: 'Định dạng JSON không hợp lệ.', code: 'INVALID_JSON' });
      return;
    }
    next(err);
  });

  return app;
}
