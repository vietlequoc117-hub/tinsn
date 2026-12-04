import React from 'react';
import { Topic, ScoreConfig, MatrixTotals } from '../types';
import { generateSpecificationFromMatrix, DynamicSpecRow } from '../services/specificationService';
import { FileSpreadsheet, FileText, Printer } from 'lucide-react';

export interface SpecRowItem {
  id: string;
  stt: string;
  topic: string;
  unit: string;
  requirements: {
    know?: string;
    understand?: string;
    apply?: string;
    advancedApply?: string;
  };
  knowQuestions: string;
  understandQuestions: string;
  applyQuestions: string;
  isSpecialTrack?: 'CS' | 'ICT';
}

export const standardSpecificationData: SpecRowItem[] = [
  // 1. Chủ đề A
  {
    id: 'spec_1',
    stt: '1',
    topic: 'Chủ đề A.\nMáy tính và xã hội tri thức',
    unit: 'Giới thiệu Trí tuệ nhân tạo',
    requirements: {
      know: 'Chỉ ra được một số lĩnh vực của khoa học công nghệ và đời sống đã và đang phát triển mạnh mẽ dựa trên những thành tựu to lớn của AI. – Nêu được một cảnh báo về sự phát triển của AI trong tương lai.',
      understand: 'Giải thích được sơ lược về khái niệm Trí tuệ nhân tạo (AI – Artificial Intelligence). – Nêu được ví dụ minh hoạ cho một số ứng dụng điển hình của AI như điều khiển tự động, chẩn đoán bệnh, nhận dạng chữ viết tay, nhận dạng tiếng nói và khuôn mặt, trợ lí ảo,... – Nêu được ví dụ để thấy một hệ thống AI có tri thức, có khả năng suy luận và khả năng học,...',
    },
    knowQuestions: '2\nCâu 1\nCâu 2',
    understandQuestions: '1\nCâu 3',
    applyQuestions: '',
  },
  // 2. Chủ đề B
  {
    id: 'spec_2_1',
    stt: '2',
    topic: 'Chủ đề B.\nMạng máy tính và Internet',
    unit: 'Thiết bị và giao thức mạng',
    requirements: {
      understand: 'Mô tả sơ lược được vai trò và chức năng của giao thức mạng nói chung và giao thức TCP/IP nói riêng.',
    },
    knowQuestions: '2\nCâu 4\nCâu 5',
    understandQuestions: '2\nCâu 6\nCâu 7',
    applyQuestions: '',
  },
  {
    id: 'spec_2_2',
    stt: '',
    topic: 'Chủ đề B.\nMạng máy tính và Internet',
    unit: 'Các chức năng mạng của hệ điều hành',
    requirements: {
      advancedApply: 'Sử dụng được các chức năng mạng của hệ điều hành để chia sẻ tài nguyên.',
    },
    knowQuestions: '',
    understandQuestions: '',
    applyQuestions: '2\nCâu 8\nCâu 9',
  },
  {
    id: 'spec_2_3',
    stt: '',
    topic: 'Chủ đề B.\nMạng máy tính và Internet',
    unit: 'Thiết lập kết nối và sử dụng mạng trên thiết bị di động',
    requirements: {
      advancedApply: 'Kết nối được thiết bị di động vào mạng máy tính trong điều kiện phần cứng và phần mềm đã được chuẩn bị đầy đủ.',
    },
    knowQuestions: '2\nCâu 2 ý a\nCâu 2 ý b',
    understandQuestions: '1\nCâu 2 ý c',
    applyQuestions: '1\nCâu 2 ý d',
  },
  // 3. Chủ đề D
  {
    id: 'spec_3',
    stt: '3',
    topic: 'Chủ đề D. Đạo đức, pháp luật và văn hoá trong môi trường số',
    unit: 'Gìn giữ tính nhân văn trong thế giới ảo',
    requirements: {
      understand: 'Phân tích được ưu và nhược điểm về giao tiếp trong thế giới ảo qua các ví dụ cụ thể. – Phân tích được tính nhân văn trong ứng xử ở một số tình huống tham gia thế giới ảo.',
    },
    knowQuestions: '',
    understandQuestions: '2\nCâu 10\nCâu 11',
    applyQuestions: '',
  },
  // 4. Chủ đề E (Phần riêng ICT)
  {
    id: 'spec_4',
    stt: '4',
    topic: 'Chủ đề E. Ứng dụng tin học\nPhần riêng ICT',
    unit: 'ICT Thực hành sử dụng phần mềm tạo trang web',
    requirements: {
      apply: 'Sử dụng được một số chức năng cơ bản của phần mềm tạo trang web.\n– Tạo được một trang web tĩnh đơn giản gồm một vài thành phần cơ bản: + Menu: bảng chọn chính để liên kết đến các trang web tĩnh khác. + Content: tiêu đề trang, khung hiển thị các bài viết, ảnh đại diện, mẫu biểu (form).',
    },
    knowQuestions: '1 câu\nCâu 5\nÝ a',
    understandQuestions: '2 câu\nCâu 5\nÝ b\nÝ c',
    applyQuestions: 'Câu 5\nÝ d',
    isSpecialTrack: 'ICT',
  },
  // 5. Chủ đề F
  {
    id: 'spec_5_1',
    stt: '5',
    topic: 'Chủ đề F. Giải quyết vấn đề với sự trợ giúp của máy tính',
    unit: 'Cấu trúc trang web dưới dạng HTML',
    requirements: {
      understand: 'Hiểu và giải thích được cấu trúc của một trang web dưới dạng HTML.',
      apply: 'Sử dụng được các thẻ HTML để trình bày trang web: + Định dạng văn bản, phông chữ, tạo liên kết, danh sách. + Đưa các tệp dữ liệu đa phương tiện vào trang web (Ví dụ: ảnh, âm thanh, video). + Tạo bảng, khung (frame). + Tạo mẫu biểu (form).',
    },
    knowQuestions: '2\nCâu 12\nCâu 13',
    understandQuestions: '1\nCâu 14',
    applyQuestions: '1\nCâu 15',
  },
  {
    id: 'spec_5_2',
    stt: '',
    topic: 'Chủ đề F. Giải quyết vấn đề với sự trợ giúp của máy tính',
    unit: 'Sử dụng CSS trong tạo trang web',
    requirements: {
      understand: 'Hiểu và sử dụng được một số thuộc tính cơ bản của CSS: màu sắc, phông chữ, nền, đường viền, kích cỡ,...',
      apply: 'Sử dụng được các yếu tố của vùng chọn (selector) như class, id, tag,... – Sử dụng được CSS làm trang web đẹp, đa dạng và sinh động hơn.',
    },
    knowQuestions: '2\nCâu 16\nCâu 17',
    understandQuestions: '1\nCâu 18',
    applyQuestions: '1\nCâu 19',
  },
  {
    id: 'spec_5_4',
    stt: '',
    topic: 'Chủ đề F. (Phần riêng CS)',
    unit: 'CS Giới thiệu khoa học dữ liệu',
    requirements: {
      know: 'Biết được vai trò của máy tính đối với sự phát triển của Khoa học dữ liệu. – Biết được tính ưu việt trong việc sử dụng máy tính và thuật toán hiệu quả để xử lí khối dữ liệu lớn, nêu được ví dụ minh hoạ.',
      understand: 'Nêu được sơ lược về mục tiêu và một số thành tựu của Khoa học dữ liệu, nêu được ví dụ minh hoạ.',
      advancedApply: 'Nêu được trải nghiệm của bản thân trong việc trích rút thông tin và tri thức hữu ích từ dữ liệu đã có.',
    },
    knowQuestions: '1\nCâu 4\nÝ a',
    understandQuestions: '1\nCâu 4\nÝ b',
    applyQuestions: '2\nCâu 4\nÝ c\nÝ d',
    isSpecialTrack: 'CS',
  },
  {
    id: 'spec_6',
    stt: '6',
    topic: 'Chủ đề G.\nHướng nghiệp với tin học',
    unit: 'Giới thiệu nhóm nghề dịch vụ và quản trị',
    requirements: {
      understand: 'Trình bày được thông tin hướng nghiệp nhóm nghề Dịch vụ và Quản trị theo các yếu tố sơ lược.',
      apply: 'Tự tìm kiếm và khai thác được thông tin hướng nghiệp qua các chương trình đào tạo.',
    },
    knowQuestions: '1\nCâu 23',
    understandQuestions: '1\nCâu 24',
    applyQuestions: '',
  },
];

