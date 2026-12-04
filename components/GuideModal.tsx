import React, { useState } from 'react';
import { 
  X, BookOpen, Layers, Award, CheckCircle, FileText, Code, Globe, Cpu, Users, ArrowRight, Lightbulb, Search,
  Compass, HelpCircle, CheckSquare, Target, Split, ListOrdered, Share2, ShieldCheck, Database, Wrench
} from 'lucide-react';

interface GuideModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const GuideModal: React.FC<GuideModalProps> = ({ isOpen, onClose }) => {
  const [activeTab, setActiveTab] = useState<
    'curriculum7' | 'formatD1' | 'formatD2' | 'context' | 'competencies' | 'verbs' | 'relationships' | 'process' | 'scienceStandard'
  >('curriculum7');
  const [searchTerm, setSearchTerm] = useState('');

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-3 sm:p-6 overflow-y-auto">
      <div className="relative w-full max-w-6xl bg-white rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[94vh]">
        {/* Header */}
        <div className="bg-gradient-to-r from-blue-900 via-indigo-900 to-blue-800 text-white p-5 sm:p-6 flex items-center justify-between border-b border-indigo-700">
          <div className="flex items-center space-x-3">
            <div className="p-2.5 bg-blue-700/50 rounded-xl border border-blue-400/30">
              <BookOpen className="w-7 h-7 text-yellow-300" />
            </div>
            <div>
              <h2 className="text-xl sm:text-2xl font-bold tracking-tight">
                Cẩm Nang Tập Huấn Xây Dựng Câu Hỏi Thi Môn Tin Học từ 2025
              </h2>
              <p className="text-xs sm:text-sm text-blue-200 mt-0.5">
                Cục Quản lý Chất lượng - Bộ Giáo dục và Đào tạo (Cập nhật chuẩn CT GDPT 2018 & Định dạng Đề thi Mới)
              </p>
            </div>
          </div>
          <button 
            onClick={onClose}
            className="p-2 text-blue-200 hover:text-white hover:bg-white/10 rounded-full transition-colors"
            title="Đóng"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        {/* Tab Navigation Bar */}
        <div className="bg-slate-100 border-b border-slate-200 px-4 pt-2.5 flex flex-wrap gap-1.5 sm:gap-2 text-xs sm:text-sm overflow-x-auto">
          <button
            onClick={() => setActiveTab('curriculum7')}
            className={`px-3 py-2 font-bold rounded-t-lg transition-all flex items-center space-x-1.5 ${
              activeTab === 'curriculum7'
                ? 'bg-white text-blue-800 border-t-2 border-blue-600 shadow-xs'
                : 'text-slate-600 hover:bg-slate-200/70 hover:text-slate-900'
            }`}
          >
            <Compass className="w-4 h-4 text-blue-600" />
            <span>1. 7 Chủ đề CT 2018 (Tr.3)</span>
          </button>

          <button
            onClick={() => setActiveTab('formatD1')}
            className={`px-3 py-2 font-bold rounded-t-lg transition-all flex items-center space-x-1.5 ${
              activeTab === 'formatD1'
                ? 'bg-white text-blue-800 border-t-2 border-blue-600 shadow-xs'
                : 'text-slate-600 hover:bg-slate-200/70 hover:text-slate-900'
            }`}
          >
            <HelpCircle className="w-4 h-4 text-emerald-600" />
            <span>2. Kỹ thuật Câu D1 - MCQ (Tr.6-7)</span>
          </button>

          <button
            onClick={() => setActiveTab('formatD2')}
            className={`px-3 py-2 font-bold rounded-t-lg transition-all flex items-center space-x-1.5 ${
              activeTab === 'formatD2'
                ? 'bg-white text-blue-800 border-t-2 border-blue-600 shadow-xs'
                : 'text-slate-600 hover:bg-slate-200/70 hover:text-slate-900'
            }`}
          >
            <CheckSquare className="w-4 h-4 text-orange-600" />
            <span>3. Kỹ thuật Câu D2 - Đúng/Sai (Tr.8)</span>
          </button>

          <button
            onClick={() => setActiveTab('context')}
            className={`px-3 py-2 font-bold rounded-t-lg transition-all flex items-center space-x-1.5 ${
              activeTab === 'context'
                ? 'bg-white text-blue-800 border-t-2 border-blue-600 shadow-xs'
                : 'text-slate-600 hover:bg-slate-200/70 hover:text-slate-900'
            }`}
          >
            <Lightbulb className="w-4 h-4 text-amber-500" />
            <span>4. Bối cảnh có ý nghĩa (Tr.10-13)</span>
          </button>

          <button
            onClick={() => setActiveTab('competencies')}
            className={`px-3 py-2 font-bold rounded-t-lg transition-all flex items-center space-x-1.5 ${
              activeTab === 'competencies'
                ? 'bg-white text-blue-800 border-t-2 border-blue-600 shadow-xs'
                : 'text-slate-600 hover:bg-slate-200/70 hover:text-slate-900'
            }`}
          >
            <Award className="w-4 h-4 text-purple-600" />
            <span>5. Năng lực & Chỉ báo (Tr.15-24)</span>
          </button>

          <button
            onClick={() => setActiveTab('verbs')}
            className={`px-3 py-2 font-bold rounded-t-lg transition-all flex items-center space-x-1.5 ${
              activeTab === 'verbs'
                ? 'bg-white text-blue-800 border-t-2 border-blue-600 shadow-xs'
                : 'text-slate-600 hover:bg-slate-200/70 hover:text-slate-900'
            }`}
          >
            <CheckCircle className="w-4 h-4 text-indigo-600" />
            <span>6. Động từ nhận thức (Tr.25-29)</span>
          </button>

          <button
            onClick={() => setActiveTab('relationships')}
            className={`px-3 py-2 font-bold rounded-t-lg transition-all flex items-center space-x-1.5 ${
              activeTab === 'relationships'
                ? 'bg-white text-blue-800 border-t-2 border-blue-600 shadow-xs'
                : 'text-slate-600 hover:bg-slate-200/70 hover:text-slate-900'
            }`}
          >
            <Layers className="w-4 h-4 text-teal-600" />
            <span>7. Năng lực - Mạch KT (Tr.32-33)</span>
          </button>

          <button
            onClick={() => setActiveTab('process')}
            className={`px-3 py-2 font-bold rounded-t-lg transition-all flex items-center space-x-1.5 ${
              activeTab === 'process'
                ? 'bg-white text-blue-800 border-t-2 border-blue-600 shadow-xs'
                : 'text-slate-600 hover:bg-slate-200/70 hover:text-slate-900'
            }`}
          >
            <FileText className="w-4 h-4 text-rose-600" />
            <span>8. Tiến trình ra đề (Tr.56-64)</span>
          </button>

          <button
            onClick={() => setActiveTab('scienceStandard')}
            className={`px-3 py-2 font-bold rounded-t-lg transition-all flex items-center space-x-1.5 ${
              activeTab === 'scienceStandard'
                ? 'bg-white text-emerald-800 border-t-2 border-emerald-600 shadow-xs'
                : 'text-slate-600 hover:bg-slate-200/70 hover:text-slate-900'
            }`}
          >
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            <span>9. Quy chuẩn KHTN (Toán-Lí-Hoá-Sinh)</span>
          </button>
        </div>

        {/* Content Body */}
        <div className="p-5 sm:p-8 overflow-y-auto space-y-6 text-slate-800 leading-relaxed flex-1 bg-slate-50/50">
          
