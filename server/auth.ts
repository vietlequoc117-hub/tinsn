import crypto from 'crypto';
import fs from 'fs';
import path from 'path';

export type UserRole = 'admin' | 'teacher';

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

const DATA_DIR = path.resolve(process.cwd(), 'data');
const STORE_PATH = path.join(DATA_DIR, 'accounts.json');
const DEFAULT_ADMIN_EMAIL = (process.env.ADMIN_EMAIL?.trim().toLowerCase() || 'vietlequoc117@gmail.com');
const SESSION_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours

// Ephemeral fallback secret if SESSION_SECRET is not provided in environment
const RUNTIME_FALLBACK_SECRET = crypto.randomBytes(32).toString('hex');
const SESSION_SECRET = process.env.SESSION_SECRET?.trim() || RUNTIME_FALLBACK_SECRET;
const ENCRYPTION_KEY = crypto.scryptSync(
  process.env.APP_ENCRYPTION_KEY?.trim() || SESSION_SECRET,
  'exam-generator-gemini-key-v1',
  32
);

// Simple in-memory login rate limiter (per IP + email)
const loginAttempts = new Map<string, { count: number; resetAt: number }>();
const MAX_LOGIN_ATTEMPTS = 10;
const LOGIN_WINDOW_MS = 10 * 60 * 1000;

export function checkLoginRateLimit(key: string): boolean {
  const now = Date.now();
  const entry = loginAttempts.get(key);
  if (!entry || entry.resetAt <= now) {
    return true;
  }
  return entry.count < MAX_LOGIN_ATTEMPTS;
}

export function recordFailedLogin(key: string): void {
  const now = Date.now();
  const entry = loginAttempts.get(key);
  if (!entry || entry.resetAt <= now) {
    loginAttempts.set(key, { count: 1, resetAt: now + LOGIN_WINDOW_MS });
  } else {
    entry.count += 1;
  }
}

export function clearFailedLogin(key: string): void {
  loginAttempts.delete(key);
}

export function normalizeGmail(email: unknown): string | null {
  if (typeof email !== 'string') return null;
  const normalized = email.trim().toLowerCase();
  if (!/^[a-z0-9._%+-]+@gmail\.com$/.test(normalized) || normalized.length > 120) {
    return null;
  }
  return normalized;
}

export function validateTeacherPassword(password: unknown): string | null {
  if (typeof password !== 'string') return null;
  // Strictly 6 non-whitespace printable ASCII characters
  if (password.length !== 6 || /\s/.test(password) || !/^[\x21-\x7E]{6}$/.test(password)) {
    return null;
  }
  return password;
}

export function validateAdminPassword(password: unknown): string | null {
  if (typeof password !== 'string') return null;
  if (password.length < 6 || password.length > 128 || /\s/.test(password)) {
    return null;
  }
  return password;
}

