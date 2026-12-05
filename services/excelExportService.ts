import ExcelJS from 'exceljs';
import { saveAs } from 'file-saver';
import { Topic, CellData, MatrixTotals, TotalRow, ScoreConfig } from '../types';
import { generateSpecificationFromMatrix } from './specificationService';

const toRoman = (num: number): string => {
  const map = [
    { value: 1000, symbol: 'M' }, { value: 900, symbol: 'CM' },
    { value: 500, symbol: 'D' }, { value: 400, symbol: 'CD' },
    { value: 100, symbol: 'C' }, { value: 90, symbol: 'XC' },
    { value: 50, symbol: 'L' }, { value: 40, symbol: 'XL' },
    { value: 10, symbol: 'X' }, { value: 9, symbol: 'IX' },
    { value: 5, symbol: 'V' }, { value: 4, symbol: 'IV' },
    { value: 1, symbol: 'I' }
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

const BORDER_ALL_THIN: Partial<ExcelJS.Borders> = {
  top: { style: 'thin', color: { argb: 'FF000000' } },
  left: { style: 'thin', color: { argb: 'FF000000' } },
  bottom: { style: 'thin', color: { argb: 'FF000000' } },
  right: { style: 'thin', color: { argb: 'FF000000' } },
};

/**
 * Xuất Bản đặc tả Excel từ Ma trận bài học được người dùng chọn:
 * - Font: Times New Roman, Size 12pt
 * - Kẻ viền (border) đen toàn bộ các ô
 * - Đầy đủ các cột: TT, Chương/Chủ đề, Nội dung/Đơn vị kiến thức, Mức độ đánh giá, Số câu hỏi (Biết, Hiểu, Vận dụng)
 * - Đầy đủ dòng Tổng và Tỉ lệ %
 */
export async function exportSpecificationToExcel(
  matrixData: Topic[],
  selectedGrade: string | string[],
  scoreConfig?: ScoreConfig
) {
  const specSummary = generateSpecificationFromMatrix(matrixData);
  const gradeStr = Array.isArray(selectedGrade) ? selectedGrade.join(', ') : selectedGrade;

  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'Hệ thống Quản lý Đề thi';
  workbook.created = new Date();

  // ==========================================
  // SHEET 1: BẢN ĐẶC TẢ THEO BÀI HỌC ĐƯỢC CHỌN
  // ==========================================
  const ws = workbook.addWorksheet('BanDacTa_DeThi', {
    pageSetup: {
      orientation: 'landscape',
      paperSize: 9, // A4
      fitToPage: true,
      fitToWidth: 1,
      fitToHeight: 0,
      margins: { left: 0.5, right: 0.5, top: 0.5, bottom: 0.5, header: 0.3, footer: 0.3 }
    }
  });

  // Đặt độ rộng các cột
  ws.columns = [
    { key: 'tt', width: 8 },
    { key: 'topic', width: 25 },
    { key: 'unit', width: 26 },
    { key: 'eval', width: 68 },
    { key: 'know', width: 14 },
    { key: 'understand', width: 14 },
    { key: 'apply', width: 14 },
  ];

  // 1. Tiêu đề
  const r1 = ws.addRow(['BẢN ĐẶC TẢ ĐỀ THI ĐÁNH GIÁ NĂNG LỰC MÔN TIN HỌC', '', '', '', '', '', '']);
  ws.mergeCells('A1:G1');
  r1.getCell(1).font = { name: 'Times New Roman', size: 14, bold: true };
  r1.getCell(1).alignment = { horizontal: 'center', vertical: 'middle' };
  r1.height = 25;

  const r2 = ws.addRow([`KHỐI LỚP: ${gradeStr} • NĂM HỌC 2025 - 2026`, '', '', '', '', '', '']);
  ws.mergeCells('A2:G2');
  r2.getCell(1).font = { name: 'Times New Roman', size: 12, bold: true };
  r2.getCell(1).alignment = { horizontal: 'center', vertical: 'middle' };
  r2.height = 20;

  // Dòng trống
  const r3 = ws.addRow(['', '', '', '', '', '', '']);
  r3.height = 8;

  // 2. Header bảng (Row 4 & Row 5)
  const r4 = ws.addRow([
    'TT',
    'Chương/Chủ đề',
    'Nội dung/Đơn vị kiến thức',
    'Mức độ đánh giá',
    'Số câu hỏi theo các mức độ nhận thức',
    '',
    ''
  ]);
  r4.height = 28;

  const r5 = ws.addRow([
    '',
    '',
    '',
    '',
    'Biết',
    'Hiểu',
    'Vận dụng'
  ]);
  r5.height = 24;

  // Merge headers
  ws.mergeCells('A4:A5');
  ws.mergeCells('B4:B5');
  ws.mergeCells('C4:C5');
  ws.mergeCells('D4:D5');
  ws.mergeCells('E4:G4');

  // Format Header cells
  for (let rowNum = 4; rowNum <= 5; rowNum++) {
    const row = ws.getRow(rowNum);
    for (let colNum = 1; colNum <= 7; colNum++) {
      const cell = row.getCell(colNum);
      cell.font = { name: 'Times New Roman', size: 12, bold: true };
      cell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
      cell.border = BORDER_ALL_THIN;
    }
  }

  // 3. Render các dòng dữ liệu từ các bài học được chọn
  specSummary.rows.forEach((item) => {
    const parts: string[] = [];
    if (item.requirements.know) {
      parts.push(`Nhận biết – ${item.requirements.know}`);
    }
    if (item.requirements.understand) {
      parts.push(`Thông hiểu – ${item.requirements.understand}`);
    }
    if (item.requirements.apply) {
      parts.push(`Vận dụng – ${item.requirements.apply}`);
    }
    if (item.requirements.advancedApply) {
      parts.push(`Vận dụng cao – ${item.requirements.advancedApply}`);
    }
    const evalText = parts.join('\n\n');

    const dataRow = ws.addRow([
      item.stt,
      item.topic,
      item.unit,
      evalText,
      item.knowQuestions || '',
      item.understandQuestions || '',
      item.applyQuestions || ''
    ]);

    // Format từng ô trong dòng
    for (let colNum = 1; colNum <= 7; colNum++) {
      const cell = dataRow.getCell(colNum);
      cell.font = { name: 'Times New Roman', size: 12 };
      cell.border = BORDER_ALL_THIN;

      if (colNum === 1) {
        // Cột TT
        cell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
        cell.font = { name: 'Times New Roman', size: 12, bold: Boolean(item.stt) };
      } else if (colNum === 2) {
        // Cột Chương/Chủ đề
        cell.alignment = { horizontal: 'left', vertical: 'middle', wrapText: true };
        cell.font = { name: 'Times New Roman', size: 12, bold: Boolean(item.topic) };
      } else if (colNum === 3) {
        // Cột Nội dung
        cell.alignment = { horizontal: 'left', vertical: 'middle', wrapText: true };
      } else if (colNum === 4) {
        // Cột Mức độ đánh giá
        cell.alignment = { horizontal: 'left', vertical: 'middle', wrapText: true };
      } else {
        // Cột Biết, Hiểu, Vận dụng
        cell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
      }
    }
  });

  // 4. Hàng Tổng
  const totalRow = ws.addRow([
    'Tổng',
    '',
    '',
    '',
    String(specSummary.totalKnow),
    String(specSummary.totalUnderstand),
    String(specSummary.totalApply)
  ]);
  const totalRowNum = totalRow.number;
  ws.mergeCells(`A${totalRowNum}:D${totalRowNum}`);
  totalRow.height = 24;

  for (let colNum = 1; colNum <= 7; colNum++) {
    const cell = totalRow.getCell(colNum);
    cell.font = { name: 'Times New Roman', size: 12, bold: true };
    cell.border = BORDER_ALL_THIN;
    if (colNum <= 4) {
      cell.alignment = { horizontal: 'left', vertical: 'middle', indent: 1 };
    } else {
      cell.alignment = { horizontal: 'center', vertical: 'middle' };
    }
  }

  // 5. Hàng Tỉ lệ
  const rateRow = ws.addRow([
    'Tỉ lệ',
    '',
    '',
    '',
    specSummary.percentKnow,
    specSummary.percentUnderstand,
    specSummary.percentApply
  ]);
  const rateRowNum = rateRow.number;
  ws.mergeCells(`A${rateRowNum}:D${rateRowNum}`);
  rateRow.height = 24;

  for (let colNum = 1; colNum <= 7; colNum++) {
    const cell = rateRow.getCell(colNum);
    cell.font = { name: 'Times New Roman', size: 12, bold: true };
    cell.border = BORDER_ALL_THIN;
    if (colNum <= 4) {
      cell.alignment = { horizontal: 'left', vertical: 'middle', indent: 1 };
    } else {
      cell.alignment = { horizontal: 'center', vertical: 'middle' };
    }
  }

  // Xuất file
  const buffer = await workbook.xlsx.writeBuffer();
  const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  const filenameGrade = Array.isArray(selectedGrade) ? selectedGrade.join('_') : selectedGrade;
  saveAs(blob, `BanDacTa_TinHoc_${filenameGrade}_ChuanBoGD.xlsx`);
}

function classifyCompetency(topicName: string, unitName: string = ''): 'NLa' | 'NLb' | 'NLc' {
  const text = `${topicName} ${unitName}`.toLowerCase();
  if (
    text.includes('đạo đức') ||
    text.includes('pháp luật') ||
    text.includes('văn hoá') ||
    text.includes('văn hóa') ||
    text.includes('môi trường số') ||
    text.includes('bản quyền') ||
    text.includes('không gian mạng') ||
    text.includes('hướng nghiệp') ||
    text.includes('nghề') ||
    text.includes('giao tiếp an toàn') ||
    text.includes('luật')
  ) {
    return 'NLb';
  }

  if (
    text.includes('mạng') ||
    text.includes('internet') ||
    text.includes('thiết bị') ||
    text.includes('hệ điều hành') ||
    text.includes('kết nối') ||
    text.includes('lưu trữ và chia sẻ') ||
    text.includes('phần mềm nguồn mở') ||
    text.includes('phần cứng') ||
    text.includes('bên trong máy tính') ||
    text.includes('bảo trì') ||
    text.includes('phương tiện')
  ) {
    return 'NLa';
  }

  return 'NLc';
}

function getIndicatorCodes(competency: 'NLa' | 'NLb' | 'NLc', level: 'know' | 'understand' | 'apply', text: string): { primary: string; secondary: string } {
  const t = text.toLowerCase();
  
  // 1. NLa: Sử dụng và quản lý các phương tiện CNTT & TT
  if (competency === 'NLa') {
    if (t.includes('mạng') || t.includes('internet') || t.includes('lan') || t.includes('wan') || t.includes('ip') || t.includes('router') || t.includes('switch')) {
      if (level === 'know') return { primary: 'AC6', secondary: 'AC7' };
      if (level === 'understand') return { primary: 'AC7', secondary: 'AC6' };
      return { primary: 'AC5', secondary: 'AC6' };
    }
    if (
      t.includes('hệ điều hành') ||
      t.includes('thiết bị') ||
      t.includes('kết nối') ||
      t.includes('phần cứng') ||
      t.includes('phần mềm') ||
      t.includes('máy tính') ||
      t.includes('bên trong') ||
      t.includes('bảo trì')
    ) {
      if (level === 'know') return { primary: 'AC1', secondary: 'AC2' };
      if (level === 'understand') return { primary: 'AC3', secondary: 'AC4' };
      return { primary: 'AC5', secondary: 'AC2' };
    }
    return level === 'know' ? { primary: 'AC1', secondary: 'AC6' } : level === 'understand' ? { primary: 'AC3', secondary: 'AC7' } : { primary: 'AC5', secondary: 'AC6' };
  }

  // 2. NLb: Ứng xử phù hợp trong môi trường số
  if (competency === 'NLb') {
    if (t.includes('hướng nghiệp') || t.includes('nghề') || t.includes('việc làm') || t.includes('nhân lực')) {
      if (level === 'know') return { primary: 'BC5', secondary: 'BC6' };
      if (level === 'understand') return { primary: 'BC5', secondary: 'BC6' };
      return { primary: 'BC6', secondary: 'BC5' };
    }
    if (
      t.includes('đạo đức') ||
      t.includes('pháp luật') ||
      t.includes('văn hoá') ||
      t.includes('văn hóa') ||
      t.includes('giao tiếp an toàn') ||
      t.includes('bản quyền') ||
      t.includes('an toàn') ||
      t.includes('luật') ||
      t.includes('môi trường số')
    ) {
      if (level === 'know') return { primary: 'BC1', secondary: 'BC2' };
      if (level === 'understand') return { primary: 'BC3', secondary: 'BC4' };
      return { primary: 'BC5', secondary: 'BC6' };
    }
    return level === 'know' ? { primary: 'BC5', secondary: 'BC6' } : level === 'understand' ? { primary: 'BC5', secondary: 'BC6' } : { primary: 'BC6', secondary: 'BC5' };
  }

  // 3. NLc: Giải quyết vấn đề với sự hỗ trợ của máy tính / CNTT&TT
  // Trí tuệ nhân tạo (AI), Học máy, Khoa học dữ liệu
  if (t.includes('ai') || t.includes('trí tuệ nhân tạo') || t.includes('xã hội tri thức')) {
    return { primary: 'CC9', secondary: 'CC9' };
  }
  if (t.includes('học máy') || t.includes('khoa học dữ liệu')) {
    return { primary: 'CC9', secondary: 'CC2' };
  }

  // Chủ đề Cơ sở dữ liệu (Chủ đề 4 Lớp 11 / CSDL quan hệ / SQL / Quản trị CSDL)
  if (
    t.includes('cơ sở dữ liệu') ||
    t.includes('csdl') ||
    t.includes('sql') ||
    t.includes('hệ cơ sở dữ liệu') ||
    t.includes('bảng') ||
    t.includes('quan hệ') ||
    t.includes('khóa')
  ) {
    if (level === 'know') return { primary: 'CC1', secondary: 'CC5' };
    if (level === 'understand') return { primary: 'CC1', secondary: 'CC5' };
    return { primary: 'CC5', secondary: 'CC1' };
  }

  // Chủ đề Tạo sản phẩm số / Trang Web / HTML / CSS / Phần mềm tạo web / Đồ họa / Chỉnh sửa ảnh & Làm video
  if (
    t.includes('web') ||
    t.includes('html') ||
    t.includes('css') ||
    t.includes('trang web') ||
    t.includes('thiết kế web') ||
    t.includes('sản phẩm số') ||
    t.includes('bảng tính') ||
    t.includes('trình chiếu') ||
    t.includes('soạn thảo') ||
    t.includes('chỉnh sửa ảnh') ||
    t.includes('ảnh động') ||
    t.includes('làm video') ||
    t.includes('làm phim') ||
    t.includes('biên tập phim') ||
    t.includes('phim hoạt hình') ||
    t.includes('đồ họa') ||
    t.includes('màu sắc') ||
    t.includes('công cụ vẽ')
  ) {
    return { primary: 'CC3', secondary: 'CC3' };
  }

  // Chủ đề Thuật toán, Lập trình, Cấu trúc dữ liệu (Python, Kỹ thuật lập trình, Chuyên đề CS)
  if (
    t.includes('lập trình') ||
    t.includes('python') ||
    t.includes('thuật toán') ||
    t.includes('mảng') ||
    t.includes('xâu') ||
    t.includes('biến') ||
    t.includes('hàm') ||
    t.includes('cấu trúc dữ liệu') ||
    t.includes('đệ quy') ||
    t.includes('sắp xếp') ||
    t.includes('tìm kiếm')
  ) {
    if (level === 'know') return { primary: 'CC1', secondary: 'CC1' };
    if (level === 'understand') return { primary: 'CC1', secondary: 'CC2' };
    return { primary: 'CC2', secondary: 'CC1' };
  }

  return { primary: 'CC1', secondary: 'CC5' };
}

function formatCellIndicator(count: number, competency: 'NLa' | 'NLb' | 'NLc', level: 'know' | 'understand' | 'apply', text: string): string {
  if (count <= 0) return '';
  const { primary, secondary } = getIndicatorCodes(competency, level, text);
  if (count === 1) {
    return `1\n${primary}`;
  }
  if (count === 2) {
    if (primary !== secondary) {
      return `2\n1:${primary}\n1:${secondary}`;
    }
    return `2\n${primary}`;
  }
  if (count >= 3) {
    if (primary !== secondary) {
      const pCount = Math.ceil(count / 2);
      const sCount = count - pCount;
      return `${count}\n(${pCount}:${primary}\n${sCount}:${secondary})`;
    }
    return `${count} ${primary}`;
  }
  return `${count}`;
}

export interface StandardCompetencyData {
  table1: {
    nla: { d1: { know: number; understand: number; apply: number }; d2: { know: number; understand: number; apply: number } };
    nlb: { d1: { know: number; understand: number; apply: number }; d2: { know: number; understand: number; apply: number } };
    nlc: {
      d1: { know: number; understand: number; apply: number };
      d2Chung: { know: number; understand: number; apply: number };
      d2Rieng: { know: number; understand: number; apply: number };
    };
    totals: {
      d1: { know: number; understand: number; apply: number };
      d2: { know: number; understand: number; apply: number };
    };
    percentages: {
      d1: { know: string; understand: string; apply: string };
      d2: { know: string; understand: string; apply: string };
    };
  };
  table2: {
    d1Rows: Array<{
      topicName: string;
      nla: { know: string; understand: string; apply: string; knowCount: number; understandCount: number; applyCount: number };
      nlb: { know: string; understand: string; apply: string; knowCount: number; understandCount: number; applyCount: number };
      nlc: { know: string; understand: string; apply: string; knowCount: number; understandCount: number; applyCount: number };
    }>;
    d2ChungRows: Array<{
      topicName: string;
      nla: { know: string; understand: string; apply: string; knowCount: number; understandCount: number; applyCount: number };
      nlb: { know: string; understand: string; apply: string; knowCount: number; understandCount: number; applyCount: number };
      nlc: { know: string; understand: string; apply: string; knowCount: number; understandCount: number; applyCount: number };
    }>;
    d2CSRow?: {
      topicName: string;
      nlc: { know: string; understand: string; apply: string; knowCount: number; understandCount: number; applyCount: number };
    };
    d2ICTRow?: {
      topicName: string;
      nlc: { know: string; understand: string; apply: string; knowCount: number; understandCount: number; applyCount: number };
    };
    summary: {
      nla: { know: number; understand: number; apply: number };
      nlb: { know: number; understand: number; apply: number };
      nlc: { know: number; understand: number; apply: number };
      total: { know: number; understand: number; apply: number };
      percentNLa: string;
      percentNLb: string;
      percentNLc: string;
      percentTotal: { know: string; understand: string; apply: string };
    };
  };
}

/**
 * Trích xuất và xây dựng cấu trúc 2 Bảng Ma trận Năng lực chuẩn từ chính xác các bài học và câu hỏi được chọn
 */
export function buildStandardMatrixFromTopics(matrixData: Topic[]): StandardCompetencyData {
  const d1Rows: Array<{
    topicName: string;
    nla: { know: string; understand: string; apply: string; knowCount: number; understandCount: number; applyCount: number };
    nlb: { know: string; understand: string; apply: string; knowCount: number; understandCount: number; applyCount: number };
    nlc: { know: string; understand: string; apply: string; knowCount: number; understandCount: number; applyCount: number };
  }> = [];

  const d2ChungRows: Array<{
    topicName: string;
    nla: { know: string; understand: string; apply: string; knowCount: number; understandCount: number; applyCount: number };
    nlb: { know: string; understand: string; apply: string; knowCount: number; understandCount: number; applyCount: number };
    nlc: { know: string; understand: string; apply: string; knowCount: number; understandCount: number; applyCount: number };
  }> = [];

  let d2CSRow: {
    topicName: string;
    nlc: { know: string; understand: string; apply: string; knowCount: number; understandCount: number; applyCount: number };
  } | undefined = undefined;

  let d2ICTRow: {
    topicName: string;
    nlc: { know: string; understand: string; apply: string; knowCount: number; understandCount: number; applyCount: number };
  } | undefined = undefined;

  let nlaD1Know = 0, nlaD1Understand = 0, nlaD1Apply = 0;
  let nlbD1Know = 0, nlbD1Understand = 0, nlbD1Apply = 0;
  let nlcD1Know = 0, nlcD1Understand = 0, nlcD1Apply = 0;

  let nlaD2Know = 0, nlaD2Understand = 0, nlaD2Apply = 0;
  let nlbD2Know = 0, nlbD2Understand = 0, nlbD2Apply = 0;
  let nlcD2ChungKnow = 0, nlcD2ChungUnderstand = 0, nlcD2ChungApply = 0;
  let nlcD2CSRowKnow = 0, nlcD2CSRowUnderstand = 0, nlcD2CSRowApply = 0;
  let nlcD2ICTRowKnow = 0, nlcD2ICTRowUnderstand = 0, nlcD2ICTRowApply = 0;

  // 1. Phân bổ Dạng thức 1 (D1: Trắc nghiệm nhiều lựa chọn)
  matrixData.forEach(topic => {
    const unitsWithMc = topic.units.filter(u => 
      (u.levels?.mc?.know?.questions || 0) > 0 || 
      (u.levels?.mc?.understand?.questions || 0) > 0 || 
      (u.levels?.mc?.apply?.questions || 0) > 0
    );

    // Nếu topic có đơn vị được chọn hoặc có câu hỏi
    const unitsToProcess = unitsWithMc.length > 0 ? unitsWithMc : topic.units;
    if (unitsToProcess.length > 0) {
      let tNLa = { knowCount: 0, understandCount: 0, applyCount: 0 };
      let tNLb = { knowCount: 0, understandCount: 0, applyCount: 0 };
      let tNLc = { knowCount: 0, understandCount: 0, applyCount: 0 };

      unitsToProcess.forEach(u => {
        const comp = classifyCompetency(topic.topicName, u.name);
        const k = u.levels?.mc?.know?.questions || 0;
        const und = u.levels?.mc?.understand?.questions || 0;
        const app = u.levels?.mc?.apply?.questions || 0;

        if (comp === 'NLa') {
          tNLa.knowCount += k;
          tNLa.understandCount += und;
          tNLa.applyCount += app;
          nlaD1Know += k;
          nlaD1Understand += und;
          nlaD1Apply += app;
        } else if (comp === 'NLb') {
          tNLb.knowCount += k;
          tNLb.understandCount += und;
          tNLb.applyCount += app;
          nlbD1Know += k;
          nlbD1Understand += und;
          nlbD1Apply += app;
        } else {
          tNLc.knowCount += k;
          tNLc.understandCount += und;
          tNLc.applyCount += app;
          nlcD1Know += k;
          nlcD1Understand += und;
          nlcD1Apply += app;
        }
      });

      const totalTopicMc = tNLa.knowCount + tNLa.understandCount + tNLa.applyCount +
                           tNLb.knowCount + tNLb.understandCount + tNLb.applyCount +
                           tNLc.knowCount + tNLc.understandCount + tNLc.applyCount;

      // Hiển thị nếu có câu hỏi hoặc là topic được chọn
      if (totalTopicMc > 0 || unitsWithMc.length > 0) {
        const unitNamesSummary = unitsWithMc.length === 1 ? `\n(${unitsWithMc[0].name})` : '';
        const displayTopicName = `${topic.topicName}${unitNamesSummary}`;

        d1Rows.push({
          topicName: displayTopicName,
          nla: {
            ...tNLa,
            know: formatCellIndicator(tNLa.knowCount, 'NLa', 'know', displayTopicName),
            understand: formatCellIndicator(tNLa.understandCount, 'NLa', 'understand', displayTopicName),
            apply: formatCellIndicator(tNLa.applyCount, 'NLa', 'apply', displayTopicName),
          },
          nlb: {
            ...tNLb,
            know: formatCellIndicator(tNLb.knowCount, 'NLb', 'know', displayTopicName),
            understand: formatCellIndicator(tNLb.understandCount, 'NLb', 'understand', displayTopicName),
            apply: formatCellIndicator(tNLb.applyCount, 'NLb', 'apply', displayTopicName),
          },
          nlc: {
            ...tNLc,
            know: formatCellIndicator(tNLc.knowCount, 'NLc', 'know', displayTopicName),
            understand: formatCellIndicator(tNLc.understandCount, 'NLc', 'understand', displayTopicName),
            apply: formatCellIndicator(tNLc.applyCount, 'NLc', 'apply', displayTopicName),
          },
        });
      }
    }
  });

  // 2. Phân bổ Dạng thức 2 (D2: Đúng - Sai)
  matrixData.forEach(topic => {
    const unitsWithTf = topic.units.filter(u => 
      (u.levels?.tf?.know?.questions || 0) > 0 || 
      (u.levels?.tf?.understand?.questions || 0) > 0 || 
      (u.levels?.tf?.apply?.questions || 0) > 0
    );

    if (unitsWithTf.length > 0) {
      const topicLower = topic.topicName.toLowerCase();
      const isCS = topicLower.includes('khoa học máy tính') || topicLower.includes('cs') || topicLower.includes('học máy') || topicLower.includes('kỹ thuật lập trình');
      const isICT = topicLower.includes('ứng dụng tin học') || topicLower.includes('ict') || topicLower.includes('web') || topicLower.includes('khai thác csdl');

      let tNLa = { knowCount: 0, understandCount: 0, applyCount: 0 };
      let tNLb = { knowCount: 0, understandCount: 0, applyCount: 0 };
      let tNLc = { knowCount: 0, understandCount: 0, applyCount: 0 };

      unitsWithTf.forEach(u => {
        const comp = classifyCompetency(topic.topicName, u.name);
        const k = u.levels?.tf?.know?.questions || 0;
        const und = u.levels?.tf?.understand?.questions || 0;
        const app = u.levels?.tf?.apply?.questions || 0;

        if (comp === 'NLa') {
          tNLa.knowCount += k;
          tNLa.understandCount += und;
          tNLa.applyCount += app;
          nlaD2Know += k;
          nlaD2Understand += und;
          nlaD2Apply += app;
        } else if (comp === 'NLb') {
          tNLb.knowCount += k;
          tNLb.understandCount += und;
          tNLb.applyCount += app;
          nlbD2Know += k;
          nlbD2Understand += und;
          nlbD2Apply += app;
        } else {
          tNLc.knowCount += k;
          tNLc.understandCount += und;
          tNLc.applyCount += app;
          if (isCS) {
            nlcD2CSRowKnow += k;
            nlcD2CSRowUnderstand += und;
            nlcD2CSRowApply += app;
          } else if (isICT) {
            nlcD2ICTRowKnow += k;
            nlcD2ICTRowUnderstand += und;
            nlcD2ICTRowApply += app;
          } else {
            nlcD2ChungKnow += k;
            nlcD2ChungUnderstand += und;
            nlcD2ChungApply += app;
          }
        }
      });

      const unitNamesSummary = unitsWithTf.length === 1 ? `\n(${unitsWithTf[0].name})` : '';
      const displayTopicName = `${topic.topicName}${unitNamesSummary}`;

      if (isCS) {
        d2CSRow = {
          topicName: displayTopicName,
          nlc: {
            ...tNLc,
            know: formatCellIndicator(tNLc.knowCount, 'NLc', 'know', displayTopicName),
            understand: formatCellIndicator(tNLc.understandCount, 'NLc', 'understand', displayTopicName),
            apply: formatCellIndicator(tNLc.applyCount, 'NLc', 'apply', displayTopicName),
          }
        };
      } else if (isICT) {
        d2ICTRow = {
          topicName: displayTopicName,
          nlc: {
            ...tNLc,
            know: formatCellIndicator(tNLc.knowCount, 'NLc', 'know', displayTopicName),
            understand: formatCellIndicator(tNLc.understandCount, 'NLc', 'understand', displayTopicName),
            apply: formatCellIndicator(tNLc.applyCount, 'NLc', 'apply', displayTopicName),
          }
        };
      } else {
        d2ChungRows.push({
          topicName: displayTopicName,
          nla: {
            ...tNLa,
            know: formatCellIndicator(tNLa.knowCount, 'NLa', 'know', displayTopicName),
            understand: formatCellIndicator(tNLa.understandCount, 'NLa', 'understand', displayTopicName),
            apply: formatCellIndicator(tNLa.applyCount, 'NLa', 'apply', displayTopicName),
          },
          nlb: {
            ...tNLb,
            know: formatCellIndicator(tNLb.knowCount, 'NLb', 'know', displayTopicName),
            understand: formatCellIndicator(tNLb.understandCount, 'NLb', 'understand', displayTopicName),
            apply: formatCellIndicator(tNLb.applyCount, 'NLb', 'apply', displayTopicName),
          },
          nlc: {
            ...tNLc,
            know: formatCellIndicator(tNLc.knowCount, 'NLc', 'know', displayTopicName),
            understand: formatCellIndicator(tNLc.understandCount, 'NLc', 'understand', displayTopicName),
            apply: formatCellIndicator(tNLc.applyCount, 'NLc', 'apply', displayTopicName),
          },
        });
      }
    }
  });

  // Nếu người dùng chưa chọn D1/D2 cụ thể nhưng đã chọn bài, hiển thị mặc định các hàng từ bài đã chọn
  if (d1Rows.length === 0) {
    matrixData.forEach(topic => {
      d1Rows.push({
        topicName: topic.topicName,
        nla: { know: '', understand: '', apply: '', knowCount: 0, understandCount: 0, applyCount: 0 },
        nlb: { know: '', understand: '', apply: '', knowCount: 0, understandCount: 0, applyCount: 0 },
        nlc: { know: '', understand: '', apply: '', knowCount: 0, understandCount: 0, applyCount: 0 },
      });
    });
  }

  // Tính tổng Bảng 1
  const totalD1Know = nlaD1Know + nlbD1Know + nlcD1Know;
  const totalD1Understand = nlaD1Understand + nlbD1Understand + nlcD1Understand;
  const totalD1Apply = nlaD1Apply + nlbD1Apply + nlcD1Apply;

  const totalD2Know = nlaD2Know + nlbD2Know + nlcD2ChungKnow + nlcD2CSRowKnow + nlcD2ICTRowKnow;
  const totalD2Understand = nlaD2Understand + nlbD2Understand + nlcD2ChungUnderstand + nlcD2CSRowUnderstand + nlcD2ICTRowUnderstand;
  const totalD2Apply = nlaD2Apply + nlbD2Apply + nlcD2ChungApply + nlcD2CSRowApply + nlcD2ICTRowApply;

  const totalQuestions = totalD1Know + totalD1Understand + totalD1Apply + totalD2Know + totalD2Understand + totalD2Apply;
  const grandTotal = totalQuestions > 0 ? totalQuestions : 1;

  const summaryNLa = {
    know: nlaD1Know + nlaD2Know,
    understand: nlaD1Understand + nlaD2Understand,
    apply: nlaD1Apply + nlaD2Apply,
  };
  const summaryNLb = {
    know: nlbD1Know + nlbD2Know,
    understand: nlbD1Understand + nlbD2Understand,
    apply: nlbD1Apply + nlbD2Apply,
  };
  const summaryNLc = {
    know: nlcD1Know + nlcD2ChungKnow + nlcD2CSRowKnow + nlcD2ICTRowKnow,
    understand: nlcD1Understand + nlcD2ChungUnderstand + nlcD2CSRowUnderstand + nlcD2ICTRowUnderstand,
    apply: nlcD1Apply + nlcD2ChungApply + nlcD2CSRowApply + nlcD2ICTRowApply,
  };

  const totalSummaryKnow = summaryNLa.know + summaryNLb.know + summaryNLc.know;
  const totalSummaryUnderstand = summaryNLa.understand + summaryNLb.understand + summaryNLc.understand;
  const totalSummaryApply = summaryNLa.apply + summaryNLb.apply + summaryNLc.apply;

  const nlaSum = summaryNLa.know + summaryNLa.understand + summaryNLa.apply;
  const nlbSum = summaryNLb.know + summaryNLb.understand + summaryNLb.apply;
  const nlcSum = summaryNLc.know + summaryNLc.understand + summaryNLc.apply;

  return {
    table1: {
      nla: {
        d1: { know: nlaD1Know, understand: nlaD1Understand, apply: nlaD1Apply },
        d2: { know: nlaD2Know, understand: nlaD2Understand, apply: nlaD2Apply },
      },
      nlb: {
        d1: { know: nlbD1Know, understand: nlbD1Understand, apply: nlbD1Apply },
        d2: { know: nlbD2Know, understand: nlbD2Understand, apply: nlbD2Apply },
      },
      nlc: {
        d1: { know: nlcD1Know, understand: nlcD1Understand, apply: nlcD1Apply },
        d2Chung: { know: nlcD2ChungKnow, understand: nlcD2ChungUnderstand, apply: nlcD2ChungApply },
        d2Rieng: { know: nlcD2CSRowKnow || nlcD2ICTRowKnow, understand: nlcD2CSRowUnderstand || nlcD2ICTRowUnderstand, apply: nlcD2CSRowApply || nlcD2ICTRowApply },
      },
      totals: {
        d1: { know: totalD1Know, understand: totalD1Understand, apply: totalD1Apply },
        d2: { know: totalD2Know, understand: totalD2Understand, apply: totalD2Apply },
      },
      percentages: {
        d1: {
          know: totalQuestions > 0 ? `${Math.round((totalD1Know / grandTotal) * 100)}%` : '30%',
          understand: totalQuestions > 0 ? `${Math.round((totalD1Understand / grandTotal) * 100)}%` : '15%',
          apply: totalQuestions > 0 ? `${Math.round((totalD1Apply / grandTotal) * 100)}%` : '15%',
        },
        d2: {
          know: totalQuestions > 0 ? `${Math.round((totalD2Know / grandTotal) * 100)}%` : '10%',
          understand: totalQuestions > 0 ? `${Math.round((totalD2Understand / grandTotal) * 100)}%` : '15%',
          apply: totalQuestions > 0 ? `${Math.round((totalD2Apply / grandTotal) * 100)}%` : '15%',
        },
      },
    },
    table2: {
      d1Rows,
      d2ChungRows,
      d2CSRow,
      d2ICTRow,
      summary: {
        nla: summaryNLa,
        nlb: summaryNLb,
        nlc: summaryNLc,
        total: {
          know: totalSummaryKnow,
          understand: totalSummaryUnderstand,
          apply: totalSummaryApply,
        },
        percentNLa: totalQuestions > 0 ? `${Math.round((nlaSum / grandTotal) * 100)}%` : '20%',
        percentNLb: totalQuestions > 0 ? `${Math.round((nlbSum / grandTotal) * 100)}%` : '15%',
        percentNLc: totalQuestions > 0 ? `${Math.round((nlcSum / grandTotal) * 100)}%` : '65%',
        percentTotal: {
          know: totalQuestions > 0 ? `${Math.round((totalSummaryKnow / grandTotal) * 100)}%` : '40%',
          understand: totalQuestions > 0 ? `${Math.round((totalSummaryUnderstand / grandTotal) * 100)}%` : '30%',
          apply: totalQuestions > 0 ? `${Math.round((totalSummaryApply / grandTotal) * 100)}%` : '30%',
        },
      },
    },
  };
}

/**
 * Export Ma trận chuẩn 100% như file Mau_Ma_Tran.pdf:
 * Bao gồm cả 2 bảng:
 * - Bảng 1: MA TRẬN PHÂN BỐ TỶ LỆ LỆNH HỎI THEO NĂNG LỰC VÀ CẤP ĐỘ TƯ DUY
 * - Bảng 2: MA TRẬN NỘI DUNG, NĂNG LỰC VÀ CẤP ĐỘ TƯ DUY (kèm chỉ báo)
 * Định dạng chuẩn: Times New Roman, kẻ viền đen toàn bộ, căn giữa số liệu, tô màu chuẩn cho D2 CS (vàng) và D2 ICT (xanh nhạt).
 */
export async function exportMatrixToExcel(
  matrixData: Topic[],
  matrixTotals: MatrixTotals,
  scoreConfig: ScoreConfig,
  selectedGrade: string | string[]
) {
  const stdData = buildStandardMatrixFromTopics(matrixData);
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'Bộ GD&ĐT - Cấu trúc Đề thi 2025';
  workbook.created = new Date();

  const ws = workbook.addWorksheet('MaTran_Chuan_BoGD', {
    pageSetup: {
      orientation: 'landscape',
      paperSize: 9, // A4
      fitToPage: true,
      fitToWidth: 1,
      fitToHeight: 0,
      margins: { left: 0.4, right: 0.4, top: 0.4, bottom: 0.4, header: 0.2, footer: 0.2 }
    }
  });

  // =========================================================================
  // BẢNG 1: MA TRẬN PHÂN BỐ TỶ LỆ LỆNH HỎI THEO NĂNG LỰC VÀ CẤP ĐỘ TƯ DUY
  // =========================================================================

  // Tiêu đề Bảng 1
  const t1TitleRow = ws.addRow(['MA TRẬN PHÂN BỐ TỶ LỆ LỆNH HỎI THEO NĂNG LỰC VÀ CẤP ĐỘ TƯ DUY']);
  t1TitleRow.getCell(1).font = { name: 'Times New Roman', size: 14, bold: true };
  t1TitleRow.getCell(1).alignment = { horizontal: 'center', vertical: 'middle' };
  t1TitleRow.height = 28;
  ws.mergeCells('A1:G1');

  ws.addRow([]); // Blank row (row 2)

  // Header Table 1 (Rows 3, 4, 5)
  // Row 3: Năng lực | CÁC CẤP ĐỘ TƯ DUY (colspan 6)
  const t1H1 = ws.addRow(['Năng lực', 'CÁC CẤP ĐỘ TƯ DUY', '', '', '', '', '']);
  t1H1.height = 22;
  ws.mergeCells('B3:G3');

  // Row 4: | Dạng 1 (colspan 3) | Dạng 2 (colspan 3)
  const t1H2 = ws.addRow(['', 'Dạng 1', '', '', 'Dạng 2', '', '']);
  t1H2.height = 20;
  ws.mergeCells('A3:A5'); // Merge Năng lực across 3 header rows
  ws.mergeCells('B4:D4');
  ws.mergeCells('E4:G4');

  // Row 5: | Nhận biết | Thông hiểu | Vận dụng | Nhận biết | Thông hiểu | Vận dụng
  const t1H3 = ws.addRow(['', 'Nhận biết', 'Thông hiểu', 'Vận dụng', 'Nhận biết', 'Thông hiểu', 'Vận dụng']);
  t1H3.height = 22;

  // Format headers Bảng 1
  for (let r = 3; r <= 5; r++) {
    const row = ws.getRow(r);
    for (let c = 1; c <= 7; c++) {
      const cell = row.getCell(c);
      cell.font = { name: 'Times New Roman', size: 12, bold: true };
      cell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
      cell.border = BORDER_ALL_THIN;
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF1F5F9' } };
    }
  }

  // Dữ liệu Bảng 1: NLa, NLb, NLc
  const t1 = stdData.table1;

  // Row NLa
  const rowNLa = ws.addRow([
    'Nla',
    t1.nla.d1.know,
    t1.nla.d1.understand,
    t1.nla.d1.apply,
    t1.nla.d2.know,
    t1.nla.d2.understand,
    t1.nla.d2.apply
  ]);
  rowNLa.height = 22;

  // Row NLb
  const rowNLb = ws.addRow([
    'NLb',
    t1.nlb.d1.know,
    t1.nlb.d1.understand,
    t1.nlb.d1.apply,
    '',
    '',
    ''
  ]);
  rowNLb.height = 22;

  // Row NLc
  const rowNLc = ws.addRow([
    'NLc',
    t1.nlc.d1.know,
    t1.nlc.d1.understand,
    t1.nlc.d1.apply,
    `${t1.nlc.d2Chung.know}\n${t1.nlc.d2Rieng.know} (R)`,
    `${t1.nlc.d2Chung.understand}\n${t1.nlc.d2Rieng.understand} (R)`,
    `${t1.nlc.d2Chung.apply}\n${t1.nlc.d2Rieng.apply} (R)`
  ]);
  rowNLc.height = 36;

  // Row Tổng
  const rowT1Total = ws.addRow([
    'Tổng',
    t1.totals.d1.know,
    t1.totals.d1.understand,
    t1.totals.d1.apply,
    t1.totals.d2.know,
    t1.totals.d2.understand,
    t1.totals.d2.apply
  ]);
  rowT1Total.height = 22;

  // Row Tỉ lệ
  const rowT1Rate = ws.addRow([
    'Tỉ lệ',
    t1.percentages.d1.know,
    t1.percentages.d1.understand,
    t1.percentages.d1.apply,
    t1.percentages.d2.know,
    t1.percentages.d2.understand,
    t1.percentages.d2.apply
  ]);
  rowT1Rate.height = 22;

  // Row 60% / 40%
  const rowT1D1D2Rate = ws.addRow(['', '60%', '', '', '40%', '', '']);
  rowT1D1D2Rate.height = 22;
  const rD1D2Num = rowT1D1D2Rate.number;
  ws.mergeCells(`A${rD1D2Num - 1}:A${rD1D2Num}`); // Merge 'Tỉ lệ' label over 2 rows
  ws.mergeCells(`B${rD1D2Num}:D${rD1D2Num}`);
  ws.mergeCells(`E${rD1D2Num}:G${rD1D2Num}`);

  // Format data rows Bảng 1
  for (let r = 6; r <= rD1D2Num; r++) {
    const row = ws.getRow(r);
    const isHeaderOrTotal = r >= rD1D2Num - 2;
    for (let c = 1; c <= 7; c++) {
      const cell = row.getCell(c);
      cell.font = { name: 'Times New Roman', size: 12, bold: isHeaderOrTotal || c === 1 };
      cell.alignment = {
        horizontal: c === 1 ? 'left' : 'center',
        vertical: 'middle',
        wrapText: true
      };
      if (c === 1) cell.alignment.indent = 1;
      cell.border = BORDER_ALL_THIN;
      if (isHeaderOrTotal) {
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF8FAFC' } };
      }
    }
  }

  // Text chú thích Bảng 1
  const t1NoteRow = ws.addRow(['Nhận biết: 40%; Thông hiểu: 30%; Vận dụng: 30%']);
  t1NoteRow.getCell(1).font = { name: 'Times New Roman', size: 12, italic: true, bold: true };
  t1NoteRow.height = 24;

  ws.addRow([]); // Blank row
  ws.addRow([]); // Blank row

  // =========================================================================
  // BẢNG 2: MA TRẬN NỘI DUNG, NĂNG LỰC VÀ CẤP ĐỘ TƯ DUY (kèm chỉ báo)
  // =========================================================================

  const t2TitleRow = ws.addRow(['MA TRẬN NỘI DUNG, NĂNG LỰC VÀ CẤP ĐỘ TƯ DUY (kèm chỉ báo)']);
  t2TitleRow.getCell(1).font = { name: 'Times New Roman', size: 14, bold: true };
  t2TitleRow.getCell(1).alignment = { horizontal: 'center', vertical: 'middle' };
  t2TitleRow.height = 28;
  const t2TitleRowNum = t2TitleRow.number;
  ws.mergeCells(`A${t2TitleRowNum}:N${t2TitleRowNum}`);

  ws.addRow([]); // Blank row

  // Header Table 2 (3 rows)
  const t2H1Row = ws.addRow([
    'Dạng thức',
    'Chủ đề',
    'Năng lực tin học', '', '', '', '', '', '', '', '',
    'Tổng số', '', ''
  ]);
  const t2H1RowNum = t2H1Row.number;
  t2H1Row.height = 24;

  const t2H2Row = ws.addRow([
    '',
    '',
    'Sử dụng và quản lý các phương tiện CNTT & TT (NLa)', '', '',
    'Ứng xử phù hợp trong môi trường số (NLb)', '', '',
    'Giải quyết vấn đề với sự hỗ trợ của máy tính (NLc)', '', '',
    '', '', ''
  ]);
  const t2H2RowNum = t2H2Row.number;
  t2H2Row.height = 36;

  const t2H3Row = ws.addRow([
    '',
    '',
    'Cấp độ tư duy', '', '',
    'Cấp độ tư duy', '', '',
    'Cấp độ tư duy', '', '',
    'Cấp độ tư duy', '', ''
  ]);
  const t2H3RowNum = t2H3Row.number;
  t2H3Row.height = 20;

  const t2H4Row = ws.addRow([
    '',
    '',
    'B', 'H', 'V',
    'B', 'H', 'V',
    'B', 'H', 'V',
    'B', 'H', 'V'
  ]);
  const t2H4RowNum = t2H4Row.number;
  t2H4Row.height = 22;

  // Merging Headers Table 2
  ws.mergeCells(`A${t2H1RowNum}:A${t2H4RowNum}`); // Dạng thức
  ws.mergeCells(`B${t2H1RowNum}:B${t2H4RowNum}`); // Chủ đề
  ws.mergeCells(`C${t2H1RowNum}:K${t2H1RowNum}`); // Năng lực tin học
  ws.mergeCells(`L${t2H1RowNum}:N${t2H2RowNum}`); // Tổng số

  // Sub-headers for NLa, NLb, NLc
  ws.mergeCells(`C${t2H2RowNum}:E${t2H2RowNum}`); // NLa
  ws.mergeCells(`F${t2H2RowNum}:H${t2H2RowNum}`); // NLb
  ws.mergeCells(`I${t2H2RowNum}:K${t2H2RowNum}`); // NLc

  // Cấp độ tư duy rows
  ws.mergeCells(`C${t2H3RowNum}:E${t2H3RowNum}`);
  ws.mergeCells(`F${t2H3RowNum}:H${t2H3RowNum}`);
  ws.mergeCells(`I${t2H3RowNum}:K${t2H3RowNum}`);
  ws.mergeCells(`L${t2H3RowNum}:N${t2H3RowNum}`);

  // Format all headers for Table 2
  for (let r = t2H1RowNum; r <= t2H4RowNum; r++) {
    const row = ws.getRow(r);
    for (let c = 1; c <= 14; c++) {
      const cell = row.getCell(c);
      cell.font = { name: 'Times New Roman', size: 11, bold: true };
      cell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
      cell.border = BORDER_ALL_THIN;
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF1F5F9' } };
    }
  }

  // Data rows Table 2
  const t2 = stdData.table2;

  // 1. Dạng thức 1 Rows
  const d1StartRowNum = ws.rowCount + 1;
  t2.d1Rows.forEach((row) => {
    const totalB = (row.nla.knowCount || 0) + (row.nlb.knowCount || 0) + (row.nlc.knowCount || 0);
    const totalH = (row.nla.understandCount || 0) + (row.nlb.understandCount || 0) + (row.nlc.understandCount || 0);
    const totalV = (row.nla.applyCount || 0) + (row.nlb.applyCount || 0) + (row.nlc.applyCount || 0);

    const dRow = ws.addRow([
      '',
      row.topicName,
      row.nla.know || '',
      row.nla.understand || '',
      row.nla.apply || '',
      row.nlb.know || '',
      row.nlb.understand || '',
      row.nlb.apply || '',
      row.nlc.know || '',
      row.nlc.understand || '',
      row.nlc.apply || '',
      totalB > 0 ? totalB : '',
      totalH > 0 ? totalH : '',
      totalV > 0 ? totalV : ''
    ]);
    dRow.height = 42;

    for (let c = 1; c <= 14; c++) {
      const cell = dRow.getCell(c);
      cell.font = { name: 'Times New Roman', size: 11, bold: c >= 12 };
      cell.border = BORDER_ALL_THIN;
      cell.alignment = {
        horizontal: c === 2 ? 'left' : 'center',
        vertical: 'middle',
        wrapText: true
      };
      if (c === 2) cell.alignment.indent = 1;
    }
  });
  const d1EndRowNum = ws.rowCount;
  if (d1EndRowNum >= d1StartRowNum) {
    ws.mergeCells(`A${d1StartRowNum}:A${d1EndRowNum}`);
    const d1Cell = ws.getCell(`A${d1StartRowNum}`);
    d1Cell.value = 'Dạng thức 1';
    d1Cell.font = { name: 'Times New Roman', size: 12, bold: true };
    d1Cell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
  }

  // 2. D2 Chung Rows
  const d2ChungStartRowNum = ws.rowCount + 1;
  t2.d2ChungRows.forEach((row) => {
    const totalB = (row.nla.knowCount || 0) + (row.nlb.knowCount || 0) + (row.nlc.knowCount || 0);
    const totalH = (row.nla.understandCount || 0) + (row.nlb.understandCount || 0) + (row.nlc.understandCount || 0);
    const totalV = (row.nla.applyCount || 0) + (row.nlb.applyCount || 0) + (row.nlc.applyCount || 0);

    const dRow = ws.addRow([
      '',
      row.topicName,
      row.nla.know || '',
      row.nla.understand || '',
      row.nla.apply || '',
      row.nlb.know || '',
      row.nlb.understand || '',
      row.nlb.apply || '',
      row.nlc.know || '',
      row.nlc.understand || '',
      row.nlc.apply || '',
      totalB > 0 ? totalB : '',
      totalH > 0 ? totalH : '',
      totalV > 0 ? totalV : ''
    ]);
    dRow.height = 42;

    for (let c = 1; c <= 14; c++) {
      const cell = dRow.getCell(c);
      cell.font = { name: 'Times New Roman', size: 11, bold: c >= 12 };
      cell.border = BORDER_ALL_THIN;
      cell.alignment = {
        horizontal: c === 2 ? 'left' : 'center',
        vertical: 'middle',
        wrapText: true
      };
      if (c === 2) cell.alignment.indent = 1;
    }
  });
  const d2ChungEndRowNum = ws.rowCount;
  if (d2ChungEndRowNum >= d2ChungStartRowNum) {
    ws.mergeCells(`A${d2ChungStartRowNum}:A${d2ChungEndRowNum}`);
    const d2Cell = ws.getCell(`A${d2ChungStartRowNum}`);
    d2Cell.value = 'D2 Chung';
    d2Cell.font = { name: 'Times New Roman', size: 12, bold: true };
    d2Cell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
  }

  // 3. D2 CS Row (Tô Vàng Chuẩn)
  if (t2.d2CSRow) {
    const csRow = ws.addRow([
      'D2 (CS)',
      t2.d2CSRow.topicName,
      '', '', '', '', '', '',
      t2.d2CSRow.nlc.know,
      t2.d2CSRow.nlc.understand,
      t2.d2CSRow.nlc.apply,
      t2.d2CSRow.nlc.knowCount,
      t2.d2CSRow.nlc.understandCount,
      t2.d2CSRow.nlc.applyCount
    ]);
    csRow.height = 54;
    for (let c = 1; c <= 14; c++) {
      const cell = csRow.getCell(c);
      cell.font = { name: 'Times New Roman', size: 11, bold: c === 1 || c >= 12 };
      cell.border = BORDER_ALL_THIN;
      cell.alignment = {
        horizontal: c === 2 ? 'left' : 'center',
        vertical: 'middle',
        wrapText: true
      };
      if (c === 2) cell.alignment.indent = 1;
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFEF08A' } }; // Vàng
    }
  }

  // 4. D2 ICT Row (Tô Xanh Nhạt Chuẩn)
  if (t2.d2ICTRow) {
    const ictRow = ws.addRow([
      'D2 (ICT)',
      t2.d2ICTRow.topicName,
      '', '', '', '', '', '',
      t2.d2ICTRow.nlc.know,
      t2.d2ICTRow.nlc.understand,
      t2.d2ICTRow.nlc.apply,
      t2.d2ICTRow.nlc.knowCount,
      t2.d2ICTRow.nlc.understandCount,
      t2.d2ICTRow.nlc.applyCount
    ]);
    ictRow.height = 54;
    for (let c = 1; c <= 14; c++) {
      const cell = ictRow.getCell(c);
      cell.font = { name: 'Times New Roman', size: 11, bold: c === 1 || c >= 12 };
      cell.border = BORDER_ALL_THIN;
      cell.alignment = {
        horizontal: c === 2 ? 'left' : 'center',
        vertical: 'middle',
        wrapText: true
      };
      if (c === 2) cell.alignment.indent = 1;
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFBAE6FD' } }; // Xanh nhạt
    }
  }

  // 5. Hàng Số lượng
  const countRow = ws.addRow([
    'Số lượng:',
    '',
    t2.summary.nla.know,
    t2.summary.nla.understand,
    t2.summary.nla.apply,
    t2.summary.nlb.know,
    t2.summary.nlb.understand,
    t2.summary.nlb.apply,
    t2.summary.nlc.know,
    t2.summary.nlc.understand,
    t2.summary.nlc.apply,
    t2.summary.total.know,
    t2.summary.total.understand,
    t2.summary.total.apply
  ]);
  countRow.height = 24;
  const countRowNum = countRow.number;
  ws.mergeCells(`A${countRowNum}:B${countRowNum}`);

  for (let c = 1; c <= 14; c++) {
    const cell = countRow.getCell(c);
    cell.font = { name: 'Times New Roman', size: 11, bold: true };
    cell.border = BORDER_ALL_THIN;
    cell.alignment = {
      horizontal: c <= 2 ? 'left' : 'center',
      vertical: 'middle',
      wrapText: true
    };
    if (c <= 2) cell.alignment.indent = 1;
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF1F5F9' } };
  }

  // 6. Hàng Phần trăm
  const percentRow = ws.addRow([
    'Phần trăm:',
    '',
    t2.summary.percentNLa, '', '',
    t2.summary.percentNLb, '', '',
    t2.summary.percentNLc, '', '',
    t2.summary.percentTotal.know,
    t2.summary.percentTotal.understand,
    t2.summary.percentTotal.apply
  ]);
  percentRow.height = 24;
  const percentRowNum = percentRow.number;
  ws.mergeCells(`A${percentRowNum}:B${percentRowNum}`);
  ws.mergeCells(`C${percentRowNum}:E${percentRowNum}`);
  ws.mergeCells(`F${percentRowNum}:H${percentRowNum}`);
  ws.mergeCells(`I${percentRowNum}:K${percentRowNum}`);

  for (let c = 1; c <= 14; c++) {
    const cell = percentRow.getCell(c);
    cell.font = { name: 'Times New Roman', size: 11, bold: true };
    cell.border = BORDER_ALL_THIN;
    cell.alignment = {
      horizontal: c <= 2 ? 'left' : 'center',
      vertical: 'middle',
      wrapText: true
    };
    if (c <= 2) cell.alignment.indent = 1;
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF1F5F9' } };
  }

  // Column Widths for Table 2
  ws.getColumn(1).width = 14;  // Dạng thức
  ws.getColumn(2).width = 34;  // Chủ đề
  ws.getColumn(3).width = 11;  // NLa B
  ws.getColumn(4).width = 11;  // NLa H
  ws.getColumn(5).width = 11;  // NLa V
  ws.getColumn(6).width = 11;  // NLb B
  ws.getColumn(7).width = 11;  // NLb H
  ws.getColumn(8).width = 11;  // NLb V
  ws.getColumn(9).width = 13;  // NLc B
  ws.getColumn(10).width = 13; // NLc H
  ws.getColumn(11).width = 14; // NLc V
  ws.getColumn(12).width = 8;  // Total B
  ws.getColumn(13).width = 8;  // Total H
  ws.getColumn(14).width = 8;  // Total V

  // Xuất file
  const buffer = await workbook.xlsx.writeBuffer();
  const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  const filenameGrade = Array.isArray(selectedGrade) ? selectedGrade.join('_') : selectedGrade;
  saveAs(blob, `MaTran_TinHoc_${filenameGrade}_ChuanMauPDF.xlsx`);
}

function getColLetter(colIdx: number): string {
  let temp = '';
  let letter = '';
  while (colIdx > 0) {
    temp = String.fromCharCode(((colIdx - 1) % 26) + 65);
    letter = temp + letter;
    colIdx = Math.floor((colIdx - temp.charCodeAt(0) + 64) / 26);
  }
  return letter;
}

export interface ParsedAnswers {
  mcAnswers: { questionNum: number; answer: string }[];
  tfAnswers: { questionNum: number; answer: string }[];
  saAnswers?: { questionNum: number; answer: string }[];
  essayAnswers: { questionNum: number; answer: string }[];
}

function cleanHtmlToText(rawHtml: string): string {
  if (!rawHtml) return '';
  return rawHtml
    .replace(/<br\s*[\/]?>/gi, '\n')
    .replace(/<\/p>/gi, '\n')
    .replace(/<\/div>/gi, '\n')
    .replace(/<li[^>]*>/gi, '• ')
    .replace(/<\/li>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\n\s*\n\s*\n/g, '\n\n')
    .trim();
}

/**
 * Trích xuất đáp án chính xác từ nội dung HTML đề thi (Trắc nghiệm D1, Đúng-Sai D2, Trả lời ngắn D3, Tự luận TL)
 * Hỗ trợ cả đề Tiếng Việt và đề Tiếng Anh.
 */
export function extractAnswersFromHtml(html: string): ParsedAnswers {
  const mcAnswers: { questionNum: number; answer: string }[] = [];
  const tfAnswers: { questionNum: number; answer: string }[] = [];
  const saAnswers: { questionNum: number; answer: string }[] = [];
  const essayAnswers: { questionNum: number; answer: string }[] = [];

  if (!html) return { mcAnswers, tfAnswers, saAnswers, essayAnswers };

  const isEnglishHtml = /\bpart\s*(?:i|ii|iii|iv)\b|\bquestion\s*1\b/i.test(html);

  // Tìm vị trí các phần theo tiêu đề h4 hoặc văn bản PHẦN / PART
  const partHeadingRegex = /<h4[^>]*>([\s\S]*?)<\/h4>/gi;
  const sections: { type: 'mc' | 'tf' | 'sa' | 'essay'; start: number; end: number }[] = [];
  let pm: RegExpExecArray | null;
  while ((pm = partHeadingRegex.exec(html)) !== null) {
    const headingText = pm[1].toLowerCase();
    let type: 'mc' | 'tf' | 'sa' | 'essay' | null = null;
    if (/đúng\s*[-\s]*sai|true\s*\/\s*false|true\s+or\s+false/i.test(headingText)) {
      type = 'tf';
    } else if (/trả\s*lời\s*ngắn|short\s*answer/i.test(headingText)) {
      type = 'sa';
    } else if (/tự\s*luận|constructed[-\s]*response|essay/i.test(headingText)) {
      type = 'essay';
    } else if (/nhiều\s*(?:phương\s*án\s*)?lựa\s*chọn|multiple\s*choice/i.test(headingText)) {
      type = 'mc';
    }
    if (type) {
      if (sections.length > 0) {
        sections[sections.length - 1].end = pm.index;
      }
      sections.push({ type, start: pm.index, end: html.length });
    }
  }

  let part1Html = '';
  let part2Html = '';
  let partSaHtml = '';
  let partEssayHtml = '';

  if (sections.length > 0) {
    sections.forEach(sec => {
      const slice = html.substring(sec.start, sec.end);
      if (sec.type === 'mc') part1Html += slice;
      else if (sec.type === 'tf') part2Html += slice;
      else if (sec.type === 'sa') partSaHtml += slice;
      else if (sec.type === 'essay') partEssayHtml += slice;
    });
  } else {
    // Fallback nếu không có thẻ h4 chuẩn
    const lowerHtml = html.toLowerCase();
    const part2Index = lowerHtml.search(/(?:phần|part)\s*(?:ii|2)|câu\s*trắc\s*nghiệm\s*đúng\s*sai|true\s*\/\s*false/i);
    const partSaIndex = lowerHtml.search(/trả\s*lời\s*ngắn|short\s*answer/i);
    const partEssayIndex = lowerHtml.search(/câu\s*hỏi\s*tự\s*luận|phần\s*tự\s*luận|constructed[-\s]*response/i);

    const markers = [
      { type: 'tf' as const, idx: part2Index },
      { type: 'sa' as const, idx: partSaIndex },
      { type: 'essay' as const, idx: partEssayIndex }
    ].filter(x => x.idx !== -1).sort((a, b) => a.idx - b.idx);

    part1Html = markers.length > 0 ? html.substring(0, markers[0].idx) : html;
    for (let i = 0; i < markers.length; i++) {
      const start = markers[i].idx;
      const end = i < markers.length - 1 ? markers[i + 1].idx : html.length;
      const slice = html.substring(start, end);
      if (markers[i].type === 'tf') part2Html = slice;
      else if (markers[i].type === 'sa') partSaHtml = slice;
      else if (markers[i].type === 'essay') partEssayHtml = slice;
    }
  }

  // ==========================================
  // 1. Trích xuất Phần I: Trắc nghiệm nhiều lựa chọn
  // ==========================================
  const mcQuestionRegex = /(?:<b>\s*(?:Câu|Question)\s*(\d+)[\s\:\.]*<\/b>|(?:Câu|Question)\s*(\d+)[\s\:\.]+|\b(?:Câu|Question)\s*(\d+)[\:\.])/gi;
  const mcMatches: { index: number; qNum: number }[] = [];
  let m: RegExpExecArray | null;
  while ((m = mcQuestionRegex.exec(part1Html)) !== null) {
    const qNum = parseInt(m[1] || m[2] || m[3], 10);
    if (!isNaN(qNum)) {
      mcMatches.push({ index: m.index, qNum });
    }
  }

  const optionLetters = ['A', 'B', 'C', 'D'];

  for (let i = 0; i < mcMatches.length; i++) {
    const start = mcMatches[i].index;
    const end = i < mcMatches.length - 1 ? mcMatches[i + 1].index : part1Html.length;
    const block = part1Html.substring(start, end);
    const qNum = mcMatches[i].qNum;

    let ans = '';

    for (const letter of optionLetters) {
      const patterns = [
        new RegExp(`<u[^>]*>\\s*(?:<b[^>]*>)?\\s*${letter}\\s*[\\.\\)]`, 'i'),
        new RegExp(`<b[^>]*>\\s*<u[^>]*>\\s*${letter}\\s*[\\.\\)]`, 'i'),
        new RegExp(`<u[^>]*>\\s*${letter}\\s*<\\/u>`, 'i'),
        new RegExp(`(?:<span[^>]*style="[^"]*text-decoration:\\s*underline[^"]*"[^>]*>)\\s*${letter}\\s*[\\.\\)]`, 'i'),
        new RegExp(`text-decoration:\\s*underline[^>]*>\\s*(?:<b[^>]*>)?\\s*${letter}\\s*[\\.\\)]`, 'i'),
        new RegExp(`(?:^|<br\\s*\\/?>|<\\/p>|<\\/div>|\\n|\\s)<u[^>]*>\\s*${letter}`, 'i')
      ];

      for (const p of patterns) {
        if (p.test(block)) {
          ans = letter;
          break;
        }
      }
      if (ans) break;
    }

    if (!ans) {
      const firstAIndex = block.search(/(?:^|<br\s*\/?>|<\/p>|<\/div>|\n|\s)\s*(?:<[^>]+>)*\s*A[\.\)]/i);
      const optionsBlock = firstAIndex !== -1 ? block.substring(firstAIndex) : block;
      
      const uMatch = optionsBlock.match(/<u[^>]*>\s*(?:<[^>]+>)*\s*([A-D])[\.\)]?/i) ||
                     optionsBlock.match(/text-decoration:\s*underline[^>]*>\s*(?:<[^>]+>)*\s*([A-D])[\.\)]?/i);
      if (uMatch && optionLetters.includes(uMatch[1].toUpperCase())) {
        ans = uMatch[1].toUpperCase();
      }
    }

    if (!ans) {
      const explicit = block.match(/(?:đáp\s*án|answer)\s*(?:đúng|key)?\s*[:\s-]*\s*([A-D])\b/i) ||
                       block.match(/chọn\s*[:\s-]*\s*([A-D])\b/i);
      if (explicit && optionLetters.includes(explicit[1].toUpperCase())) {
        ans = explicit[1].toUpperCase();
      }
    }

    mcAnswers.push({ questionNum: qNum, answer: ans || 'A' });
  }

  // ==========================================
  // 2. Trích xuất Phần II: Trắc nghiệm Đúng - Sai
  // ==========================================
  const tfQuestionRegex = /(?:<b>\s*(?:Câu|Question)\s*(\d+)[\s\:\.]*<\/b>|(?:Câu|Question)\s*(\d+)[\s\:\.]+|\b(?:Câu|Question)\s*(\d+)[\:\.])/gi;
  const tfMatches: { index: number; qNum: number }[] = [];
  while ((m = tfQuestionRegex.exec(part2Html)) !== null) {
    const qNum = parseInt(m[1] || m[2] || m[3], 10);
    if (!isNaN(qNum)) {
      tfMatches.push({ index: m.index, qNum });
    }
  }

  const trueChar = isEnglishHtml ? 'T' : 'Đ';
  const falseChar = isEnglishHtml ? 'F' : 'S';

  for (let i = 0; i < tfMatches.length; i++) {
    const start = tfMatches[i].index;
    const end = i < tfMatches.length - 1 ? tfMatches[i + 1].index : part2Html.length;
    const block = part2Html.substring(start, end);
    const qNum = tfMatches[i].qNum;

    const items = ['a', 'b', 'c', 'd'];
    const itemResults: string[] = [];

    const itemPositions: { item: string; index: number }[] = [];
    for (const it of items) {
      const itRegex = new RegExp(`(?:^|<br\\s*\\/?>|<\\/p>|<\\/div>|\\n|\\s)(?:<[^>]+>)*\\s*(?:<u[^>]*>)?\\s*(?:<b[^>]*>)?\\s*${it}\\s*[\\.\\)]`, 'i');
      const match = itRegex.exec(block);
      if (match) {
        itemPositions.push({ item: it, index: match.index });
      }
    }

    itemPositions.sort((x, y) => x.index - y.index);

    for (let idx = 0; idx < items.length; idx++) {
      const it = items[idx];
      const currentPos = itemPositions.find(p => p.item.toLowerCase() === it.toLowerCase());
      
      let itemBlock = '';
      if (currentPos) {
        const nextPos = itemPositions.find(p => p.index > currentPos.index);
        itemBlock = nextPos ? block.substring(currentPos.index, nextPos.index) : block.substring(currentPos.index);
      } else {
        itemBlock = block;
      }

      const isUnderlined = 
        new RegExp(`<u[^>]*>\\s*(?:<b[^>]*>)?\\s*${it}\\s*[\\.\\)]`, 'i').test(itemBlock) ||
        new RegExp(`<b[^>]*>\\s*<u[^>]*>\\s*${it}\\s*[\\.\\)]`, 'i').test(itemBlock) ||
        new RegExp(`text-decoration:\\s*underline[^>]*>\\s*(?:<b[^>]*>)?\\s*${it}\\s*[\\.\\)]`, 'i').test(itemBlock) ||
        new RegExp(`<u[^>]*>\\s*${it}\\s*<\\/u>`, 'i').test(itemBlock) ||
        new RegExp(`<u>\\s*${it}\\s*[\\.\\)]`, 'i').test(itemBlock) ||
        new RegExp(`(?:^|<br\\s*\\/?>|<\\/p>|<\\/div>|\\n|\\s)\\s*<u[^>]*>\\s*${it}`, 'i').test(itemBlock);

      const isExplicitTrue = new RegExp(`${it}[\\.\\)][^<]*\\(\\s*(?:đúng|true)\\s*\\)`, 'i').test(itemBlock) ||
                             new RegExp(`${it}[\\.\\)][^<]*-\\s*(?:đúng|true)`, 'i').test(itemBlock);

      const isExplicitFalse = new RegExp(`${it}[\\.\\)][^<]*\\(\\s*(?:sai|false)\\s*\\)`, 'i').test(itemBlock) ||
                              new RegExp(`${it}[\\.\\)][^<]*-\\s*(?:sai|false)`, 'i').test(itemBlock);

      if (isExplicitFalse && !isUnderlined) {
        itemResults.push(falseChar);
      } else if (isUnderlined || isExplicitTrue) {
        itemResults.push(trueChar);
      } else {
        itemResults.push(falseChar);
      }
    }

    tfAnswers.push({ questionNum: qNum, answer: itemResults.join('') });
  }

  // ==========================================
  // 3. Trích xuất Phần Trả lời ngắn (Short Answer - D3)
  // ==========================================
  if (partSaHtml) {
    const saQuestionRegex = /(?:<b>\s*(?:Câu|Question)\s*(\d+)[\s\:\.]*<\/b>|(?:Câu|Question)\s*(\d+)[\s\:\.]+)/gi;
    const saMatches: { index: number; qNum: number }[] = [];
    while ((m = saQuestionRegex.exec(partSaHtml)) !== null) {
      const qNum = parseInt(m[1] || m[2], 10);
      if (!isNaN(qNum)) {
        saMatches.push({ index: m.index, qNum });
      }
    }

    for (let i = 0; i < saMatches.length; i++) {
      const start = saMatches[i].index;
      const end = i < saMatches.length - 1 ? saMatches[i + 1].index : partSaHtml.length;
      const block = partSaHtml.substring(start, end);
      const qNum = saMatches[i].qNum;

      let extractedAns = '';
      const ansUnderlineMatch = block.match(/(?:đáp\s*án|answer)\s*:?\s*(?:<\/i>)?\s*(?:<\/b>)?\s*<u[^>]*>([\s\S]*?)<\/u>/i);
      if (ansUnderlineMatch) {
        extractedAns = cleanHtmlToText(ansUnderlineMatch[1]);
      } else {
        const ansLineMatch = block.match(/(?:đáp\s*án|answer)\s*:?\s*(?:<\/i>)?\s*(?:<\/b>)?\s*([^\n<]+)/i);
        if (ansLineMatch) {
          extractedAns = cleanHtmlToText(ansLineMatch[1]);
        }
      }

      saAnswers.push({ questionNum: qNum, answer: extractedAns || '' });
    }
  }

  // ==========================================
  // 4. Trích xuất Phần Tự luận (Lời giải & Biểu điểm)
  // ==========================================
  if (partEssayHtml) {
    const essayQuestionRegex = /(?:<b>\s*(?:Câu|Question)\s*(\d+)[\s\:\.]*<\/b>|(?:Câu|Question)\s*(\d+)[\s\:\.]+)/gi;
    const essayMatches: { index: number; qNum: number }[] = [];
    while ((m = essayQuestionRegex.exec(partEssayHtml)) !== null) {
      const qNum = parseInt(m[1] || m[2], 10);
      if (!isNaN(qNum)) {
        essayMatches.push({ index: m.index, qNum });
      }
    }

    for (let i = 0; i < essayMatches.length; i++) {
      const start = essayMatches[i].index;
      const end = i < essayMatches.length - 1 ? essayMatches[i + 1].index : partEssayHtml.length;
      const block = partEssayHtml.substring(start, end);
      const qNum = essayMatches[i].qNum;

      let solutionHtml = '';
      const solutionDivMatch = block.match(/<div[^>]*border-left[^>]*>([\s\S]*?)<\/div>/i);
      if (solutionDivMatch) {
        solutionHtml = solutionDivMatch[1];
      } else {
        const loiGiaiIndex = block.search(/lời\s*giải|solution/i);
        if (loiGiaiIndex !== -1) {
          solutionHtml = block.substring(loiGiaiIndex);
        } else {
          solutionHtml = block;
        }
      }

      const solutionText = cleanHtmlToText(solutionHtml);
      essayAnswers.push({ questionNum: qNum, answer: solutionText || 'Xem hướng dẫn giải chi tiết trong đề' });
    }
  }

  return { mcAnswers, tfAnswers, saAnswers, essayAnswers };
}

