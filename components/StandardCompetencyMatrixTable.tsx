import React from 'react';
import { Topic } from '../types';
import { buildStandardMatrixFromTopics } from '../services/excelExportService';

interface StandardCompetencyMatrixTableProps {
  matrixData?: Topic[];
}

export const StandardCompetencyMatrixTable: React.FC<StandardCompetencyMatrixTableProps> = ({
  matrixData = [],
}) => {
  const stdData = React.useMemo(() => {
    return buildStandardMatrixFromTopics(matrixData);
  }, [matrixData]);

  const t1 = stdData.table1;
  const t2 = stdData.table2;

  const d1Rows = t2.d1Rows;
  const d2ChungRows = t2.d2ChungRows;
  const d2CSRow = t2.d2CSRow;
  const d2ICTRow = t2.d2ICTRow;
  const summary = t2.summary;

  return (
    <div className="space-y-8 bg-white p-4 sm:p-6 rounded-xl border border-slate-200 shadow-xs">
      
      {/* BẢNG 1: MA TRẬN PHÂN BỐ TỶ LỆ LỆNH HỎI THEO NĂNG LỰC VÀ CẤP ĐỘ TƯ DUY */}
      <div>
        <div className="text-center mb-3">
          <h2 className="text-lg sm:text-xl font-bold uppercase text-slate-900 tracking-wide">
            MA TRẬN PHÂN BỐ TỶ LỆ LỆNH HỎI THEO NĂNG LỰC VÀ CẤP ĐỘ TƯ DUY
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 italic">
            (Theo cấu trúc định dạng Đề thi Tốt nghiệp THPT môn Tin học từ năm 2025 - Bộ GD&ĐT)
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-full border-collapse border border-slate-800 text-xs sm:text-sm text-center">
            <thead>
              <tr className="bg-slate-100 font-bold text-slate-900">
                <th rowSpan={3} className="border border-slate-800 p-2 min-w-[120px]">Năng lực</th>
                <th colSpan={6} className="border border-slate-800 p-2">CÁC CẤP ĐỘ TƯ DUY</th>
              </tr>
              <tr className="bg-slate-100 font-bold text-slate-900">
                <th colSpan={3} className="border border-slate-800 p-1.5 bg-blue-50">Dạng 1 (Nhiều lựa chọn)</th>
                <th colSpan={3} className="border border-slate-800 p-1.5 bg-amber-50">Dạng 2 (Đúng - Sai)</th>
              </tr>
              <tr className="bg-slate-50 font-bold text-slate-800">
                <th className="border border-slate-800 p-1.5 w-20">Nhận biết</th>
                <th className="border border-slate-800 p-1.5 w-20">Thông hiểu</th>
                <th className="border border-slate-800 p-1.5 w-20">Vận dụng</th>
                <th className="border border-slate-800 p-1.5 w-20">Nhận biết</th>
                <th className="border border-slate-800 p-1.5 w-20">Thông hiểu</th>
                <th className="border border-slate-800 p-1.5 w-20">Vận dụng</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
              <tr>
                <td className="border border-slate-800 p-2 font-bold bg-slate-50 text-left pl-4">NLa</td>
                <td className="border border-slate-800 p-2 font-semibold">{t1.nla.d1.know || 0}</td>
                <td className="border border-slate-800 p-2 font-semibold">{t1.nla.d1.understand || 0}</td>
                <td className="border border-slate-800 p-2 font-semibold">{t1.nla.d1.apply || 0}</td>
                <td className="border border-slate-800 p-2 font-semibold">{t1.nla.d2.know || 0}</td>
                <td className="border border-slate-800 p-2 font-semibold">{t1.nla.d2.understand || 0}</td>
                <td className="border border-slate-800 p-2 font-semibold">{t1.nla.d2.apply || 0}</td>
              </tr>
              <tr>
                <td className="border border-slate-800 p-2 font-bold bg-slate-50 text-left pl-4">NLb</td>
                <td className="border border-slate-800 p-2 font-semibold">{t1.nlb.d1.know || 0}</td>
                <td className="border border-slate-800 p-2 font-semibold">{t1.nlb.d1.understand || 0}</td>
                <td className="border border-slate-800 p-2 font-semibold">{t1.nlb.d1.apply || 0}</td>
                <td className="border border-slate-800 p-2 text-slate-400">-</td>
                <td className="border border-slate-800 p-2 text-slate-400">-</td>
                <td className="border border-slate-800 p-2 text-slate-400">-</td>
              </tr>
              <tr>
                <td className="border border-slate-800 p-2 font-bold bg-slate-50 text-left pl-4">NLc</td>
                <td className="border border-slate-800 p-2 font-semibold">{t1.nlc.d1.know || 0}</td>
                <td className="border border-slate-800 p-2 font-semibold">{t1.nlc.d1.understand || 0}</td>
                <td className="border border-slate-800 p-2 font-semibold">{t1.nlc.d1.apply || 0}</td>
                <td className="border border-slate-800 p-2 font-semibold">
                  <div>{t1.nlc.d2Chung.know || 0}</div>
                  <div className="text-xs text-blue-700 font-bold">{t1.nlc.d2Rieng.know || 0} (R)</div>
                </td>
                <td className="border border-slate-800 p-2 font-semibold">
                  <div>{t1.nlc.d2Chung.understand || 0}</div>
                  <div className="text-xs text-blue-700 font-bold">{t1.nlc.d2Rieng.understand || 0} (R)</div>
                </td>
                <td className="border border-slate-800 p-2 font-semibold">
                  <div>{t1.nlc.d2Chung.apply || 0}</div>
                  <div className="text-xs text-blue-700 font-bold">{t1.nlc.d2Rieng.apply || 0} (R)</div>
                </td>
              </tr>
              <tr className="bg-slate-100 font-bold text-slate-900">
                <td className="border border-slate-800 p-2 text-left pl-4">Tổng</td>
                <td className="border border-slate-800 p-2">{t1.totals.d1.know}</td>
                <td className="border border-slate-800 p-2">{t1.totals.d1.understand}</td>
                <td className="border border-slate-800 p-2">{t1.totals.d1.apply}</td>
                <td className="border border-slate-800 p-2">{t1.totals.d2.know}</td>
                <td className="border border-slate-800 p-2">{t1.totals.d2.understand}</td>
                <td className="border border-slate-800 p-2">{t1.totals.d2.apply}</td>
              </tr>
              <tr className="bg-slate-100 font-bold text-slate-900">
                <td className="border border-slate-800 p-2 text-left pl-4">Tỉ lệ</td>
                <td className="border border-slate-800 p-2 text-blue-800">{t1.percentages.d1.know}</td>
                <td className="border border-slate-800 p-2 text-blue-800">{t1.percentages.d1.understand}</td>
                <td className="border border-slate-800 p-2 text-blue-800">{t1.percentages.d1.apply}</td>
                <td className="border border-slate-800 p-2 text-amber-800">{t1.percentages.d2.know}</td>
                <td className="border border-slate-800 p-2 text-amber-800">{t1.percentages.d2.understand}</td>
                <td className="border border-slate-800 p-2 text-amber-800">{t1.percentages.d2.apply}</td>
              </tr>
              <tr className="bg-slate-200 font-extrabold text-slate-900">
                <td className="border border-slate-800 p-2 text-left pl-4">Tổng Tỉ Lệ Phần</td>
                <td colSpan={3} className="border border-slate-800 p-2 text-blue-900 bg-blue-100">
                  Dạng 1: 60% ({t1.totals.d1.know + t1.totals.d1.understand + t1.totals.d1.apply} câu hỏi)
                </td>
                <td colSpan={3} className="border border-slate-800 p-2 text-amber-900 bg-amber-100">
                  Dạng 2: 40% ({t1.totals.d2.know + t1.totals.d2.understand + t1.totals.d2.apply} lệnh hỏi)
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <p className="mt-2 text-center text-xs sm:text-sm font-bold text-slate-800 italic">
          * Tổng hợp tỉ lệ tư duy toàn đề: <span className="text-blue-700">Nhận biết: {summary.percentTotal.know}</span>; <span className="text-emerald-700">Thông hiểu: {summary.percentTotal.understand}</span>; <span className="text-purple-700">Vận dụng: {summary.percentTotal.apply}</span> (Ghi chú: (R) là phần câu hỏi riêng tự chọn CS hoặc ICT).
        </p>
      </div>

      {/* BẢNG 2: MA TRẬN NỘI DUNG, NĂNG LỰC VÀ CẤP ĐỘ TƯ DUY (KÈM CHỈ BÁO) */}
      <div>
        <div className="text-center mb-3">
          <h2 className="text-lg sm:text-xl font-bold uppercase text-slate-900 tracking-wide">
            MA TRẬN NỘI DUNG, NĂNG LỰC VÀ CẤP ĐỘ TƯ DUY (kèm chỉ báo)
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 italic">
            (Bảng ma trận đặc tả chi tiết gắn mã chỉ báo AC, BC, CC theo Quyết định của Bộ GD&ĐT)
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-full border-collapse border border-slate-800 text-xs sm:text-sm">
            <thead>
              <tr className="bg-slate-100 font-bold text-slate-900 text-center">
                <th rowSpan={3} className="border border-slate-800 p-2 w-24">Dạng thức</th>
                <th rowSpan={3} className="border border-slate-800 p-2 min-w-[200px]">Chủ đề</th>
                <th colSpan={9} className="border border-slate-800 p-2">Năng lực tin học</th>
                <th colSpan={3} rowSpan={2} className="border border-slate-800 p-2 bg-slate-200">Tổng số</th>
              </tr>
              <tr className="bg-slate-100 font-bold text-slate-900 text-center">
                <th colSpan={3} className="border border-slate-800 p-1.5 bg-blue-50">
                  Sử dụng và quản lý các phương tiện CNTT & TT (NLa)
                </th>
                <th colSpan={3} className="border border-slate-800 p-1.5 bg-orange-50">
                  Ứng xử phù hợp trong môi trường số (NLb)
                </th>
                <th colSpan={3} className="border border-slate-800 p-1.5 bg-purple-50">
                  Giải quyết vấn đề với sự hỗ trợ của máy tính (NLc)
                </th>
              </tr>
              <tr className="bg-slate-50 font-bold text-slate-800 text-center">
                {/* NLa */}
                <th className="border border-slate-800 p-1 w-10">B</th>
                <th className="border border-slate-800 p-1 w-10">H</th>
                <th className="border border-slate-800 p-1 w-10">V</th>
                {/* NLb */}
                <th className="border border-slate-800 p-1 w-10">B</th>
                <th className="border border-slate-800 p-1 w-10">H</th>
                <th className="border border-slate-800 p-1 w-10">V</th>
                {/* NLc */}
                <th className="border border-slate-800 p-1 w-14">B</th>
                <th className="border border-slate-800 p-1 w-14">H</th>
                <th className="border border-slate-800 p-1 w-16">V</th>
                {/* Tổng số */}
                <th className="border border-slate-800 p-1 w-10 bg-slate-200">B</th>
                <th className="border border-slate-800 p-1 w-10 bg-slate-200">H</th>
                <th className="border border-slate-800 p-1 w-10 bg-slate-200">V</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
              
              {/* DẠNG THỨC 1 */}
              {d1Rows.map((row, idx) => {
                const totalB = row.nla.knowCount + row.nlb.knowCount + row.nlc.knowCount;
                const totalH = row.nla.understandCount + row.nlb.understandCount + row.nlc.understandCount;
                const totalV = row.nla.applyCount + row.nlb.applyCount + row.nlc.applyCount;
                return (
                  <tr key={`d1_${idx}`} className="hover:bg-slate-50">
                    {idx === 0 && (
                      <td rowSpan={d1Rows.length} className="border border-slate-800 p-2 font-bold text-center bg-slate-100">
                        Dạng thức 1
                      </td>
                    )}
                    <td className="border border-slate-800 p-2 whitespace-pre-line font-medium text-slate-800">
                      {row.topicName}
                    </td>
                    {/* NLa */}
                    <td className="border border-slate-800 p-1 text-center whitespace-pre-line text-xs">
                      {row.nla.know}
                    </td>
                    <td className="border border-slate-800 p-1 text-center whitespace-pre-line text-xs">
                      {row.nla.understand}
                    </td>
                    <td className="border border-slate-800 p-1 text-center whitespace-pre-line text-xs">
                      {row.nla.apply}
                    </td>
                    {/* NLb */}
                    <td className="border border-slate-800 p-1 text-center whitespace-pre-line text-xs">
                      {row.nlb.know}
                    </td>
                    <td className="border border-slate-800 p-1 text-center whitespace-pre-line text-xs">
                      {row.nlb.understand}
                    </td>
                    <td className="border border-slate-800 p-1 text-center whitespace-pre-line text-xs">
                      {row.nlb.apply}
                    </td>
                    {/* NLc */}
                    <td className="border border-slate-800 p-1 text-center whitespace-pre-line text-xs">
                      {row.nlc.know}
                    </td>
                    <td className="border border-slate-800 p-1 text-center whitespace-pre-line text-xs">
                      {row.nlc.understand}
                    </td>
                    <td className="border border-slate-800 p-1 text-center whitespace-pre-line text-xs">
                      {row.nlc.apply}
                    </td>
                    {/* Tổng số */}
                    <td className="border border-slate-800 p-1 text-center font-bold bg-slate-50">
                      {totalB > 0 ? totalB : ''}
                    </td>
                    <td className="border border-slate-800 p-1 text-center font-bold bg-slate-50">
                      {totalH > 0 ? totalH : ''}
                    </td>
                    <td className="border border-slate-800 p-1 text-center font-bold bg-slate-50">
                      {totalV > 0 ? totalV : ''}
                    </td>
                  </tr>
                );
              })}

              {/* D2 CHUNG */}
              {d2ChungRows.map((row, idx) => {
                const totalB = row.nla.knowCount + row.nlb.knowCount + row.nlc.knowCount;
                const totalH = row.nla.understandCount + row.nlb.understandCount + row.nlc.understandCount;
                const totalV = row.nla.applyCount + row.nlb.applyCount + row.nlc.applyCount;
                return (
                  <tr key={`d2c_${idx}`} className="hover:bg-slate-50">
                    {idx === 0 && (
                      <td rowSpan={d2ChungRows.length} className="border border-slate-800 p-2 font-bold text-center bg-slate-100">
                        D2 Chung
                      </td>
                    )}
                    <td className="border border-slate-800 p-2 whitespace-pre-line font-medium text-slate-800">
                      {row.topicName}
                    </td>
                    {/* NLa */}
                    <td className="border border-slate-800 p-1 text-center whitespace-pre-line text-xs">
                      {row.nla.know}
                    </td>
                    <td className="border border-slate-800 p-1 text-center whitespace-pre-line text-xs">
                      {row.nla.understand}
                    </td>
                    <td className="border border-slate-800 p-1 text-center whitespace-pre-line text-xs">
                      {row.nla.apply}
                    </td>
                    {/* NLb */}
                    <td className="border border-slate-800 p-1 text-center whitespace-pre-line text-xs">
                      {row.nlb.know}
                    </td>
                    <td className="border border-slate-800 p-1 text-center whitespace-pre-line text-xs">
                      {row.nlb.understand}
                    </td>
                    <td className="border border-slate-800 p-1 text-center whitespace-pre-line text-xs">
                      {row.nlb.apply}
                    </td>
                    {/* NLc */}
                    <td className="border border-slate-800 p-1 text-center whitespace-pre-line text-xs">
                      {row.nlc.know}
                    </td>
                    <td className="border border-slate-800 p-1 text-center whitespace-pre-line text-xs">
                      {row.nlc.understand}
                    </td>
                    <td className="border border-slate-800 p-1 text-center whitespace-pre-line text-xs">
                      {row.nlc.apply}
                    </td>
                    {/* Tổng số */}
                    <td className="border border-slate-800 p-1 text-center font-bold bg-slate-50">
                      {totalB > 0 ? totalB : ''}
                    </td>
                    <td className="border border-slate-800 p-1 text-center font-bold bg-slate-50">
                      {totalH > 0 ? totalH : ''}
                    </td>
                    <td className="border border-slate-800 p-1 text-center font-bold bg-slate-50">
                      {totalV > 0 ? totalV : ''}
                    </td>
                  </tr>
                );
              })}

              {/* D2 (CS) - NỀN VÀNG NHƯ FILE PDF */}
              {d2CSRow && (
                <tr className="bg-yellow-200/80 hover:bg-yellow-200 transition-colors">
                  <td className="border border-slate-800 p-2 font-bold text-center bg-yellow-300/80">
                    D2 (CS)
                  </td>
                  <td className="border border-slate-800 p-2 whitespace-pre-line font-medium text-slate-900">
                    {d2CSRow.topicName}
                  </td>
                  <td className="border border-slate-800 p-1 text-center whitespace-pre-line text-xs"></td>
                  <td className="border border-slate-800 p-1 text-center whitespace-pre-line text-xs"></td>
                  <td className="border border-slate-800 p-1 text-center whitespace-pre-line text-xs"></td>
                  <td className="border border-slate-800 p-1 text-center whitespace-pre-line text-xs"></td>
                  <td className="border border-slate-800 p-1 text-center whitespace-pre-line text-xs"></td>
                  <td className="border border-slate-800 p-1 text-center whitespace-pre-line text-xs"></td>
                  <td className="border border-slate-800 p-1 text-center whitespace-pre-line text-xs font-semibold">
                    {d2CSRow.nlc.know}
                  </td>
                  <td className="border border-slate-800 p-1 text-center whitespace-pre-line text-xs font-semibold">
                    {d2CSRow.nlc.understand}
                  </td>
                  <td className="border border-slate-800 p-1 text-center whitespace-pre-line text-xs font-semibold">
                    {d2CSRow.nlc.apply}
                  </td>
                  <td className="border border-slate-800 p-1 text-center font-bold bg-yellow-300/90">
                    {d2CSRow.nlc.knowCount || ''}
                  </td>
                  <td className="border border-slate-800 p-1 text-center font-bold bg-yellow-300/90">
                    {d2CSRow.nlc.understandCount || ''}
                  </td>
                  <td className="border border-slate-800 p-1 text-center font-bold bg-yellow-300/90">
                    {d2CSRow.nlc.applyCount || ''}
                  </td>
                </tr>
              )}

              {/* D2 (ICT) - NỀN XANH NHẠT NHƯ FILE PDF */}
              {d2ICTRow && (
                <tr className="bg-sky-100/90 hover:bg-sky-100 transition-colors">
                  <td className="border border-slate-800 p-2 font-bold text-center bg-sky-200">
                    D2 (ICT)
                  </td>
                  <td className="border border-slate-800 p-2 whitespace-pre-line font-medium text-slate-900">
                    {d2ICTRow.topicName}
                  </td>
                  <td className="border border-slate-800 p-1 text-center whitespace-pre-line text-xs"></td>
                  <td className="border border-slate-800 p-1 text-center whitespace-pre-line text-xs"></td>
                  <td className="border border-slate-800 p-1 text-center whitespace-pre-line text-xs"></td>
                  <td className="border border-slate-800 p-1 text-center whitespace-pre-line text-xs"></td>
                  <td className="border border-slate-800 p-1 text-center whitespace-pre-line text-xs"></td>
                  <td className="border border-slate-800 p-1 text-center whitespace-pre-line text-xs"></td>
                  <td className="border border-slate-800 p-1 text-center whitespace-pre-line text-xs font-semibold">
                    {d2ICTRow.nlc.know}
                  </td>
                  <td className="border border-slate-800 p-1 text-center whitespace-pre-line text-xs font-semibold">
                    {d2ICTRow.nlc.understand}
                  </td>
                  <td className="border border-slate-800 p-1 text-center whitespace-pre-line text-xs font-semibold">
                    {d2ICTRow.nlc.apply}
                  </td>
                  <td className="border border-slate-800 p-1 text-center font-bold bg-sky-200">
                    {d2ICTRow.nlc.knowCount || ''}
                  </td>
                  <td className="border border-slate-800 p-1 text-center font-bold bg-sky-200">
                    {d2ICTRow.nlc.understandCount || ''}
                  </td>
                  <td className="border border-slate-800 p-1 text-center font-bold bg-sky-200">
                    {d2ICTRow.nlc.applyCount || ''}
                  </td>
                </tr>
              )}

              {/* TỔNG KẾT: SỐ LƯỢNG */}
              <tr className="bg-slate-200 font-bold text-slate-900">
                <td colSpan={2} className="border border-slate-800 p-2 text-left pl-4">
                  Số lượng:
                </td>
                {/* NLa */}
                <td className="border border-slate-800 p-1.5 text-center">{summary.nla.know}</td>
                <td className="border border-slate-800 p-1.5 text-center">{summary.nla.understand}</td>
                <td className="border border-slate-800 p-1.5 text-center">{summary.nla.apply}</td>
                {/* NLb */}
                <td className="border border-slate-800 p-1.5 text-center">{summary.nlb.know}</td>
                <td className="border border-slate-800 p-1.5 text-center">{summary.nlb.understand}</td>
                <td className="border border-slate-800 p-1.5 text-center">{summary.nlb.apply}</td>
                {/* NLc */}
                <td className="border border-slate-800 p-1.5 text-center">{summary.nlc.know}</td>
                <td className="border border-slate-800 p-1.5 text-center">{summary.nlc.understand}</td>
                <td className="border border-slate-800 p-1.5 text-center">{summary.nlc.apply}</td>
                {/* Tổng số */}
                <td className="border border-slate-800 p-1.5 text-center font-extrabold text-blue-900 bg-slate-300">
                  {summary.total.know}
                </td>
                <td className="border border-slate-800 p-1.5 text-center font-extrabold text-blue-900 bg-slate-300">
                  {summary.total.understand}
                </td>
                <td className="border border-slate-800 p-1.5 text-center font-extrabold text-blue-900 bg-slate-300">
                  {summary.total.apply}
                </td>
              </tr>

              {/* TỔNG KẾT: PHẦN TRĂM */}
              <tr className="bg-slate-200 font-bold text-slate-900">
                <td colSpan={2} className="border border-slate-800 p-2 text-left pl-4">
                  Phần trăm:
                </td>
                <td colSpan={3} className="border border-slate-800 p-1.5 text-center text-blue-800 bg-blue-50/70">
                  {summary.percentNLa}
                </td>
                <td colSpan={3} className="border border-slate-800 p-1.5 text-center text-orange-800 bg-orange-50/70">
                  {summary.percentNLb}
                </td>
                <td colSpan={3} className="border border-slate-800 p-1.5 text-center text-purple-800 bg-purple-50/70">
                  {summary.percentNLc}
                </td>
                <td className="border border-slate-800 p-1.5 text-center font-extrabold text-emerald-900 bg-slate-300">
                  {summary.percentTotal.know}
                </td>
                <td className="border border-slate-800 p-1.5 text-center font-extrabold text-emerald-900 bg-slate-300">
                  {summary.percentTotal.understand}
                </td>
                <td className="border border-slate-800 p-1.5 text-center font-extrabold text-emerald-900 bg-slate-300">
                  {summary.percentTotal.apply}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

