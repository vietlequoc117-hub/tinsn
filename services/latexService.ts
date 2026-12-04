import katex from 'katex';

/**
 * Decode common HTML entities that might appear inside LaTeX math formulas.
 */
function decodeHtmlEntities(str: string): string {
  return str
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, ' ')
    .replace(/&deg;/g, '^\\circ')
    .replace(/&times;/g, '\\times ')
    .replace(/&divide;/g, '\\div ')
    .replace(/&le;/g, '\\le ')
    .replace(/&ge;/g, '\\ge ')
    .replace(/&ne;/g, '\\ne ')
    .replace(/&plusmn;/g, '\\pm ')
    .replace(/&approx;/g, '\\approx ')
    .replace(/&minus;/g, '-')
    .replace(/&middot;/g, '\\cdot ')
    .replace(/&rarr;/g, '\\rightarrow ')
    .replace(/&larr;/g, '\\leftarrow ')
    .replace(/&harr;/g, '\\leftrightarrow ')
    .replace(/&rArr;/g, '\\Rightarrow ')
    .replace(/&infin;/g, '\\infty ')
    .replace(/&pi;/g, '\\pi ')
    .replace(/&Omega;/g, '\\Omega ')
    .replace(/&Delta;/g, '\\Delta ')
    .replace(/&lambda;/g, '\\lambda ')
    .replace(/&omega;/g, '\\omega ')
    .replace(/&sup2;/g, '^2')
    .replace(/&sup3;/g, '^3');
}

const KNOWN_DOUBLE_ESCAPED_COMMANDS =
  /(?<!\\)\\\\(frac|dfrac|tfrac|sqrt|times|cdot|div|pm|mp|le|leq|ge|geq|ne|neq|approx|equiv|sim|text|mathrm|mathbf|mathbb|mathcal|vec|overline|underline|hat|bar|log|ln|sin|cos|tan|lim|sum|prod|int|left|right|big|Big|lfloor|rfloor|lceil|rceil|bmod|pmod|mod|infty|alpha|beta|gamma|delta|Delta|theta|Theta|lambda|mu|pi|sigma|Sigma|omega|Omega|varphi|varepsilon|rightarrow|leftarrow|leftrightarrow|Rightarrow|Leftarrow|Leftrightarrow|xrightarrow|rightleftharpoons|uparrow|downarrow|neg|land|lor|oplus|in|notin|subset|cup|cap|forall|exists|quad|qquad|begin|end|circ|dots|ldots|cdots)\b/g;

/**
 * Chuẩn hóa công thức khoa học & Tin học trong LaTeX trước khi đưa vào KaTeX:
 * - Giải mã HTML entities và chuyển <sup>/<sub> lẫn trong công thức sang ^{...}/_{...}
 * - Sửa lỗi double-escape (\\frac -> \frac, \\times -> \times...)
 * - Chuẩn hóa ký tự toán Unicode (×, ≤, ≥, ≠, −, °, →, ², ³...) sang lệnh LaTeX
 * - Tự động bọc ngoặc nhọn cho số mũ/chỉ số nhiều chữ số hoặc âm (2^10 -> 2^{10}, 10^-6 -> 10^{-6}, (2A)_16 -> (2A)_{16})
 */
function sanitizeFormula(formula: string): string {
  let cleaned = decodeHtmlEntities(formula).trim();

  // Chuyển thẻ <sup> và <sub> bị lẫn bên trong công thức toán sang cú pháp LaTeX chuẩn
  cleaned = cleaned
    .replace(/<sup[^>]*>([\s\S]*?)<\/sup>/gi, '^{$1}')
    .replace(/<sub[^>]*>([\s\S]*?)<\/sub>/gi, '_{$1}')
    .replace(/<\/?(?:b|i|u|strong|em|span)[^>]*>/gi, '');

  // Sửa lệnh LaTeX bị double-escape (\\frac -> \frac) mà không phá dấu xuống dòng \\ trong cases/matrix
  cleaned = cleaned.replace(KNOWN_DOUBLE_ESCAPED_COMMANDS, '\\$1');

  // Chuyển ký tự toán Unicode phổ biến sang lệnh LaTeX chuẩn KaTeX
  cleaned = cleaned
    .replace(/°/g, '^\\circ')
    .replace(/×/g, '\\times ')
    .replace(/÷/g, '\\div ')
    .replace(/≤/g, '\\le ')
    .replace(/≥/g, '\\ge ')
    .replace(/≠/g, '\\ne ')
    .replace(/±/g, '\\pm ')
    .replace(/≈/g, '\\approx ')
    .replace(/−/g, '-')
    .replace(/·/g, '\\cdot ')
    .replace(/→/g, '\\rightarrow ')
    .replace(/←/g, '\\leftarrow ')
    .replace(/↔/g, '\\leftrightarrow ')
    .replace(/⇒/g, '\\Rightarrow ')
    .replace(/∞/g, '\\infty ')
    .replace(/π/g, '\\pi ')
    .replace(/Ω/g, '\\Omega ')
    .replace(/Δ/g, '\\Delta ')
    .replace(/λ/g, '\\lambda ')
    .replace(/ω/g, '\\omega ')
    .replace(/²/g, '^2')
    .replace(/³/g, '^3');

  // Chuyển ^^\\circ (nếu có) thành ^\\circ
  cleaned = cleaned.replace(/\^{2,}\\circ/g, '^\\circ');

  // Tự động bọc ngoặc nhọn cho số mũ / chỉ số có >=2 chữ số hoặc dấu âm chưa có ngoặc:
  // VD: 2^10 -> 2^{10}, 10^-6 -> 10^{-6}, (1010)_16 -> (1010)_{16}
  cleaned = cleaned.replace(/(\^|_)(-\d+|\d{2,})/g, '$1{$2}');

  return cleaned.trim();
}

/**
 * Chuyển đổi Markdown Table thành bảng HTML đẹp mắt, chuẩn hiển thị cho
 * các bài toán Di truyền học (Sinh học: phép lai P, F1, F2, khung Punnett),
 * bảng giá trị hàm số (Toán học), bảng số liệu thí nghiệm (Vật lí, Hóa học).
 */
