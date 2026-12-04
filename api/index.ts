import 'dotenv/config';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import express from 'express';
import type { NextFunction, Request, Response } from 'express';
import { GoogleGenAI, ThinkingLevel } from '@google/genai';

// ============================================================================
// Types
// ============================================================================

export type UserRole = 'admin' | 'teacher';
export type StorageMode = 'redis' | 'file' | 'ephemeral_warning';

export interface PublicUserProfile {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  active: boolean;
  hasApiKey: boolean;
  maskedApiKey: string | null;
  createdAt: string;
}

interface StoredAccount {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  passwordHash: string;
  active: boolean;
  encryptedApiKey?: string;
  maskedApiKey?: string;
  createdAt: string;
}

interface AccountStoreData {
  admin: StoredAccount | null;
  teachers: StoredAccount[];
}

interface TokenPayload {
  sub: string;
  email: string;
  role: UserRole;
  exp: number;
}

interface ClassifiedGeminiError {
  status: number;
  code: string;
  message: string;
}

interface AuthenticatedRequest extends Request {
  account?: StoredAccount;
}

// ============================================================================
// Storage & Crypto Configuration (supports Vercel KV / Upstash Redis & local file)
// ============================================================================

const IS_VERCEL = Boolean(process.env.VERCEL);
const REDIS_REST_URL = (
  process.env.KV_REST_API_URL?.trim() ||
  process.env.UPSTASH_REDIS_REST_URL?.trim() ||
  ''
).replace(/\/+$/, '');
const REDIS_REST_TOKEN =
  process.env.KV_REST_API_TOKEN?.trim() ||
  process.env.UPSTASH_REDIS_REST_TOKEN?.trim() ||
  '';
const HAS_REDIS = Boolean(REDIS_REST_URL && REDIS_REST_TOKEN);
const REDIS_STORE_KEY = 'exam_song_ngu_accounts_v1';

const DATA_DIR = IS_VERCEL ? '/tmp' : path.resolve(process.cwd(), 'data');
const STORE_PATH = path.join(DATA_DIR, IS_VERCEL ? 'exam-song-ngu-accounts.json' : 'accounts.json');
const LOCAL_SECRET_PATH = path.join(DATA_DIR, '.runtime-secret');

const DEFAULT_ADMIN_EMAIL =
  process.env.ADMIN_EMAIL?.trim().toLowerCase() || 'vietlequoc117@gmail.com';
const SESSION_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours
const MAX_PROMPT_LENGTH = 250_000;

function resolveStableSecret(): string {
  const explicit = process.env.SESSION_SECRET?.trim();
  if (explicit) return explicit;

  const explicitEnc = process.env.APP_ENCRYPTION_KEY?.trim();
  if (explicitEnc) return explicitEnc;

  if (REDIS_REST_TOKEN) {
    return crypto
      .createHash('sha256')
      .update(`exam-song-ngu-redis-secret:${REDIS_REST_TOKEN}`)
      .digest('hex');
  }

  if (!IS_VERCEL) {
    try {
      if (fs.existsSync(LOCAL_SECRET_PATH)) {
        const existing = fs.readFileSync(LOCAL_SECRET_PATH, 'utf8').trim();
        if (existing.length >= 32) return existing;
      }
      if (!fs.existsSync(DATA_DIR)) {
        fs.mkdirSync(DATA_DIR, { recursive: true, mode: 0o700 });
      }
      const generated = crypto.randomBytes(32).toString('hex');
      fs.writeFileSync(LOCAL_SECRET_PATH, generated, { encoding: 'utf8', mode: 0o600 });
      return generated;
    } catch {
      // Fall through
    }
  }

  const stableSeed =
    process.env.ADMIN_PASSWORD?.trim() ||
    process.env.GEMINI_API_KEY?.trim() ||
    '';
  if (stableSeed) {
    return crypto
      .createHash('sha256')
      .update(`exam-song-ngu-env-secret:${stableSeed}:${DEFAULT_ADMIN_EMAIL}`)
      .digest('hex');
  }

  return crypto.randomBytes(32).toString('hex');
}

const SESSION_SECRET = resolveStableSecret();
const ENCRYPTION_KEY = crypto.scryptSync(
  process.env.APP_ENCRYPTION_KEY?.trim() || SESSION_SECRET,
  'exam-generator-gemini-key-v1',
  32
);