export function validateGeminiApiKey(apiKey: unknown): string | null {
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

export function maskApiKey(apiKey: string): string {
  if (apiKey.length <= 10) return '••••••••';
  return `${apiKey.slice(0, 6)}••••••${apiKey.slice(-4)}`;
}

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

function loadStore(): AccountStoreData {
  try {
    if (!fs.existsSync(STORE_PATH)) {
      return { admin: null, teachers: [] };
    }
    const raw = fs.readFileSync(STORE_PATH, 'utf8');
    const parsed = JSON.parse(raw) as Partial<AccountStoreData>;
    return {
      admin: parsed.admin && typeof parsed.admin === 'object' ? parsed.admin : null,
      teachers: Array.isArray(parsed.teachers) ? parsed.teachers : [],
    };
  } catch {
    return { admin: null, teachers: [] };
  }
}

function saveStore(data: AccountStoreData): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true, mode: 0o700 });
  }
  const tmpPath = `${STORE_PATH}.${crypto.randomBytes(6).toString('hex')}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(data, null, 2), { encoding: 'utf8', mode: 0o600 });
  fs.renameSync(tmpPath, STORE_PATH);
}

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

function ensureAdminRecordForEnv(store: AccountStoreData): StoredAccount {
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
  saveStore(store);
  return record;
}

function canDecryptApiKey(account: StoredAccount): boolean {
  if (!account.encryptedApiKey) return false;
  return decryptSecret(account.encryptedApiKey) !== null;
}

export function toPublicProfile(account: StoredAccount): PublicUserProfile {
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

export function getAuthStatus(): {
  needsAdminSetup: boolean;
  defaultAdminEmail: string;
} {
  const store = loadStore();
  const envPass = getEnvAdminPassword();
  const hasClaimedAdmin = Boolean(store.admin && store.admin.passwordHash);
  return {
    needsAdminSetup: !envPass && !hasClaimedAdmin,
    defaultAdminEmail: getEffectiveAdminEmail(store),
  };
}

export function bootstrapAdminAccount(emailInput: string, passwordInput: string, nameInput?: string): {
  user?: PublicUserProfile;
  token?: string;
  error?: string;
  status?: number;
} {
  const store = loadStore();
  if (getEnvAdminPassword() || (store.admin && store.admin.passwordHash)) {
    return { error: 'Tài khoản Admin đã được thiết lập trước đó.', status: 409 };
  }

  const email = normalizeGmail(emailInput);
  if (!email) {
    return { error: 'Vui lòng nhập địa chỉ Gmail hợp lệ (ví dụ: ten@gmail.com).', status: 400 };
  }

  const password = validateAdminPassword(passwordInput);
  if (!password) {
    return { error: 'Mật khẩu Admin phải có từ 6 ký tự trở lên và không chứa khoảng trắng.', status: 400 };
  }

  const cleanName = typeof nameInput === 'string' && nameInput.trim()
    ? nameInput.trim().slice(0, 80)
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
  saveStore(store);

  const profile = toPublicProfile(adminRecord);
  const token = issueSessionToken(adminRecord);
  return { user: profile, token };
}

export function authenticateUser(emailInput: string, passwordInput: string): {
  user?: PublicUserProfile;
  token?: string;
  error?: string;
  status?: number;
} {
  const email = normalizeGmail(emailInput);
  if (!email) {
    return { error: 'Vui lòng nhập đúng định dạng địa chỉ Gmail (@gmail.com).', status: 400 };
  }
  if (typeof passwordInput !== 'string' || passwordInput.length === 0) {
    return { error: 'Vui lòng nhập mật khẩu.', status: 400 };
  }

  const store = loadStore();
  const envAdminPass = getEnvAdminPassword();
  const adminEmail = getEffectiveAdminEmail(store);

  // 1. Check Admin login
  if (email === adminEmail) {
    if (envAdminPass) {
      const a = Buffer.from(passwordInput, 'utf8');
      const b = Buffer.from(envAdminPass, 'utf8');
      const matches = a.length === b.length && crypto.timingSafeEqual(a, b);
      if (!matches) {
        return { error: 'Gmail hoặc mật khẩu không chính xác.', status: 401 };
      }
      const adminRecord = ensureAdminRecordForEnv(store);
      return { user: toPublicProfile(adminRecord), token: issueSessionToken(adminRecord) };
    }

    if (!store.admin || !store.admin.passwordHash) {
      return { error: 'Tài khoản Admin chưa được thiết lập. Vui lòng thiết lập mật khẩu Admin trước.', status: 400 };
    }

    if (!verifyPasswordHash(passwordInput, store.admin.passwordHash)) {
      return { error: 'Gmail hoặc mật khẩu không chính xác.', status: 401 };
    }
    return { user: toPublicProfile(store.admin), token: issueSessionToken(store.admin) };
  }

  // 2. Check Teacher login
  const teacher = store.teachers.find((t) => t.email === email);
  if (!teacher || !verifyPasswordHash(passwordInput, teacher.passwordHash)) {
    return { error: 'Gmail hoặc mật khẩu không chính xác.', status: 401 };
  }
  if (!teacher.active) {
    return { error: 'Tài khoản giáo viên này đã bị Admin tạm khóa.', status: 403 };
  }

  return { user: toPublicProfile(teacher), token: issueSessionToken(teacher) };
}

export function issueSessionToken(account: StoredAccount): string {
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

export function verifySessionToken(authHeader: string | undefined): StoredAccount | null {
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

    const store = loadStore();
    if (payload.role === 'admin') {
      const adminEmail = getEffectiveAdminEmail(store);
      if (payload.email !== adminEmail) return null;
      return store.admin || ensureAdminRecordForEnv(store);
    }

    const teacher = store.teachers.find((t) => t.id === payload.sub && t.email === payload.email);
    if (!teacher || !teacher.active) return null;
    return teacher;
  } catch {
    return null;
  }
}

export function getDecryptedUserApiKey(account: StoredAccount): string | null {
  if (!account.encryptedApiKey) return null;
  return decryptSecret(account.encryptedApiKey);
}

export function saveUserGeminiApiKey(accountId: string, role: UserRole, rawApiKey: string): {
  user?: PublicUserProfile;
  error?: string;
  status?: number;
} {
  const validKey = validateGeminiApiKey(rawApiKey);
  if (!validKey) {
    return {
      error: 'Gemini API Key không đúng định dạng (phải bắt đầu bằng "AIza", không có khoảng trắng).',
      status: 400,
    };
  }

  const store = loadStore();
  let target: StoredAccount | null = null;
  if (role === 'admin') {
    target = store.admin || ensureAdminRecordForEnv(store);
  } else {
    target = store.teachers.find((t) => t.id === accountId) || null;
  }

  if (!target) {
    return { error: 'Không tìm thấy tài khoản.', status: 404 };
  }

  target.encryptedApiKey = encryptSecret(validKey);
  target.maskedApiKey = maskApiKey(validKey);
  saveStore(store);

  return { user: toPublicProfile(target) };
}

export function removeUserGeminiApiKey(accountId: string, role: UserRole): {
  user?: PublicUserProfile;
  error?: string;
  status?: number;
} {
  const store = loadStore();
  let target: StoredAccount | null = null;
  if (role === 'admin') {
    target = store.admin || ensureAdminRecordForEnv(store);
  } else {
    target = store.teachers.find((t) => t.id === accountId) || null;
  }

  if (!target) {
    return { error: 'Không tìm thấy tài khoản.', status: 404 };
  }

  delete target.encryptedApiKey;
  delete target.maskedApiKey;
  saveStore(store);

  return { user: toPublicProfile(target) };
}

export function listTeacherAccounts(): PublicUserProfile[] {
  const store = loadStore();
  return store.teachers.map(toPublicProfile);
}

export function createTeacherAccount(emailInput: string, passwordInput: string, nameInput?: string): {
  teacher?: PublicUserProfile;
  error?: string;
  status?: number;
} {
  const email = normalizeGmail(emailInput);
  if (!email) {
    return { error: 'Vui lòng nhập địa chỉ Gmail hợp lệ (kết thúc bằng @gmail.com).', status: 400 };
  }

  const password = validateTeacherPassword(passwordInput);
  if (!password) {
    return { error: 'Mật khẩu tài khoản giáo viên bắt buộc có ĐÚNG 6 ký tự (chữ hoặc số, không có khoảng trắng).', status: 400 };
  }

  const store = loadStore();
  const adminEmail = getEffectiveAdminEmail(store);
  if (email === adminEmail) {
    return { error: 'Gmail này trùng với tài khoản Admin.', status: 409 };
  }
  if (store.teachers.some((t) => t.email === email)) {
    return { error: 'Tài khoản Gmail này đã tồn tại trong hệ thống.', status: 409 };
  }

  const cleanName = typeof nameInput === 'string' && nameInput.trim()
    ? nameInput.trim().slice(0, 80)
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
  saveStore(store);

  return { teacher: toPublicProfile(newTeacher) };
}

export function updateTeacherAccount(
  teacherId: string,
  updates: { name?: unknown; password?: unknown; active?: unknown }
): {
  teacher?: PublicUserProfile;
  error?: string;
  status?: number;
} {
  const store = loadStore();
  const teacher = store.teachers.find((t) => t.id === teacherId);
  if (!teacher) {
    return { error: 'Không tìm thấy tài khoản giáo viên.', status: 404 };
  }

  if (typeof updates.name === 'string' && updates.name.trim()) {
    teacher.name = updates.name.trim().slice(0, 80);
  }

  if (typeof updates.active === 'boolean') {
    teacher.active = updates.active;
  }

  if (updates.password !== undefined && updates.password !== '') {
    const validPass = validateTeacherPassword(updates.password);
    if (!validPass) {
      return { error: 'Mật khẩu mới bắt buộc có ĐÚNG 6 ký tự (không có khoảng trắng).', status: 400 };
    }
    teacher.passwordHash = hashPassword(validPass);
  }

  saveStore(store);
  return { teacher: toPublicProfile(teacher) };
}

export function deleteTeacherAccount(teacherId: string): {
  deleted?: boolean;
  error?: string;
  status?: number;
} {
  const store = loadStore();
  const idx = store.teachers.findIndex((t) => t.id === teacherId);
  if (idx === -1) {
    return { error: 'Không tìm thấy tài khoản giáo viên.', status: 404 };
  }
  store.teachers.splice(idx, 1);
  saveStore(store);
  return { deleted: true };
}