interface StandardSpecificationTableProps {
  matrixData?: Topic[];
  matrixTotals?: MatrixTotals;
  scoreConfig?: ScoreConfig;
  selectedGrade?: string | string[];
  onExportExcel?: () => void;
  onExportDocx?: () => void;
}

export const StandardSpecificationTable: React.FC<StandardSpecificationTableProps> = ({
  matrixData,
  selectedGrade,
  onExportExcel,
  onExportDocx
}) => {
  const dynamicSpec = React.useMemo(() => {
    if (matrixData && matrixData.length > 0) {
      return generateSpecificationFromMatrix(matrixData);
    }
    return null;
  }, [matrixData]);

  const rows: (DynamicSpecRow | SpecRowItem)[] = dynamicSpec ? dynamicSpec.rows : standardSpecificationData;
  const totalKnow = dynamicSpec ? dynamicSpec.totalKnow : 16;
  const totalUnderstand = dynamicSpec ? dynamicSpec.totalUnderstand : 12;
  const totalApply = dynamicSpec ? dynamicSpec.totalApply : 12;
  const percentKnow = dynamicSpec ? dynamicSpec.percentKnow : '40%';
  const percentUnderstand = dynamicSpec ? dynamicSpec.percentUnderstand : '30%';
  const percentApply = dynamicSpec ? dynamicSpec.percentApply : '30%';

  const gradeDisplay = selectedGrade
    ? Array.isArray(selectedGrade)
      ? selectedGrade.join(', ')
      : selectedGrade
    : '10, 11';

  return (
    <div className="bg-white p-4 sm:p-6 rounded-xl border border-slate-200 shadow-xs space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-center pb-4 border-b border-slate-200 gap-4">
        <div className="text-left space-y-1">
          <h2 className="text-lg sm:text-xl font-bold uppercase text-slate-900 tracking-wide">
            BẢN ĐẶC TẢ ĐỀ THI ĐÁNH GIÁ NĂNG LỰC
          </h2>
          <p className="text-sm font-bold text-blue-800 uppercase">
            MÔN TIN HỌC LỚP {gradeDisplay} • NĂM HỌC 2025 - 2026
          </p>
          <p className="text-xs text-slate-500 italic">
            (Được xây dựng tự động và chính xác theo các Bài học đã chọn từ Ma trận)
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {onExportExcel && (
            <button
              onClick={onExportExcel}
              className="flex items-center space-x-1.5 px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs sm:text-sm font-semibold shadow-xs transition-all"
            >
              <FileSpreadsheet className="w-4 h-4" />
              <span>Tải Bản Đặc Tả (Excel)</span>
            </button>
          )}
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="min-w-full border-collapse border border-slate-800 text-xs sm:text-sm font-[Times_New_Roman]">
          <thead>
            <tr className="bg-slate-100 font-bold text-slate-900 text-center">
              <th rowSpan={2} className="border border-slate-800 p-2 w-14">TT</th>
              <th rowSpan={2} className="border border-slate-800 p-2 min-w-[160px]">Chương/Chủ đề</th>
              <th rowSpan={2} className="border border-slate-800 p-2 min-w-[170px]">Nội dung/Đơn vị kiến thức</th>
              <th rowSpan={2} className="border border-slate-800 p-2 min-w-[340px]">Mức độ đánh giá</th>
              <th colSpan={3} className="border border-slate-800 p-2">Số câu hỏi theo các mức độ nhận thức</th>
            </tr>
            <tr className="bg-slate-50 font-bold text-slate-800 text-center">
              <th className="border border-slate-800 p-2 w-24 bg-blue-50">Biết</th>
              <th className="border border-slate-800 p-2 w-24 bg-emerald-50">Hiểu</th>
              <th className="border border-slate-800 p-2 w-24 bg-purple-50">Vận dụng</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800">
            {rows.map((item) => (
              <tr key={item.id} className="hover:bg-slate-50">
                <td className="border border-slate-800 p-2 font-bold text-center align-top whitespace-pre-line">
                  {item.stt}
                </td>
                <td className="border border-slate-800 p-2 font-bold text-slate-900 align-top whitespace-pre-line">
                  {item.topic}
                </td>
                <td className="border border-slate-800 p-2 font-semibold text-slate-800 align-top whitespace-pre-line">
                  {item.unit}
                </td>
                <td className="border border-slate-800 p-2 text-slate-700 align-top space-y-2 text-xs sm:text-sm leading-relaxed">
                  {item.requirements.know && (
                    <div>
                      <span className="font-bold text-blue-900">Nhận biết – </span>
                      <span>{item.requirements.know}</span>
                    </div>
                  )}
                  {item.requirements.understand && (
                    <div>
                      <span className="font-bold text-emerald-900">Thông hiểu – </span>
                      <span>{item.requirements.understand}</span>
                    </div>
                  )}
                  {item.requirements.apply && (
                    <div>
                      <span className="font-bold text-purple-900">Vận dụng – </span>
                      <span className="whitespace-pre-line">{item.requirements.apply}</span>
                    </div>
                  )}
                  {item.requirements.advancedApply && (
                    <div>
                      <span className="font-bold text-rose-900">Vận dụng cao – </span>
                      <span>{item.requirements.advancedApply}</span>
                    </div>
                  )}
                </td>
                {/* Cột Biết */}
                <td className="border border-slate-800 p-2 text-center align-top whitespace-pre-line font-bold text-blue-950 bg-blue-50/20">
                  {item.knowQuestions}
                </td>
                {/* Cột Hiểu */}
                <td className="border border-slate-800 p-2 text-center align-top whitespace-pre-line font-bold text-emerald-950 bg-emerald-50/20">
                  {item.understandQuestions}
                </td>
                {/* Cột Vận dụng */}
                <td className="border border-slate-800 p-2 text-center align-top whitespace-pre-line font-bold text-purple-950 bg-purple-50/20">
                  {item.applyQuestions}
                </td>
              </tr>
            ))}

            {/* HÀNG TỔNG */}
            <tr className="bg-slate-200 font-bold text-slate-900">
              <td colSpan={4} className="border border-slate-800 p-2.5 text-left pl-4 font-extrabold uppercase">
                Tổng
              </td>
              <td className="border border-slate-800 p-2.5 text-center font-extrabold text-blue-900 text-sm sm:text-base">
                {totalKnow}
              </td>
              <td className="border border-slate-800 p-2.5 text-center font-extrabold text-emerald-900 text-sm sm:text-base">
                {totalUnderstand}
              </td>
              <td className="border border-slate-800 p-2.5 text-center font-extrabold text-purple-900 text-sm sm:text-base">
                {totalApply}
              </td>
            </tr>

            {/* HÀNG TỈ LỆ */}
            <tr className="bg-slate-200 font-bold text-slate-900">
              <td colSpan={4} className="border border-slate-800 p-2.5 text-left pl-4 font-extrabold uppercase">
                Tỉ lệ
              </td>
              <td className="border border-slate-800 p-2.5 text-center font-extrabold text-blue-900 text-sm sm:text-base">
                {percentKnow}
              </td>
              <td className="border border-slate-800 p-2.5 text-center font-extrabold text-emerald-900 text-sm sm:text-base">
                {percentUnderstand}
              </td>
              <td className="border border-slate-800 p-2.5 text-center font-extrabold text-purple-900 text-sm sm:text-base">
                {percentApply}
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
};
