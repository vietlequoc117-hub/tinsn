import React, { useCallback, useEffect, useState } from 'react';
import {
  Check,
  Copy,
  KeyRound,
  Lock,
  RefreshCw,
  Shuffle,
  Trash2,
  Unlock,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import type { PublicUserProfile } from '../types/auth';

interface AdminTeacherModalProps {
  token: string;
  onClose: () => void;
  onSessionExpired: () => void;
}

const PASSWORD_CHARSET = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789';

function generateSixCharPassword(): string {
  const bytes = new Uint8Array(6);
  if (typeof window !== 'undefined' && window.crypto?.getRandomValues) {
    window.crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < 6; i++) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }
  let result = '';
  for (let i = 0; i < 6; i++) {
    result += PASSWORD_CHARSET[bytes[i] % PASSWORD_CHARSET.length];
  }
  return result;
}

const AdminTeacherModal: React.FC<AdminTeacherModalProps> = ({
  token,
  onClose,
  onSessionExpired,
}) => {
  const [teachers, setTeachers] = useState<PublicUserProfile[]>([]);
  const [storageMode, setStorageMode] = useState<'redis' | 'file' | 'ephemeral_warning'>('file');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // New teacher form state
  const [newEmail, setNewEmail] = useState('');
  const [newName, setNewName] = useState('');
  const [newPassword, setNewPassword] = useState(() => generateSixCharPassword());
  const [isCreating, setIsCreating] = useState(false);

  // One-time credential banner (shown after creating or resetting a password)
  const [issuedCredential, setIssuedCredential] = useState<{
    email: string;
    password: string;
    label: string;
  } | null>(null);
  const [copiedCredential, setCopiedCredential] = useState(false);

  // Inline password reset state
  const [resettingId, setResettingId] = useState<string | null>(null);
  const [resetPasswordValue, setResetPasswordValue] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);

  // Inline delete confirmation state
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const fetchTeachers = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/admin/teachers', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.status === 401) {
        onSessionExpired();
        return;
      }
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        setError(data?.error || 'Không thể tải danh sách giáo viên.');
        return;
      }
      setTeachers(Array.isArray(data?.teachers) ? data.teachers : []);
      if (
        data?.storageMode === 'redis' ||
        data?.storageMode === 'file' ||
        data?.storageMode === 'ephemeral_warning'
      ) {
        setStorageMode(data.storageMode);
      }
    } catch {
      setError('Lỗi kết nối máy chủ khi tải danh sách giáo viên.');
    } finally {
      setIsLoading(false);
    }
  }, [token, onSessionExpired]);

  useEffect(() => {
    fetchTeachers();
  }, [fetchTeachers]);

  const handleCreateTeacher = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setCopiedCredential(false);

    const trimmedEmail = newEmail.trim().toLowerCase();
    if (!/^[a-z0-9._%+-]+@gmail\.com$/.test(trimmedEmail)) {
      setError('Vui lòng nhập địa chỉ Gmail hợp lệ (kết thúc bằng @gmail.com).');
      return;
    }
    if (newPassword.length !== 6 || /\s/.test(newPassword)) {
      setError('Mật khẩu tài khoản giáo viên bắt buộc có ĐÚNG 6 ký tự (không chứa khoảng trắng).');
      return;
    }

    setIsCreating(true);
    try {
      const res = await fetch('/api/admin/teachers', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          email: trimmedEmail,
          name: newName.trim(),
          password: newPassword,
        }),
      });
      if (res.status === 401) {
        onSessionExpired();
        return;
      }
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.teacher) {
        setError(data?.error || 'Không thể tạo tài khoản giáo viên.');
        return;
      }

      setTeachers((prev) => [data.teacher, ...prev]);
      setIssuedCredential({
        email: data.teacher.email,
        password: newPassword,
        label: 'Đã tạo tài khoản giáo viên mới',
      });
      setNewEmail('');
      setNewName('');
      setNewPassword(generateSixCharPassword());
    } catch {
      setError('Lỗi kết nối máy chủ khi tạo tài khoản.');
    } finally {
      setIsCreating(false);
    }
  };

  const handleToggleActive = async (teacher: PublicUserProfile) => {
    setError(null);
    setBusyId(teacher.id);
    try {
      const res = await fetch(`/api/admin/teachers/${encodeURIComponent(teacher.id)}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ active: !teacher.active }),
      });
      if (res.status === 401) {
        onSessionExpired();
        return;
      }
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.teacher) {
        setError(data?.error || 'Không thể cập nhật trạng thái tài khoản.');
        return;
      }
      setTeachers((prev) => prev.map((t) => (t.id === teacher.id ? data.teacher : t)));
    } catch {
      setError('Lỗi kết nối máy chủ.');
    } finally {
      setBusyId(null);
    }
  };

  const handleResetPasswordSubmit = async (teacher: PublicUserProfile) => {
    setError(null);
    if (resetPasswordValue.length !== 6 || /\s/.test(resetPasswordValue)) {
      setError('Mật khẩu mới bắt buộc có ĐÚNG 6 ký tự (không chứa khoảng trắng).');
      return;
    }
    setBusyId(teacher.id);
    try {
      const res = await fetch(`/api/admin/teachers/${encodeURIComponent(teacher.id)}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ password: resetPasswordValue }),
      });
      if (res.status === 401) {
        onSessionExpired();
        return;
      }
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.teacher) {
        setError(data?.error || 'Không thể đổi mật khẩu.');
        return;
      }
      setIssuedCredential({
        email: teacher.email,
        password: resetPasswordValue,
        label: 'Đã cập nhật mật khẩu 6 ký tự mới',
      });
      setCopiedCredential(false);
      setResettingId(null);
      setResetPasswordValue('');
    } catch {
      setError('Lỗi kết nối máy chủ.');
    } finally {
      setBusyId(null);
    }
  };

  const handleDeleteTeacher = async (teacherId: string) => {
    setError(null);
    setBusyId(teacherId);
    try {
      const res = await fetch(`/api/admin/teachers/${encodeURIComponent(teacherId)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.status === 401) {
        onSessionExpired();
        return;
      }
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        setError(data?.error || 'Không thể xóa tài khoản.');
        return;
      }
      setTeachers((prev) => prev.filter((t) => t.id !== teacherId));
      setConfirmDeleteId(null);
    } catch {
      setError('Lỗi kết nối máy chủ.');
    } finally {
      setBusyId(null);
    }
  };

  const handleCopyCredential = async () => {
    if (!issuedCredential) return;
    const text = `Tài khoản tạo đề song ngữ:\n- Gmail: ${issuedCredential.email}\n- Mật khẩu (6 ký tự): ${issuedCredential.password}\n(Lưu ý: Sau khi đăng nhập, thầy/cô nhập Gemini API Key cá nhân của mình để tạo đề.)`;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedCredential(true);
    } catch {
      setCopiedCredential(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex justify-center items-center p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden border border-slate-200">
        {/* Header */}
        <div className="px-6 py-4 bg-blue-800 text-white flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Users className="w-5 h-5" />
            <div>
              <h2 className="text-lg font-bold">Quản lý Tài khoản Giáo viên (Admin)</h2>
              <p className="text-xs text-blue-100">
                Cấp tài khoản Gmail & mật khẩu đúng 6 ký tự — mỗi giáo viên tự nhập Gemini API Key cá nhân khi tạo đề
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-white/15 transition"
            aria-label="Đóng"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto space-y-6">
          {storageMode === 'ephemeral_warning' && (
            <div className="p-3.5 bg-amber-50 border border-amber-300 text-amber-900 text-xs rounded-xl leading-relaxed">
              <strong>Cảnh báo lưu trữ tạm thời trên Vercel:</strong> Hệ thống đang chạy trên Vercel nhưng chưa gắn cơ sở dữ liệu <strong>Upstash Redis</strong>. Tài khoản giáo viên bạn tạo lúc này có thể bị mất khi Vercel khởi động lại hoặc chuyển máy chủ. Hãy vào <strong>Vercel Dashboard → Storage → Create Database → Upstash Redis (Free)</strong> rồi nhấn <strong>Redeploy</strong> để lưu tài khoản vĩnh viễn.
            </div>
          )}

          {error && (
            <div className="p-3 bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg">
              {error}
            </div>
          )}

          {issuedCredential && (
            <div className="p-4 bg-emerald-50 border border-emerald-300 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-1">
                <p className="text-sm font-bold text-emerald-900">{issuedCredential.label}:</p>
                <div className="text-sm text-emerald-800 flex flex-wrap gap-x-5 gap-y-1">
                  <span>
                    Gmail: <strong className="font-mono">{issuedCredential.email}</strong>
                  </span>
                  <span>
                    Mật khẩu 6 ký tự:{' '}
                    <strong className="font-mono bg-white px-2 py-0.5 rounded border border-emerald-300 text-emerald-950 tracking-wider">
                      {issuedCredential.password}
                    </strong>
                  </span>
                </div>
                <p className="text-xs text-emerald-700">
                  Mật khẩu được mã hóa một chiều trên máy chủ — hãy sao chép gửi cho giáo viên ngay lúc này.
                </p>
              </div>
              <button
                type="button"
                onClick={handleCopyCredential}
                className="px-3.5 py-2 bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 shrink-0 self-start sm:self-center"
              >
                {copiedCredential ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                <span>{copiedCredential ? 'Đã sao chép!' : 'Sao chép thông tin'}</span>
              </button>
            </div>
          )}

          {/* Create Teacher Form */}
          <form
            onSubmit={handleCreateTeacher}
            className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-4"
          >
            <div className="flex items-center gap-2 text-slate-800 font-bold text-sm">
              <UserPlus className="w-4 h-4 text-blue-700" />
              <span>Tạo tài khoản Giáo viên mới</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Gmail giáo viên <span className="text-red-500">*</span>
                </label>
                <input
                  type="email"
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  required
                  placeholder="nguyenvana@gmail.com"
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Họ và tên (tùy chọn)
                </label>
                <input
                  type="text"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="Cô Nguyễn Thị Lan"
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-semibold text-slate-600">
                    Mật khẩu đúng 6 ký tự <span className="text-red-500">*</span>
                  </label>
                  <span
                    className={`text-xs font-mono font-bold ${
                      newPassword.length === 6 && !/\s/.test(newPassword)
                        ? 'text-emerald-600'
                        : 'text-amber-600'
                    }`}
                  >
                    {newPassword.length}/6
                  </span>
                </div>
                <div className="flex gap-1.5">
                  <input
                    type="text"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value.replace(/\s/g, '').slice(0, 6))}
                    required
                    maxLength={6}
                    minLength={6}
                    placeholder="VD: Tin11A"
                    className="w-full px-3 py-2 text-sm font-mono tracking-wider bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                  <button
                    type="button"
                    onClick={() => setNewPassword(generateSixCharPassword())}
                    className="px-2.5 py-2 bg-slate-200 hover:bg-slate-300 text-slate-700 rounded-lg transition shrink-0"
                    title="Tạo ngẫu nhiên mật khẩu 6 ký tự"
                  >
                    <Shuffle className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={isCreating || newPassword.length !== 6}
                className="px-4 py-2 bg-blue-700 hover:bg-blue-800 disabled:opacity-50 text-white rounded-lg text-sm font-semibold flex items-center gap-1.5 transition"
              >
                <UserPlus className="w-4 h-4" />
                <span>{isCreating ? 'Đang tạo...' : 'Tạo tài khoản giáo viên'}</span>
              </button>
            </div>
          </form>

          {/* Teacher List */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-800">
                Danh sách giáo viên ({teachers.length})
              </h3>
              <button
                type="button"
                onClick={fetchTeachers}
                disabled={isLoading}
                className="text-xs font-semibold text-blue-700 hover:text-blue-900 flex items-center gap-1"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
                <span>Làm mới</span>
              </button>
            </div>

            {isLoading ? (
              <div className="py-8 text-center text-sm text-slate-500">Đang tải danh sách...</div>
            ) : teachers.length === 0 ? (
              <div className="py-10 text-center text-sm text-slate-500 bg-slate-50 rounded-xl border border-dashed border-slate-300">
                Chưa có tài khoản giáo viên nào. Hãy tạo tài khoản đầu tiên ở biểu mẫu phía trên.
              </div>
            ) : (
              <div className="border border-slate-200 rounded-xl overflow-hidden divide-y divide-slate-200">
                {teachers.map((teacher) => {
                  const isBusy = busyId === teacher.id;
                  const isResetting = resettingId === teacher.id;
                  const isConfirmingDelete = confirmDeleteId === teacher.id;

                  return (
                    <div key={teacher.id} className="p-4 bg-white hover:bg-slate-50/70 transition space-y-3">
                      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-bold text-slate-900 text-sm">{teacher.name}</span>
                            <span
                              className={`text-xs font-semibold px-2 py-0.5 rounded-md ${
                                teacher.active
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : 'bg-red-100 text-red-800'
                              }`}
                            >
                              {teacher.active ? 'Đang hoạt động' : 'Đã tạm khóa'}
                            </span>
                          </div>
                          <div className="text-xs text-slate-600 font-mono">{teacher.email}</div>
                          <div className="flex items-center gap-1.5 text-xs">
                            <KeyRound className="w-3.5 h-3.5 text-slate-400" />
                            {teacher.hasApiKey ? (
                              <span className="text-emerald-700 font-medium">
                                Đã nhập Gemini API Key cá nhân ({teacher.maskedApiKey})
                              </span>
                            ) : (
                              <span className="text-amber-700 font-medium">
                                Chưa nhập Gemini API Key cá nhân
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center gap-2 flex-wrap">
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => {
                              setConfirmDeleteId(null);
                              if (isResetting) {
                                setResettingId(null);
                                setResetPasswordValue('');
                              } else {
                                setResettingId(teacher.id);
                                setResetPasswordValue(generateSixCharPassword());
                              }
                            }}
                            className="px-2.5 py-1.5 text-xs font-semibold bg-blue-50 hover:bg-blue-100 text-blue-800 border border-blue-200 rounded-lg transition"
                          >
                            Đổi MK 6 ký tự
                          </button>

                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleToggleActive(teacher)}
                            className={`px-2.5 py-1.5 text-xs font-semibold border rounded-lg flex items-center gap-1 transition ${
                              teacher.active
                                ? 'bg-amber-50 hover:bg-amber-100 text-amber-800 border-amber-200'
                                : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border-emerald-200'
                            }`}
                          >
                            {teacher.active ? <Lock className="w-3.5 h-3.5" /> : <Unlock className="w-3.5 h-3.5" />}
                            <span>{teacher.active ? 'Khóa' : 'Mở khóa'}</span>
                          </button>

                          {!isConfirmingDelete ? (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => {
                                setResettingId(null);
                                setConfirmDeleteId(teacher.id);
                              }}
                              className="px-2.5 py-1.5 text-xs font-semibold bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 rounded-lg flex items-center gap-1 transition"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              <span>Xóa</span>
                            </button>
                          ) : (
                            <div className="flex items-center gap-1.5 bg-red-50 border border-red-300 px-2 py-1 rounded-lg">
                              <span className="text-xs text-red-800 font-semibold">Xác nhận?</span>
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => handleDeleteTeacher(teacher.id)}
                                className="px-2 py-0.5 text-xs font-bold bg-red-600 hover:bg-red-700 text-white rounded"
                              >
                                Xóa hẳn
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(null)}
                                className="px-2 py-0.5 text-xs font-semibold bg-white text-slate-700 border border-slate-300 rounded"
                              >
                                Hủy
                              </button>
                            </div>
                          )}
                        </div>
                      </div>

                      {isResetting && (
                        <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center gap-2">
                          <span className="text-xs font-semibold text-slate-600">Mật khẩu mới (đúng 6 ký tự):</span>
                          <input
                            type="text"
                            value={resetPasswordValue}
                            onChange={(e) =>
                              setResetPasswordValue(e.target.value.replace(/\s/g, '').slice(0, 6))
                            }
                            maxLength={6}
                            className="w-28 px-2.5 py-1 text-xs font-mono tracking-wider border border-slate-300 rounded-lg bg-white"
                          />
                          <button
                            type="button"
                            onClick={() => setResetPasswordValue(generateSixCharPassword())}
                            className="p-1.5 bg-slate-200 hover:bg-slate-300 rounded-lg text-slate-700"
                            title="Tạo ngẫu nhiên 6 ký tự"
                          >
                            <Shuffle className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={isBusy || resetPasswordValue.length !== 6}
                            onClick={() => handleResetPasswordSubmit(teacher)}
                            className="px-3 py-1 text-xs font-semibold bg-blue-700 hover:bg-blue-800 disabled:opacity-50 text-white rounded-lg"
                          >
                            Lưu mật khẩu
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setResettingId(null);
                              setResetPasswordValue('');
                            }}
                            className="px-2.5 py-1 text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg"
                          >
                            Hủy
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminTeacherModal;
