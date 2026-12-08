import React, { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  Eye,
  EyeOff,
  KeyRound,
  Trash2,
  X,
} from 'lucide-react';

interface GeminiKeyModalProps {
  currentMaskedKey: string | null;
  onSaveKey: (
    apiKey: string,
    apiMode?: 'standard' | 'vertex',
    apiModel?: string,
    apiVersion?: 'default' | 'v1beta'
  ) => void;
  onClearKey: () => void;
  onClose: () => void;
}

const GeminiKeyModal: React.FC<GeminiKeyModalProps> = ({
  currentMaskedKey,
  onSaveKey,
  onClearKey,
  onClose,
}) => {
  const [apiKey, setApiKey] = useState('');
  const [showKey, setShowKey] = useState(false);
  const [verifyBeforeSave, setVerifyBeforeSave] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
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

    if (!verifyBeforeSave) {
      onSaveKey(cleaned, 'standard', undefined, 'v1beta');
      onClose();
      return;
    }

    setIsSaving(true);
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
          setError(data.error || 'Gemini API Key không hợp lệ. Vui lòng kiểm tra lại.');
          if (typeof data.enableApiUrl === 'string' && data.enableApiUrl.startsWith('https://')) {
            setEnableApiUrl(data.enableApiUrl);
          }
        }
        return;
      }

      onSaveKey(
        cleaned,
        data.mode === 'vertex' ? 'vertex' : 'standard',
        typeof data.model === 'string' ? data.model : undefined,
        data.apiVersion === 'v1beta' ? 'v1beta' : 'default'
      );
      onClose();
    } catch {
      setError('Lỗi kết nối tới máy chủ. Vui lòng thử lại.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-slate-900/65 backdrop-blur-xs z-50 flex justify-center items-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg border border-slate-200 overflow-hidden">
        <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <KeyRound className="w-5 h-5 text-amber-400" />
            <div>
              <h2 className="text-base font-bold">Gemini API Key cá nhân</h2>
              <p className="text-xs text-slate-300">
                Bắt buộc dùng khóa riêng của bạn để tạo & dịch đề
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

        <div className="p-6 space-y-5">
          <div className="p-3.5 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-900 flex gap-2.5 leading-relaxed">
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <div>
              Mọi lượt tạo đề và dịch song ngữ đều gọi trực tiếp bằng <strong>Gemini API Key cá nhân</strong> bạn nhập tại đây (hoàn toàn không dùng API Key của Admin).
            </div>
          </div>

          {currentMaskedKey && (
            <div className="p-3.5 bg-emerald-50 border border-emerald-200 rounded-xl flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-emerald-900 text-sm">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <div>
                  <div className="font-semibold">Đang sử dụng API Key cá nhân</div>
                  <div className="text-xs font-mono text-emerald-700">{currentMaskedKey}</div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  onClearKey();
                  onClose();
                }}
                className="px-2.5 py-1.5 text-xs font-semibold text-red-700 bg-white border border-red-200 hover:bg-red-50 rounded-lg flex items-center gap-1"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Xóa Key</span>
              </button>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label htmlFor="modal-gemini-key" className="text-sm font-semibold text-slate-700">
                  {currentMaskedKey ? 'Đổi sang Gemini API Key khác' : 'Nhập Gemini API Key của bạn'}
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
                  id="modal-gemini-key"
                  type={showKey ? 'text' : 'password'}
                  value={apiKey}
                  onChange={(e) => setApiKey(e.target.value)}
                  required
                  autoComplete="off"
                  spellCheck={false}
                  placeholder="AIzaSy... hoặc AQ.Ab..."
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
                API Key chỉ giữ trong bộ nhớ phiên trình duyệt hiện tại và không lưu trên máy chủ.
              </p>
            </div>

            <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={verifyBeforeSave}
                onChange={(e) => setVerifyBeforeSave(e.target.checked)}
                className="rounded border-slate-300 text-blue-700 focus:ring-blue-600"
              />
              <span>Kiểm tra kết nối API Key hoạt động trước khi áp dụng</span>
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

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2.5 text-sm font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg"
              >
                Đóng
              </button>
              <button
                type="submit"
                disabled={isSaving || !apiKey.trim()}
                className="px-5 py-2.5 text-sm font-bold text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-50 rounded-lg shadow-sm transition"
              >
                {isSaving
                  ? verifyBeforeSave
                    ? 'Đang kiểm tra...'
                    : 'Đang lưu...'
                  : 'Áp dụng Gemini API Key'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default GeminiKeyModal;