export function renderMarkdownTables(content: string): string {
  if (!content) return '';

  // Nhận diện khối bảng markdown:
  // - Dòng tiêu đề: | col1 | col2 |
  // - Dòng ngăn cách: | --- | :---: | ---: |
  // - Các dòng dữ liệu: | val1 | val2 |
  const tableRegex = /((?:^[ \t]*\|[^\r\n]+\|[ \t]*\r?\n)(?:^[ \t]*\|[ \t]*:?-+:?[ \t]*(?:\|[ \t]*:?-+:?[ \t]*)*\|[ \t]*\r?\n)(?:^[ \t]*\|[^\r\n]+\|[ \t]*(?:\r?\n|$))+)/gm;

  return content.replace(tableRegex, (match) => {
    const lines = match.trim().split(/\r?\n/).filter(line => line.trim().startsWith('|'));
    if (lines.length < 2) return match;

    const parseCells = (row: string): string[] => {
      const trimmed = row.trim();
      const inner = trimmed.startsWith('|') && trimmed.endsWith('|') 
        ? trimmed.slice(1, -1) 
        : trimmed;
      return inner.split('|').map(c => c.trim());
    };

    const headerCells = parseCells(lines[0]);
    const alignRow = parseCells(lines[1]);
    const alignments = alignRow.map(cell => {
      const left = cell.startsWith(':');
      const right = cell.endsWith(':');
      if (left && right) return 'center';
      if (right) return 'right';
      if (left) return 'left';
      return 'center';
    });

    const dataRows = lines.slice(2).map(parseCells);

    let html = '<div class="table-responsive my-3 overflow-x-auto" style="margin: 14px 0; overflow-x: auto; text-align: center;">';
    html += '<table class="science-table border-collapse" style="width: 100%; border-collapse: collapse; margin: 0 auto; text-align: center; border: 1.5px solid #64748b; font-size: 11pt;">';
    html += '<thead><tr style="background-color: #f1f5f9; border-bottom: 2px solid #64748b;">';
    headerCells.forEach((th, i) => {
      const align = alignments[i] || 'center';
      html += `<th style="border: 1px solid #94a3b8; padding: 7px 12px; font-weight: bold; text-align: ${align}; color: #0f172a;">${th}</th>`;
    });
    html += '</tr></thead><tbody>';

    dataRows.forEach((row, rowIdx) => {
      const bg = rowIdx % 2 === 0 ? '#ffffff' : '#f8fafc';
      html += `<tr style="background-color: ${bg};">`;
      row.forEach((td, i) => {
        const align = alignments[i] || 'center';
        html += `<td style="border: 1px solid #cbd5e1; padding: 7px 12px; text-align: ${align}; color: #1e293b;">${td}</td>`;
      });
      html += '</tr>';
    });

    html += '</tbody></table></div>';
    return html;
  });
}

/**
 * Loại bỏ các khối code (code block, backticks, <code>, <pre>) bọc quanh thẻ SVG vẽ cấu trúc phân tử hóa học
 * để đảm bảo mã SVG được xuất ra và hiển thị trực quan trực tiếp trên trang và trong Word.
 */
export function cleanSvgCodeBlocks(content: string): string {
  if (!content) return '';
  let cleaned = content;

  // Gỡ bỏ <pre><code><svg...</svg></code></pre> hoặc <pre><svg...</svg></pre>
  cleaned = cleaned.replace(/<pre[^>]*>\s*<code[^>]*>\s*(<svg[\s\S]+?<\/svg>)\s*<\/code>\s*<\/pre>/gi, '$1');
  cleaned = cleaned.replace(/<pre[^>]*>\s*(<svg[\s\S]+?<\/svg>)\s*<\/pre>/gi, '$1');

  // Gỡ bỏ <code><svg...</svg></code>
  cleaned = cleaned.replace(/<code[^>]*>\s*(<svg[\s\S]+?<\/svg>)\s*<\/code>/gi, '$1');

  // Gỡ bỏ markdown code fences: ```xml <svg...</svg> ``` hoặc ```svg <svg...</svg> ``` hoặc ```html <svg...</svg> ``` hoặc ``` <svg...</svg> ```
  cleaned = cleaned.replace(/```(?:xml|svg|html)?\s*(<svg[\s\S]+?<\/svg>)\s*```/gi, '$1');
  cleaned = cleaned.replace(/`(<svg[\s\S]+?<\/svg>)`/gi, '$1');

  return cleaned;
}

/**
 * Loại bỏ các khối code (code block, backticks, <code>, <pre>) bọc quanh công thức toán LaTeX
 * theo yêu cầu nghiêm ngặt:
 * "KHÔNG bọc công thức trong khối code (code block ```) trừ khi tôi yêu cầu viết code lập trình."
 */
export function cleanLatexCodeBlocks(content: string): string {
  if (!content) return '';
  let cleaned = cleanSvgCodeBlocks(content);

  // Gỡ bỏ <pre><code>$$...$$</code></pre>, <pre>$$...$$</pre>, <pre><code>\[...\]</code></pre>
  cleaned = cleaned.replace(/<pre[^>]*>\s*<code[^>]*>\s*(\$\$[\s\S]+?\$\$|\\\[[\s\S]+?\\\])\s*<\/code>\s*<\/pre>/gi, '$1');
  cleaned = cleaned.replace(/<pre[^>]*>\s*(\$\$[\s\S]+?\$\$|\\\[[\s\S]+?\\\])\s*<\/pre>/gi, '$1');

  // Gỡ bỏ <code>$..$</code>, <code>$$..$$</code>, <code>\(..\)</code>, <code>\[..\]</code>
  cleaned = cleaned.replace(/<code[^>]*>\s*(\$\$[\s\S]+?\$\$|\\\[[\s\S]+?\\\])\s*<\/code>/gi, '$1');
  cleaned = cleaned.replace(/<code[^>]*>\s*(\$[^\$\r\n]+?\$|\\\([^\r\n]+?\\\))\s*<\/code>/gi, '$1');

  // Gỡ bỏ markdown code fences hoặc backticks quanh công thức
  cleaned = cleaned.replace(/```(?:\w+)?\s*(\$\$[\s\S]+?\$\$|\\\[[\s\S]+?\\\])\s*```/gi, '$1');
  cleaned = cleaned.replace(/`(\$\$[\s\S]+?\$\$|\\\[[\s\S]+?\\\])`/g, '$1');
  cleaned = cleaned.replace(/`(\$[^\$\r\n]+?\$|\\\([^\r\n]+?\\\))`/g, '$1');

  return cleaned;
}

/**
 * Chuẩn hóa và định dạng các khối mã nguồn (HTML, CSS, Python, C++, SQL, v.v.):
 * - Đảm bảo cấu trúc thụt lề cấp bậc rõ ràng, font monospace Consolas, nền xám nhạt, viền thanh lịch.
 * - Mã hóa ký tự đặc biệt < thành &lt; và > thành &gt; bên trong các khối code để trình duyệt
 *   hiển thị chính xác mã nguồn cho học sinh đọc hiểu thay vì parse thành phần tử HTML DOM thật.
 */
