import 'dotenv/config';
import path from 'path';
import express from 'express';
import type { NextFunction, Request, Response } from 'express';
import { classifyGeminiError, generateTextWithRetry } from './server/gemini.ts';

const PORT = Number(process.env.PORT) || 3000;
const IS_PRODUCTION = process.env.NODE_ENV === 'production';
const MAX_PROMPT_LENGTH = 250_000;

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

async function handleGeminiTextRequest(req: Request, res: Response): Promise<void> {
  const validation = validatePromptPayload(req.body);
  if (validation.error || !validation.prompt) {
    res.status(400).json({ error: validation.error || 'Dữ liệu gửi lên không hợp lệ.', code: 'INVALID_INPUT' });
    return;
  }

  try {
    const text = await generateTextWithRetry(validation.prompt);
    res.json({ text });
  } catch (error: unknown) {
    const classified = classifyGeminiError(error);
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

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ status: 'ok' });
  });

  app.post('/api/gemini/generate', handleGeminiTextRequest);
  app.post('/api/gemini/translate', handleGeminiTextRequest);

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
