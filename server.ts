import 'dotenv/config';
import path from 'path';
import express from 'express';
import type { NextFunction, Request, Response } from 'express';
import {
  authenticateUser,
  bootstrapAdminAccount,
  checkLoginRateLimit,
  clearFailedLogin,
  createTeacherAccount,
  deleteTeacherAccount,
  getAuthStatus,
  getDecryptedUserApiKey,
  listTeacherAccounts,
  recordFailedLogin,
  removeUserGeminiApiKey,
  saveUserGeminiApiKey,
  toPublicProfile,
  updateTeacherAccount,
  validateGeminiApiKey,
  verifySessionToken,
} from './server/auth.ts';
import {
  classifyGeminiError,
  generateTextWithRetry,
  verifyGeminiApiKeyLive,
} from './server/gemini.ts';

const PORT = Number(process.env.PORT) || 3000;
const IS_PRODUCTION = process.env.NODE_ENV === 'production';
const MAX_PROMPT_LENGTH = 250_000;

type AuthenticatedAccount = NonNullable<ReturnType<typeof verifySessionToken>>;

interface AuthenticatedRequest extends Request {
  account?: AuthenticatedAccount;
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
  const ip = req.ip || req.socket.remoteAddress || 'unknown';
  const emailPart = typeof emailRaw === 'string' ? emailRaw.trim().toLowerCase() : '';
  return `${ip}::${emailPart}`;
}

function requireAuth(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  const account = verifySessionToken(req.headers.authorization);
  if (!account) {
    res.status(401).json({
      error: 'Phiên đăng nhập đã hết hạn hoặc không hợp lệ. Vui lòng đăng nhập lại.',
      code: 'UNAUTHORIZED',
    });
    return;
  }
  req.account = account;
  next();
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
    res.status(400).json({ error: validation.error || 'Dữ liệu gửi lên không hợp lệ.', code: 'INVALID_INPUT' });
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
    console.error(`Gemini API route error [${classified.code}]:`, (error as { message?: string })?.message || 'Unknown error');
    res.status(classified.status).json({
      error: classified.message,
      code: classified.code,
    });
  }
}

async function startServer(): Promise<void> {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '1mb' }));

  app.use('/api', (_req: Request, res: Response, next: NextFunction) => {
    res.setHeader('Cache-Control', 'no-store');
    next();
  });

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ status: 'ok' });
  });

  // Auth routes
  app.get('/api/auth/status', (_req: Request, res: Response) => {
    res.json(getAuthStatus());
  });

  app.post('/api/auth/bootstrap-admin', (req: Request, res: Response) => {
    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as {
      email?: unknown;
      password?: unknown;
      name?: unknown;
    };
    const result = bootstrapAdminAccount(
      typeof body.email === 'string' ? body.email : '',
      typeof body.password === 'string' ? body.password : '',
      typeof body.name === 'string' ? body.name : undefined
    );
    if (result.error) {
      res.status(result.status || 400).json({ error: result.error });
      return;
    }
    res.status(201).json({ user: result.user, token: result.token });
  });

  app.post('/api/auth/login', (req: Request, res: Response) => {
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

    const result = authenticateUser(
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
  });

  app.get('/api/auth/me', requireAuth, (req: AuthenticatedRequest, res: Response) => {
    res.json({ user: toPublicProfile(req.account as AuthenticatedAccount) });
  });

  // Personal Gemini API key routes
  app.post('/api/account/gemini-key', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
    const account = req.account as AuthenticatedAccount;
    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as {
      apiKey?: unknown;
      verify?: unknown;
    };

    const validKey = validateGeminiApiKey(body.apiKey);
    if (!validKey) {
      res.status(400).json({
        error: 'Gemini API Key không đúng định dạng (phải bắt đầu bằng "AIza", dài tối thiểu 20 ký tự, không có khoảng trắng).',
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

    const saved = saveUserGeminiApiKey(account.id, account.role, validKey);
    if (saved.error) {
      res.status(saved.status || 400).json({ error: saved.error });
      return;
    }

    res.json({ user: saved.user, verified: shouldVerify });
  });

  app.delete('/api/account/gemini-key', requireAuth, (req: AuthenticatedRequest, res: Response) => {
    const account = req.account as AuthenticatedAccount;
    const result = removeUserGeminiApiKey(account.id, account.role);
    if (result.error) {
      res.status(result.status || 400).json({ error: result.error });
      return;
    }
    res.json({ user: result.user });
  });

  // Admin teacher management routes
  app.get('/api/admin/teachers', requireAuth, requireAdmin, (_req: AuthenticatedRequest, res: Response) => {
    res.json({ teachers: listTeacherAccounts() });
  });

  app.post('/api/admin/teachers', requireAuth, requireAdmin, (req: AuthenticatedRequest, res: Response) => {
    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as {
      email?: unknown;
      password?: unknown;
      name?: unknown;
    };
    const result = createTeacherAccount(
      typeof body.email === 'string' ? body.email : '',
      typeof body.password === 'string' ? body.password : '',
      typeof body.name === 'string' ? body.name : undefined
    );
    if (result.error) {
      res.status(result.status || 400).json({ error: result.error });
      return;
    }
    res.status(201).json({ teacher: result.teacher });
  });

  app.patch('/api/admin/teachers/:id', requireAuth, requireAdmin, (req: AuthenticatedRequest, res: Response) => {
    const teacherId = String(req.params.id || '').trim();
    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as {
      name?: unknown;
      password?: unknown;
      active?: unknown;
    };
    const result = updateTeacherAccount(teacherId, body);
    if (result.error) {
      res.status(result.status || 400).json({ error: result.error });
      return;
    }
    res.json({ teacher: result.teacher });
  });

  app.delete('/api/admin/teachers/:id', requireAuth, requireAdmin, (req: AuthenticatedRequest, res: Response) => {
    const teacherId = String(req.params.id || '').trim();
    const result = deleteTeacherAccount(teacherId);
    if (result.error) {
      res.status(result.status || 400).json({ error: result.error });
      return;
    }
    res.json({ deleted: true });
  });

  // Protected Gemini proxy routes
  app.post('/api/gemini/generate', requireAuth, handleGeminiTextRequest);
  app.post('/api/gemini/translate', requireAuth, handleGeminiTextRequest);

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

  if (!IS_PRODUCTION) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get(/^(?!\/api\/).*/, (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
