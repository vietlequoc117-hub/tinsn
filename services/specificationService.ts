import { Topic } from '../types';

export interface DynamicSpecRow {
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
  knowCount: number;
  understandCount: number;
  applyCount: number;
}

export interface DynamicSpecSummary {
  rows: DynamicSpecRow[];
  totalKnow: number;
  totalUnderstand: number;
  totalApply: number;
  totalQuestions: number;
  percentKnow: string;
  percentUnderstand: string;
  percentApply: string;
}

const TF_SUB_LETTERS = ['ý a', 'ý b', 'ý c', 'ý d'];

/**
 * Tạo danh sách các dòng Bản đặc tả động từ Ma trận bài học được người dùng chọn
 */
export function generateSpecificationFromMatrix(matrixData: Topic[]): DynamicSpecSummary {
  const rows: DynamicSpecRow[] = [];

  let currentMcIndex = 1;
  let currentTfQIndex = 1;
  let currentTfSubIndex = 0;
  let currentSaIndex = 1;
  let currentEssayIndex = 1;

  let totalKnow = 0;
  let totalUnderstand = 0;
  let totalApply = 0;

  // Helper để lấy danh sách nhãn câu hỏi cho từng loại
  const allocateQuestions = (
    mcCount: number,
    tfCount: number,
    saCount: number,
    essayCount: number
  ): { count: number; text: string } => {
    const totalCount = mcCount + tfCount + saCount + essayCount;
    if (totalCount === 0) return { count: 0, text: '' };

    const labels: string[] = [];

    // 1. Phân bổ câu hỏi Trắc nghiệm nhiều lựa chọn (Dạng 1)
    for (let i = 0; i < mcCount; i++) {
      labels.push(`Câu ${currentMcIndex}`);
      currentMcIndex++;
    }

    // 2. Phân bổ các ý câu hỏi Đúng - Sai (Dạng 2: 4 ý/câu)
    for (let i = 0; i < tfCount; i++) {
      const subLetter = TF_SUB_LETTERS[currentTfSubIndex % 4];
      labels.push(`Câu ${currentTfQIndex} ${subLetter}`);
      currentTfSubIndex++;
      if (currentTfSubIndex % 4 === 0) {
        currentTfQIndex++;
      }
    }

    // 3. Phân bổ câu hỏi Trả lời ngắn (Dạng 3)
    for (let i = 0; i < saCount; i++) {
      labels.push(`Câu ${currentSaIndex} (TLN)`);
      currentSaIndex++;
    }

    // 4. Phân bổ câu hỏi Tự luận (Dạng 4)
    for (let i = 0; i < essayCount; i++) {
      labels.push(`Câu ${currentEssayIndex} (TL)`);
      currentEssayIndex++;
    }

    let text = `${totalCount}`;
    if (labels.length > 0) {
      text += `\n${labels.join('\n')}`;
    }

    return { count: totalCount, text };
  };

  matrixData.forEach((topic, topicIdx) => {
    const topicStt = String(topicIdx + 1);

    topic.units.forEach((unit, unitIdx) => {
      const mc = unit.levels?.mc || { know: { questions: 0, score: 0 }, understand: { questions: 0, score: 0 }, apply: { questions: 0, score: 0 } };
      const tf = unit.levels?.tf || { know: { questions: 0, score: 0 }, understand: { questions: 0, score: 0 }, apply: { questions: 0, score: 0 } };
      const sa = unit.levels?.sa || { know: { questions: 0, score: 0 }, understand: { questions: 0, score: 0 }, apply: { questions: 0, score: 0 } };
      const essay = unit.levels?.essay || { know: { questions: 0, score: 0 }, understand: { questions: 0, score: 0 }, apply: { questions: 0, score: 0 } };

      const knowAlloc = allocateQuestions(
        mc.know?.questions || 0,
        tf.know?.questions || 0,
        sa.know?.questions || 0,
        essay.know?.questions || 0
      );

      const understandAlloc = allocateQuestions(
        mc.understand?.questions || 0,
        tf.understand?.questions || 0,
        sa.understand?.questions || 0,
        essay.understand?.questions || 0
      );

      const applyAlloc = allocateQuestions(
        mc.apply?.questions || 0,
        tf.apply?.questions || 0,
        sa.apply?.questions || 0,
        essay.apply?.questions || 0
      );

      totalKnow += knowAlloc.count;
      totalUnderstand += understandAlloc.count;
      totalApply += applyAlloc.count;

      // Xây dựng yêu cầu cần đạt (chuẩn theo bài hoặc tạo tiêu chuẩn)
      const knowReq = unit.requirements?.know?.trim() || `Nhận biết được các khái niệm, định nghĩa và thành phần cơ bản trong ${unit.name}.`;
      const understandReq = unit.requirements?.understand?.trim() || `Hiểu, giải thích được vai trò, cấu trúc và nguyên lý hoạt động của ${unit.name}.`;
      const applyReq = unit.requirements?.apply?.trim() || `Vận dụng được kiến thức, kĩ năng để giải quyết các bài toán và tình huống thực tiễn liên quan đến ${unit.name}.`;

      rows.push({
        id: `spec_row_${topicIdx}_${unitIdx}`,
        stt: unitIdx === 0 ? topicStt : '',
        topic: unitIdx === 0 ? topic.topicName : '',
        unit: unit.name,
        requirements: {
          know: knowReq,
          understand: understandReq,
          apply: applyReq,
        },
        knowQuestions: knowAlloc.text,
        understandQuestions: understandAlloc.text,
        applyQuestions: applyAlloc.text,
        knowCount: knowAlloc.count,
        understandCount: understandAlloc.count,
        applyCount: applyAlloc.count,
      });
    });
  });

  const totalQuestions = totalKnow + totalUnderstand + totalApply;
  const percentKnow = totalQuestions > 0 ? `${Math.round((totalKnow / totalQuestions) * 100)}%` : '0%';
  const percentUnderstand = totalQuestions > 0 ? `${Math.round((totalUnderstand / totalQuestions) * 100)}%` : '0%';
  const percentApply = totalQuestions > 0 ? `${Math.round((totalApply / totalQuestions) * 100)}%` : '0%';

  return {
    rows,
    totalKnow,
    totalUnderstand,
    totalApply,
    totalQuestions,
    percentKnow,
    percentUnderstand,
    percentApply,
  };
}
