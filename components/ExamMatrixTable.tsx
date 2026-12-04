import React, { useState, useEffect } from 'react';
import { Topic, CellData, MatrixTotals, ScoreConfig, KnowledgeUnit } from '../types';

interface ExamMatrixTableProps {
  data: Topic[];
  totals: MatrixTotals;
  scoreConfig: ScoreConfig;
  onCellChange: (
    topicIndex: number,
    unitIndex: number,
    qType: keyof KnowledgeUnit['levels'],
    cLevel: keyof KnowledgeUnit['levels']['mc'],
    newQuestionCount: number
  ) => void;
}

const toRoman = (num: number): string => {
    const map = [
        { value: 1000, symbol: 'M' }, { value: 900, symbol: 'CM' },
        { value: 500, symbol: 'D' }, { value: 400, symbol: 'CD' },
        { value: 100, symbol: 'C' }, { value: 90, symbol: 'XC' },
        { value: 50, symbol: 'L' }, { value: 40, symbol: 'XL' },
        { value: 10, symbol: 'X' }, { value: 9, symbol: 'IX' },
        { value: 5, symbol: 'V' }, { value: 4, symbol: 'IV' },
        { value: 1, symbol: 'I' },
    ];
    let result = '';
    for (const { value, symbol } of map) {
        while (num >= value) {
            result += symbol;
            num -= value;
        }
    }
    return result || '';
};

const EditableLevelCell: React.FC<{
  cell: CellData;
  onChange: (newValue: number) => void;
}> = ({ cell, onChange }) => {
  const [inputValue, setInputValue] = useState(cell.questions.toString());

  useEffect(() => {
    setInputValue(cell.questions.toString());
  }, [cell.questions]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setInputValue(e.target.value);
  };

  const handleBlur = () => {
    const value = parseInt(inputValue, 10);
    if (!isNaN(value) && value >= 0 && value !== cell.questions) {
      onChange(value);
    } else {
      setInputValue(cell.questions.toString());
    }
  };

  return (
    <td className="border border-gray-300 p-1 text-center text-xs sm:text-sm">
      <input
        type="number"
        min="0"
        value={inputValue}
        onChange={handleInputChange}
        onBlur={handleBlur}
        onKeyDown={(e) => { if (e.key === 'Enter') (e.target as HTMLInputElement).blur(); }}
        className="w-14 text-center font-semibold bg-yellow-50 border border-gray-300 focus:ring-2 focus:ring-blue-500 rounded shadow-inner"
        aria-label="Số câu hỏi"
      />
      <div className="text-blue-600 font-medium">{cell.score > 0 ? `(${Number(cell.score.toFixed(2))})` : ''}</div>
    </td>
  );
};

const TotalCell: React.FC<{ value: number | string, isScore?: boolean }> = ({ value, isScore = false }) => (
    <td className={`border border-gray-300 p-1 text-center text-xs sm:text-sm font-bold ${isScore ? 'text-red-600' : ''}`}>
        {typeof value === 'number' ? Number(value.toFixed(2)) : value}
    </td>
);