function getStorageMode(): StorageMode {
  if (HAS_REDIS) return 'redis';
  if (IS_VERCEL) return 'ephemeral_warning';
  return 'file';
}

// ============================================================================
// Rate Limiter & Validators
// ============================================================================

const loginAttempts = new Map<string, { count: number; resetAt: number }>();
const MAX_LOGIN_ATTEMPTS = 10;
const LOGIN_WINDOW_MS = 10 * 60 * 1000;

function checkLoginRateLimit(key: string): boolean {
  const now = Date.now();
  const entry = loginAttempts.get(key);
  if (!entry || entry.resetAt <= now) return true;
  return entry.count < MAX_LOGIN_ATTEMPTS;
}

function recordFailedLogin(key: string): void {
  const now = Date.now();
  const entry = loginAttempts.get(key);
  if (!entry || entry.resetAt <= now) {
    loginAttempts.set(key, { count: 1, resetAt: now + LOGIN_WINDOW_MS });
  } else {
    entry.count += 1;
  }
}

function clearFailedLogin(key: string): void {
  loginAttempts.delete(key);
}

function normalizeGmail(email: unknown): string | null {
  if (typeof email !== 'string') return null;
  const normalized = email.trim().toLowerCase();
  if (!/^[a-z0-9._%+-]+@gmail\.com$/.test(normalized) || normalized.length > 120) {
    return null;
  }
  return normalized;
}

function validateTeacherPassword(password: unknown): string | null {
  if (typeof password !== 'string') return null;
  if (password.length !== 6 || /\s/.test(password) || !/^[\x21-\x7E]{6}$/.test(password)) {
    return null;
  }
  return password;
}

function validateAdminPassword(password: unknown): string | null {
  if (typeof password !== 'string') return null;
  if (password.length < 6 || password.length > 128 || /\s/.test(password)) {
    return null;
  }
  return password;
}

function validateGeminiApiKey(apiKey: unknown): string | null {
  if (typeof apiKey !== 'string') return null;
  const trimmed = apiKey.trim();
  if (trimmed.length < 20 || trimmed.length > 200 || /\s/.test(trimmed)) {
    return null;
  }
  if (!/^AIza[0-9A-Za-z_-]{16,}$/.test(trimmed)) {
    return null;
  }
  return trimmed;
}

function maskApiKey(apiKey: string): string {
  if (apiKey.length <= 10) return '••••••••';
  return `${apiKey.slice(0, 6)}••••••${apiKey.slice(-4)}`;
}

// ============================================================================
// Password Hashing & AES-256-GCM Secret Encryption
// ============================================================================

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyPasswordHash(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, expectedHex] = parts;
  if (!salt || !expectedHex) return false;
  try {
    const derived = crypto.scryptSync(password, salt, 64);
    const expected = Buffer.from(expectedHex, 'hex');
    if (derived.length !== expected.length) return false;
    return crypto.timingSafeEqual(derived, expected);
  } catch {
    return false;
  }
}

function encryptSecret(plaintext: string): string {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', ENCRYPTION_KEY, iv);
  const encrypted = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()]);
  const authTag = cipher.getAuthTag();
  return `${iv.toString('hex')}:${authTag.toString('hex')}:${encrypted.toString('hex')}`;
}

function decryptSecret(ciphertext: string): string | null {
  const parts = ciphertext.split(':');
  if (parts.length !== 3) return null;
  const [ivHex, tagHex, encHex] = parts;
  try {
    const decipher = crypto.createDecipheriv(
      'aes-256-gcm',
      ENCRYPTION_KEY,
      Buffer.from(ivHex, 'hex')
    );
    decipher.setAuthTag(Buffer.from(tagHex, 'hex'));
    const decrypted = Buffer.concat([
      decipher.update(Buffer.from(encHex, 'hex')),
      decipher.final(),
    ]);
    return decrypted.toString('utf8');
  } catch {
    return null;
  }
}

// ============================================================================
// Persistence (Upstash Redis / Vercel KV REST or Local Atomic File)
// ============================================================================

function parseStoreJson(raw: string | null | undefined): AccountStoreData {
  if (!raw) return { admin: null, teachers: [] };
  try {
    const parsed = JSON.parse(raw) as Partial<AccountStoreData>;
    return {
      admin: parsed.admin && typeof parsed.admin === 'object' ? parsed.admin : null,
      teachers: Array.isArray(parsed.teachers) ? parsed.teachers : [],
    };
  } catch {
    return { admin: null, teachers: [] };
  }
}

