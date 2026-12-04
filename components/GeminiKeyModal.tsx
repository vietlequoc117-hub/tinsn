import React, { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  Eye,
  EyeOff,
  KeyRound,
  LogOut,
  Trash2,
  X,
} from 'lucide-react';
import type { PublicUserProfile } from '../types/auth';

interface GeminiKeyModalProps {
  token: string;
  user: PublicUserProfile;
  required?: boolean;
  onClose: () => void;
  onUserUpdated: (user: PublicUserProfile) => void;
  onLogout: () => void;
  onSessionExpired: () => void;
}

const GeminiKeyModal: React.FC<GeminiKeyModalProps> = ({
  token,
  user,
  required = false,
  onClose,
  onUserUpdated,
  onLogout,
  onSessionExpired,
}) => {
  const [apiKey, setApiKey] = useState('');
  const [showKey, setShowKey] = useState(false);
  const [verifyBeforeSave, setVerifyBeforeSave] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isRemoving, setIsRemoving] = useState(false);
  const [confirmRemove, setConfirmRemove] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const isBlockedTeacher = required && user.role === 'teacher' && !user.hasApiKey;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);

    const trimmed = apiKey.trim();
    if (!/^AIza[0-9A-Za-z_-]{16,}$/.test(trimmed)) {
      setError('Gemini API Key không đúng định dạng (phải bắt đầu bằng "AIza", dài tối thiểu 20 ký tự, không có khoảng trắng).');
      return;
    }

    setIsSaving(true);
    try {
      const res = await fetch('/api/account/gemini-key', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ apiKey: trimmed, verify: verifyBeforeSave }),
      });

      if (res.status === 401) {
        onSessionExpired();
        return;
      }

      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.user) {
        setError(data?.error || 'Không thể lưu Gemini API Key. Vui lòng kiểm tra lại.');
        return;
      }

      onUserUpdated(data.user);
      setApiKey('');
      setSuccessMsg('Đã xác thực và lưu Gemini API Key cá nhân thành công! Bạn có thể bắt đầu tạo đề ngay bây giờ.');
    } catch {
      setError('Lỗi kết nối máy chủ khi lưu API Key.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleRemove = async () => {
    setError(null);
    setSuccessMsg(null);
    setIsRemoving(true);
    try {
      const res = await fetch('/api/account/gemini-key', {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.status === 401) {
        onSessionExpired();
        return;
      }
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.user) {
        setError(data?.error || 'Không thể xóa Gemini API Key.');
        return;
      }
      onUserUpdated(data.user);
      setConfirmRemove(false);
      setSuccessMsg('Đã xóa Gemini API Key khỏi tài khoản.');
    } catch {
      setError('Lỗi kết nối máy chủ.');
    } finally {
      setIsRemoving(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-slate-900/65 backdrop-blur-xs z-50 flex justify-center items-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg border border-slate-200 overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <KeyRound className="w-5 h-5 text-amber-400" />
            <div>
              <h2 className="text-base font-bold">Cấu hình Gemini API Key cá nhân</h2>
              <p className="text-xs text-slate-300 font-mono">{user.email}</p>
            </div>
          </div>
          {!isBlockedTeacher && (
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg hover:bg-white/15 transition"
              aria-label="Đóng"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>

        {/* Body */}
        <div className="p-6 space-y-5">
          {user.role === 'teacher' ? (
            <div className="p-3.5 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-900 flex gap-2.5 leading-relaxed">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <div>
                <strong>Bắt buộc đối với tài khoản Giáo viên:</strong> Bạn phải nhập <strong>Gemini API Key cá nhân</strong> của mình mới có thể tạo và dịch đề kiểm tra. Toàn bộ lượt tạo đề sẽ chạy bằng API Key của bạn (không sử dụng API Key của Admin).
              </div>
            </div>
          ) : (
            <div className="p-3.5 bg-blue-50 border border-blue-200 rounded-xl text-xs text-blue-900 leading-relaxed">
              Tài khoản <strong>Admin</strong> có thể dùng API Key mặc định của hệ thống hoặc nhập thêm Gemini API Key riêng bên dưới nếu muốn ghi đè.
            </div>
          )}

          {/* Current key status */}
          {user.hasApiKey && (
            <div className="p-3.5 bg-emerald-50 border border-emerald-200 rounded-xl flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-emerald-900 text-sm">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <div>
                  <div className="font-semibold">Đã cấu hình API Key cá nhân</div>
                  <div className="text-xs font-mono text-emerald-700">{user.maskedApiKey}</div>
                </div>
              </div>
              {!confirmRemove ? (
                <button
                  type="button"
                  onClick={() => setConfirmRemove(true)}
                  className="px-2.5 py-1.5 text-xs font-semibold text-red-700 bg-white border border-red-200 hover:bg-red-50 rounded-lg flex items-center gap-1"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Xóa Key</span>
                </button>
              ) : (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={isRemoving}
                    onClick={handleRemove}
                    className="px-2.5 py-1 text-xs font-bold bg-red-600 hover:bg-red-700 text-white rounded"
                  >
                    {isRemoving ? 'Đang xóa...' : 'Xác nhận'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmRemove(false)}
                    className="px-2 py-1 text-xs font-semibold bg-white border border-slate-300 text-slate-700 rounded"
                  >
                    Hủy
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Key input form */}
          <form onSubmit={handleSave} className="space-y-4">
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label htmlFor="gemini-api-key-input" className="text-sm font-semibold text-slate-700">
                  {user.hasApiKey ? 'Cập nhật Gemini API Key mới' : 'Nhập Gemini API Key của bạn'}
                </label>
                <a
                  href="https://aistudio.google.com/apikey"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs font-semibold text-blue-700 hover:underline flex items-center gap-1"
                >
                  <span>Lấy Key miễn phí</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>

              <div className="relative">
                <input
                  id="gemini-api-key-input"
                  type={showKey ? 'text' : 'password'}
                  value={apiKey}
                  onChange={(e) => setApiKey(e.target.value)}
                  required
                  autoComplete="off"
                  spellCheck={false}
                  placeholder="AIzaSy..."
                  className="w-full pl-3.5 pr-10 py-2.5 text-sm font-mono text-slate-800 bg-slate-50 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white"
                />
                <button
                  type="button"
                  onClick={() => setShowKey((prev) => !prev)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  aria-label="Hiện/ẩn API Key"
                >
                  {showKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              <p className="text-xs text-slate-500 mt-1.5">
                API Key được mã hóa bảo mật (AES-256) trên máy chủ và chỉ dùng riêng cho tài khoản của bạn.
              </p>
            </div>

            <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={verifyBeforeSave}
                onChange={(e) => setVerifyBeforeSave(e.target.checked)}
                className="rounded border-slate-300 text-blue-700 focus:ring-blue-600"
              />
              <span>Kiểm tra kết nối Gemini API Key hoạt động trước khi lưu</span>
            </label>

            {error && (
              <div className="text-sm text-red-700 bg-red-50 p-3 rounded-lg border border-red-200">
                {error}
              </div>
            )}

            {successMsg && (
              <div className="text-sm text-emerald-800 bg-emerald-50 p-3 rounded-lg border border-emerald-200 flex items-center justify-between gap-3">
                <span>{successMsg}</span>
                {!isBlockedTeacher && (
                  <button
                    type="button"
                    onClick={onClose}
                    className="px-3 py-1 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold rounded-lg shrink-0"
                  >
                    Tiếp tục
                  </button>
                )}
              </div>
            )}

            <div className="flex items-center justify-between gap-3 pt-2">
              {isBlockedTeacher ? (
                <button
                  type="button"
                  onClick={onLogout}
                  className="px-4 py-2.5 text-sm font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg flex items-center gap-1.5"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Đăng xuất</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2.5 text-sm font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg"
                >
                  Đóng
                </button>
              )}

              <button
                type="submit"
                disabled={isSaving || !apiKey.trim()}
                className="px-5 py-2.5 text-sm font-bold text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-50 rounded-lg shadow-sm transition"
              >
                {isSaving
                  ? verifyBeforeSave
                    ? 'Đang kiểm tra & lưu...'
                    : 'Đang lưu...'
                  : 'Lưu Gemini API Key'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default GeminiKeyModal;