const ExamMatrixTable: React.FC<ExamMatrixTableProps> = ({ data, totals, scoreConfig, onCellChange }) => {
  const showSa = scoreConfig.sa > 0;
  const showEssay = scoreConfig.essay > 0;

  const calculateTopicTotals = (topic: Topic) => {
    const total = {
      know: { questions: 0, score: 0 },
      understand: { questions: 0, score: 0 },
      apply: { questions: 0, score: 0 },
      totalScore: 0,
    };

    topic.units.forEach(unit => {
      Object.values(unit.levels).forEach(type => {
        total.know.questions += type.know.questions;
        total.know.score += type.know.score;
        total.understand.questions += type.understand.questions;
        total.understand.score += type.understand.score;
        total.apply.questions += type.apply.questions;
        total.apply.score += type.apply.score;
      });
    });
    total.totalScore = total.know.score + total.understand.score + total.apply.score;
    return total;
  };

  const grandTotalScore = parseFloat(totals.totalScores.scorePercentage) || 1;

  const tnkqColSpan = 6 + (showSa ? 3 : 0);
  const mucDoDanhGiaColSpan = tnkqColSpan + (showEssay ? 3 : 0);
  
  return (
    <div className="space-y-4">
      {/* MA TRẬN CHI TIẾT THEO BÀI HỌC */}
      <div className="overflow-x-auto bg-white rounded-xl border border-slate-300 p-3 shadow-xs">
        <table className="min-w-full border-collapse border border-gray-400 bg-white">
          <thead className="bg-blue-100 text-blue-900 font-bold">
            {/* Row 1 */}
            <tr>
              <th rowSpan={4} className="border border-gray-300 p-2 w-12">STT</th>
              <th rowSpan={4} className="border border-gray-300 p-2 min-w-[150px]">Tên chủ đề/Chương</th>
              <th rowSpan={4} className="border border-gray-300 p-2 min-w-[200px]">Nội dung/Đơn vị kiến thức</th>
              <th colSpan={mucDoDanhGiaColSpan} className="border border-gray-300 p-2">Mức độ đánh giá</th>
              <th colSpan={3} rowSpan={2} className="border border-gray-300 p-2">Tổng</th>
              <th rowSpan={4} className="border border-gray-300 p-2 min-w-[80px]">Tỉ lệ % điểm</th>
            </tr>
            {/* Row 2 */}
            <tr>
              <th colSpan={tnkqColSpan} className="border border-gray-300 p-2">Trắc nghiệm khách quan (TNKQ)</th>
              {showEssay && <th colSpan={3} className="border border-gray-300 p-2">Tự luận (TL)</th>}
            </tr>
            {/* Row 3 */}
            <tr>
              <th colSpan={3} className="border border-gray-300 p-2">Nhiều lựa chọn (D1)</th>
              <th colSpan={3} className="border border-gray-300 p-2">Đúng - Sai (D2)</th>
              {showSa && <th colSpan={3} className="border border-gray-300 p-2">Trả lời ngắn (D3)</th>}
              {showEssay && <th rowSpan={2} className="border border-gray-300 p-1">Biết</th>}
              {showEssay && <th rowSpan={2} className="border border-gray-300 p-1">Hiểu</th>}
              {showEssay && <th rowSpan={2} className="border border-gray-300 p-1">Vận dụng</th>}
              <th rowSpan={2} className="border border-gray-300 p-1">Biết</th>
              <th rowSpan={2} className="border border-gray-300 p-1">Hiểu</th>
              <th rowSpan={2} className="border border-gray-300 p-1">Vận dụng</th>
            </tr>
            {/* Row 4 */}
            <tr>
              <th className="border border-gray-300 p-1">Biết</th>
              <th className="border border-gray-300 p-1">Hiểu</th>
              <th className="border border-gray-300 p-1">Vận dụng</th>
              <th className="border border-gray-300 p-1">Biết</th>
              <th className="border border-gray-300 p-1">Hiểu</th>
              <th className="border border-gray-300 p-1">Vận dụng</th>
              {showSa && <th className="border border-gray-300 p-1">Biết</th>}
              {showSa && <th className="border border-gray-300 p-1">Hiểu</th>}
              {showSa && <th className="border border-gray-300 p-1">Vận dụng</th>}
            </tr>
          </thead>
          <tbody>
            {data.map((topic, topicIndex) => {
              const topicTotals = calculateTopicTotals(topic);
              return (
                <React.Fragment key={topicIndex}>
                  <tr className="bg-gray-100 font-semibold">
                    <td className="border border-gray-300 p-2 text-center">{toRoman(topicIndex + 1)}</td>
                    <td colSpan={2} className="border border-gray-300 p-2">{topic.topicName}</td>
                    <td colSpan={mucDoDanhGiaColSpan} className="border border-gray-300 p-2"></td>
                     <td className="border border-gray-300 p-1 text-center">
                         {topicTotals.know.questions > 0 ? topicTotals.know.questions : ''}<br/>
                         <span className="text-blue-600">{topicTotals.know.score > 0 ? `(${Number(topicTotals.know.score.toFixed(2))})` : ''}</span>
                     </td>
                     <td className="border border-gray-300 p-1 text-center">
                         {topicTotals.understand.questions > 0 ? topicTotals.understand.questions : ''}<br/>
                         <span className="text-blue-600">{topicTotals.understand.score > 0 ? `(${Number(topicTotals.understand.score.toFixed(2))})` : ''}</span>
                     </td>
                     <td className="border border-gray-300 p-1 text-center">
                         {topicTotals.apply.questions > 0 ? topicTotals.apply.questions : ''}<br/>
                         <span className="text-blue-600">{topicTotals.apply.score > 0 ? `(${Number(topicTotals.apply.score.toFixed(2))})` : ''}</span>
                     </td>
                    <td className="border border-gray-300 p-2 text-center text-red-600 font-bold">{`${Math.round((topicTotals.totalScore / grandTotalScore) * 100)}%`}</td>
                  </tr>
                  {topic.units.map((unit, unitIndex) => {
                      const unitTotals = {
                          know: unit.levels.mc.know.questions + unit.levels.tf.know.questions + (showSa ? unit.levels.sa.know.questions : 0) + (showEssay ? unit.levels.essay.know.questions : 0),
                          knowScore: unit.levels.mc.know.score + unit.levels.tf.know.score + (showSa ? unit.levels.sa.know.score : 0) + (showEssay ? unit.levels.essay.know.score : 0),
                          understand: unit.levels.mc.understand.questions + unit.levels.tf.understand.questions + (showSa ? unit.levels.sa.understand.questions : 0) + (showEssay ? unit.levels.essay.understand.questions : 0),
                          understandScore: unit.levels.mc.understand.score + unit.levels.tf.understand.score + (showSa ? unit.levels.sa.understand.score : 0) + (showEssay ? unit.levels.essay.understand.score : 0),
                          apply: unit.levels.mc.apply.questions + unit.levels.tf.apply.questions + (showSa ? unit.levels.sa.apply.questions : 0) + (showEssay ? unit.levels.essay.apply.questions : 0),
                          applyScore: unit.levels.mc.apply.score + unit.levels.tf.apply.score + (showSa ? unit.levels.sa.apply.score : 0) + (showEssay ? unit.levels.essay.apply.score : 0)
                      };
                      return (
                        <tr key={unit.name} className="hover:bg-yellow-50">
                          <td className="border border-gray-300 p-2 text-center">{unitIndex + 1}</td>
                          <td className="border border-gray-300 p-2"></td>
                          <td className="border border-gray-300 p-2">{unit.name}</td>
                          <EditableLevelCell cell={unit.levels.mc.know} onChange={(v) => onCellChange(topicIndex, unitIndex, 'mc', 'know', v)} />
                          <EditableLevelCell cell={unit.levels.mc.understand} onChange={(v) => onCellChange(topicIndex, unitIndex, 'mc', 'understand', v)} />
                          <EditableLevelCell cell={unit.levels.mc.apply} onChange={(v) => onCellChange(topicIndex, unitIndex, 'mc', 'apply', v)} />
                          <EditableLevelCell cell={unit.levels.tf.know} onChange={(v) => onCellChange(topicIndex, unitIndex, 'tf', 'know', v)} />
                          <EditableLevelCell cell={unit.levels.tf.understand} onChange={(v) => onCellChange(topicIndex, unitIndex, 'tf', 'understand', v)} />
                          <EditableLevelCell cell={unit.levels.tf.apply} onChange={(v) => onCellChange(topicIndex, unitIndex, 'tf', 'apply', v)} />
                          {showSa && <EditableLevelCell cell={unit.levels.sa.know} onChange={(v) => onCellChange(topicIndex, unitIndex, 'sa', 'know', v)} />}
                          {showSa && <EditableLevelCell cell={unit.levels.sa.understand} onChange={(v) => onCellChange(topicIndex, unitIndex, 'sa', 'understand', v)} />}
                          {showSa && <EditableLevelCell cell={unit.levels.sa.apply} onChange={(v) => onCellChange(topicIndex, unitIndex, 'sa', 'apply', v)} />}
                          {showEssay && <EditableLevelCell cell={unit.levels.essay.know} onChange={(v) => onCellChange(topicIndex, unitIndex, 'essay', 'know', v)} />}
                          {showEssay && <EditableLevelCell cell={unit.levels.essay.understand} onChange={(v) => onCellChange(topicIndex, unitIndex, 'essay', 'understand', v)} />}
                          {showEssay && <EditableLevelCell cell={unit.levels.essay.apply} onChange={(v) => onCellChange(topicIndex, unitIndex, 'essay', 'apply', v)} />}
                          <td className="border border-gray-300 p-1 text-center">
                              {unitTotals.know > 0 ? unitTotals.know : ''}<br/>
                              <span className="text-blue-600">{unitTotals.knowScore > 0 ? `(${Number(unitTotals.knowScore.toFixed(2))})` : ''}</span>
                          </td>
                          <td className="border border-gray-300 p-1 text-center">
                               {unitTotals.understand > 0 ? unitTotals.understand : ''}<br/>
                              <span className="text-blue-600">{unitTotals.understandScore > 0 ? `(${Number(unitTotals.understandScore.toFixed(2))})` : ''}</span>
                          </td>
                          <td className="border border-gray-300 p-1 text-center">
                               {unitTotals.apply > 0 ? unitTotals.apply : ''}<br/>
                              <span className="text-blue-600">{unitTotals.applyScore > 0 ? `(${Number(unitTotals.applyScore.toFixed(2))})` : ''}</span>
                          </td>
                          <td className="border border-gray-300 p-2"></td>
                        </tr>
                      );
                  })}
                </React.Fragment>
              );
            })}
            {/* Total Rows */}
            <tr className="bg-blue-100 font-bold text-blue-900">
              <td colSpan={3} className="border border-gray-300 p-2 text-center">Tổng số câu</td>
              <TotalCell value={totals.totalQuestions.mc.know} /><TotalCell value={totals.totalQuestions.mc.understand} /><TotalCell value={totals.totalQuestions.mc.apply} />
              <TotalCell value={totals.totalQuestions.tf.know} /><TotalCell value={totals.totalQuestions.tf.understand} /><TotalCell value={totals.totalQuestions.tf.apply} />
              {showSa && <><TotalCell value={totals.totalQuestions.sa.know} /><TotalCell value={totals.totalQuestions.sa.understand} /><TotalCell value={totals.totalQuestions.sa.apply} /></>}
              {showEssay && <><TotalCell value={totals.totalQuestions.essay.know} /><TotalCell value={totals.totalQuestions.essay.understand} /><TotalCell value={totals.totalQuestions.essay.apply} /></>}
              <TotalCell value={totals.totalQuestions.total.know} /><TotalCell value={totals.totalQuestions.total.understand} /><TotalCell value={totals.totalQuestions.total.apply} />
              <td className="border border-gray-300 text-center">{Object.values(totals.totalQuestions.total).reduce((a, b) => (a as number) + (b as number), 0)}</td>
            </tr>
            <tr className="bg-blue-100 font-bold text-blue-900">
              <td colSpan={3} className="border border-gray-300 p-2 text-center">Tổng số điểm</td>
              <TotalCell value={totals.totalScores.mc.know} isScore /><TotalCell value={totals.totalScores.mc.understand} isScore /><TotalCell value={totals.totalScores.mc.apply} isScore />
              <TotalCell value={totals.totalScores.tf.know} isScore /><TotalCell value={totals.totalScores.tf.understand} isScore /><TotalCell value={totals.totalScores.tf.apply} isScore />
              {showSa && <><TotalCell value={totals.totalScores.sa.know} isScore /><TotalCell value={totals.totalScores.sa.understand} isScore /><TotalCell value={totals.totalScores.sa.apply} isScore /></>}
              {showEssay && <><TotalCell value={totals.totalScores.essay.know} isScore /><TotalCell value={totals.totalScores.essay.understand} isScore /><TotalCell value={totals.totalScores.essay.apply} isScore /></>}
              <TotalCell value={totals.totalScores.total.know} isScore /><TotalCell value={totals.totalScores.total.understand} isScore /><TotalCell value={totals.totalScores.total.apply} isScore />
              <TotalCell value={totals.totalScores.scorePercentage} isScore />
            </tr>
            <tr className="bg-blue-100 font-bold text-blue-900">
              <td colSpan={3} className="border border-gray-300 p-2 text-center">Tỉ lệ %</td>
              <TotalCell value={totals.percentage.mc.know} /><TotalCell value={totals.percentage.mc.understand} /><TotalCell value={totals.percentage.mc.apply} />
              <TotalCell value={totals.percentage.tf.know} /><TotalCell value={totals.percentage.tf.understand} /><TotalCell value={totals.percentage.tf.apply} />
              {showSa && <><TotalCell value={totals.percentage.sa.know} /><TotalCell value={totals.percentage.sa.understand} /><TotalCell value={totals.percentage.sa.apply} /></>}
              {showEssay && <><TotalCell value={totals.percentage.essay.know} /><TotalCell value={totals.percentage.essay.understand} /><TotalCell value={totals.percentage.essay.apply} /></>}
              <TotalCell value={totals.percentage.total.know} /><TotalCell value={totals.percentage.total.understand} /><TotalCell value={totals.percentage.total.apply} />
              <TotalCell value={totals.percentage.scorePercentage} />
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default ExamMatrixTable;