async function redisCommand(command: string[]): Promise<unknown> {
  const response = await fetch(REDIS_REST_URL, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${REDIS_REST_TOKEN}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(command),
  });
  if (!response.ok) {
    throw new Error(`Redis REST error (${response.status})`);
  }
  const payload = (await response.json()) as { result?: unknown; error?: string };
  if (payload.error) {
    throw new Error(`Redis error: ${payload.error}`);
  }
  return payload.result;
}

async function loadStore(): Promise<AccountStoreData> {
  if (HAS_REDIS) {
    const result = await redisCommand(['GET', REDIS_STORE_KEY]);
    if (typeof result === 'string') {
      return parseStoreJson(result);
    }
    return { admin: null, teachers: [] };
  }

  try {
    if (!fs.existsSync(STORE_PATH)) {
      return { admin: null, teachers: [] };
    }
    const raw = fs.readFileSync(STORE_PATH, 'utf8');
    return parseStoreJson(raw);
  } catch {
    return { admin: null, teachers: [] };
  }
}

async function saveStore(data: AccountStoreData): Promise<void> {
  const serialized = JSON.stringify(data, null, 2);

  if (HAS_REDIS) {
    await redisCommand(['SET', REDIS_STORE_KEY, serialized]);
    return;
  }

  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true, mode: 0o700 });
  }
  const tmpPath = `${STORE_PATH}.${crypto.randomBytes(6).toString('hex')}.tmp`;
  fs.writeFileSync(tmpPath, serialized, { encoding: 'utf8', mode: 0o600 });
  fs.renameSync(tmpPath, STORE_PATH);
}

// ============================================================================
// Account & Session Logic
// ============================================================================

function getEnvAdminPassword(): string | null {
  const val = process.env.ADMIN_PASSWORD?.trim();
  return val && val.length > 0 ? val : null;
}

function getEffectiveAdminEmail(store: AccountStoreData): string {
  const envEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  if (envEmail) return envEmail;
  if (store.admin?.email) return store.admin.email;
  return DEFAULT_ADMIN_EMAIL;
}

async function ensureAdminRecordForEnv(store: AccountStoreData): Promise<StoredAccount> {
  const email = getEffectiveAdminEmail(store);
  if (store.admin && store.admin.email === email) {
    return store.admin;
  }
  const record: StoredAccount = {
    id: 'admin',
    email,
    name: store.admin?.name || 'Quản trị viên (Admin)',
    role: 'admin',
    passwordHash: store.admin?.passwordHash || '',
    active: true,
    encryptedApiKey: store.admin?.encryptedApiKey,
    maskedApiKey: store.admin?.maskedApiKey,
    createdAt: store.admin?.createdAt || new Date().toISOString(),
  };
  store.admin = record;
  await saveStore(store);
  return record;
}

function canDecryptApiKey(account: StoredAccount): boolean {
  if (!account.encryptedApiKey) return false;
  return decryptSecret(account.encryptedApiKey) !== null;
}

function toPublicProfile(account: StoredAccount): PublicUserProfile {
  const validKey = canDecryptApiKey(account);
  return {
    id: account.id,
    email: account.email,
    name: account.name,
    role: account.role,
    active: account.active,
    hasApiKey: validKey,
    maskedApiKey: validKey ? (account.maskedApiKey || 'AIza••••') : null,
    createdAt: account.createdAt,
  };
}

function issueSessionToken(account: StoredAccount): string {
  const payload: TokenPayload = {
    sub: account.id,
    email: account.email,
    role: account.role,
    exp: Date.now() + SESSION_TTL_MS,
  };
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(encoded)
    .digest('base64url');
  return `${encoded}.${sig}`;
}

async function verifySessionToken(authHeader: string | undefined): Promise<StoredAccount | null> {
  if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
  const token = authHeader.slice(7).trim();
  const dotIdx = token.indexOf('.');
  if (dotIdx <= 0) return null;

  const encoded = token.slice(0, dotIdx);
  const sig = token.slice(dotIdx + 1);
  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(encoded)
    .digest('base64url');

  try {
    const a = Buffer.from(sig, 'utf8');
    const b = Buffer.from(expectedSig, 'utf8');
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;

    const payload = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as TokenPayload;
    if (!payload || typeof payload.exp !== 'number' || payload.exp < Date.now()) {
      return null;
    }

    const store = await loadStore();
    if (payload.role === 'admin') {
      const adminEmail = getEffectiveAdminEmail(store);
      if (payload.email !== adminEmail) return null;
      return store.admin || (await ensureAdminRecordForEnv(store));
    }

    const teacher = store.teachers.find((t) => t.id === payload.sub && t.email === payload.email);
    if (!teacher || !teacher.active) return null;
    return teacher;
  } catch {
    return null;
  }
}

