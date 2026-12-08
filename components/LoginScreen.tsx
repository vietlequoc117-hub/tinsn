import React, { useState } from 'react';
import { ExternalLink, Eye, EyeOff, KeyRound, ShieldAlert } from 'lucide-react';

interface LoginScreenProps {
  onApiKeyVerified: (
    apiKey: string,
    apiMode?: 'standard' | 'vertex',
    apiModel?: string,
    apiVersion?: 'default' | 'v1beta'
  ) => void;
  onContinueBrowseOnly: () => void;
  noticeMessage?: string | null;
}

const LoginScreen: React.FC<LoginScreenProps> = ({
  onApiKeyVerified,
  onContinueBrowseOnly,
  noticeMessage,
}) => {
  const [apiKey, setApiKey] = useState('');
  const [showKey, setShowKey] = useState(false);
  const [verifyBeforeEnter, setVerifyBeforeEnter] = useState(true);
  const [isVerifying, setIsVerifying] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [enableApiUrl, setEnableApiUrl] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setEnableApiUrl(null);

    const cleaned = apiKey.replace(/[\s\u200B-\u200D\uFEFF]/g, '');
    if (cleaned.length < 10 || cleaned.length > 512 || !/^[\x21-\x7E]+$/.test(cleaned)) {
      setError(
        'Gemini API Key không hợp lệ (cần dài tối thiểu 10 ký tự và không chứa ký tự lạ).'
      );
      return;
    }

    if (!verifyBeforeEnter) {
      onApiKeyVerified(cleaned, 'standard', undefined, 'v1beta');
      return;
    }

    setIsVerifying(true);
    try {
      const res = await fetch('/api/gemini/verify', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Gemini-Api-Key': cleaned,
        },
        body: JSON.stringify({}),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.ok) {
        if (!data) {
          setError(`Không thể kết nối máy chủ API (HTTP ${res.status}). Vui lòng thử lại.`);
        } else {
          setError(data.error || 'Gemini API Key không hợp lệ hoặc không thể kết nối.');
          if (typeof data.enableApiUrl === 'string' && data.enableApiUrl.startsWith('https://')) {
            setEnableApiUrl(data.enableApiUrl);
          }
        }
        return;
      }
      onApiKeyVerified(
        cleaned,
        data.mode === 'vertex' ? 'vertex' : 'standard',
        typeof data.model === 'string' ? data.model : undefined,
        data.apiVersion === 'v1beta' ? 'v1beta' : 'default'
      );
    } catch {
      setError('Lỗi kết nối tới máy chủ. Vui lòng kiểm tra mạng và thử lại.');
    } finally {
      setIsVerifying(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col justify-center items-center p-4">
      <div className="max-w-md w-full mx-auto bg-white rounded-2xl shadow-xl border border-slate-200 p-8 space-y-6">
        <div className="text-center space-y-2">
          <div className="w-14 h-14 rounded-2xl bg-blue-700 text-white mx-auto flex items-center justify-center shadow-md">
            <KeyRound className="w-7 h-7" />
          </div>
          <h1 className="text-2xl font-bold text-slate-900">TẠO ĐỀ TIN = SONG NGỮ</h1>
          <p className="text-sm text-slate-600">
            Nhập <strong>Gemini API Key cá nhân</strong> của bạn để tạo đề kiểm tra
          </p>
        </div>

        <div className="p-3.5 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-900 flex gap-2.5 leading-relaxed">
          <ShieldAlert className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
          <div>
            <strong>Quy định sử dụng:</strong> Mỗi người dùng phải nhập <strong>Gemini API Key riêng của mình</strong> mới có thể tạo và dịch đề. Hệ thống hoàn toàn không dùng API Key của Admin và không lưu khóa API của bạn trên máy chủ.
          </div>
        </div>

        {noticeMessage && !error && (
          <div className="text-sm text-blue-800 bg-blue-50 p-3 rounded-lg border border-blue-200">
            {noticeMessage}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label htmlFor="entry-gemini-key" className="text-sm font-semibold text-slate-700">
                Gemini API Key cá nhân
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
                id="entry-gemini-key"
                type={showKey ? 'text' : 'password'}
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                required
                autoComplete="off"
                spellCheck={false}
                placeholder="AIzaSy... hoặc AQ.Ab..."
                className="w-full pl-3.5 pr-10 py-2.5 text-sm font-mono text-slate-800 bg-slate-50 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white transition"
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
              Khóa API chỉ giữ tạm trong bộ nhớ phiên hiện tại và tự xóa khi bạn đóng tab trình duyệt.
            </p>
          </div>

          <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={verifyBeforeEnter}
              onChange={(e) => setVerifyBeforeEnter(e.target.checked)}
              className="rounded border-slate-300 text-blue-700 focus:ring-blue-600"
            />
            <span>Kiểm tra kết nối API Key hoạt động trước khi vào</span>
          </label>

          {error && (
            <div className="text-sm text-red-700 bg-red-50 p-3 rounded-lg border border-red-200 space-y-2.5">
              <div>{error}</div>
              {enableApiUrl && (
                <div className="flex flex-col gap-2 pt-1">
                  <a
                    href={enableApiUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-bold text-white bg-red-600 hover:bg-red-700 rounded-lg transition"
                  >
                    <span>Mở Google Cloud để bật API cho Project này (1 chạm)</span>
                    <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                  </a>
                  <a
                    href="https://aistudio.google.com/apikey"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-blue-700 bg-white border border-blue-200 hover:bg-blue-50 rounded-lg transition"
                  >
                    <span>Hoặc tạo Gemini API Key miễn phí tại Google AI Studio</span>
                    <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                  </a>
                </div>
              )}
            </div>
          )}

          <button
            type="submit"
            disabled={isVerifying || !apiKey.trim()}
            className="w-full py-3 font-bold text-white bg-blue-700 rounded-lg hover:bg-blue-800 disabled:opacity-60 transition shadow-sm"
          >
            {isVerifying
              ? 'Đang kiểm tra Gemini API Key...'
              : verifyBeforeEnter
                ? 'Xác thực Key & Bắt đầu tạo đề'
                : 'Bắt đầu tạo đề'}
          </button>

          <button
            type="button"
            onClick={onContinueBrowseOnly}
            className="w-full py-2.5 text-xs font-semibold text-slate-600 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-lg transition"
          >
            Xem trước ma trận bài học (sẽ yêu cầu nhập API Key khi tạo đề)
          </button>
        </form>
      </div>

      <footer className="mt-6 text-center text-xs text-slate-500 max-w-md">
        Mọi lượt tạo đề và dịch song ngữ đều sử dụng hạn mức trực tiếp từ Gemini API Key cá nhân của người dùng.
      </footer>
    </div>
  );
};

export default LoginScreen;