          {/* TAB 1: 7 CHỦ ĐỀ CHƯƠNG TRÌNH TIN HỌC 2018 (TRANG 3) */}
          {activeTab === 'curriculum7' && (
            <div className="space-y-6">
              <div className="bg-gradient-to-r from-blue-50 to-indigo-50 border-l-4 border-blue-600 p-4 rounded-r-xl">
                <h3 className="text-lg font-bold text-blue-900 flex items-center gap-2">
                  <Compass className="w-5 h-5 text-blue-700" />
                  Sơ Đồ Phân Bố 7 Chủ Đề Chương Trình Tin Học 2018 Cấp THPT (Trang 3)
                </h3>
                <p className="mt-2 text-sm text-blue-950">
                  Cấu trúc nội dung 7 chủ đề (A đến G) xuyên suốt 3 khối lớp 10, 11, 12, phân nhánh theo 2 định hướng nghề nghiệp <strong>Khoa học máy tính (CS)</strong> và <strong>Tin học ứng dụng (ICT)</strong> cùng các <strong>Chuyên đề học tập</strong>.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Chủ đề A */}
                <div className="border border-blue-200 rounded-xl p-4 bg-white shadow-xs">
                  <div className="flex items-center justify-between border-b pb-2 mb-3">
                    <span className="font-bold text-blue-800 text-sm flex items-center gap-1.5">
                      <Cpu className="w-4 h-4 text-blue-600" />
                      1. Chủ đề A: Máy tính và xã hội tri thức
                    </span>
                  </div>
                  <ul className="text-xs sm:text-sm space-y-2 text-slate-700">
                    <li className="bg-slate-50 p-2 rounded border border-slate-100">
                      <strong className="text-blue-900">Lớp 10:</strong> Tin học và xử lí thông tin (4 bài) | <span className="text-indigo-600 font-semibold">CS:</span> Biểu diễn thông tin trên máy tính (4 bài).
                    </li>
                    <li className="bg-slate-50 p-2 rounded border border-slate-100">
                      <strong className="text-blue-900">Lớp 11:</strong> Thế giới thiết bị số - Hệ điều hành và phần mềm ứng dụng (5 bài).
                    </li>
                    <li className="bg-slate-50 p-2 rounded border border-slate-100">
                      <strong className="text-blue-900">Lớp 12:</strong> Giới thiệu Trí tuệ nhân tạo (AI) | <span className="text-emerald-600 font-semibold">ICT:</span> Thực hành kết nối thiết bị số.
                    </li>
                  </ul>
                </div>

                {/* Chủ đề B */}
                <div className="border border-indigo-200 rounded-xl p-4 bg-white shadow-xs">
                  <div className="flex items-center justify-between border-b pb-2 mb-3">
                    <span className="font-bold text-indigo-800 text-sm flex items-center gap-1.5">
                      <Globe className="w-4 h-4 text-indigo-600" />
                      2. Chủ đề B: Mạng máy tính và Internet
                    </span>
                  </div>
                  <ul className="text-xs sm:text-sm space-y-2 text-slate-700">
                    <li className="bg-slate-50 p-2 rounded border border-slate-100">
                      <strong className="text-indigo-900">Lớp 10:</strong> Internet hôm nay và ngày mai (3 bài).
                    </li>
                    <li className="bg-slate-50 p-2 rounded border border-slate-100">
                      <strong className="text-indigo-900">Lớp 12:</strong> Kết nối mạng | <span className="text-indigo-600 font-semibold">CS:</span> Phác thảo, thiết kế mạng máy tính.
                    </li>
                  </ul>
                </div>

                {/* Chủ đề C */}
                <div className="border border-cyan-200 rounded-xl p-4 bg-white shadow-xs">
                  <div className="flex items-center justify-between border-b pb-2 mb-3">
                    <span className="font-bold text-cyan-800 text-sm flex items-center gap-1.5">
                      <Search className="w-4 h-4 text-cyan-600" />
                      3. Chủ đề C: Tổ chức lưu trữ, tìm kiếm và trao đổi thông tin
                    </span>
                  </div>
                  <ul className="text-xs sm:text-sm space-y-2 text-slate-700">
                    <li className="bg-slate-50 p-2 rounded border border-slate-100">
                      <strong className="text-cyan-900">Lớp 11:</strong> Tìm kiếm và trao đổi thông tin trên mạng (4 bài).
                    </li>
                  </ul>
                </div>

                {/* Chủ đề D */}
                <div className="border border-orange-200 rounded-xl p-4 bg-white shadow-xs">
                  <div className="flex items-center justify-between border-b pb-2 mb-3">
                    <span className="font-bold text-orange-800 text-sm flex items-center gap-1.5">
                      <ShieldCheck className="w-4 h-4 text-orange-600" />
                      4. Chủ đề D: Đạo đức, pháp luật & văn hóa môi trường số
                    </span>
                  </div>
                  <ul className="text-xs sm:text-sm space-y-2 text-slate-700">
                    <li className="bg-slate-50 p-2 rounded border border-slate-100">
                      <strong className="text-orange-900">Lớp 10:</strong> Nghĩa vụ tuân thủ pháp lí trong môi trường số (1 bài).
                    </li>
                    <li className="bg-slate-50 p-2 rounded border border-slate-100">
                      <strong className="text-orange-900">Lớp 11:</strong> Ứng xử văn hóa và an toàn trên mạng (1 bài).
                    </li>
                    <li className="bg-slate-50 p-2 rounded border border-slate-100">
                      <strong className="text-orange-900">Lớp 12:</strong> Giữ gìn tính nhân văn trong thế giới ảo (1 bài).
                    </li>
                  </ul>
                </div>

                {/* Chủ đề F - Trọng tâm */}
                <div className="border border-purple-300 rounded-xl p-4 bg-purple-50/40 shadow-xs md:col-span-2">
                  <div className="flex items-center justify-between border-b border-purple-200 pb-2 mb-3">
                    <span className="font-bold text-purple-900 text-sm flex items-center gap-1.5">
                      <Code className="w-4 h-4 text-purple-700" />
                      5. Chủ đề F: Giải quyết vấn đề với sự trợ giúp của máy tính (Trọng tâm NLc)
                    </span>
                    <span className="text-xs font-semibold bg-purple-200 text-purple-800 px-2.5 py-0.5 rounded-full">Thời lượng lớn nhất</span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs sm:text-sm">
                    <div className="bg-white p-3 rounded-lg border border-purple-100">
                      <p className="font-bold text-purple-900">Lớp 10:</p>
                      <p className="text-slate-700 mt-1">Lập trình cơ bản (18 bài - Python/C++).</p>
                    </div>
                    <div className="bg-white p-3 rounded-lg border border-purple-100">
                      <p className="font-bold text-purple-900">Lớp 11:</p>
                      <p className="text-slate-700 mt-1">Giới thiệu các hệ CSDL (8 bài) | <span className="font-semibold text-indigo-700">CS:</span> Kĩ thuật lập trình | <span className="font-semibold text-emerald-700">ICT:</span> Thực hành tạo và khai thác CSDL (8 bài).</p>
                    </div>
                    <div className="bg-white p-3 rounded-lg border border-purple-100">
                      <p className="font-bold text-purple-900">Lớp 12:</p>
                      <p className="text-slate-700 mt-1">Tạo trang web | <span className="font-semibold text-indigo-700">CS:</span> Giới thiệu Học máy & Khoa học dữ liệu, Mô phỏng giải quyết vấn đề.</p>
                      <p className="text-slate-600 text-xs mt-1 italic font-medium">Chuyên đề: Cấu trúc dữ liệu tuyến tính, Cây nhị phân, Kĩ thuật duyệt, Đồ thị.</p>
                    </div>
                  </div>
                </div>

                {/* Chủ đề E */}
                <div className="border border-emerald-200 rounded-xl p-4 bg-white shadow-xs">
                  <div className="flex items-center justify-between border-b pb-2 mb-3">
                    <span className="font-bold text-emerald-800 text-sm flex items-center gap-1.5">
                      <Wrench className="w-4 h-4 text-emerald-600" />
                      6. Chủ đề E: Ứng dụng tin học (Định hướng ICT)
                    </span>
                  </div>
                  <ul className="text-xs sm:text-sm space-y-2 text-slate-700">
                    <li className="bg-slate-50 p-2 rounded border border-slate-100">
                      <strong className="text-emerald-900">Lớp 10 (ICT):</strong> Phần mềm thiết kế đồ họa (4 bài).
                    </li>
                    <li className="bg-slate-50 p-2 rounded border border-slate-100">
                      <strong className="text-emerald-900">Lớp 11 (ICT):</strong> Phần mềm chỉnh sửa ảnh và làm video.
                    </li>
                    <li className="bg-slate-50 p-2 rounded border border-slate-100">
                      <strong className="text-emerald-900">Lớp 12 (ICT):</strong> Thực hành sử dụng phần mềm tạo trang web.
                    </li>
                  </ul>
                </div>

                {/* Chủ đề G */}
                <div className="border border-amber-200 rounded-xl p-4 bg-white shadow-xs">
                  <div className="flex items-center justify-between border-b pb-2 mb-3">
                    <span className="font-bold text-amber-800 text-sm flex items-center gap-1.5">
                      <Users className="w-4 h-4 text-amber-600" />
                      7. Chủ đề G: Hướng nghiệp với tin học
                    </span>
                  </div>
                  <ul className="text-xs sm:text-sm space-y-2 text-slate-700">
                    <li className="bg-slate-50 p-2 rounded border border-slate-100">
                      <strong className="text-amber-900">Lớp 10:</strong> Giới thiệu nhóm nghề thiết kế và lập trình (2 bài).
                    </li>
                    <li className="bg-slate-50 p-2 rounded border border-slate-100">
                      <strong className="text-amber-900">Lớp 11:</strong> Giới thiệu nghề quản trị CSDL (1 bài).
                    </li>
                    <li className="bg-slate-50 p-2 rounded border border-slate-100">
                      <strong className="text-amber-900">Lớp 12:</strong> Nhóm nghề dịch vụ & quản trị, một số nghề ứng dụng tin học.
                    </li>
                  </ul>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: CÁCH THỨC TẠO CÂU HỎI D1 (MCQ) - TRANG 6 & 7 */}
          {activeTab === 'formatD1' && (
            <div className="space-y-6">
              <div className="bg-emerald-50 border-l-4 border-emerald-500 p-4 rounded-r-xl">
                <h3 className="text-lg font-bold text-emerald-900 flex items-center gap-2">
                  <HelpCircle className="w-5 h-5 text-emerald-700" />
                  Kỹ Thuật Xây Dựng Câu Hỏi D1 (Trắc Nghiệm 4 Lựa Chọn - Trang 6-7)
                </h3>
                <p className="mt-2 text-sm text-emerald-950">
                  Câu hỏi Dạng I (MCQ) gồm 1 câu dẫn tường minh và 4 phương án A, B, C, D (1 đúng, 3 nhiễu). Phải đảm bảo quy chuẩn nghiêm ngặt về <strong>tính đồng nhất ngữ pháp</strong>, <strong>độ dài số từ tương đồng</strong>, và <strong>từ liên kết dẫn dắt</strong>.
                </p>
              </div>

              {/* Phân tích quy tắc vàng */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs">
                  <div className="w-8 h-8 rounded-lg bg-emerald-100 text-emerald-700 font-bold flex items-center justify-center text-sm mb-2">1</div>
                  <h4 className="font-bold text-slate-900 text-sm">Độ Dài Tương Đồng</h4>
                  <p className="text-xs text-slate-600 mt-1">
                    Số từ của 4 đáp án A, B, C, D phải xấp xỉ nhau (chênh lệch không quá 2-3 từ). Tránh trường hợp đáp án đúng quá dài và chi tiết so với các phương án nhiễu.
                  </p>
                </div>

                <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs">
                  <div className="w-8 h-8 rounded-lg bg-emerald-100 text-emerald-700 font-bold flex items-center justify-center text-sm mb-2">2</div>
                  <h4 className="font-bold text-slate-900 text-sm">Song Hành Ngữ Pháp</h4>
                  <p className="text-xs text-slate-600 mt-1">
                    Tất cả các phương án phải bắt đầu cùng loại từ (cùng là động từ hành vi: <em>Xây dựng...</em>, <em>Tư vấn...</em>, <em>Thiết lập...</em>, <em>Nghiên cứu...</em> hoặc cùng là danh từ).
                  </p>
                </div>

                <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs">
                  <div className="w-8 h-8 rounded-lg bg-emerald-100 text-emerald-700 font-bold flex items-center justify-center text-sm mb-2">3</div>
                  <h4 className="font-bold text-slate-900 text-sm">Cấu Trúc Câu Dẫn Chuẩn</h4>
                  <p className="text-xs text-slate-600 mt-1">
                    Phần dẫn gồm đầy đủ Chủ ngữ + Vị ngữ. Dùng cụm từ neo như <em>"trong hệ thống nào sau đây?"</em>, <em>"công việc chính nào sau đây?"</em> để liên kết trực tiếp tới các đáp án.
                  </p>
                </div>
              </div>

              {/* Phân tích Ví dụ 1 - Trang 6 */}
              <div className="border border-emerald-200 rounded-xl overflow-hidden bg-white shadow-xs">
                <div className="bg-emerald-700 text-white p-3 font-bold text-sm flex justify-between items-center">
                  <span>Phân tích Mẫu 1 (Mức Biết - Trí tuệ nhân tạo - Trang 6)</span>
                  <span className="text-xs bg-emerald-600 px-2 py-0.5 rounded-full font-normal">Đề thi 2025/2026</span>
                </div>
                <div className="p-4 grid grid-cols-1 md:grid-cols-2 gap-4 text-xs sm:text-sm">
                  <div className="bg-slate-50 p-3.5 rounded-lg border border-slate-200">
                    <p className="font-bold text-slate-900 mb-2">Đề bài:</p>
                    <p className="italic text-slate-800">
                      <strong>Câu 1.</strong> Khả năng hiểu ngôn ngữ của Trí tuệ nhân tạo không thể hiện trong hệ thống nào sau đây?
                    </p>
                    <ul className="mt-2 space-y-1 pl-2 text-slate-700">
                      <li>• A. Trợ lý ảo trên xe ô tô (7 từ)</li>
                      <li>• B. Tổng đài tự động hỏi đáp (6 từ)</li>
                      <li>• C. Trợ giúp soạn thảo văn bản (6 từ)</li>
                      <li>• <strong><u>D.</u></strong> Nhận diện khuôn mặt (4 từ - Đáp án đúng)</li>
                    </ul>
                  </div>
                  <div className="bg-emerald-50/60 p-3.5 rounded-lg border border-emerald-100 space-y-1.5 text-slate-700">
                    <p className="font-bold text-emerald-900">Phân tích sư phạm:</p>
                    <p>• <strong>Yêu cầu cần đạt:</strong> Nêu được ví dụ minh họa ứng dụng điển hình của AI.</p>
                    <p>• <strong>Mức độ nhận thức:</strong> Biết.</p>
                    <p>• <strong>Số từ:</strong> A: 7 từ | B: 6 từ | C: 6 từ | D: 4 từ $\rightarrow$ Số từ đáp án tương đồng.</p>
                    <p>• <strong>Chủ ngữ:</strong> <em>Khả năng hiểu ngôn ngữ của Trí tuệ nhân tạo</em>.</p>
                    <p>• <strong>Vị ngữ & Từ liên kết:</strong> <em>không thể hiện trong hệ thống nào <u>sau đây</u></em> (từ "sau đây" mô tả hệ thống, tạo cầu nối mạch lạc tới các lựa chọn).</p>
                  </div>
                </div>
              </div>

              {/* Phân tích Ví dụ 2 - Trang 7 */}
              <div className="border border-emerald-200 rounded-xl overflow-hidden bg-white shadow-xs">
                <div className="bg-emerald-800 text-white p-3 font-bold text-sm flex justify-between items-center">
                  <span>Phân tích Mẫu 2 (Mức Hiểu - Hướng nghiệp Quản trị mạng - Trang 7)</span>
                  <span className="text-xs bg-emerald-700 px-2 py-0.5 rounded-full font-normal">Đề thi 2025/2026</span>
                </div>
                <div className="p-4 grid grid-cols-1 md:grid-cols-2 gap-4 text-xs sm:text-sm">
                  <div className="bg-slate-50 p-3.5 rounded-lg border border-slate-200">
                    <p className="font-bold text-slate-900 mb-2">Đề bài:</p>
                    <p className="italic text-slate-800">
                      <strong>Câu 1.</strong> Người quản trị mạng thực hiện công việc chính nào sau đây?
                    </p>
                    <ul className="mt-2 space-y-1 pl-2 text-slate-700">
                      <li>• A. Xây dựng ứng dụng trên mạng. (6 từ)</li>
                      <li>• B. Tư vấn nâng cấp các thiết bị phần cứng. (9 từ)</li>
                      <li>• <strong><u>C.</u></strong> Thiết lập và cấu hình hệ thống mạng. (8 từ - Đáp án đúng)</li>
                      <li>• D. Nghiên cứu và phát triển các phần mềm. (8 từ)</li>
                    </ul>
                  </div>
                  <div className="bg-emerald-50/60 p-3.5 rounded-lg border border-emerald-100 space-y-1.5 text-slate-700">
                    <p className="font-bold text-emerald-900">Phân tích sư phạm:</p>
                    <p>• <strong>Yêu cầu cần đạt:</strong> Trình bày được thông tin hướng nghiệp nhóm nghề Dịch vụ & Quản trị.</p>
                    <p>• <strong>Mức độ nhận thức:</strong> Hiểu.</p>
                    <p>• <strong>Cấu trúc song hành:</strong> Tất cả phương án bắt đầu bằng động từ hành động + đối tượng (<em>Xây dựng cái gì? / Tư vấn cái gì? / Thiết lập cái gì? / Nghiên cứu cái gì?</em>).</p>
                    <p>• <strong>Độ dài số từ:</strong> 6, 9, 8, 8 từ $\rightarrow$ Cực kỳ cân đối, không có dấu hiệu "lộ" đáp án.</p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: CÁCH THỨC TẠO CÂU HỎI D2 TỪ NGỮ CẢNH (ĐÚNG/SAI) - TRANG 8 */}
          {activeTab === 'formatD2' && (
            <div className="space-y-6">
              <div className="bg-orange-50 border-l-4 border-orange-500 p-4 rounded-r-xl">
                <h3 className="text-lg font-bold text-orange-900 flex items-center gap-2">
                  <CheckSquare className="w-5 h-5 text-orange-700" />
                  Kỹ Thuật Tạo Câu Hỏi D2 Từ Ngữ Cảnh (Trắc Nghiệm Đúng/Sai - Trang 8)
                </h3>
                <p className="mt-2 text-sm text-orange-950">
                  Câu hỏi Dạng II gồm 1 <strong>Đoạn văn Ngữ cảnh thực tế</strong> (3-5 câu mô tả tình huống kỹ thuật/đời sống) và <strong>4 Lệnh hỏi độc lập a, b, c, d</strong>. Kỹ thuật cốt lõi là sử dụng <strong>"Từ liên kết" (Anchor words)</strong> gắn chặt lệnh hỏi với bối cảnh và nâng dần cấp độ tư duy từ Nhận biết $\rightarrow$ Thông hiểu $\rightarrow$ Vận dụng giải quyết vấn đề.
                </p>
              </div>

              {/* Sơ đồ cấu trúc Ngữ cảnh -> Lệnh hỏi */}
              <div className="border border-orange-200 rounded-xl overflow-hidden bg-white shadow-xs">
                <div className="bg-orange-700 text-white p-3 font-bold text-sm">
                  Mô Hình Phân Rã Ngữ Cảnh & Kỹ Thuật Neo Từ Liên Kết (Trang 8)
                </div>
                <div className="p-5 space-y-4 text-xs sm:text-sm">
                  {/* Ngữ cảnh */}
                  <div className="bg-amber-50 p-4 rounded-xl border border-amber-200">
                    <p className="font-bold text-amber-900 uppercase text-xs tracking-wider mb-2 flex items-center gap-1.5">
                      <FileText className="w-4 h-4 text-amber-700" />
                      Ngữ cảnh thực tiễn (Đoạn dẫn tình huống)
                    </p>
                    <div className="text-slate-800 space-y-1 bg-white p-3 rounded-lg border border-amber-100 font-serif text-sm">
                      <p><strong>1.</strong> Tòa nhà của công ty có một số phòng làm việc.</p>
                      <p><strong>2.</strong> Mỗi phòng có không quá 10 máy tính, được kết nối với nhau thông qua Switch tạo thành mạng LAN.</p>
                      <p><strong>3.</strong> Công ty cần kết nối các mạng LAN với nhau để tạo thành mạng cục bộ duy nhất.</p>
                      <p><strong>4.</strong> Sau khi thảo luận, một số nhân viên của công ty đưa ra nhận định sau:</p>
                    </div>
                  </div>

                  {/* 4 Lệnh hỏi liên kết */}
                  <div className="space-y-3">
                    <p className="font-bold text-slate-900 text-sm">Kỹ thuật triển khai 4 Ý Lệnh hỏi:</p>
                    
                    {/* Ý 1 */}
                    <div className="border border-slate-200 rounded-lg p-3 bg-slate-50 flex flex-col md:flex-row gap-3 items-start">
                      <div className="w-24 shrink-0 font-bold text-blue-700">Ý a (Biết):</div>
                      <div className="flex-1">
                        <p className="font-medium text-slate-800">"Mạng cục bộ của công ty là mạng WAN." (Sai)</p>
                        <p className="text-xs text-slate-500 mt-1">
                          <span className="font-bold text-amber-800">Từ liên kết với ngữ cảnh:</span> <em>mạng cục bộ</em>, <em>công ty</em> $\rightarrow$ Kiểm tra khái niệm phân loại mạng.
                        </p>
                      </div>
                    </div>

                    {/* Ý 2 */}
                    <div className="border border-slate-200 rounded-lg p-3 bg-slate-50 flex flex-col md:flex-row gap-3 items-start">
                      <div className="w-24 shrink-0 font-bold text-emerald-700">Ý b (Hiểu):</div>
                      <div className="flex-1">
                        <p className="font-medium text-slate-800">"Có thể sử dụng Switch 16 cổng để kết nối các máy tính trong phòng làm việc." (Đúng)</p>
                        <p className="text-xs text-slate-500 mt-1">
                          <span className="font-bold text-amber-800">Từ liên kết với ngữ cảnh:</span> <em>Switch</em>, <em>phòng làm việc</em>, <em>các máy tính (&le; 10 máy)</em> $\rightarrow$ Kiểm tra thông số thiết bị.
                        </p>
                      </div>
                    </div>

                    {/* Ý 3 */}
                    <div className="border border-slate-200 rounded-lg p-3 bg-slate-50 flex flex-col md:flex-row gap-3 items-start">
                      <div className="w-24 shrink-0 font-bold text-indigo-700">Ý c (Vận dụng):</div>
                      <div className="flex-1">
                        <p className="font-medium text-slate-800">"Để máy tính trong các phòng làm việc truy cập được Internet thì chỉ cần lắp đặt thêm một modem mà không cần phải đăng ký với nhà cung cấp dịch vụ Internet." (Sai)</p>
                        <p className="text-xs text-slate-500 mt-1">
                          <span className="font-bold text-amber-800">Từ liên kết:</span> <em>máy tính</em>, <em>phòng làm việc</em>. | <span className="font-bold text-indigo-800">Tình huống:</span> <em>truy cập Internet</em>. | <span className="font-bold text-rose-800">Giải quyết vấn đề:</span> Lắp modem nhưng thiếu đăng ký ISP.
                        </p>
                      </div>
                    </div>

                    {/* Ý 4 */}
                    <div className="border border-slate-200 rounded-lg p-3 bg-slate-50 flex flex-col md:flex-row gap-3 items-start">
                      <div className="w-24 shrink-0 font-bold text-purple-700">Ý d (Vận dụng):</div>
                      <div className="flex-1">
                        <p className="font-medium text-slate-800">"Để các nhân viên có thể sử dụng điện thoại thông minh kết nối được mạng cục bộ của công ty qua Wi-fi, có thể lắp đặt cho mỗi phòng một Access Point và kết nối thiết bị này với Switch ở phòng đó." (Đúng)</p>
                        <p className="text-xs text-slate-500 mt-1">
                          <span className="font-bold text-amber-800">Từ liên kết:</span> <em>nhân viên</em>, <em>mạng cục bộ</em>. | <span className="font-bold text-indigo-800">Tình huống:</span> <em>kết nối điện thoại Wi-Fi</em>. | <span className="font-bold text-emerald-800">Giải quyết vấn đề:</span> Lắp Access Point kết nối Switch từng phòng.
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: BỐI CẢNH CÓ Ý NGHĨA (TRANG 10-13) */}
          {activeTab === 'context' && (
            <div className="space-y-6">
              <div className="bg-gradient-to-r from-amber-50 to-orange-50 border-l-4 border-amber-500 p-4 rounded-r-xl">
                <h3 className="text-lg font-bold text-amber-900 flex items-center gap-2">
                  <Lightbulb className="w-5 h-5 text-amber-600" />
                  Bối Cảnh Có Ý Nghĩa (Trang 10 - 13)
                </h3>
                <p className="mt-2 text-sm text-amber-950">
                  <strong>Khái niệm (Leen Pil, 2011 & CT GDPT 2018):</strong> Đánh giá năng lực là đánh giá kiến thức, kĩ năng và thái độ trong 
                  <span className="text-amber-800 font-bold"> những bối cảnh có ý nghĩa</span>. Hoàn cảnh (ngữ liệu + lệnh hỏi) có giá trị thực tiễn đối với đời sống VÀ/HOẶC khoa học.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs">
                  <h4 className="font-bold text-red-700 text-sm uppercase tracking-wide">
                    ❌ Hạn chế câu hỏi giả định rời rạc
                  </h4>
                  <p className="text-xs sm:text-sm text-slate-600 mt-2">
                    Không tạo câu hỏi dựa trên việc chấp nhận nhiều giả sử, giả định thuần túy lý thuyết xa rời thực tiễn cuộc sống.
                  </p>
                </div>

                <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs">
                  <h4 className="font-bold text-emerald-700 text-sm uppercase tracking-wide">
                    ✅ Thúc đẩy ngữ liệu thực tế & thực nghiệm
                  </h4>
                  <p className="text-xs sm:text-sm text-slate-600 mt-2">
                    Tăng cường ngữ liệu trích xuất từ dữ liệu khoa học, hệ thống mạng doanh nghiệp, sàn TMĐT, thiết kế website thực tiễn.
                  </p>
                </div>
              </div>

              <div className="space-y-3 pt-2">
                <h4 className="font-bold text-base text-slate-900 border-b pb-2 flex items-center gap-2">
                  <Code className="w-5 h-5 text-blue-600" />
                  Ví Dụ Minh Họa Bối Cảnh Trong Các Định Hướng
                </h4>

                <div className="border border-blue-100 bg-blue-50/50 rounded-xl p-4">
                  <span className="bg-blue-600 text-white text-xs font-bold px-2.5 py-0.5 rounded-full">ICT</span>
                  <h5 className="font-bold text-blue-900 text-sm mt-1">Website Du lịch Địa phương</h5>
                  <p className="text-xs sm:text-sm text-slate-700 italic bg-white p-3 rounded-lg border border-blue-100 mt-2">
                    "Một bạn sử dụng phần mềm tạo website du lịch địa phương gồm 3 trang: Trang chủ, Danh lam thắng cảnh, Liên hệ với logo, biểu ngữ và thanh điều hướng..."
                  </p>
                </div>

                <div className="border border-indigo-100 bg-indigo-50/50 rounded-xl p-4">
                  <span className="bg-indigo-600 text-white text-xs font-bold px-2.5 py-0.5 rounded-full">CS</span>
                  <h5 className="font-bold text-indigo-900 text-sm mt-1">Khoa học Dữ liệu (Data Science)</h5>
                  <p className="text-xs sm:text-sm text-slate-700 italic bg-white p-3 rounded-lg border border-indigo-100 mt-2">
                    "CLB Tin học 12 thảo luận về Khoa học dữ liệu, khai phá dữ liệu, năng lực tính toán của máy tính và thống kê xử lý số liệu..."
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* TAB 5: NĂNG LỰC & CHỈ BÁO (TRANG 15-24) */}
          {activeTab === 'competencies' && (
            <div className="space-y-6">
              <div className="bg-purple-50 border-l-4 border-purple-500 p-4 rounded-r-xl">
                <h3 className="text-lg font-bold text-purple-900 flex items-center gap-2">
                  <Award className="w-5 h-5 text-purple-600" />
                  5 Thành Phần Năng Lực & Trọng Tâm Đánh Giá THPT (Trang 15 - 24)
                </h3>
                <p className="mt-2 text-sm text-purple-950">
                  Trọng tâm thi TN THPT: <strong>NLa</strong> (Sử dụng & quản lý phương tiện CNTT), <strong>NLb</strong> (Ứng xử trong môi trường số), và <strong>NLc</strong> (Giải quyết vấn đề với máy tính).
                </p>
              </div>

              {/* NLa */}
              <div className="border border-blue-200 rounded-xl overflow-hidden bg-white shadow-xs">
                <div className="bg-blue-800 text-white p-3 font-bold text-sm flex justify-between items-center">
                  <span>NLa: Sử dụng và quản lí các phương tiện CNTT & TT</span>
                  <span className="text-xs bg-blue-600 px-2.5 py-0.5 rounded-full font-normal">Trọng tâm TN THPT</span>
                </div>
                <div className="p-4 text-xs sm:text-sm space-y-2">
                  <p className="font-semibold text-blue-900">Chỉ báo chung (AC1 - AC8):</p>
                  <ul className="grid grid-cols-1 md:grid-cols-2 gap-2 text-slate-700">
                    <li className="bg-slate-50 p-2 rounded border border-slate-200"><strong>AC1:</strong> Phối hợp và sử dụng đúng cách hệ thống kỹ thuật số thông dụng.</li>
                    <li className="bg-slate-50 p-2 rounded border border-slate-200"><strong>AC2:</strong> Mô tả chức năng bộ phận chính máy tính và thông số thiết bị số.</li>
                    <li className="bg-slate-50 p-2 rounded border border-slate-200"><strong>AC3:</strong> Tùy chỉnh chế độ hoạt động cho máy tính.</li>
                    <li className="bg-slate-50 p-2 rounded border border-slate-200"><strong>AC4:</strong> Mối quan hệ giữa phần cứng, hệ điều hành và chương trình ứng dụng.</li>
                    <li className="bg-slate-50 p-2 rounded border border-slate-200"><strong>AC5:</strong> Chức năng hệ điều hành nâng cao hiệu quả sử dụng.</li>
                    <li className="bg-slate-50 p-2 rounded border border-slate-200"><strong>AC6:</strong> So sánh mạng LAN và Internet, biết khái niệm IoT.</li>
                    <li className="bg-slate-50 p-2 rounded border border-slate-200"><strong>AC7:</strong> Thiết bị, giao thức mạng thông dụng & ứng dụng mạng.</li>
                    <li className="bg-slate-50 p-2 rounded border border-slate-200"><strong>AC8:</strong> Tự động hóa xử lý và truyền thông tin xã hội tri thức.</li>
                  </ul>
                  <div className="pt-2 grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <div className="bg-blue-50 p-2.5 rounded-lg border border-blue-100">
                      <p className="font-bold text-blue-900">Bổ sung ICT (AI1 - AI2):</p>
                      <p className="mt-1"><strong>AI1:</strong> Kết nối máy tính với thiết bị số.</p>
                      <p><strong>AI2:</strong> Tổ chức lưu trữ, khai thác CSDL bài toán quản lý đơn giản.</p>
                    </div>
                    <div className="bg-indigo-50 p-2.5 rounded-lg border border-indigo-100">
                      <p className="font-bold text-indigo-900">Bổ sung CS (AS1 - AS3):</p>
                      <p className="mt-1"><strong>AS1:</strong> Nguyên lý hoạt động hệ thống thông tin.</p>
                      <p><strong>AS2:</strong> Phép toán nhị phân cơ bản và ứng dụng.</p>
                      <p><strong>AS3:</strong> Sơ lược việc thiết kế mạng.</p>
                    </div>
                  </div>
                </div>
              </div>

              {/* NLb */}
              <div className="border border-orange-200 rounded-xl overflow-hidden bg-white shadow-xs">
                <div className="bg-orange-700 text-white p-3 font-bold text-sm flex justify-between items-center">
                  <span>NLb: Ứng xử phù hợp trong môi trường số</span>
                  <span className="text-xs bg-orange-600 px-2.5 py-0.5 rounded-full font-normal">Trọng tâm TN THPT</span>
                </div>
                <div className="p-4 text-xs sm:text-sm">
                  <ul className="grid grid-cols-1 md:grid-cols-2 gap-2 text-slate-700">
                    <li className="bg-slate-50 p-2 rounded border border-slate-200"><strong>BC1:</strong> Quy định về quyền thông tin và bản quyền số.</li>
                    <li className="bg-slate-50 p-2 rounded border border-slate-200"><strong>BC2:</strong> Cơ chế lây lan phần mềm độc hại và phòng chống.</li>
                    <li className="bg-slate-50 p-2 rounded border border-slate-200"><strong>BC3:</strong> Tự bảo vệ thông tin, dữ liệu, tài khoản cá nhân.</li>
                    <li className="bg-slate-50 p-2 rounded border border-slate-200"><strong>BC4:</strong> Mặt trái Internet, nhận diện lừa đảo & tin xấu độc.</li>
                    <li className="bg-slate-50 p-2 rounded border border-slate-200"><strong>BC5:</strong> Tính nhân văn khi tham gia không gian mạng.</li>
                    <li className="bg-slate-50 p-2 rounded border border-slate-200"><strong>BC6:</strong> Nhu cầu nhân lực và ngành nghề tin học / ICT.</li>
                    <li className="bg-slate-50 p-2 rounded border border-slate-200"><strong>BC7:</strong> Tinh thần trách nhiệm, sáng tạo trong hoạt động tin học.</li>
                  </ul>
                </div>
              </div>

              {/* NLc */}
              <div className="border border-purple-200 rounded-xl overflow-hidden bg-white shadow-xs">
                <div className="bg-purple-800 text-white p-3 font-bold text-sm flex justify-between items-center">
                  <span>NLc: Giải quyết vấn đề với sự hỗ trợ của CNTT & TT</span>
                  <span className="text-xs bg-purple-600 px-2.5 py-0.5 rounded-full font-normal">Trọng tâm TN THPT</span>
                </div>
                <div className="p-4 text-xs sm:text-sm space-y-2">
                  <ul className="grid grid-cols-1 md:grid-cols-3 gap-2 text-slate-700">
                    <li className="bg-slate-50 p-2 rounded border border-slate-200"><strong>CC1:</strong> Cấu trúc dữ liệu cơ bản.</li>
                    <li className="bg-slate-50 p-2 rounded border border-slate-200"><strong>CC2:</strong> Thuật toán sắp xếp & tìm kiếm.</li>
                    <li className="bg-slate-50 p-2 rounded border border-slate-200"><strong>CC3:</strong> Tạo trang web đơn giản.</li>
                    <li className="bg-slate-50 p-2 rounded border border-slate-200"><strong>CC4:</strong> Viết chương trình.</li>
                    <li className="bg-slate-50 p-2 rounded border border-slate-200"><strong>CC5:</strong> Khái niệm CSDL tập trung & phân tán.</li>
                    <li className="bg-slate-50 p-2 rounded border border-slate-200"><strong>CC6:</strong> Khai thác máy tìm kiếm an toàn.</li>
                    <li className="bg-slate-50 p-2 rounded border border-slate-200"><strong>CC7:</strong> Tìm kiếm thông tin tin cậy.</li>
                    <li className="bg-slate-50 p-2 rounded border border-slate-200"><strong>CC8:</strong> Công cụ kỹ thuật số tổ chức dữ liệu.</li>
                    <li className="bg-slate-50 p-2 rounded border border-slate-200"><strong>CC9:</strong> Khái niệm & ứng dụng điển hình của AI.</li>
                  </ul>
                  <div className="pt-2 grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <div className="bg-purple-50 p-2.5 rounded-lg border border-purple-100">
                      <p className="font-bold text-purple-900">Bổ sung ICT (CI1 - CI2):</p>
                      <p className="mt-1"><strong>CI1:</strong> Phần mềm thiết kế đồ họa.</p>
                      <p><strong>CI2:</strong> Phần mềm làm phim hoạt hình.</p>
                    </div>
                    <div className="bg-violet-50 p-2.5 rounded-lg border border-violet-100">
                      <p className="font-bold text-violet-900">Bổ sung CS (CS1 - CS5):</p>
                      <p className="mt-1"><strong>CS1:</strong> Làm mịn dần, mô đun hóa.</p>
                      <p><strong>CS2:</strong> Lựa chọn CSDL & thuật toán hiệu quả.</p>
                      <p><strong>CS3:</strong> Lập trình bậc cao, tự động hóa.</p>
                      <p><strong>CS4:</strong> Mục tiêu Data Science & Machine Learning.</p>
                      <p><strong>CS5:</strong> Vai trò phần mềm mô phỏng.</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 6: ĐỘNG TỪ NHẬN THỨC (TRANG 25-29) */}
          {activeTab === 'verbs' && (
            <div className="space-y-6">
              <div className="bg-indigo-50 border-l-4 border-indigo-600 p-4 rounded-r-xl">
                <h3 className="text-lg font-bold text-indigo-900 flex items-center gap-2">
                  <CheckCircle className="w-5 h-5 text-indigo-600" />
                  Bảng Động Từ Chuẩn Mô Tả Mức Độ Tư Duy (Trang 25 - 29)
                </h3>
                <p className="mt-2 text-sm text-indigo-950">
                  Tập hợp đầy đủ các động từ chuẩn hóa do Bộ GD&ĐT quy định cho 3 mức độ nhận thức:
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {/* BIẾT */}
                <div className="border border-blue-200 rounded-xl overflow-hidden bg-white shadow-xs">
                  <div className="bg-blue-600 text-white p-3 font-bold text-sm text-center uppercase">
                    1. Mức Độ BIẾT
                  </div>
                  <div className="p-4 space-y-2 text-xs sm:text-sm">
                    <p className="font-bold text-blue-900">Động từ bắt buộc:</p>
                    <p className="text-blue-800 font-semibold bg-blue-50 p-2 rounded">
                      Biết được • Nhận biết được • Chỉ ra được • Thực hiện được (thao tác cơ bản)
                    </p>
                  </div>
                </div>

                {/* HIỂU */}
                <div className="border border-emerald-200 rounded-xl overflow-hidden bg-white shadow-xs">
                  <div className="bg-emerald-600 text-white p-3 font-bold text-sm text-center uppercase">
                    2. Mức Độ HIỂU
                  </div>
                  <div className="p-4 space-y-2 text-xs sm:text-sm">
                    <p className="font-bold text-emerald-900">Động từ bắt buộc:</p>
                    <p className="text-emerald-800 font-semibold bg-emerald-50 p-2 rounded">
                      Diễn tả/Diễn đạt được • Mô tả được • Trình bày được • Phát biểu được • Nêu được • Hiểu được • Tìm hiểu được • Mô phỏng được • Biểu diễn được • Phân tích được • Đọc hiểu được • So sánh được • Đánh giá được
                    </p>
                  </div>
                </div>

                {/* VẬN DỤNG */}
                <div className="border border-purple-200 rounded-xl overflow-hidden bg-white shadow-xs">
                  <div className="bg-purple-600 text-white p-3 font-bold text-sm text-center uppercase">
                    3. Mức Độ VẬN DỤNG
                  </div>
                  <div className="p-4 space-y-2 text-xs sm:text-sm">
                    <p className="font-bold text-purple-900">Động từ bắt buộc:</p>
                    <p className="text-purple-800 font-semibold bg-purple-50 p-2 rounded">
                      Cắt được • Chuẩn bị được • Thể hiện được • Dùng được (công thức) • Chạy thử được • Cài đặt được • Kết nối được • Khai thác được • Lắp ráp được • Xác định được • Chia được • Chọn được • Thiết lập được • Vận dụng được • Bảo vệ được • Kiểm thử được • Viết được (chương trình)
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 7: MỐI QUAN HỆ NĂNG LỰC - KIẾN THỨC - CHỦ ĐỀ (TRANG 32-33) */}
          {activeTab === 'relationships' && (
            <div className="space-y-6">
              <div className="bg-teal-50 border-l-4 border-teal-600 p-4 rounded-r-xl">
                <h3 className="text-lg font-bold text-teal-900 flex items-center gap-2">
                  <Layers className="w-5 h-5 text-teal-600" />
                  Mối Quan Hệ Tương Hỗ: 5 Năng Lực - 3 Mạch Kiến Thức - 7 Chủ Đề (Trang 32 - 33)
                </h3>
                <p className="mt-2 text-sm text-teal-950">
                  Hòa quyện giữa 3 mạch kiến thức <strong>CS + ICT + DL</strong> trong 7 chủ đề.
                </p>
              </div>

              <div className="overflow-x-auto border border-slate-200 rounded-xl shadow-xs">
                <table className="min-w-full divide-y divide-slate-200 text-xs sm:text-sm">
                  <thead className="bg-slate-800 text-white font-bold">
                    <tr>
                      <th className="p-3 text-left w-32">Chủ đề</th>
                      <th className="p-3 text-left">Nội dung</th>
                      <th className="p-3 text-left w-48">Năng lực Trực Tiếp</th>
                      <th className="p-3 text-left w-48">Năng lực Góp Phần</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 bg-white">
                    <tr className="hover:bg-slate-50">
                      <td className="p-3 font-bold text-blue-900 bg-blue-50/50">Chủ đề A</td>
                      <td className="p-3">Máy tính và xã hội tri thức</td>
                      <td className="p-3 font-semibold text-emerald-700">NLa, NLe</td>
                      <td className="p-3 text-slate-600">NLb, NLc, NLd</td>
                    </tr>
                    <tr className="hover:bg-slate-50">
                      <td className="p-3 font-bold text-blue-900 bg-blue-50/50">Chủ đề B</td>
                      <td className="p-3">Mạng máy tính và Internet</td>
                      <td className="p-3 font-semibold text-emerald-700">NLa, NLb, NLe</td>
                      <td className="p-3 text-slate-600">NLc, NLd</td>
                    </tr>
                    <tr className="hover:bg-slate-50">
                      <td className="p-3 font-bold text-blue-900 bg-blue-50/50">Chủ đề C</td>
                      <td className="p-3">Tổ chức lưu trữ, tìm kiếm và trao đổi thông tin</td>
                      <td className="p-3 font-semibold text-emerald-700">NLc, NLe</td>
                      <td className="p-3 text-slate-600">NLa, NLd</td>
                    </tr>
                    <tr className="hover:bg-slate-50">
                      <td className="p-3 font-bold text-blue-900 bg-blue-50/50">Chủ đề D</td>
                      <td className="p-3">Đạo đức, pháp luật & văn hóa môi trường số</td>
                      <td className="p-3 font-semibold text-emerald-700">NLb</td>
                      <td className="p-3 text-slate-600">NLe</td>
                    </tr>
                    <tr className="hover:bg-slate-50">
                      <td className="p-3 font-bold text-blue-900 bg-blue-50/50">Chủ đề E</td>
                      <td className="p-3">Ứng dụng tin học (Đồ họa, Video, Web)</td>
                      <td className="p-3 font-semibold text-emerald-700">NLa, NLe, NLc</td>
                      <td className="p-3 text-slate-600">NLb, NLd</td>
                    </tr>
                    <tr className="hover:bg-slate-50">
                      <td className="p-3 font-bold text-blue-900 bg-blue-50/50">Chủ đề F</td>
                      <td className="p-3 font-semibold text-purple-900">Giải quyết vấn đề với máy tính (Lập trình, CSDL)</td>
                      <td className="p-3 font-bold text-purple-700">NLc (Chủ đạo)</td>
                      <td className="p-3 text-slate-600">NLa, NLe</td>
                    </tr>
                    <tr className="hover:bg-slate-50">
                      <td className="p-3 font-bold text-blue-900 bg-blue-50/50">Chủ đề G</td>
                      <td className="p-3">Hướng nghiệp với tin học</td>
                      <td className="p-3 font-semibold text-emerald-700">NLd, NLe, NLb</td>
                      <td className="p-3 text-slate-600">NLa</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 8: TIẾN TRÌNH XÂY DỰNG ĐỀ THI (TRANG 56-64) */}
          {activeTab === 'process' && (
            <div className="space-y-6">
              <div className="bg-rose-50 border-l-4 border-rose-600 p-4 rounded-r-xl">
                <h3 className="text-lg font-bold text-rose-900 flex items-center gap-2">
                  <FileText className="w-5 h-5 text-rose-600" />
                  Tiến Trình 4 Bước Chuẩn Hóa Xây Dựng Đề Thi TN THPT (Trang 56 - 64)
                </h3>
                <p className="mt-2 text-sm text-rose-950">
                  Thực hiện quy trình chuẩn hóa từ Ma trận 3 chiều $\rightarrow$ Ngân hàng câu hỏi $\rightarrow$ Tạo đề thi $\rightarrow$ Rà soát thẩm định.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="border border-slate-200 rounded-xl p-4 bg-white shadow-xs">
                  <div className="w-8 h-8 rounded-full bg-rose-600 text-white font-bold flex items-center justify-center text-sm mb-3">1</div>
                  <h4 className="font-bold text-slate-900 text-sm">Xây dựng Ma trận 3 chiều</h4>
                  <p className="text-xs text-slate-600 mt-2">Nội dung $\times$ Năng lực (NLa, NLb, NLc) $\times$ Cấp độ tư duy (Biết, Hiểu, Vận dụng).</p>
                </div>
                <div className="border border-slate-200 rounded-xl p-4 bg-white shadow-xs">
                  <div className="w-8 h-8 rounded-full bg-rose-600 text-white font-bold flex items-center justify-center text-sm mb-3">2</div>
                  <h4 className="font-bold text-slate-900 text-sm">Xây dựng Ngân hàng câu hỏi</h4>
                  <p className="text-xs text-slate-600 mt-2">Biên soạn câu hỏi theo bối cảnh có ý nghĩa và đánh mã hóa quy chuẩn.</p>
                </div>
                <div className="border border-slate-200 rounded-xl p-4 bg-white shadow-xs">
                  <div className="w-8 h-8 rounded-full bg-rose-600 text-white font-bold flex items-center justify-center text-sm mb-3">3</div>
                  <h4 className="font-bold text-slate-900 text-sm">Tạo đề thi chuẩn định dạng</h4>
                  <p className="text-xs text-slate-600 mt-2">24 câu MCQ (Phần I) + 4 câu Đúng/Sai (Phần II - 16 lệnh hỏi).</p>
                </div>
                <div className="border border-slate-200 rounded-xl p-4 bg-white shadow-xs">
                  <div className="w-8 h-8 rounded-full bg-rose-600 text-white font-bold flex items-center justify-center text-sm mb-3">4</div>
                  <h4 className="font-bold text-slate-900 text-sm">Rà soát & Thẩm định</h4>
                  <p className="text-xs text-slate-600 mt-2">Kiểm tra câu phủ định, số từ phương án, mã hóa và tham chiếu chỉ báo.</p>
                </div>
              </div>

              <div className="bg-slate-900 text-slate-100 p-5 rounded-xl space-y-2">
                <h4 className="font-bold text-yellow-400 text-sm uppercase flex items-center gap-2">
                  <Code className="w-4 h-4" />
                  Mã Hóa Câu Hỏi Quy Chuẩn
                </h4>
                <div className="text-xs font-mono bg-slate-800 p-2.5 rounded border border-slate-700">
                  MCQ: &lt;chủ đề&gt;.&lt;tiểu chủ đề&gt;_&lt;cấp tư duy&gt;_&lt;thành phần NL&gt;_&lt;mã đảo&gt; (VD: 1.2_1_4_2)
                </div>
                <div className="text-xs font-mono bg-slate-800 p-2.5 rounded border border-slate-700">
                  Đúng/Sai: &lt;chủ đề&gt;.&lt;tiểu chủ đề 1+2..&gt;_&lt;cấp tư duy a+b..&gt;_&lt;NL a+b..&gt;_&lt;mã đảo&gt; (VD: 2.1+4+1+2_1+1+2+3_3+1+4+2_2)
                </div>
              </div>
            </div>
          )}

          {/* TAB 9: QUY CHUẨN HIỂN THỊ KHOA HỌC TỰ NHIÊN (TOÁN - LÍ - HOÁ - SINH) */}
          {activeTab === 'scienceStandard' && (
            <div className="space-y-6">
              <div className="bg-gradient-to-r from-emerald-50 to-teal-50 border-l-4 border-emerald-600 p-4 rounded-r-xl">
                <h3 className="text-lg font-bold text-emerald-950 flex items-center gap-2">
                  <ShieldCheck className="w-5 h-5 text-emerald-700" />
                  Quy Chuẩn Hiển Thị Khoa Học Tự Nhiên: Toán - Lí - Hoá - Sinh
                </h3>
                <p className="mt-2 text-sm text-emerald-900">
                  Hệ thống tự động biên dịch, hiển thị và xuất bản đẹp mắt theo chuẩn quốc tế và Bộ GD&ĐT cho toàn bộ 4 môn KHTN.
                </p>
              </div>

              {/* 1. QUY TẮC CHUNG (RENDER LATEX) */}
              <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs space-y-3">
                <div className="flex items-center space-x-2 font-bold text-slate-800 text-base">
                  <span className="w-6 h-6 rounded-full bg-blue-600 text-white flex items-center justify-center text-xs">1</span>
                  <h4>Quy Tắc Chung: Render LaTeX Chuẩn</h4>
                </div>
                <ul className="text-sm space-y-2 text-slate-700 list-disc pl-5">
                  <li>
                    <strong>Công thức cùng dòng (inline):</strong> Dùng cú pháp <code className="bg-slate-100 text-blue-700 px-1.5 py-0.5 rounded font-mono text-xs">$...$</code>. Ví dụ: <span className="font-mono text-xs">$x = 1$</span>, <span className="font-mono text-xs">$2^{10}$</span>.
                  </li>
                  <li>
                    <strong>Công thức riêng dòng (display):</strong> Dùng cú pháp <code className="bg-slate-100 text-blue-700 px-1.5 py-0.5 rounded font-mono text-xs">$$...$$</code> để hiển thị to, rõ ràng và căn giữa trang.
                  </li>
                  <li>
                    <strong>Tuyệt đối không đặt dấu cách sát $:</strong> Viết đúng <code className="bg-emerald-50 text-emerald-700 px-1 rounded font-mono text-xs">$x=1$</code>, không viết <code className="bg-rose-50 text-rose-700 px-1 rounded font-mono text-xs line-through">$ x = 1 $</code>.
                  </li>
                  <li>
                    <strong>Không bọc trong code block:</strong> TUYỆT ĐỐI KHÔNG bọc công thức trong khối code (<code className="bg-slate-100 px-1 rounded font-mono text-xs">```</code>) trừ khi có yêu cầu lập trình.
                  </li>
                </ul>
              </div>

              {/* 2. TOÁN HỌC */}
              <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs space-y-3">
                <div className="flex items-center space-x-2 font-bold text-indigo-900 text-base">
                  <span className="w-6 h-6 rounded-full bg-indigo-600 text-white flex items-center justify-center text-xs">2</span>
                  <h4>Môn Toán Học</h4>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
                  <div className="p-3 bg-indigo-50/60 rounded-lg border border-indigo-100 space-y-1">
                    <span className="font-semibold text-indigo-900">Phân số & Căn thức:</span>
                    <p className="text-xs text-slate-600 font-mono">{"$\\frac{a+b}{c}$, $\\sqrt{x^2+1}$, $\\sqrt[3]{x}$"}</p>
                  </div>
                  <div className="p-3 bg-indigo-50/60 rounded-lg border border-indigo-100 space-y-1">
                    <span className="font-semibold text-indigo-900">Tích phân & Đạo hàm:</span>
                    <p className="text-xs text-slate-600 font-mono">{"$\\int_{0}^{1} x^2 dx = \\frac{1}{3}$, $f'(x_0)$"}</p>
                  </div>
                  <div className="p-3 bg-indigo-50/60 rounded-lg border border-indigo-100 space-y-1 md:col-span-2">
                    <span className="font-semibold text-indigo-900">Hệ phương trình:</span>
                    <p className="text-xs text-slate-600 font-mono">{"$$\\begin{cases} 2x + y = 5 \\\\ x - y = 1 \\end{cases}$$"}</p>
                  </div>
                </div>
              </div>

              {/* 3. VẬT LÝ */}
              <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs space-y-3">
                <div className="flex items-center space-x-2 font-bold text-amber-900 text-base">
                  <span className="w-6 h-6 rounded-full bg-amber-600 text-white flex items-center justify-center text-xs">3</span>
                  <h4>Môn Vật Lí</h4>
                </div>
                <ul className="text-sm space-y-2 text-slate-700 list-disc pl-5">
                  <li>
                    <strong>Đơn vị đo lường BẮT BUỘC dạng chữ đứng:</strong> Dùng lệnh <code className="bg-slate-100 px-1 rounded font-mono text-xs">{"\\text{...}"}</code> (Ví dụ: <span className="font-mono text-xs">{"$v = 10\\text{ m/s}$"}</span>, <span className="font-mono text-xs">{"$g = 9.8\\text{ m/s}^2$"}</span>, không để <span className="line-through text-rose-600">$10 m/s$</span>).
                  </li>
                  <li>
                    <strong>Ký hiệu vector chuẩn:</strong> Dùng <code className="bg-slate-100 px-1 rounded font-mono text-xs">{"\\vec{F}"}</code> hoặc <code className="bg-slate-100 px-1 rounded font-mono text-xs">{"\\mathbf{F}"}</code> (Ví dụ: <span className="font-mono text-xs">{"$\\vec{F} = m\\mathbf{a}$"}</span>, <span className="font-mono text-xs">{"$\\vec{p} = m\\vec{v}$"}</span>).
                  </li>
                  <li>
                    <strong>Ký tự Hy Lạp chính xác:</strong> Độ biến thiên <span className="font-mono text-xs">$\Delta$</span>, bước sóng <span className="font-mono text-xs">$\lambda$</span>, tần số góc <span className="font-mono text-xs">$\omega$</span>, điện trở Ohm <span className="font-mono text-xs">$\Omega$</span>.
                  </li>
                </ul>
              </div>

              {/* 4. HOÁ HỌC */}
              <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs space-y-3">
                <div className="flex items-center space-x-2 font-bold text-emerald-900 text-base">
                  <span className="w-6 h-6 rounded-full bg-emerald-600 text-white flex items-center justify-center text-xs">4</span>
                  <h4>Môn Hóa Học (Hóa Hữu cơ & Vô cơ)</h4>
                </div>
                <ul className="text-sm space-y-2 text-slate-700 list-disc pl-5">
                  <li>
                    <strong>Phương trình & Phản ứng:</strong> {"$2\\text{H}_2 + \\text{O}_2 \\xrightarrow{t^\\circ} 2\\text{H}_2\\text{O}$"}, thuận nghịch $\rightleftharpoons$, kết tủa $\downarrow$, bay hơi $\uparrow$.
                  </li>
                  <li>
                    <strong>Hóa hữu cơ - CTCT thu gọn rõ ràng:</strong> Luôn thể hiện rõ liên kết đơn, đôi, ba và nhóm chức: {"$\\text{CH}_3-\\text{CH}=\\text{CH}_2$"}, {"$\\text{CH}\\equiv\\text{CH}$"}, {"$\\text{CH}_3-\\text{CH}_2-\\text{OH}$"}, {"$\\text{CH}_3\\text{COOC}_2\\text{H}_5$"}.
                  </li>
                  <li>
                    <strong>Vẽ cấu trúc phân tử bằng SVG:</strong> Khi cần vẽ cấu trúc mạch phức tạp/vòng (vòng benzen, toluene, phenol, carbohydrate, peptide...), xuất ra mã SVG trực tiếp (<code className="bg-slate-100 px-1 rounded font-mono text-xs">&lt;svg&gt;...&lt;/svg&gt;</code>) để hiển thị sắc nét ngay trong đề thi và copy sang Word không lỗi.
                  </li>
                </ul>
              </div>

              {/* 5. SINH HỌC */}
              <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs space-y-3">
                <div className="flex items-center space-x-2 font-bold text-teal-900 text-base">
                  <span className="w-6 h-6 rounded-full bg-teal-600 text-white flex items-center justify-center text-xs">5</span>
                  <h4>Môn Sinh Học</h4>
                </div>
                <ul className="text-sm space-y-2 text-slate-700 list-disc pl-5">
                  <li>
                    <strong>Bài toán DNA/RNA & Quần thể:</strong> Dùng LaTeX toán học chuẩn: {"$L = \\frac{N}{2} \\times 3.4\\text{ Å}$"}, $H = 2A + 3G$, định luật Hardy-Weinberg $p^2 + 2pq + q^2 = 1$.
                  </li>
                  <li>
                    <strong>Chiều chuỗi phân tử:</strong> Ghi rõ đầu-cuối: {"$5'\\text{-AUG- }3'$"}, {"$3'\\text{-TAC- }5'$"}.
                  </li>
                  <li>
                    <strong>Phép lai & Khung Punnett bằng Bảng Markdown:</strong> Các phép lai P, F1, F2 và khung Punnett BẮT BUỘC trình bày bằng bảng (Markdown Table) để hệ thống tự động chuyển thành bảng đẹp mắt, rõ ràng tỉ lệ kiểu gen và kiểu hình.
                  </li>
                </ul>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="bg-slate-100 border-t border-slate-200 p-4 flex justify-between items-center text-xs text-slate-500">
          <span>Tài liệu tập huấn Bộ GD&ĐT (Cục Quản lý Chất lượng - 2025)</span>
          <button
            onClick={onClose}
            className="px-5 py-2 bg-slate-800 text-white font-semibold rounded-lg hover:bg-slate-900 transition-colors"
          >
            Đóng Cẩm Nang
          </button>
        </div>
      </div>
    </div>
  );
};