/**
 * Xuất Bảng Đáp Án chuẩn file Excel theo định dạng mẫu (bao gồm Trắc nghiệm D1, Đúng/Sai D2, Trả lời ngắn D3 và Tự luận TL)
 */
export async function exportAnswerKeyToExcel(
  testsHtml: string[],
  selectedGrade?: string | string[],
  providedAnswerKeys?: ParsedAnswers[],
  selectedSubject?: string
) {
  if (!testsHtml || testsHtml.length === 0) return;

  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'Hệ thống Quản lý Đề thi';
  workbook.created = new Date();

  const ws = workbook.addWorksheet('DapAn', {
    pageSetup: {
      orientation: 'portrait',
      paperSize: 9, // A4
      fitToPage: true,
      fitToWidth: 1,
      fitToHeight: 0,
    },
    views: [{ showGridLines: true }]
  });

  const parsedAllTests = testsHtml.map((html, idx) => {
    const fromHtml = extractAnswersFromHtml(html);
    const provided = providedAnswerKeys && providedAnswerKeys[idx];
    if (provided && (provided.mcAnswers.length > 0 || provided.tfAnswers.length > 0 || (provided.saAnswers && provided.saAnswers.length > 0))) {
      const mc = provided.mcAnswers.length > 0 ? provided.mcAnswers : fromHtml.mcAnswers;
      const tf = provided.tfAnswers.length > 0 ? provided.tfAnswers : fromHtml.tfAnswers;
      const sa = (provided.saAnswers && provided.saAnswers.length > 0) ? provided.saAnswers : (fromHtml.saAnswers || []);
      const essay = provided.essayAnswers.length > 0 ? provided.essayAnswers : fromHtml.essayAnswers;
      return { mcAnswers: mc, tfAnswers: tf, saAnswers: sa, essayAnswers: essay };
    }
    return { ...fromHtml, saAnswers: fromHtml.saAnswers || [] };
  });

  const maxMc = Math.max(...parsedAllTests.map(p => p.mcAnswers.length), 0);
  const maxTf = Math.max(...parsedAllTests.map(p => p.tfAnswers.length), 0);
  const maxSa = Math.max(...parsedAllTests.map(p => (p.saAnswers || []).length), 0);
  const maxEssay = Math.max(...parsedAllTests.map(p => p.essayAnswers.length), 0);

  const headerRowValues: any[] = ['Câu'];
  if (parsedAllTests.length === 1) {
    headerRowValues.push('Gốc');
  } else {
    parsedAllTests.forEach((_, idx) => {
      headerRowValues.push(idx === 0 ? 'Gốc' : `Đề ${idx + 1}`);
    });
  }

  const headerRow = ws.addRow(headerRowValues);
  headerRow.height = 24;

  const cellA1 = headerRow.getCell(1);
  cellA1.font = { name: 'Times New Roman', size: 11, bold: true };
  cellA1.alignment = { horizontal: 'center', vertical: 'middle' };
  cellA1.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFFF2CC' } };
  cellA1.border = BORDER_ALL_THIN;

  for (let c = 2; c <= headerRowValues.length; c++) {
    const cell = headerRow.getCell(c);
    cell.font = { name: 'Times New Roman', size: 11, bold: true };
    cell.alignment = { horizontal: 'center', vertical: 'middle' };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFFFFFF' } };
    cell.border = BORDER_ALL_THIN;
  }

  // PHẦN 1: TRẮC NGHIỆM NHIỀU LỰA CHỌN (D1)
  for (let q = 1; q <= maxMc; q++) {
    const rowValues: any[] = [q];
    parsedAllTests.forEach(test => {
      const item = test.mcAnswers.find(a => a.questionNum === q);
      rowValues.push(item ? item.answer : '');
    });

    const row = ws.addRow(rowValues);
    row.height = 20;

    const colA = row.getCell(1);
    colA.font = { name: 'Times New Roman', size: 11, bold: true };
    colA.alignment = { horizontal: 'center', vertical: 'middle' };
    colA.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFFF2CC' } };
    colA.border = BORDER_ALL_THIN;

    for (let c = 2; c <= rowValues.length; c++) {
      const cell = row.getCell(c);
      cell.font = { name: 'Times New Roman', size: 11, bold: false };
      cell.alignment = { horizontal: 'center', vertical: 'middle' };
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFFFFFF' } };
      cell.border = BORDER_ALL_THIN;
    }
  }

  // PHẦN 2: TRẮC NGHIỆM ĐÚNG - SAI (D2)
  for (let q = 1; q <= maxTf; q++) {
    const rowValues: any[] = [q];
    parsedAllTests.forEach(test => {
      const item = test.tfAnswers.find(a => a.questionNum === q);
      rowValues.push(item ? item.answer : '');
    });

    const row = ws.addRow(rowValues);
    row.height = 20;

    const colA = row.getCell(1);
    colA.font = { name: 'Times New Roman', size: 11, bold: true };
    colA.alignment = { horizontal: 'center', vertical: 'middle' };
    colA.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE2EFDA' } };
    colA.border = BORDER_ALL_THIN;

    for (let c = 2; c <= rowValues.length; c++) {
      const cell = row.getCell(c);
      cell.font = { name: 'Times New Roman', size: 11, bold: false };
      cell.alignment = { horizontal: 'center', vertical: 'middle' };
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFFFFFF' } };
      cell.border = BORDER_ALL_THIN;
    }
  }

  // PHẦN 3: TRẮC NGHIỆM TRẢ LỜI NGẮN (D3) - NẾU CÓ
  for (let q = 1; q <= maxSa; q++) {
    const rowValues: any[] = [q];
    parsedAllTests.forEach(test => {
      const item = (test.saAnswers || []).find(a => a.questionNum === q);
      rowValues.push(item ? item.answer : '');
    });

    const row = ws.addRow(rowValues);
    row.height = 22;

    const colA = row.getCell(1);
    colA.font = { name: 'Times New Roman', size: 11, bold: true };
    colA.alignment = { horizontal: 'center', vertical: 'middle' };
    colA.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFCE4D6' } };
    colA.border = BORDER_ALL_THIN;

    for (let c = 2; c <= rowValues.length; c++) {
      const cell = row.getCell(c);
      cell.font = { name: 'Times New Roman', size: 11, bold: false };
      cell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFFFFFF' } };
      cell.border = BORDER_ALL_THIN;
    }
  }

  // PHẦN 4: CÂU HỎI TỰ LUẬN (TL) - NẾU CÓ
  for (let q = 1; q <= maxEssay; q++) {
    const rowValues: any[] = [q];
    parsedAllTests.forEach(test => {
      const item = test.essayAnswers.find(a => a.questionNum === q);
      rowValues.push(item ? item.answer : '');
    });

    const row = ws.addRow(rowValues);
    row.height = 70;

    const colA = row.getCell(1);
    colA.font = { name: 'Times New Roman', size: 11, bold: true };
    colA.alignment = { horizontal: 'center', vertical: 'middle' };
    colA.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFD9E1F2' } };
    colA.border = BORDER_ALL_THIN;

    for (let c = 2; c <= rowValues.length; c++) {
      const cell = row.getCell(c);
      cell.font = { name: 'Times New Roman', size: 11, bold: false };
      cell.alignment = { horizontal: 'left', vertical: 'top', wrapText: true };
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFFFFFF' } };
      cell.border = BORDER_ALL_THIN;
    }
  }

  // Thiết lập độ rộng cột
  ws.getColumn(1).width = 10;
  for (let c = 2; c <= headerRowValues.length; c++) {
    ws.getColumn(c).width = maxEssay > 0 ? (parsedAllTests.length > 1 ? 40 : 60) : (maxSa > 0 ? 22 : 12);
  }

  // Xuất file
  const buffer = await workbook.xlsx.writeBuffer();
  const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  const filenameGrade = selectedGrade ? (Array.isArray(selectedGrade) ? selectedGrade.join('_') : selectedGrade) : 'Chuan';
  let subjectPrefix = 'TinHoc';
  if (selectedSubject === 'Hóa học') subjectPrefix = 'Hoa';
  else if (selectedSubject === 'Toán học') subjectPrefix = 'Toan';
  else if (selectedSubject === 'Vật lí') subjectPrefix = 'VatLi';
  else if (selectedSubject === 'Sinh học') subjectPrefix = 'SinhHoc';
  saveAs(blob, `DapAn_DeKiemTra_${subjectPrefix}_${filenameGrade}.xlsx`);
}