function getDecryptedUserApiKey(account: StoredAccount): string | null {
  if (!account.encryptedApiKey) return null;
  return decryptSecret(account.encryptedApiKey);
}

// ============================================================================
// Gemini Client (Per-User API Key Isolation)
// ============================================================================

const DEFAULT_MODEL = 'gemini-4-hydrogen';
const MAX_ATTEMPTS = 4;

let cachedClient: GoogleGenAI | null = null;
let cachedApiKey: string | undefined;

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

  if (apiKeyOverride === undefined) {
    if (!cachedClient || cachedApiKey !== apiKey) {
      cachedClient = new GoogleGenAI({
        apiKey,
        httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
      });
      cachedApiKey = apiKey;
    }
    return cachedClient;
  }

  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

function classifyGeminiError(error: unknown, isPersonalKey = false): ClassifiedGeminiError {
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
      message:
        'Chưa cấu hình khóa API trên máy chủ. Vui lòng nhập Gemini API Key của bạn hoặc kiểm tra trong phần biến môi trường (Environment Variables).',
    };
  }

  if (errObj?.status === 429 || upper.includes('429') || upper.includes('RESOURCE_EXHAUSTED')) {
    return {
      status: 429,
      code: 'RESOURCE_EXHAUSTED',
      message: isPersonalKey
        ? 'Gemini API Key cá nhân của bạn đã hết hạn mức (quota) hoặc đang bị giới hạn tốc độ. Vui lòng chờ giây lát hoặc đổi sang API Key khác.'
        : 'Hệ thống đang quá tải hoặc hết hạn mức gọi API. Vui lòng thử lại sau giây lát.',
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
        : 'Khóa API không hợp lệ hoặc không có quyền truy cập.',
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

async function generateTextWithRetry(prompt: string, apiKeyOverride?: string): Promise<string> {
  const ai = createGeminiClient(apiKeyOverride);
  let attempts = 0;

  while (attempts < MAX_ATTEMPTS) {
    try {
      const response = await ai.models.generateContent({
        model: DEFAULT_MODEL,
        contents: prompt,
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.MEDIUM },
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
        await delay(3000 * attempts);
        continue;
      }
      throw error;
    }
  }
  return '';
}

async function verifyGeminiApiKeyLive(apiKey: string): Promise<{ ok: boolean; error?: string }> {
  try {
    const ai = createGeminiClient(apiKey);
    await ai.models.generateContent({
      model: DEFAULT_MODEL,
      contents: 'Reply with OK',
      config: {
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      },
    });
    return { ok: true };
  } catch (error: unknown) {
    const classified = classifyGeminiError(error, true);
    return { ok: false, error: classified.message };
  }
}

// ============================================================================
// Express App & Middleware
// ============================================================================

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
  if (account.role === 'teacher' && !personalApiKey) {
    res.status(403).json({
      error: 'Bạn cần nhập Gemini API Key cá nhân trước khi tạo hoặc dịch đề.',
      code: 'TEACHER_API_KEY_REQUIRED',
    });
    return;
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

app.get('/api/auth/status', async (_req: Request, res: Response) => {
  try {
    const store = await loadStore();
    const envPass = getEnvAdminPassword();
    const hasClaimedAdmin = Boolean(store.admin && store.admin.passwordHash);
    res.json({
      needsAdminSetup: !envPass && !hasClaimedAdmin,
      defaultAdminEmail: getEffectiveAdminEmail(store),
      storageMode: getStorageMode(),
    });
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
    const store = await loadStore();
    if (getEnvAdminPassword() || (store.admin && store.admin.passwordHash)) {
      res.status(409).json({ error: 'Tài khoản Admin đã được thiết lập trước đó.' });
      return;
    }

    const email = normalizeGmail(body.email);
    if (!email) {
      res.status(400).json({ error: 'Vui lòng nhập địa chỉ Gmail hợp lệ (ví dụ: ten@gmail.com).' });
      return;
    }

    const password = validateAdminPassword(body.password);
    if (!password) {
      res.status(400).json({
        error: 'Mật khẩu Admin phải có từ 6 ký tự trở lên và không chứa khoảng trắng.',
      });
      return;
    }

    const cleanName =
      typeof body.name === 'string' && body.name.trim()
        ? body.name.trim().slice(0, 80)
        : 'Quản trị viên (Admin)';

    const adminRecord: StoredAccount = {
      id: 'admin',
      email,
      name: cleanName,
      role: 'admin',
      passwordHash: hashPassword(password),
      active: true,
      createdAt: new Date().toISOString(),
    };

    store.admin = adminRecord;
    await saveStore(store);

    res.status(201).json({
      user: toPublicProfile(adminRecord),
      token: issueSessionToken(adminRecord),
    });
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

    const email = normalizeGmail(body.email);
    if (!email) {
      res.status(400).json({ error: 'Vui lòng nhập đúng định dạng địa chỉ Gmail (@gmail.com).' });
      return;
    }
    const passwordInput = typeof body.password === 'string' ? body.password : '';
    if (!passwordInput) {
      res.status(400).json({ error: 'Vui lòng nhập mật khẩu.' });
      return;
    }

    const store = await loadStore();
    const envAdminPass = getEnvAdminPassword();
    const adminEmail = getEffectiveAdminEmail(store);

    if (email === adminEmail) {
      if (envAdminPass) {
        const a = Buffer.from(passwordInput, 'utf8');
        const b = Buffer.from(envAdminPass, 'utf8');
        const matches = a.length === b.length && crypto.timingSafeEqual(a, b);
        if (!matches) {
          recordFailedLogin(rateKey);
          res.status(401).json({ error: 'Gmail hoặc mật khẩu không chính xác.' });
          return;
        }
        const adminRecord = await ensureAdminRecordForEnv(store);
        clearFailedLogin(rateKey);
        res.json({ user: toPublicProfile(adminRecord), token: issueSessionToken(adminRecord) });
        return;
      }

      if (!store.admin || !store.admin.passwordHash) {
        res.status(400).json({
          error: 'Tài khoản Admin chưa được thiết lập. Vui lòng thiết lập mật khẩu Admin trước.',
        });
        return;
      }

      if (!verifyPasswordHash(passwordInput, store.admin.passwordHash)) {
        recordFailedLogin(rateKey);
        res.status(401).json({ error: 'Gmail hoặc mật khẩu không chính xác.' });
        return;
      }

      clearFailedLogin(rateKey);
      res.json({ user: toPublicProfile(store.admin), token: issueSessionToken(store.admin) });
      return;
    }

    const teacher = store.teachers.find((t) => t.email === email);
    if (!teacher || !verifyPasswordHash(passwordInput, teacher.passwordHash)) {
      recordFailedLogin(rateKey);
      res.status(401).json({ error: 'Gmail hoặc mật khẩu không chính xác.' });
      return;
    }
    if (!teacher.active) {
      res.status(403).json({ error: 'Tài khoản giáo viên này đã bị Admin tạm khóa.' });
      return;
    }

    clearFailedLogin(rateKey);
    res.json({ user: toPublicProfile(teacher), token: issueSessionToken(teacher) });
  } catch (err) {
    console.error('Error in /api/auth/login:', err);
    res.status(500).json({ error: 'Lỗi máy chủ khi đăng nhập.' });
  }
});

app.get('/api/auth/me', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  res.json({ user: toPublicProfile(req.account as StoredAccount) });
});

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

    const store = await loadStore();
    const target =
      account.role === 'admin'
        ? store.admin || (await ensureAdminRecordForEnv(store))
        : store.teachers.find((t) => t.id === account.id) || null;

    if (!target) {
      res.status(404).json({ error: 'Không tìm thấy tài khoản.' });
      return;
    }

    target.encryptedApiKey = encryptSecret(validKey);
    target.maskedApiKey = maskApiKey(validKey);
    await saveStore(store);

    res.json({ user: toPublicProfile(target), verified: shouldVerify });
  } catch (err) {
    console.error('Error in POST /api/account/gemini-key:', err);
    res.status(500).json({ error: 'Lỗi máy chủ khi lưu Gemini API Key.' });
  }
});