export function formatCodeBlocks(content: string): string {
  if (!content) return '';
  let processed = content;

  // 0. Bảo vệ các khai báo thư viện C++ như #include <iostream>, #include <string>, vector<int>...
  // khỏi bị trình duyệt hiểu nhầm là thẻ HTML ẩn
  processed = processed.replace(/#include\s*<([a-zA-Z0-9_./+]+)>/g, '#include &lt;$1&gt;');
  processed = processed.replace(/\b(vector|pair|map|set|queue|stack|deque|priority_queue|list)\s*<([^<>]+)>/g, '$1&lt;$2&gt;');

  // 1. Chuyển đổi các khối markdown code fences ```html ... ``` hoặc ``` ... ```
  processed = processed.replace(/```(?:html|xml|css|javascript|js|python|py|sql|cpp|c)?\s*\n([\s\S]+?)\n```/gi, (match, code) => {
    // Bỏ qua nếu là JSON answers
    if (/^\s*\{[\s\S]*?"(?:mc|tf)"/i.test(code)) return match;
    // Bỏ qua nếu là công thức LaTeX ($$...$$)
    if (code.trim().startsWith('$$') && code.trim().endsWith('$$')) return match;
    // Bỏ qua nếu là SVG cấu trúc phân tử
    if (/<svg[\s\S]+?<\/svg>/i.test(code)) return match;

    const escapedCode = code
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');

    return `<pre style="background: #f8fafc; border: 1px solid #cbd5e1; padding: 10px 14px; font-family: 'Consolas', 'Courier New', monospace; font-size: 11pt; border-radius: 6px; margin: 8px 0; line-height: 1.5; white-space: pre; text-align: left; display: block; overflow-x: auto;"><code>${escapedCode}</code></pre>`;
  });

  // 2. Chuẩn hóa thẻ <pre><code>...</code></pre> có sẵn nếu bên trong chứa thẻ HTML chưa escape
  processed = processed.replace(/(<pre[^>]*>\s*<code[^>]*>)([\s\S]*?)(<\/code>\s*<\/pre>)/gi, (match, openTag, codeInner, closeTag) => {
    // Nếu có chứa các thẻ HTML thô chưa được escape
    if (/<(table|tr|td|th|tbody|thead|tfoot|div|p|span|b|u|i|a|img|form|input|select|button|ul|ol|li|h[1-6]|style|script)\b/i.test(codeInner)) {
      const escapedInner = codeInner
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;');
      return `${openTag}${escapedInner}${closeTag}`;
    }
    return match;
  });

  // 3. Chuẩn hóa inline backticks `...` chứa mã HTML hoặc CSS (bỏ qua nếu là công thức LaTeX)
  processed = processed.replace(/(?<![\\`\$])`([^`\r\n]+?)`(?!`)/g, (match, inner) => {
    const trimmed = inner.trim();
    if (
      (trimmed.startsWith('$') && trimmed.endsWith('$')) ||
      (trimmed.startsWith('\\(') && trimmed.endsWith('\\)')) ||
      (trimmed.startsWith('\\[') && trimmed.endsWith('\\]'))
    ) {
      return match;
    }
    const escaped = inner
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
    return `<code style="background: #f1f5f9; border: 1px solid #e2e8f0; padding: 2px 6px; border-radius: 4px; font-family: 'Consolas', 'Courier New', monospace; font-size: 11pt; color: #0f172a;">${escaped}</code>`;
  });

  return processed;
}

/**
 * Biên dịch toàn bộ công thức LaTeX trong chuỗi HTML theo [QUY CHUẨN HIỂN THỊ KHOA HỌC TỰ NHIÊN: TOÁN - LÍ - HOÁ - SINH]:
 * 1. QUY TẮC CHUNG (Render LaTeX):
 *    - Dùng $...$ cho công thức cùng dòng (inline) và $$...$$ cho công thức riêng dòng (display).
 *    - Tuyệt đối không đặt dấu cách sát ký tự $ (chuẩn hóa $x=1$).
 *    - KHÔNG bọc công thức trong khối code.
 * 2. TOÁN HỌC:
 *    - Phân số (\frac), căn thức (\sqrt), tích phân, đạo hàm, hệ phương trình (\begin{cases}...\end{cases}).
 * 3. VẬT LÝ:
 *    - Đơn vị đo lường bằng chữ đứng \text{...} ($v = 10\text{ m/s}$), vector (\vec{F}, \mathbf{F}), ký tự Hy Lạp (\Delta, \lambda, \omega, \Omega).
 * 4. HOÁ HỌC:
 *    - Phương trình hóa học ($2\text{H}_2 + \text{O}_2 \xrightarrow{t^\circ} 2\text{H}_2\text{O}$), ion ($\text{Fe}^{3+} + 3\text{OH}^- \rightarrow \text{Fe(OH)}_3 \downarrow$), phản ứng thuận nghịch (\rightleftharpoons).
 *    - Hóa hữu cơ: công thức cấu tạo thu gọn có liên kết rõ ràng ($\text{CH}_3-\text{CH}=\text{CH}_2$, $\text{CH}\equiv\text{CH}$), xuất mã SVG cho cấu trúc mạch phức tạp/vòng.
 * 5. SINH HỌC:
 *    - Bài toán DNA/RNA, tần số alen Hardy-Weinberg ($p^2 + 2pq + q^2 = 1$), chiều chuỗi ($5'\text{-AUG- }3'$).
 *    - Phép lai P, F1, F2, quy luật phân ly, khung Punnett chuyển đổi sang bảng Markdown / HTML Table.
 */
const BLOCK_HTML_TAG_REGEX =
  /<\/?(?:div|p|br|table|tr|td|th|thead|tbody|tfoot|ul|ol|li|h[1-6]|pre|code|a|img|hr|section|article)\b/i;

/**
 * Quét tuyến tính trái-sang-phải cho công thức cùng dòng $...$ để:
 * - Không bao giờ ghép nhầm dấu $ đóng của công thức trước với dấu $ mở của công thức sau
 * - Không phá khoảng trắng quanh văn bản giữa các công thức
 * - Bỏ qua ký hiệu tiền tệ ($50 và $100) và dấu \$ đã escape
 */
function replaceInlineDollarMath(
  input: string,
  renderFormula: (rawFormula: string) => string | null
): string {
  let result = '';
  let i = 0;
  const len = input.length;

  while (i < len) {
    // Giữ nguyên \$ (escaped dollar)
    if (input[i] === '\\' && i + 1 < len && input[i + 1] === '$') {
      result += '\\$';
      i += 2;
      continue;
    }

    // Tìm dấu $ mở đơn (không phải $$)
    if (input[i] === '$' && input[i + 1] !== '$') {
      let j = i + 1;
      let foundClose = -1;

      while (j < len) {
        const ch = input[j];
        if (ch === '\n' || ch === '\r') break;
        if (ch === '\\' && j + 1 < len) {
          j += 2;
          continue;
        }
        if (ch === '$') {
          if (input[j + 1] === '$') {
            // Đụng phải delimiter $$
            break;
          }
          foundClose = j;
          break;
        }
        j++;
      }

      if (foundClose !== -1) {
        const rawInner = input.slice(i + 1, foundClose);
        const trimmedInner = rawInner.trim();
        const nextAfterClose = input[foundClose + 1] || '';

        const containsForbiddenHtml =
          BLOCK_HTML_TAG_REGEX.test(rawInner) ||
          rawInner.includes('___SVG_MOLECULAR_STRUCTURE_') ||
          rawInner.includes('___CODE_BLOCK_PRESERVE_') ||
          rawInner.includes('___INLINE_CODE_PRESERVE_') ||
          rawInner.includes('___KATEX_RENDERED_');

        // Tránh nhận nhầm 2 giá tiền ($50 and $100) thành một công thức toán
        const looksLikeCurrencyRange =
          /^\d[\d.,]*\s+[A-Za-zÀ-ỹ]/.test(trimmedInner) &&
          (/\d/.test(nextAfterClose) || !/[\\^_=<>+*/{}]/.test(trimmedInner));

        if (trimmedInner && !containsForbiddenHtml && !looksLikeCurrencyRange) {
          const rendered = renderFormula(rawInner);
          if (rendered !== null) {
            result += rendered;
            i = foundClose + 1;
            continue;
          }
        }
      }
    }

    result += input[i];
    i++;
  }

  return result;
}

/**
 * Biên dịch toàn bộ công thức LaTeX ($$...$$, \[...\], $...$, \(...\)) trong chuỗi HTML
 * sang KaTeX chuẩn xác, bảo vệ nguyên vẹn thẻ <svg>, <pre> và <code>.
 */
export function renderLatexInHtml(html: string): string {
  if (!html) return '';

  // Bước 0: Gỡ code block bọc quanh công thức trước, sau đó chuẩn hóa code blocks thực sự
  let processed = cleanLatexCodeBlocks(html);
  processed = formatCodeBlocks(processed);
  processed = cleanLatexCodeBlocks(processed);

  // Bước 1: Bảo vệ tất cả các thẻ SVG vẽ cấu trúc phân tử khỏi KaTeX và Regex
  const svgBlocks: string[] = [];
  processed = processed.replace(/<svg[\s\S]*?<\/svg>/gi, (match) => {
    let svgContent = match;
    if (!svgContent.includes('xmlns=')) {
      svgContent = svgContent.replace(/<svg/i, '<svg xmlns="http://www.w3.org/2000/svg"');
    }
    const wrappedSvg = `<div class="chemical-structure-container my-3 text-center flex justify-center items-center overflow-x-auto" style="text-align: center; margin: 12px 0;">${svgContent}</div>`;
    svgBlocks.push(wrappedSvg);
    return `___SVG_MOLECULAR_STRUCTURE_${svgBlocks.length - 1}___`;
  });

  // Bước 2: Bảo vệ các khối code <pre>...</pre> và inline <code>...</code> khỏi KaTeX
  const codeBlocks: string[] = [];
  processed = processed.replace(/<pre[\s\S]*?<\/pre>/gi, (match) => {
    codeBlocks.push(match);
    return `___CODE_BLOCK_PRESERVE_${codeBlocks.length - 1}___`;
  });

  const inlineCodeBlocks: string[] = [];
  processed = processed.replace(/<code\b[^>]*>[\s\S]*?<\/code>/gi, (match) => {
    inlineCodeBlocks.push(match);
    return `___INLINE_CODE_PRESERVE_${inlineCodeBlocks.length - 1}___`;
  });

  // Bước 3: Chuyển đổi Markdown Table sang HTML Table
  processed = renderMarkdownTables(processed);

  // Kho lưu công thức KaTeX đã render để các bước sau không chạm lại
  const katexBlocks: string[] = [];
  const pushKatex = (renderedHtml: string): string => {
    const idx = katexBlocks.length;
    katexBlocks.push(renderedHtml);
    return `___KATEX_RENDERED_${idx}___`;
  };

  const renderDisplay = (match: string, formula: string): string => {
    try {
      const cleanFormula = sanitizeFormula(formula);
      if (!cleanFormula) return '';
      const rendered = katex.renderToString(cleanFormula, {
        displayMode: true,
        throwOnError: false,
        strict: false
      });
      return pushKatex(`<div class="katex-display-container my-2.5 text-center overflow-x-auto py-1">${rendered}</div>`);
    } catch (e) {
      console.warn('KaTeX display error:', e);
      return match;
    }
  };

  const renderInline = (formula: string): string | null => {
    try {
      const cleanFormula = sanitizeFormula(formula);
      if (!cleanFormula) return null;
      const rendered = katex.renderToString(cleanFormula, {
        displayMode: false,
        throwOnError: false,
        strict: false
      });
      return pushKatex(`<span class="katex-inline-container">${rendered}</span>`);
    } catch (e) {
      console.warn('KaTeX inline error:', e);
      return null;
    }
  };

  // Bước 4: Biên dịch các công thức dòng riêng $$...$$ và \[...\] trước (display mode)
  processed = processed.replace(/\$\$([\s\S]+?)\$\$/g, renderDisplay);
  processed = processed.replace(/\\\[([\s\S]+?)\\\]/g, renderDisplay);

  // Bước 5: Biên dịch công thức cùng dòng \(...\)
  processed = processed.replace(/\\\(([\s\S]+?)\\\)/g, (match, formula) => {
    if (
      BLOCK_HTML_TAG_REGEX.test(formula) ||
      formula.includes('___SVG_MOLECULAR_STRUCTURE_') ||
      formula.includes('___CODE_BLOCK_PRESERVE_') ||
      formula.includes('___INLINE_CODE_PRESERVE_')
    ) {
      return match;
    }
    return renderInline(formula) ?? match;
  });

  // Bước 6: Biên dịch công thức cùng dòng $...$ bằng bộ quét tuyến tính an toàn
  processed = replaceInlineDollarMath(processed, renderInline);

  // Chuyển \$ (escaped dollar ngoài code) về ký tự $ hiển thị bình thường
  processed = processed.replace(/\\\$/g, '$');

  // Bước 7: Phục hồi lại các khối KaTeX, inline code, code block và SVG
  processed = processed.replace(/___KATEX_RENDERED_(\d+)___/g, (_, indexStr) => {
    return katexBlocks[parseInt(indexStr, 10)] || '';
  });

  processed = processed.replace(/___INLINE_CODE_PRESERVE_(\d+)___/g, (_, indexStr) => {
    return inlineCodeBlocks[parseInt(indexStr, 10)] || '';
  });

  processed = processed.replace(/___CODE_BLOCK_PRESERVE_(\d+)___/g, (_, indexStr) => {
    return codeBlocks[parseInt(indexStr, 10)] || '';
  });

  processed = processed.replace(/___SVG_MOLECULAR_STRUCTURE_(\d+)___/g, (_, indexStr) => {
    return svgBlocks[parseInt(indexStr, 10)] || '';
  });

  return processed;
}

/**
 * Hàm quét DOM và render bổ sung bằng KaTeX auto-render (nếu có các phần tử dynamic)
 */
export function renderMathInContainer(container: HTMLElement | null): void {
  if (!container) return;
  try {
    // @ts-ignore
    if (typeof window !== 'undefined' && window.renderMathInElement) {
      // @ts-ignore
      window.renderMathInElement(container, {
        delimiters: [
          { left: '$$', right: '$$', display: true },
          { left: '$', right: '$', display: false }
        ],
        throwOnError: false,
        strict: false,
        ignoredTags: ['script', 'noscript', 'style', 'textarea']
      });
    }
  } catch (err) {
    console.warn('Auto-render container warning:', err);
  }
}

/**
 * Trích xuất cặp ngoặc nhọn cân bằng {...} bắt đầu từ vị trí startIdx.
 */
function readBraceGroup(str: string, startIdx: number): { content: string; endIdx: number } | null {
  if (str[startIdx] !== '{') return null;
  let depth = 0;
  for (let i = startIdx; i < str.length; i++) {
    if (str[i] === '\\' && i + 1 < str.length) {
      i++;
      continue;
    }
    if (str[i] === '{') depth++;
    else if (str[i] === '}') {
      depth--;
      if (depth === 0) {
        return { content: str.slice(startIdx + 1, i), endIdx: i + 1 };
      }
    }
  }
  return null;
}

/**
 * Chuyển đổi một biểu thức LaTeX sang HTML chuẩn tương thích Microsoft Word (.docx):
 * - Dùng thẻ <sup>, <sub>, ký hiệu toán Unicode (×, ÷, ≤, ≥, ≠, ±, ≈, −, →, √, ⌊, ⌋...)
 * - Phân số hiển thị đẹp bằng dấu gạch ngang trong chế độ display hoặc (tử)/(mẫu) trong chế độ inline
 * - Không bao giờ làm rò rỉ chuỗi LaTeX gốc (<annotation>) hay làm dính chữ số khi mở bằng Word
 */
function convertLatexExprToWordHtml(expr: string, displayMode = false, escapeRaw = true): string {
  let s = expr.trim();
  if (escapeRaw) {
    s = s
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }

  // Xử lý \begin{cases}...\end{cases}
  s = s.replace(/\\begin\{cases\}([\s\S]*?)\\end\{cases\}/g, (_, body: string) => {
    const rows = body
      .split(/\\\\/)
      .map((r: string) => r.replace(/&amp;/g, ', ').trim())
      .filter(Boolean)
      .map((r: string) => convertLatexExprToWordHtml(r, false, false));
    return `{ ${rows.join(' ; ')} }`;
  });

  // Xử lý \xrightarrow{...}
  s = s.replace(/\\xrightarrow\s*\{([^}]*)\}/g, (_, label: string) => {
    const inner = convertLatexExprToWordHtml(label, false, false);
    return ` →<sup>${inner}</sup> `;
  });

  // Xử lý \text{...}, \mathrm{...}, \mathbf{...}, \overline{...}
  const replaceOneArgCmd = (input: string, cmd: string, wrap: (inner: string) => string): string => {
    const token = `\\${cmd}`;
    let out = '';
    let i = 0;
    while (i < input.length) {
      if (input.startsWith(token, i)) {
        const nextChar = input[i + token.length];
        if (!nextChar || !/[a-zA-Z]/.test(nextChar)) {
          let j = i + token.length;
          while (j < input.length && input[j] === ' ') j++;
          const grp = readBraceGroup(input, j);
          if (grp) {
            out += wrap(grp.content);
            i = grp.endIdx;
            continue;
          }
        }
      }
      out += input[i];
      i++;
    }
    return out;
  };

  s = replaceOneArgCmd(s, 'text', (inner) => `<span style="font-style: normal;">${inner}</span>`);
  s = replaceOneArgCmd(s, 'mathrm', (inner) => `<span style="font-style: normal;">${inner}</span>`);
  s = replaceOneArgCmd(s, 'mathbf', (inner) => `<b>${inner}</b>`);
  s = replaceOneArgCmd(s, 'overline', (inner) => `<span style="text-decoration: overline;">${convertLatexExprToWordHtml(inner, false, false)}</span>`);
  s = replaceOneArgCmd(s, 'vec', (inner) => `${inner}&#8407;`);

  // Xử lý \sqrt[n]{x} và \sqrt{x}
  s = s.replace(/\\sqrt\s*\[([^\]]+)\]\s*\{/g, (_, n: string) => `<sup>${n}</sup>\\sqrt{`);
  s = replaceOneArgCmd(s, 'sqrt', (inner) => {
    const rendered = convertLatexExprToWordHtml(inner, false, false);
    const plain = rendered.replace(/<[^>]+>/g, '');
    return plain.length <= 2 ? `√${rendered}` : `√(${rendered})`;
  });

  // Xử lý \frac{a}{b}, \dfrac{a}{b}, \tfrac{a}{b} (hỗ trợ lồng nhau)
  const replaceFrac = (input: string): string => {
    let out = '';
    let i = 0;
    while (i < input.length) {
      const m = input.slice(i).match(/^\\(?:d|t)?frac\b/);
      if (m) {
        let j = i + m[0].length;
        while (j < input.length && input[j] === ' ') j++;
        const numGrp = readBraceGroup(input, j);
        if (numGrp) {
          let k = numGrp.endIdx;
          while (k < input.length && input[k] === ' ') k++;
          const denGrp = readBraceGroup(input, k);
          if (denGrp) {
            const numHtml = convertLatexExprToWordHtml(numGrp.content, false, false);
            const denHtml = convertLatexExprToWordHtml(denGrp.content, false, false);
            if (displayMode) {
              out += `<span style="display: inline-block; vertical-align: middle; text-align: center; margin: 0 3pt;"><span style="display: block; border-bottom: 1pt solid #000000; padding: 0 4pt 1pt 4pt;">${numHtml}</span><span style="display: block; padding: 1pt 4pt 0 4pt;">${denHtml}</span></span>`;
            } else {
              const numNeedsParen = /[+\-×÷]|<span/.test(numHtml) && numHtml.replace(/<[^>]+>/g, '').trim().length > 3;
              const denNeedsParen = /[+\-×÷]|<span/.test(denHtml) && denHtml.replace(/<[^>]+>/g, '').trim().length > 3;
              const n = numNeedsParen ? `(${numHtml})` : numHtml;
              const d = denNeedsParen ? `(${denHtml})` : denHtml;
              out += `${n} / ${d}`;
            }
            i = denGrp.endIdx;
            continue;
          }
        }
      }
      out += input[i];
      i++;
    }
    return out;
  };
  s = replaceFrac(s);

  // Xử lý ^ và _ (hỗ trợ ngoặc nhọn cân bằng ^{...}, _{...} và 1 ký tự ^2, _2)
  let withScripts = '';
  for (let i = 0; i < s.length; i++) {
    if (s[i] === '^' || s[i] === '_') {
      const tag = s[i] === '^' ? 'sup' : 'sub';
      const next = s[i + 1];
      if (next === '{') {
        const grp = readBraceGroup(s, i + 1);
        if (grp) {
          withScripts += `<${tag}>${convertLatexExprToWordHtml(grp.content, false, false)}</${tag}>`;
          i = grp.endIdx - 1;
          continue;
        }
      } else if (next === '\\') {
        const cmdMatch = s.slice(i + 1).match(/^\\[a-zA-Z]+/);
        if (cmdMatch) {
          withScripts += `<${tag}>${convertLatexExprToWordHtml(cmdMatch[0], false, false)}</${tag}>`;
          i += cmdMatch[0].length;
          continue;
        }
      } else if (next && !/\s/.test(next)) {
        withScripts += `<${tag}>${next}</${tag}>`;
        i++;
        continue;
      }
    }
    withScripts += s[i];
  }
  s = withScripts;

  // Thay thế các lệnh ký hiệu toán học chuẩn sang ký tự Unicode sắc nét
  const symbolMap: [RegExp, string][] = [
    [/\\left\s*/g, ''],
    [/\\right\s*/g, ''],
    [/\\(?:Big|big|Bigg|bigg|displaystyle)\b\s*/g, ''],
    [/\\times\b/g, '×'],
    [/\\cdot\b/g, '·'],
    [/\\div\b/g, '÷'],
    [/\\pm\b/g, '±'],
    [/\\mp\b/g, '∓'],
    [/\\leq?\b/g, '≤'],
    [/\\geq?\b/g, '≥'],
    [/\\neq?\b/g, '≠'],
    [/\\approx\b/g, '≈'],
    [/\\equiv\b/g, '≡'],
    [/\\sim\b/g, '∼'],
    [/\\rightarrow\b|\\to\b/g, '→'],
    [/\\leftarrow\b/g, '←'],
    [/\\leftrightarrow\b/g, '↔'],
    [/\\Rightarrow\b/g, '⇒'],
    [/\\Leftarrow\b/g, '⇐'],
    [/\\Leftrightarrow\b/g, '⇔'],
    [/\\rightleftharpoons\b/g, '⇌'],
    [/\\uparrow\b/g, '↑'],
    [/\\downarrow\b/g, '↓'],
    [/\\infty\b/g, '∞'],
    [/\\circ\b/g, '°'],
    [/\\alpha\b/g, 'α'],
    [/\\beta\b/g, 'β'],
    [/\\gamma\b/g, 'γ'],
    [/\\delta\b/g, 'δ'],
    [/\\Delta\b/g, 'Δ'],
    [/\\theta\b/g, 'θ'],
    [/\\Theta\b/g, 'Θ'],
    [/\\lambda\b/g, 'λ'],
    [/\\mu\b/g, 'μ'],
    [/\\pi\b/g, 'π'],
    [/\\sigma\b/g, 'σ'],
    [/\\Sigma\b|\\sum\b/g, 'Σ'],
    [/\\prod\b/g, 'Π'],
    [/\\int\b/g, '∫'],
    [/\\omega\b/g, 'ω'],
    [/\\Omega\b/g, 'Ω'],
    [/\\varphi\b|\\phi\b/g, 'φ'],
    [/\\varepsilon\b|\\epsilon\b/g, 'ε'],
    [/\\neg\b/g, '¬'],
    [/\\land\b/g, '∧'],
    [/\\lor\b/g, '∨'],
    [/\\oplus\b/g, '⊕'],
    [/\\lfloor\b/g, '⌊'],
    [/\\rfloor\b/g, '⌋'],
    [/\\lceil\b/g, '⌈'],
    [/\\rceil\b/g, '⌉'],
    [/\\bmod\b|\\mod\b/g, ' mod '],
    [/\\in\b/g, '∈'],
    [/\\notin\b/g, '∉'],
    [/\\subset\b/g, '⊂'],
    [/\\cup\b/g, '∪'],
    [/\\cap\b/g, '∩'],
    [/\\forall\b/g, '∀'],
    [/\\exists\b/g, '∃'],
    [/\\ldots\b|\\dots\b/g, '…'],
    [/\\cdots\b/g, '⋯'],
    [/\\(log|ln|sin|cos|tan|lim|max|min)\b/g, '$1'],
    [/\\quad\b|\\qquad\b/g, '  '],
    [/\\[,;:! ]/g, ' '],
    [/\\\{/g, '___LITERAL_LBRACE___'],
    [/\\\}/g, '___LITERAL_RBRACE___'],
    [/\\([%&#_])/g, '$1'],
  ];

  for (const [regex, replacement] of symbolMap) {
    s = s.replace(regex, replacement);
  }

  // Xóa ngoặc nhọn nhóm của LaTeX, sau đó khôi phục ngoặc nhọn tập hợp \{ \}
  s = s.replace(/[{}]/g, '');
  s = s.replace(/___LITERAL_LBRACE___/g, '{').replace(/___LITERAL_RBRACE___/g, '}');
  s = s.replace(/\s{2,}/g, ' ').trim();

  return s;
}

/**
 * Biên dịch LaTeX trong HTML sang định dạng toán học chuẩn cho Microsoft Word (.docx).
 */
function renderLatexForWord(html: string): string {
  if (!html) return '';

  let processed = cleanLatexCodeBlocks(html);
  processed = formatCodeBlocks(processed);
  processed = cleanLatexCodeBlocks(processed);

  const svgBlocks: string[] = [];
  processed = processed.replace(/<svg[\s\S]*?<\/svg>/gi, (match) => {
    svgBlocks.push(match);
    return `___SVG_MOLECULAR_STRUCTURE_${svgBlocks.length - 1}___`;
  });

  const codeBlocks: string[] = [];
  processed = processed.replace(/<pre[\s\S]*?<\/pre>/gi, (match) => {
    codeBlocks.push(match);
    return `___CODE_BLOCK_PRESERVE_${codeBlocks.length - 1}___`;
  });

  const inlineCodeBlocks: string[] = [];
  processed = processed.replace(/<code\b[^>]*>[\s\S]*?<\/code>/gi, (match) => {
    inlineCodeBlocks.push(match);
    return `___INLINE_CODE_PRESERVE_${inlineCodeBlocks.length - 1}___`;
  });

  processed = renderMarkdownTables(processed);

  const wordMathBlocks: string[] = [];
  const pushWordMath = (htmlMath: string): string => {
    const idx = wordMathBlocks.length;
    wordMathBlocks.push(htmlMath);
    return `___KATEX_RENDERED_${idx}___`;
  };

  const renderWordDisplay = (_match: string, formula: string): string => {
    const clean = sanitizeFormula(formula);
    if (!clean) return '';
    const converted = convertLatexExprToWordHtml(clean, true);
    return pushWordMath(`<div class="word-display-math">${converted}</div>`);
  };

  const renderWordInline = (formula: string): string | null => {
    const clean = sanitizeFormula(formula);
    if (!clean) return null;
    const converted = convertLatexExprToWordHtml(clean, false);
    return pushWordMath(`<span style="font-family: 'Times New Roman', Times, serif; font-size: 13pt;">${converted}</span>`);
  };

  processed = processed.replace(/\$\$([\s\S]+?)\$\$/g, renderWordDisplay);
  processed = processed.replace(/\\\[([\s\S]+?)\\\]/g, renderWordDisplay);
  processed = processed.replace(/\\\(([\s\S]+?)\\\)/g, (match, formula) => {
    if (BLOCK_HTML_TAG_REGEX.test(formula)) return match;
    return renderWordInline(formula) ?? match;
  });
  processed = replaceInlineDollarMath(processed, renderWordInline);
  processed = processed.replace(/\\\$/g, '$');

  processed = processed.replace(/___KATEX_RENDERED_(\d+)___/g, (_, idx) => wordMathBlocks[parseInt(idx, 10)] || '');
  processed = processed.replace(/___INLINE_CODE_PRESERVE_(\d+)___/g, (_, idx) => inlineCodeBlocks[parseInt(idx, 10)] || '');
  processed = processed.replace(/___CODE_BLOCK_PRESERVE_(\d+)___/g, (_, idx) => codeBlocks[parseInt(idx, 10)] || '');
  processed = processed.replace(/___SVG_MOLECULAR_STRUCTURE_(\d+)___/g, (_, idx) => svgBlocks[parseInt(idx, 10)] || '');

  return processed;
}

/**
 * Chuẩn hóa toàn bộ nội dung HTML của đề thi sang định dạng chuẩn Microsoft Word (.docx):
 * - Font chữ: Times New Roman, cỡ chữ 13pt trên toàn bộ đoạn văn, câu dẫn, phương án A, B, C, D và các ý a), b), c), d).
 * - Căn lề: Căn đều 2 bên (text-align: justify; align="justify") cho tất cả tiêu đề Phần (PHẦN I, PHẦN II...),
 *   câu hỏi và các phương án lựa chọn (tách các thẻ <br> thành từng đoạn <p> độc lập để Word căn đều 2 bên chuẩn xác,
 *   không bị giãn khoảng trắng ở dòng cuối).
 * - Chuyển công thức LaTeX sang HTML toán học chuẩn Word (có <sup>, <sub>, ký hiệu toán Unicode sắc nét, không bị trùng chữ hay lộ mã TeX).
 * - Giữ nguyên định dạng thụt lề cho các khối mã nguồn <pre><code>, bảng dữ liệu <table> và hình vẽ <svg>.
 */
export function formatTestHtmlForWord(rawHtml: string): string {
  if (!rawHtml) return '';

  // Bước 1: Biên dịch LaTeX (tương thích Word), Markdown Table và Code Blocks
  let processed = renderLatexForWord(rawHtml);

  const specialBlocks: string[] = [];
  const pushSpecialBlock = (htmlBlock: string): string => {
    const idx = specialBlocks.length;
    specialBlocks.push(htmlBlock);
    return `\n___PARA_BREAK______WORD_SPECIAL_BLOCK_${idx}______PARA_BREAK___\n`;
  };

  // Bước 3: Bảo vệ và định dạng khối code <pre><code>...</code></pre> cho Word
  processed = processed.replace(/<pre[^>]*>([\s\S]*?)<\/pre>/gi, (_, inner) => {
    const cleanInner = inner.replace(/^<code[^>]*>/i, '').replace(/<\/code>$/i, '');
    const formattedLines = cleanInner
      .split(/\r?\n/)
      .map((line: string) => line.replace(/^[ \t]+/, (spaces: string) => '&nbsp;'.repeat(spaces.length)))
      .join('<br/>');
    return pushSpecialBlock(
      `<p class="MsoNormal" align="left" style="font-family: 'Consolas', 'Courier New', monospace; mso-ascii-font-family: 'Consolas'; mso-hansi-font-family: 'Consolas'; font-size: 11.0pt; text-align: left; background-color: #f8fafc; border: 1.0pt solid #cbd5e1; padding: 6.0pt 10.0pt; margin-top: 4.0pt; margin-bottom: 6.0pt; line-height: 115%;"><span style="font-family: 'Consolas', 'Courier New', monospace; font-size: 11.0pt;">${formattedLines}</span></p>`
    );
  });

  // Bước 4: Bảo vệ bảng <table>...</table> và hình vẽ <svg>...</svg>
  processed = processed.replace(/<table[\s\S]*?<\/table>/gi, (match) => {
    let tableHtml = match;
    // Nếu là bảng so sánh code Python | C++ (hoặc có class code-comparison-table)
    if (/code-comparison-table/i.test(tableHtml) || (/\bPython\b/i.test(tableHtml) && /\bC\+\+/i.test(tableHtml))) {
      tableHtml = tableHtml
        .replace(/<th\b([^>]*)>([\s\S]*?)<\/th>/gi, (_, attrs, inner) => {
          return `<th align="center" valign="middle"${attrs} style="width: 50%; border: 1.0pt solid #000000; padding: 4.0pt 8.0pt; text-align: center; font-family: 'Times New Roman', Times, serif; font-size: 13.0pt; font-weight: bold; background-color: #ffffff;"><p class="MsoNormal" align="center" style="font-family: 'Times New Roman', Times, serif; font-size: 13.0pt; font-weight: bold; text-align: center; margin: 0pt;"><b>${inner.trim()}</b></p></th>`;
        })
        .replace(/<td\b([^>]*)>([\s\S]*?)<\/td>/gi, (_, attrs, inner) => {
          // Nếu là hàng tiêu đề dùng <td><b>Python</b></td> thay vì <th>
          const stripped = inner.replace(/<[^>]+>/g, '').trim();
          if (stripped === 'Python' || stripped === 'C++') {
            return `<td align="center" valign="middle"${attrs} style="width: 50%; border: 1.0pt solid #000000; padding: 4.0pt 8.0pt; text-align: center; font-family: 'Times New Roman', Times, serif; font-size: 13.0pt; font-weight: bold; background-color: #ffffff;"><p class="MsoNormal" align="center" style="font-family: 'Times New Roman', Times, serif; font-size: 13.0pt; font-weight: bold; text-align: center; margin: 0pt;"><b>${stripped}</b></p></td>`;
          }
          return `<td align="left" valign="top"${attrs} style="width: 50%; border: 1.0pt solid #000000; padding: 6.0pt 10.0pt; text-align: left; vertical-align: top; font-family: 'Times New Roman', Times, serif; font-size: 13.0pt; line-height: 120%;"><p class="MsoNormal" align="left" style="font-family: 'Times New Roman', Times, serif; font-size: 13.0pt; text-align: left; margin: 0pt; line-height: 120%;">${inner.trim()}</p></td>`;
        });
    }
    return pushSpecialBlock(tableHtml);
  });
  processed = processed.replace(/<div class="word-display-math">([\s\S]*?)<\/div>/gi, (_, inner) => {
    return pushSpecialBlock(
      `<p class="MsoNormal" align="center" style="font-family: 'Times New Roman', Times, serif; mso-ascii-font-family: 'Times New Roman'; mso-hansi-font-family: 'Times New Roman'; mso-bidi-font-family: 'Times New Roman'; font-size: 13.0pt; text-align: center; margin-top: 4.0pt; margin-bottom: 6.0pt; line-height: 125%;">${inner.trim()}</p>`
    );
  });
  processed = processed.replace(/<div class="chemical-structure-container[\s\S]*?<\/div>/gi, (match) => pushSpecialBlock(match));
  processed = processed.replace(/<svg[\s\S]*?<\/svg>/gi, (match) => pushSpecialBlock(match));

  // Bước 5: Chuyển thẻ <h3> (Tiêu đề chính đề kiểm tra) sang đoạn <p> căn giữa, Times New Roman 13pt đậm
  processed = processed.replace(/<h3[^>]*>([\s\S]*?)<\/h3>/gi, (_, inner) => {
    return pushSpecialBlock(
      `<p class="MsoNormal" align="center" style="font-family: 'Times New Roman', Times, serif; mso-ascii-font-family: 'Times New Roman'; mso-hansi-font-family: 'Times New Roman'; mso-bidi-font-family: 'Times New Roman'; font-size: 13.0pt; font-weight: bold; text-align: center; margin-top: 0pt; margin-bottom: 4.0pt; line-height: 125%;"><b style="font-family: 'Times New Roman', Times, serif; font-size: 13.0pt;">${inner.trim()}</b></p>`
    );
  });

  // Bước 6: Chuyển dòng chú thích căn giữa (<p style="text-align: center...">) sang đoạn <p> căn giữa, Times New Roman 13pt nghiêng
  processed = processed.replace(/<p[^>]*text-align:\s*center[^>]*>([\s\S]*?)<\/p>/gi, (_, inner) => {
    return pushSpecialBlock(
      `<p class="MsoNormal" align="center" style="font-family: 'Times New Roman', Times, serif; mso-ascii-font-family: 'Times New Roman'; mso-hansi-font-family: 'Times New Roman'; mso-bidi-font-family: 'Times New Roman'; font-size: 13.0pt; font-style: italic; text-align: center; margin-top: 0pt; margin-bottom: 10.0pt; line-height: 125%;"><i style="font-family: 'Times New Roman', Times, serif; font-size: 13.0pt;">${inner.trim()}</i></p>`
    );
  });

  // Bước 7: Chuyển thẻ <h4> (PHẦN I, PHẦN II, PHẦN III...) sang đoạn <p> Times New Roman 13pt, in đậm, căn đều 2 bên (justify)
  processed = processed.replace(/<h4[^>]*>([\s\S]*?)<\/h4>/gi, (_, inner) => {
    return pushSpecialBlock(
      `<p class="MsoNormal" align="justify" style="font-family: 'Times New Roman', Times, serif; mso-ascii-font-family: 'Times New Roman'; mso-hansi-font-family: 'Times New Roman'; mso-bidi-font-family: 'Times New Roman'; font-size: 13.0pt; font-weight: bold; text-align: justify; text-justify: inter-ideograph; margin-top: 6.0pt; margin-bottom: 6.0pt; line-height: 125%;"><b style="font-family: 'Times New Roman', Times, serif; font-size: 13.0pt;">${inner.trim()}</b></p>`
    );
  });

  // Bước 8: Tách toàn bộ các thẻ <div>, <p> và <br> thành các đoạn văn <p> riêng biệt
  processed = processed.replace(/(?:<\/?(?:div|p)[^>]*>|<br\s*\/?>)/gi, '\n___PARA_BREAK___\n');

  const segments = processed.split('___PARA_BREAK___');
  const outputParagraphs: string[] = [];

  for (const rawSeg of segments) {
    const seg = rawSeg.replace(/^(?:&nbsp;|\s)+/, '').trim();
    if (!seg) continue;

    const specialMatch = seg.match(/^___WORD_SPECIAL_BLOCK_(\d+)___$/);
    if (specialMatch) {
      const idx = parseInt(specialMatch[1], 10);
      if (specialBlocks[idx]) {
        outputParagraphs.push(specialBlocks[idx]);
      }
      continue;
    }

    // Đảm bảo các thẻ inline <b>, <u>, <i> bên trong cũng mang font Times New Roman 13pt
    const styledSeg = seg
      .replace(/<b>/gi, '<b style="font-family: \'Times New Roman\', Times, serif; font-size: 13.0pt;">')
      .replace(/<u>/gi, '<u style="font-family: \'Times New Roman\', Times, serif; font-size: 13.0pt;">')
      .replace(/<i>/gi, '<i style="font-family: \'Times New Roman\', Times, serif; font-size: 13.0pt;">');

    outputParagraphs.push(
      `<p class="MsoNormal" align="justify" style="font-family: 'Times New Roman', Times, serif; mso-ascii-font-family: 'Times New Roman'; mso-hansi-font-family: 'Times New Roman'; mso-bidi-font-family: 'Times New Roman'; font-size: 13.0pt; text-align: justify; text-justify: inter-ideograph; margin-top: 0pt; margin-bottom: 6.0pt; line-height: 125%;"><span style="font-family: 'Times New Roman', Times, serif; mso-ascii-font-family: 'Times New Roman'; mso-hansi-font-family: 'Times New Roman'; mso-bidi-font-family: 'Times New Roman'; font-size: 13.0pt;">${styledSeg}</span></p>`
    );
  }

  let finalHtml = outputParagraphs.join('\n');

  // Phục hồi nếu còn bất kỳ token đặc biệt nào nằm inline
  finalHtml = finalHtml.replace(/___WORD_SPECIAL_BLOCK_(\d+)___/g, (_, indexStr) => {
    const idx = parseInt(indexStr, 10);
    return specialBlocks[idx] || '';
  });

  return finalHtml;
}