/**
 * Xáo trộn ngẫu nhiên thứ tự các ý a), b), c), d) trong Phần II (Đúng/Sai) của đề thi HTML.
 * Hỗ trợ cả đề Tiếng Việt (PHẦN II / Câu) và đề Tiếng Anh (PART II / Question).
 */
export function shufflePart2StatementsInHtml(
  html: string,
  providedPermutations?: number[][],
  outPermutations?: number[][]
): string {
  if (!html) return html;

  const part2Regex = /((?:PHẦN|PART)\s*(?:II|2)[\s\S]*?)((?:PHẦN|PART)\s*(?:III|3)|$)/i;
  const match = html.match(part2Regex);
  if (!match) return html;

  const part2Full = match[1];

  const qRegex = /(<div[^>]*>\s*<b>\s*(?:Câu|Question)\s*(\d+)[^<]*<\/b>)([\s\S]*?)(<\/div>)/gi;
  let questionOrderIdx = 0;

  const updatedPart2 = part2Full.replace(qRegex, (fullMatch, qHeader, qNum, qBody, qFooter) => {
    const itemRegex = /(?:<br\s*\/?>|\n|^)\s*(<u[^>]*>\s*(?:<b[^>]*>)?\s*([a-d])\s*[\.\)]\s*(?:<\/b>)?\s*<\/u>|<b[^>]*>\s*<u[^>]*>\s*([a-d])\s*[\.\)]\s*<\/u>\s*<\/b>|(?:<b[^>]*>)?\s*([a-d])\s*[\.\)]\s*(?:<\/b>)?)/gi;

    const indices: {
      index: number;
      fullMatch: string;
      letter: string;
      isUnderlined: boolean;
    }[] = [];

    let im;
    while ((im = itemRegex.exec(qBody)) !== null) {
      const letter = (im[2] || im[3] || im[4]).toLowerCase();
      indices.push({
        index: im.index,
        fullMatch: im[0],
        letter,
        isUnderlined: /<u[^>]*>/i.test(im[1])
      });
    }

    if (indices.length !== 4) return fullMatch;

    const preamble = qBody.substring(0, indices[0].index);
    const items: { isUnderlined: boolean; content: string }[] = [];
    for (let i = 0; i < indices.length; i++) {
      const start = indices[i].index;
      const end = i < indices.length - 1 ? indices[i + 1].index : qBody.length;
      const rawText = qBody.substring(start, end);
      const content = rawText.replace(indices[i].fullMatch, '').trim();
      items.push({
        isUnderlined: indices[i].isUnderlined,
        content
      });
    }

    let perm: number[];
    if (providedPermutations && providedPermutations[questionOrderIdx]?.length === 4) {
      perm = providedPermutations[questionOrderIdx];
    } else {
      perm = [0, 1, 2, 3];
      for (let i = perm.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [perm[i], perm[j]] = [perm[j], perm[i]];
      }
      if (perm.every((p, idx) => p === idx)) {
        perm = [1, 2, 3, 0];
      }
    }
    if (outPermutations) {
      outPermutations.push([...perm]);
    }
    questionOrderIdx++;

    const shuffled = perm.map(idx => items[idx]);

    const labels = ['a', 'b', 'c', 'd'];
    const newItemsText = shuffled.map((it, idx) => {
      const lbl = labels[idx];
      const prefix = it.isUnderlined ? `<u>${lbl})</u>` : `${lbl})`;
      return `<br>${prefix} ${it.content}`;
    }).join('');

    return qHeader + preamble + newItemsText + qFooter;
  });

  return html.replace(part2Full, updatedPart2);
}

