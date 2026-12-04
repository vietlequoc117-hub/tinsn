import React, { useEffect, useState } from 'react';
import { Eye, EyeOff, Lock, Mail, ShieldCheck, UserCheck } from 'lucide-react';
import type { PublicUserProfile } from '../types/auth';

interface LoginScreenProps {
  onLoginSuccess: (token: string, user: PublicUserProfile) => void;
  sessionMessage?: string | null;
}

const LoginScreen: React.FC<LoginScreenProps> = ({ onLoginSuccess, sessionMessage }) => {
  const [isLoadingStatus, setIsLoadingStatus] = useState(true);
  const [needsAdminSetup, setNeedsAdminSetup] = useState(false);
  const [storageMode, setStorageMode] = useState<'redis' | 'file' | 'ephemeral_warning'>('file');

  const [email, setEmail] = useState('');
  const [name, setName] = useState('Quản trị viên (Admin)');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const loadStatus = async () => {
      try {
        const res = await fetch('/api/auth/status');
        const data = await res.json().catch(() => null);
        if (!active) return;
        if (!res.ok || !data || typeof data.needsAdminSetup !== 'boolean') {
          const serverDetail = data && typeof data.error === 'string' ? ` (${data.error})` : '';
          setError(
            `Không kết nối được máy chủ API (/api/auth/status - HTTP ${res.status})${serverDetail}. Hãy kiểm tra lại bản deploy trên Vercel.`
          );
          return;
        }
        setNeedsAdminSetup(Boolean(data.needsAdminSetup));
        if (
          data.storageMode === 'redis' ||
          data.storageMode === 'file' ||
          data.storageMode === 'ephemeral_warning'
        ) {
          setStorageMode(data.storageMode);
        }
        if (data.needsAdminSetup && typeof data.defaultAdminEmail === 'string') {
          setEmail(data.defaultAdminEmail);
        }
      } catch {
        if (active) {
          setError('Không thể kết nối tới máy chủ. Vui lòng tải lại trang.');
        }
      } finally {
        if (active) setIsLoadingStatus(false);
      }
    };
    loadStatus();
    return () => {
      active = false;
    };
  }, []);

  const handleBootstrapAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const trimmedEmail = email.trim().toLowerCase();
    if (!/^[a-z0-9._%+-]+@gmail\.com$/.test(trimmedEmail)) {
      setError('Vui lòng nhập địa chỉ Gmail hợp lệ (kết thúc bằng @gmail.com).');
      return;
    }
    if (password.length < 6 || /\s/.test(password)) {
      setError('Mật khẩu Admin phải có ít nhất 6 ký tự và không chứa khoảng trắng.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Mật khẩu xác nhận không khớp.');
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await fetch('/api/auth/bootstrap-admin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: trimmedEmail,
          password,
          name: name.trim() || 'Quản trị viên (Admin)',
        }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.token || !data?.user) {
        setError(data?.error || 'Không thể thiết lập tài khoản Admin.');
        return;
      }
      onLoginSuccess(data.token, data.user);
    } catch {
      setError('Lỗi kết nối máy chủ. Vui lòng thử lại.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const trimmedEmail = email.trim().toLowerCase();
    if (!/^[a-z0-9._%+-]+@gmail\.com$/.test(trimmedEmail)) {
      setError('Vui lòng nhập đúng địa chỉ Gmail (@gmail.com).');
      return;
    }
    if (!password) {
      setError('Vui lòng nhập mật khẩu.');
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: trimmedEmail, password }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.token || !data?.user) {
        if (!data || res.status === 404 || res.status === 405) {
          setError(
            'Không thể gọi API đăng nhập trên máy chủ (lỗi 404/405). Nếu đang dùng Vercel, hãy deploy lại bản có thư mục api/ và file vercel.json.'
          );
        } else {
          setError(data.error || 'Gmail hoặc mật khẩu không chính xác.');
        }
        return;
      }
      onLoginSuccess(data.token, data.user);
    } catch {
      setError('Lỗi kết nối máy chủ. Vui lòng thử lại.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col justify-center items-center p-4">
      <div className="max-w-md w-full mx-auto bg-white rounded-2xl shadow-xl border border-slate-200 p-8 space-y-6">
        <div className="text-center space-y-2">
          <div className="w-14 h-14 rounded-2xl bg-blue-700 text-white mx-auto flex items-center justify-center shadow-md">
            {needsAdminSetup ? <ShieldCheck className="w-7 h-7" /> : <UserCheck className="w-7 h-7" />}
          </div>
          <h1 className="text-2xl font-bold text-slate-900">
            TẠO ĐỀ TIN = SONG NGỮ
          </h1>
          <p className="text-sm text-slate-600">
            {isLoadingStatus
              ? 'Đang kiểm tra trạng thái hệ thống...'
              : needsAdminSetup
                ? 'Thiết lập tài khoản Quản trị viên (Admin) lần đầu'
                : 'Đăng nhập bằng tài khoản Gmail do Admin cấp'}
          </p>
        </div>

        {sessionMessage && !error && (
          <div className="text-sm text-amber-800 bg-amber-50 p-3 rounded-lg border border-amber-200">
            {sessionMessage}
          </div>
        )}

        {storageMode === 'ephemeral_warning' && (
          <div className="text-xs text-amber-900 bg-amber-50 p-3 rounded-lg border border-amber-300 leading-relaxed">
            <strong>Lưu ý khi chạy trên Vercel:</strong> Hiện chưa kết nối kho lưu trữ lâu dài (Upstash Redis). Hãy vào <strong>Vercel → Storage → Create Database → Upstash Redis (Miễn phí)</strong> và Redeploy để tài khoản Admin & Giáo viên không bị mất khi máy chủ khởi động lại.
          </div>
        )}

        {isLoadingStatus ? (
          <div className="py-10 flex justify-center">
            <div className="w-8 h-8 border-4 border-blue-200 border-t-blue-700 rounded-full animate-spin" />
          </div>
        ) : needsAdminSetup ? (
          <form onSubmit={handleBootstrapAdmin} className="space-y-4">
            <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg text-xs text-blue-900 leading-relaxed">
              Đây là lần chạy đầu tiên. Hãy đặt mật khẩu cho tài khoản <strong>Admin</strong> để quản lý danh sách tài khoản Gmail (mật khẩu 6 ký tự) cho các giáo viên khác.
            </div>

            <div>
              <label htmlFor="admin-email" className="text-sm font-semibold text-slate-700 block mb-1.5">
                Gmail Quản trị viên (Admin)
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="admin-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  className="w-full pl-10 pr-3.5 py-2.5 text-slate-800 bg-slate-50 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white transition"
                  placeholder="admin@gmail.com"
                />
              </div>
            </div>

            <div>
              <label htmlFor="admin-name" className="text-sm font-semibold text-slate-700 block mb-1.5">
                Tên hiển thị
              </label>
              <input
                id="admin-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3.5 py-2.5 text-slate-800 bg-slate-50 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white transition"
                placeholder="Quản trị viên (Admin)"
              />
            </div>

            <div>
              <label htmlFor="admin-password" className="text-sm font-semibold text-slate-700 block mb-1.5">
                Mật khẩu Admin (tối thiểu 6 ký tự)
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="admin-password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  minLength={6}
                  className="w-full pl-10 pr-10 py-2.5 text-slate-800 bg-slate-50 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white transition"
                  placeholder="Nhập mật khẩu quản trị"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  aria-label="Hiện/ẩn mật khẩu"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div>
              <label htmlFor="admin-confirm-password" className="text-sm font-semibold text-slate-700 block mb-1.5">
                Xác nhận mật khẩu Admin
              </label>
              <input
                id="admin-confirm-password"
                type={showPassword ? 'text' : 'password'}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
                minLength={6}
                className="w-full px-3.5 py-2.5 text-slate-800 bg-slate-50 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white transition"
                placeholder="Nhập lại mật khẩu"
              />
            </div>

            {error && (
              <div className="text-sm text-red-700 bg-red-50 p-3 rounded-lg border border-red-200">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-3 font-bold text-white bg-blue-700 rounded-lg hover:bg-blue-800 disabled:opacity-60 transition shadow-sm"
            >
              {isSubmitting ? 'Đang thiết lập...' : 'Tạo tài khoản Admin & Đăng nhập'}
            </button>
          </form>
        ) : (
          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label htmlFor="login-email" className="text-sm font-semibold text-slate-700 block mb-1.5">
                Địa chỉ Gmail
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="login-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  autoComplete="email"
                  className="w-full pl-10 pr-3.5 py-2.5 text-slate-800 bg-slate-50 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white transition"
                  placeholder="giaovien@gmail.com"
                />
              </div>
            </div>

            <div>
              <label htmlFor="login-password" className="text-sm font-semibold text-slate-700 block mb-1.5">
                Mật khẩu
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  autoComplete="current-password"
                  className="w-full pl-10 pr-10 py-2.5 text-slate-800 bg-slate-50 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white transition"
                  placeholder="Nhập mật khẩu 6 ký tự"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  aria-label="Hiện/ẩn mật khẩu"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              <p className="text-xs text-slate-500 mt-1.5">
                Giáo viên sử dụng Gmail và mật khẩu 6 ký tự do Admin cung cấp. Sau khi đăng nhập cần nhập Gemini API Key cá nhân để tạo đề.
              </p>
            </div>

            {error && (
              <div className="text-sm text-red-700 bg-red-50 p-3 rounded-lg border border-red-200">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-3 font-bold text-white bg-blue-700 rounded-lg hover:bg-blue-800 disabled:opacity-60 transition shadow-sm"
            >
              {isSubmitting ? 'Đang đăng nhập...' : 'Đăng nhập'}
            </button>
          </form>
        )}
      </div>

      <footer className="mt-6 text-center text-xs text-slate-500 max-w-md">
        Hệ thống tạo đề song ngữ có phân quyền Admin & Giáo viên — mỗi giáo viên sử dụng Gemini API Key riêng biệt.
      </footer>
    </div>
  );
};

export default LoginScreen;