app.delete('/api/account/gemini-key', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const account = req.account as StoredAccount;
    const store = await loadStore();
    const target =
      account.role === 'admin'
        ? store.admin || (await ensureAdminRecordForEnv(store))
        : store.teachers.find((t) => t.id === account.id) || null;

    if (!target) {
      res.status(404).json({ error: 'Không tìm thấy tài khoản.' });
      return;
    }

    delete target.encryptedApiKey;
    delete target.maskedApiKey;
    await saveStore(store);

    res.json({ user: toPublicProfile(target) });
  } catch (err) {
    console.error('Error in DELETE /api/account/gemini-key:', err);
    res.status(500).json({ error: 'Lỗi máy chủ khi xóa Gemini API Key.' });
  }
});

app.get('/api/admin/teachers', requireAuth, requireAdmin, async (_req: AuthenticatedRequest, res: Response) => {
  try {
    const store = await loadStore();
    res.json({
      teachers: store.teachers.map(toPublicProfile),
      storageMode: getStorageMode(),
    });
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

    const email = normalizeGmail(body.email);
    if (!email) {
      res.status(400).json({
        error: 'Vui lòng nhập địa chỉ Gmail hợp lệ (kết thúc bằng @gmail.com).',
      });
      return;
    }

    const password = validateTeacherPassword(body.password);
    if (!password) {
      res.status(400).json({
        error:
          'Mật khẩu tài khoản giáo viên bắt buộc có ĐÚNG 6 ký tự (chữ hoặc số, không có khoảng trắng).',
      });
      return;
    }

    const store = await loadStore();
    const adminEmail = getEffectiveAdminEmail(store);
    if (email === adminEmail) {
      res.status(409).json({ error: 'Gmail này trùng với tài khoản Admin.' });
      return;
    }
    if (store.teachers.some((t) => t.email === email)) {
      res.status(409).json({ error: 'Tài khoản Gmail này đã tồn tại trong hệ thống.' });
      return;
    }

    const cleanName =
      typeof body.name === 'string' && body.name.trim()
        ? body.name.trim().slice(0, 80)
        : email.split('@')[0];

    const newTeacher: StoredAccount = {
      id: crypto.randomUUID(),
      email,
      name: cleanName,
      role: 'teacher',
      passwordHash: hashPassword(password),
      active: true,
      createdAt: new Date().toISOString(),
    };

    store.teachers.unshift(newTeacher);
    await saveStore(store);

    res.status(201).json({
      teacher: toPublicProfile(newTeacher),
      storageMode: getStorageMode(),
    });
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

    const store = await loadStore();
    const teacher = store.teachers.find((t) => t.id === teacherId);
    if (!teacher) {
      res.status(404).json({ error: 'Không tìm thấy tài khoản giáo viên.' });
      return;
    }

    if (typeof body.name === 'string' && body.name.trim()) {
      teacher.name = body.name.trim().slice(0, 80);
    }
    if (typeof body.active === 'boolean') {
      teacher.active = body.active;
    }
    if (body.password !== undefined && body.password !== '') {
      const validPass = validateTeacherPassword(body.password);
      if (!validPass) {
        res.status(400).json({
          error: 'Mật khẩu mới bắt buộc có ĐÚNG 6 ký tự (không có khoảng trắng).',
        });
        return;
      }
      teacher.passwordHash = hashPassword(validPass);
    }

    await saveStore(store);
    res.json({ teacher: toPublicProfile(teacher) });
  } catch (err) {
    console.error('Error in PATCH /api/admin/teachers/:id:', err);
    res.status(500).json({ error: 'Lỗi máy chủ khi cập nhật tài khoản giáo viên.' });
  }
});

app.delete('/api/admin/teachers/:id', requireAuth, requireAdmin, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const teacherId = String(req.params.id || '').trim();
    const store = await loadStore();
    const idx = store.teachers.findIndex((t) => t.id === teacherId);
    if (idx === -1) {
      res.status(404).json({ error: 'Không tìm thấy tài khoản giáo viên.' });
      return;
    }
    store.teachers.splice(idx, 1);
    await saveStore(store);
    res.json({ deleted: true });
  } catch (err) {
    console.error('Error in DELETE /api/admin/teachers/:id:', err);
    res.status(500).json({ error: 'Lỗi máy chủ khi xóa tài khoản giáo viên.' });
  }
});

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

export default app;
