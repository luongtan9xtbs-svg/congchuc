import * as XLSX from 'xlsx';
import mammoth from 'mammoth';
import type { Difficulty, ParsedQuestionDraft } from '../types';

function makeDraftId(): string {
  return `draft_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

function normalizeSpaces(raw: string): string {
  return raw
    .replace(/\u00a0/g, ' ')
    .replace(/[\r\t ]+/g, ' ')
    .trim();
}

function parseCorrectLetter(raw: unknown): number | null {
  const s = normalizeSpaces(String(raw ?? '')).toUpperCase();
  if (!s) return null;
  const cleaned = s.replace(/^(?:ĐÁP\s*ÁN|ANSWER)\s*[:.\-]?\s*/i, '').trim();
  const exact = cleaned.match(/^([ABCD])(?:[.)\s]|$)/);
  if (exact) {
    return exact[1].charCodeAt(0) - 65;
  }
  if (/^[ABCD]$/.test(cleaned)) {
    return cleaned.charCodeAt(0) - 65;
  }
  return null;
}

function parseCorrectIndex(raw: unknown): number {
  const letter = parseCorrectLetter(raw);
  if (letter !== null) return letter;
  const s = normalizeSpaces(String(raw ?? '')).toUpperCase();
  if (s === '0' || s === '1') return 0;
  if (s === '2') return 1;
  if (s === '3') return 2;
  if (s === '4') return 3;
  return 0;
}

function parseDifficulty(raw: unknown): Difficulty {
  const s = String(raw ?? '').trim().toLowerCase();
  if (s.includes('easy') || s.includes('dễ') || s.includes('cơ bản')) return 'easy';
  if (s.includes('hard') || s.includes('khó') || s.includes('nâng cao')) return 'hard';
  return 'medium';
}

export interface WordParseResult {
  questions: ParsedQuestionDraft[];
  suggestedTitle: string;
  answerKeyCount: number;
  matchedAnswerCount: number;
  unmatchedQuestionNumbers: number[];
}

export function downloadExcelTemplate(): void {
  const sampleRows = [
    {
      'Câu hỏi': 'Theo Luật Cán bộ, Công chức hiện hành, nguyên tắc nào sau đây thuộc nguyên tắc thi hành công vụ?',
      'A': 'Tuân thủ Hiến pháp và pháp luật',
      'B': 'Ưu tiên lợi ích cá nhân khi xử lý công việc',
      'C': 'Không cần công khai hoạt động công vụ',
      'D': 'Quyết định tùy nghi không cần căn cứ',
      'Đáp án đúng': 'A',
      'Gợi ý': 'Nhớ lại Điều 3 Luật Cán bộ, Công chức về các nguyên tắc cơ bản trong thi hành công vụ.',
      'Giải thích': 'Khoản 1 Điều 3 Luật Cán bộ, Công chức quy định nguyên tắc đầu tiên là tuân thủ Hiến pháp và pháp luật.',
      'Giải thích A': 'Đúng — Tuân thủ Hiến pháp và pháp luật là nguyên tắc hàng đầu của thi hành công vụ.',
      'Giải thích B': 'Sai — Cán bộ, công chức phải bảo vệ lợi ích của Nhà nước, quyền lợi hợp pháp của tổ chức, công dân.',
      'Giải thích C': 'Sai — Hoạt động công vụ phải bảo đảm tính công khai, minh bạch, đúng thẩm quyền.',
      'Giải thích D': 'Sai — Mọi quyết định hành chính phải có căn cứ pháp lý và trình tự thủ tục.',
      'Chủ đề': 'Kiến thức chung',
      'Độ khó': 'Cơ bản',
    },
    {
      'Câu hỏi': 'Thời gian tập sự đối với viên chức có yêu cầu trình độ đào tạo đại học trở lên là bao nhiêu tháng?',
      'A': '06 tháng',
      'B': '09 tháng',
      'C': '12 tháng',
      'D': '18 tháng',
      'Đáp án đúng': 'C',
      'Gợi ý': 'Xem quy định về chế độ tập sự tại Nghị định 115/2020/NĐ-CP.',
      'Giải thích': 'Đối với chức danh nghề nghiệp yêu cầu tiêu chuẩn trình độ đào tạo đại học trở lên (trừ bác sĩ), thời gian tập sự là 12 tháng.',
      'Giải thích A': 'Sai — 06 tháng áp dụng cho trình độ trung cấp.',
      'Giải thích B': 'Sai — 09 tháng áp dụng cho trình độ cao đẳng hoặc bác sĩ.',
      'Giải thích C': 'Đúng — 12 tháng áp dụng cho trình độ đại học trở lên (trừ chức danh bác sĩ).',
      'Giải thích D': 'Sai — Pháp luật không quy định thời gian tập sự 18 tháng.',
      'Chủ đề': 'Luật Viên chức',
      'Độ khó': 'Trung bình',
    },
  ];

  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.json_to_sheet(sampleRows);
  ws['!cols'] = [
    { wch: 48 }, { wch: 28 }, { wch: 28 }, { wch: 28 }, { wch: 28 },
    { wch: 12 }, { wch: 32 }, { wch: 40 },
    { wch: 28 }, { wch: 28 }, { wch: 28 }, { wch: 28 },
    { wch: 20 }, { wch: 14 },
  ];
  XLSX.utils.book_append_sheet(wb, ws, 'CauHoiMau');
  XLSX.writeFile(wb, 'mau_nhap_cau_hoi_congchuc.xlsx');
}

export async function parseExcelFile(
  file: File,
  defaultCategory: string
): Promise<ParsedQuestionDraft[]> {
  const buffer = await file.arrayBuffer();
  const wb = XLSX.read(buffer, { type: 'array' });
  const sheetName = wb.SheetNames[0];
  const sheet = wb.Sheets[sheetName];
  const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, { defval: '' });

  const pick = (row: Record<string, unknown>, keys: string[]): string => {
    for (const k of keys) {
      if (row[k] !== undefined && String(row[k]).trim() !== '') {
        return String(row[k]).trim();
      }
    }
    const lowerMap = new Map(Object.keys(row).map((rk) => [rk.trim().toLowerCase(), rk]));
    for (const k of keys) {
      const match = lowerMap.get(k.toLowerCase());
      if (match && String(row[match]).trim() !== '') {
        return String(row[match]).trim();
      }
    }
    return '';
  };

  const results: ParsedQuestionDraft[] = [];
  for (const row of rows) {
    const stem = pick(row, ['Câu hỏi', 'Question', 'stem', 'Nội dung', 'Noi dung']);
    if (!stem) continue;
    const optA = pick(row, ['A', 'Đáp án A', 'Option A', 'optionA']) || 'Phương án A';
    const optB = pick(row, ['B', 'Đáp án B', 'Option B', 'optionB']) || 'Phương án B';
    const optC = pick(row, ['C', 'Đáp án C', 'Option C', 'optionC']) || 'Phương án C';
    const optD = pick(row, ['D', 'Đáp án D', 'Option D', 'optionD']) || 'Phương án D';
    const correctRaw = pick(row, ['Đáp án đúng', 'Đáp án', 'Correct', 'Answer', 'correctIndex']);
    const correctIndex = parseCorrectIndex(correctRaw);
    const letter = String.fromCharCode(65 + correctIndex);
    const hint = pick(row, ['Gợi ý', 'Hint', 'hint']) || 'Hãy đọc kỹ từ khóa pháp lý và loại trừ phương án chưa chính xác.';
    const explanation = pick(row, ['Giải thích', 'Explanation', 'explanation']) || `Đáp án đúng là ${letter}.`;
    const expA = pick(row, ['Giải thích A', 'Explanation A', 'expA']) || (correctIndex === 0 ? `Đúng — ${explanation}` : 'Phương án A chưa chính xác.');
    const expB = pick(row, ['Giải thích B', 'Explanation B', 'expB']) || (correctIndex === 1 ? `Đúng — ${explanation}` : 'Phương án B chưa chính xác.');
    const expC = pick(row, ['Giải thích C', 'Explanation C', 'expC']) || (correctIndex === 2 ? `Đúng — ${explanation}` : 'Phương án C chưa chính xác.');
    const expD = pick(row, ['Giải thích D', 'Explanation D', 'expD']) || (correctIndex === 3 ? `Đúng — ${explanation}` : 'Phương án D chưa chính xác.');
    const category = pick(row, ['Chủ đề', 'Môn', 'Category', 'category']) || defaultCategory;
    const difficulty = parseDifficulty(pick(row, ['Độ khó', 'Difficulty', 'difficulty']));

    results.push({
      id: makeDraftId(),
      stem: stem.slice(0, 2000),
      options: [optA.slice(0, 500), optB.slice(0, 500), optC.slice(0, 500), optD.slice(0, 500)],
      correctIndex,
      hint: hint.slice(0, 1000),
      explanation: explanation.slice(0, 2000),
      optionExplanations: [expA.slice(0, 600), expB.slice(0, 600), expC.slice(0, 600), expD.slice(0, 600)],
      category: category.slice(0, 80),
      difficulty,
    });
  }

  return results;
}

export async function extractWordText(file: File): Promise<string> {
  const buffer = await file.arrayBuffer();
  const result = await mammoth.extractRawText({ arrayBuffer: buffer });
  return result.value || '';
}

function parseQuestionNumberToken(raw: string): number | null {
  const s = normalizeSpaces(raw).replace(/^(?:CÂU|QUESTION|STT)\s*/i, '').replace(/[:.)\-]+$/, '');
  if (!/^\d{1,4}$/.test(s)) return null;
  const n = Number(s);
  return n >= 1 && n <= 2000 ? n : null;
}

function isAnswerKeyHeading(text: string): boolean {
  const t = normalizeSpaces(text).toUpperCase();
  if (!t || t.length > 48) return false;
  return /^(?:PHẦN\s+)?(?:BẢNG\s+)?ĐÁP\s*ÁN(?:\s*ĐỀ\s*THI|\s*TRẮC\s*NGHIỆM|\s*CHI\s*TIẾT)?\s*[:\-]?$/i.test(t)
    || /^(?:ANSWER\s*KEY|ANSWERS)\s*[:\-]?$/i.test(t);
}

function isExamBannerHeading(text: string): boolean {
  const t = normalizeSpaces(text).toUpperCase();
  return /^(?:ĐỀ\s*THI|ĐỀ\s*KIỂM\s*TRA|ĐỀ\s*TRẮC\s*NGHIỆM|BÀI\s*THI|MÃ\s*ĐỀ\s*\S*)\s*[:\-]?$/i.test(t);
}

function getTableMatrix(table: HTMLTableElement): string[][] {
  const rows = Array.from(table.querySelectorAll('tr'));
  return rows.map((tr) =>
    Array.from(tr.querySelectorAll('th, td')).map((cell) => getElementCleanText(cell))
  );
}

function getElementCleanText(el: Element): string {
  const clone = el.cloneNode(true) as Element;
  clone.querySelectorAll('br').forEach((br) => br.replaceWith('\n'));
  const raw = clone.textContent || '';
  return raw
    .replace(/\u00a0/g, ' ')
    .split('\n')
    .map((line) => line.replace(/[\t ]+/g, ' ').trim())
    .filter(Boolean)
    .join(' ')
    .trim();
}

function getElementLines(el: Element): string[] {
  const clone = el.cloneNode(true) as Element;
  clone.querySelectorAll('br').forEach((br) => br.replaceWith('\n'));
  const raw = clone.textContent || '';
  return raw
    .replace(/\u00a0/g, ' ')
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);
}

function looksLikeAnswerKeyTable(matrix: string[][]): boolean {
  if (matrix.length === 0) return false;
  const firstRow = matrix[0].map((c) => normalizeSpaces(c).toLowerCase());
  if (
    firstRow.length >= 2 &&
    firstRow.some((c) => /^(?:câu|cau|stt|question|câu hỏi)$/.test(c)) &&
    firstRow.some((c) => /^(?:đáp\s*án|dap\s*an|answer|đ\/a|key)$/.test(c))
  ) {
    return true;
  }
  // Transposed header (row 0 = Câu | 1 | 2 ..., row 1 = Đáp án | D | B ...)
  if (
    matrix.length >= 2 &&
    /^(?:câu|stt|question)$/.test(firstRow[0] || '') &&
    /^(?:đáp\s*án|dap\s*an|answer|đ\/a)$/.test(normalizeSpaces(matrix[1][0] || '').toLowerCase())
  ) {
    return true;
  }
  // Data-only pairs table: (number, A|B|C|D) repeated across columns
  let validPairs = 0;
  let totalPairs = 0;
  for (const row of matrix) {
    if (row.length < 2 || row.length % 2 !== 0) return false;
    for (let c = 0; c < row.length; c += 2) {
      const k = normalizeSpaces(row[c]);
      const v = normalizeSpaces(row[c + 1]);
      if (!k && !v) continue;
      totalPairs++;
      if (parseQuestionNumberToken(k) !== null && parseCorrectLetter(v) !== null && v.length <= 3) {
        validPairs++;
      }
    }
  }
  return totalPairs >= 2 && validPairs === totalPairs;
}

function extractAnswersFromMatrix(matrix: string[][], answerMap: Map<number, number>): void {
  if (matrix.length === 0) return;

  // Check transposed layout: rows come in pairs (Câu / Đáp án)
  const firstCol0 = normalizeSpaces(matrix[0]?.[0] || '').toLowerCase();
  const secondCol0 = normalizeSpaces(matrix[1]?.[0] || '').toLowerCase();
  if (
    matrix.length >= 2 &&
    /^(?:câu|stt|question)$/.test(firstCol0) &&
    /^(?:đáp\s*án|dap\s*an|answer|đ\/a)$/.test(secondCol0) &&
    matrix[0].length >= 3
  ) {
    for (let r = 0; r + 1 < matrix.length; r += 2) {
      const numRow = matrix[r];
      const ansRow = matrix[r + 1];
      for (let c = 1; c < Math.min(numRow.length, ansRow.length); c++) {
        const qNum = parseQuestionNumberToken(numRow[c]);
        const ans = parseCorrectLetter(ansRow[c]);
        if (qNum !== null && ans !== null) {
          answerMap.set(qNum, ans);
        }
      }
    }
    return;
  }

  // Standard vertical / multi-pair layout: [Câu | Đáp án] repeated
  for (const row of matrix) {
    for (let c = 0; c + 1 < row.length; c += 2) {
      const left = normalizeSpaces(row[c]);
      const right = normalizeSpaces(row[c + 1]);
      const qNum = parseQuestionNumberToken(left);
      const ans = parseCorrectLetter(right);
      if (qNum !== null && ans !== null) {
        answerMap.set(qNum, ans);
      }
    }
  }
}

function extractAnswersFromLines(lines: string[], answerMap: Map<number, number>): void {
  // Handle single-line tabular paste or compact lists like "1. D  2. B  3. C" or "1D 2B 3C"
  const joined = lines.join('\n');
  const pairRegex = /(?:^|[\s,;|\t])(?:Câu\s*|Question\s*)?(\d{1,4})\s*(?:[:.)\-]|\s+|\t)\s*([ABCD])(?=$|[\s,;|\t.])/gi;
  let match: RegExpExecArray | null;
  while ((match = pairRegex.exec(joined)) !== null) {
    const qNum = Number(match[1]);
    const letter = match[2].toUpperCase();
    if (qNum >= 1 && qNum <= 2000 && !answerMap.has(qNum)) {
      answerMap.set(qNum, letter.charCodeAt(0) - 65);
    }
  }

  // Also handle alternating lines exported by extractRawText: "1" followed by "D"
  const trimmed = lines.map((l) => normalizeSpaces(l)).filter(Boolean);
  for (let i = 0; i + 1 < trimmed.length; i++) {
    const qNum = parseQuestionNumberToken(trimmed[i]);
    const ans = parseCorrectLetter(trimmed[i + 1]);
    if (
      qNum !== null &&
      ans !== null &&
      trimmed[i + 1].length <= 3 &&
      !answerMap.has(qNum)
    ) {
      answerMap.set(qNum, ans);
      i++;
    }
  }
}

/**
 * Splits lines that contain multiple options side by side (e.g., tab or multi-space
 * separated 2x2 grid: "A. 1,0 cm     B. 1,5 cm" or "A. ... B. ... C. ... D. ...").
 */
function expandInlineOptionLines(lines: string[]): string[] {
  const result: string[] = [];
  for (const rawLine of lines) {
    const line = rawLine.replace(/\u00a0/g, ' ').trim();
    if (!line) continue;

    // Split on tabs or 2+ spaces right before A./B./C./D.
    if (/(?:\t| {2,})[ABCD]\s*[.)]\s+/.test(line)) {
      const parts = line
        .split(/(?:\t+| {2,})(?=[ABCD]\s*[.)]\s+)/)
        .map((p) => normalizeSpaces(p))
        .filter(Boolean);
      if (parts.length > 1) {
        result.push(...parts);
        continue;
      }
    }

    // Handle single-space inline options like "A. 1,0 cm B. 1,5 cm" or "C. 2,0 cm D. 2,5 cm"
    const startsWithOpt = /^([ABCD])\s*[.)]\s+/.exec(line);
    if (startsWithOpt) {
      const startLetter = startsWithOpt[1].toUpperCase();
      const expectedNext =
        startLetter === 'A' ? 'B' : startLetter === 'B' ? 'C' : startLetter === 'C' ? 'D' : '';
      if (expectedNext) {
        const inlineRegex = new RegExp(`\\s+(?=${expectedNext}\\s*[.)]\\s+)`);
        if (inlineRegex.test(line)) {
          const parts = line
            .split(/\s+(?=[BCD]\s*[.)]\s+)/)
            .map((p) => normalizeSpaces(p))
            .filter(Boolean);
          result.push(...parts);
          continue;
        }
      }
    }

    result.push(normalizeSpaces(line));
  }
  return result;
}

function parseQuestionsAndAnswerKey(
  questionLinesRaw: string[],
  preTitleCandidates: string[],
  answerMap: Map<number, number>,
  defaultCategory: string
): WordParseResult {
  const questionLines = expandInlineOptionLines(questionLinesRaw);

  interface RawParsedQ {
    number: number;
    stemLines: string[];
    options: [string, string, string, string];
    inlineCorrectIndex: number | null;
    hint: string;
    explanation: string;
    seenOption: boolean;
    currentOptIndex: number;
    currentField: 'stem' | 'opt' | 'hint' | 'explanation' | 'meta';
  }

  const rawQuestions: RawParsedQ[] = [];
  let current: RawParsedQ | null = null;
  const leadingTitleLines: string[] = [...preTitleCandidates];

  const questionStartRe = /^(?:Câu|Question)\s*(\d{1,4})\s*[:.)\-]\s*(.*)$/i;
  const optionStartRe = /^([ABCD])\s*[.)]\s*(.*)$/;
  const inlineAnsRe = /^(?:Đáp\s*án(?:\s*đúng)?|Answer)\s*[:.]\s*([ABCD])/i;
  const hintStartRe = /^(?:Gợi\s*ý|Hint)\s*[:.]\s*(.*)$/i;
  const expStartRe = /^(?:Giải\s*thích|Explanation)\s*[:.]\s*(.*)$/i;

  for (const line of questionLines) {
    if (!line) continue;

    // Skip banner heading if encountered before first question
    if (!current && isExamBannerHeading(line)) {
      continue;
    }

    const qMatch = line.match(questionStartRe);
    if (qMatch) {
      if (current) rawQuestions.push(current);
      const qNum = Number(qMatch[1]);
      const rest = qMatch[2].trim();
      current = {
        number: qNum,
        stemLines: rest ? [rest] : [],
        options: ['', '', '', ''],
        inlineCorrectIndex: null,
        hint: '',
        explanation: '',
        seenOption: false,
        currentOptIndex: -1,
        currentField: 'stem',
      };
      continue;
    }

    if (!current) {
      if (line.length <= 240 && !isAnswerKeyHeading(line)) {
        leadingTitleLines.push(line);
      }
      continue;
    }

    const ansMatch = line.match(inlineAnsRe);
    if (ansMatch) {
      current.inlineCorrectIndex = parseCorrectIndex(ansMatch[1]);
      current.currentField = 'meta';
      continue;
    }

    const hintMatch = line.match(hintStartRe);
    if (hintMatch) {
      current.hint = hintMatch[1].trim();
      current.currentField = 'hint';
      continue;
    }

    const expMatch = line.match(expStartRe);
    if (expMatch) {
      current.explanation = expMatch[1].trim();
      current.currentField = 'explanation';
      continue;
    }

    const optMatch = line.match(optionStartRe);
    if (optMatch) {
      const optIdx = optMatch[1].charCodeAt(0) - 65;
      // Only treat as option start if it starts sequential options (A first, or already in options)
      if (optIdx === 0 || current.seenOption) {
        current.seenOption = true;
        current.currentOptIndex = optIdx;
        current.currentField = 'opt';
        const val = optMatch[2].trim();
        current.options[optIdx] = current.options[optIdx]
          ? `${current.options[optIdx]} ${val}`
          : val;
        continue;
      }
    }

    // Continuation lines
    if (current.currentField === 'stem') {
      current.stemLines.push(line);
    } else if (current.currentField === 'opt' && current.currentOptIndex >= 0) {
      current.options[current.currentOptIndex] = current.options[current.currentOptIndex]
        ? `${current.options[current.currentOptIndex]} ${line}`
        : line;
    } else if (current.currentField === 'hint') {
      current.hint = current.hint ? `${current.hint} ${line}` : line;
    } else if (current.currentField === 'explanation') {
      current.explanation = current.explanation ? `${current.explanation} ${line}` : line;
    }
  }

  if (current) rawQuestions.push(current);

  const uniqueTitleLines = Array.from(
    new Set(leadingTitleLines.map((l) => normalizeSpaces(l)).filter((l) => l && !isExamBannerHeading(l)))
  );
  const suggestedTitle = uniqueTitleLines.slice(0, 2).join(' ').slice(0, 180);

  let matchedAnswerCount = 0;
  const unmatchedQuestionNumbers: number[] = [];
  const questions: ParsedQuestionDraft[] = [];

  for (const rq of rawQuestions) {
    const stem = rq.stemLines.join(' ').trim();
    if (!stem) continue;
    const nonEmptyOpts = rq.options.filter((o) => o.trim().length > 0).length;
    if (nonEmptyOpts < 2) continue;

    let correctIndex = 0;
    if (answerMap.has(rq.number)) {
      correctIndex = answerMap.get(rq.number)!;
      matchedAnswerCount++;
    } else if (rq.inlineCorrectIndex !== null) {
      correctIndex = rq.inlineCorrectIndex;
      matchedAnswerCount++;
    } else if (answerMap.size > 0) {
      unmatchedQuestionNumbers.push(rq.number);
    }

    const letter = String.fromCharCode(65 + correctIndex);
    const hint = rq.hint.trim() || 'Hãy đọc kỹ từ khóa, mốc thời gian và nội dung trọng tâm của câu hỏi.';
    const explanation = rq.explanation.trim() || `Đáp án đúng là ${letter}.`;

    questions.push({
      id: makeDraftId(),
      stem: stem.slice(0, 2000),
      options: [
        rq.options[0].trim().slice(0, 500) || 'Phương án A',
        rq.options[1].trim().slice(0, 500) || 'Phương án B',
        rq.options[2].trim().slice(0, 500) || 'Phương án C',
        rq.options[3].trim().slice(0, 500) || 'Phương án D',
      ],
      correctIndex,
      hint: hint.slice(0, 1000),
      explanation: explanation.slice(0, 2000),
      optionExplanations: [
        correctIndex === 0 ? `Đúng — ${explanation}` : 'Phương án A chưa phù hợp với nội dung câu hỏi.',
        correctIndex === 1 ? `Đúng — ${explanation}` : 'Phương án B chưa phù hợp với nội dung câu hỏi.',
        correctIndex === 2 ? `Đúng — ${explanation}` : 'Phương án C chưa phù hợp với nội dung câu hỏi.',
        correctIndex === 3 ? `Đúng — ${explanation}` : 'Phương án D chưa phù hợp với nội dung câu hỏi.',
      ],
      category: defaultCategory,
      difficulty: 'medium',
    });
  }

  return {
    questions,
    suggestedTitle,
    answerKeyCount: answerMap.size,
    matchedAnswerCount,
    unmatchedQuestionNumbers,
  };
}

/**
 * HTML-aware Word (.docx) parser designed specifically for Vietnamese civil service exams:
 * - "ĐỀ THI" + title
 * - "Câu 1. ..." with A/B/C/D in 2x2 borderless tables, tab-separated lines, or separate paragraphs
 * - "ĐÁP ÁN" section with a table ("Câu | Đáp án" or paired columns) or list
 */
export async function parseWordDocxFile(
  file: File,
  defaultCategory: string
): Promise<WordParseResult> {
  const buffer = await file.arrayBuffer();
  const htmlResult = await mammoth.convertToHtml({ arrayBuffer: buffer });
  const html = htmlResult.value || '';

  const parser = new DOMParser();
  const doc = parser.parseFromString(html, 'text/html');

  const questionLines: string[] = [];
  const answerLines: string[] = [];
  const preTitleCandidates: string[] = [];
  const answerMap = new Map<number, number>();
  let inAnswerSection = false;

  const nodes = Array.from(doc.body.children);
  for (const node of nodes) {
    const tag = node.tagName.toUpperCase();

    if (tag === 'TABLE') {
      const matrix = getTableMatrix(node as HTMLTableElement);
      if (inAnswerSection || looksLikeAnswerKeyTable(matrix)) {
        extractAnswersFromMatrix(matrix, answerMap);
        inAnswerSection = true;
      } else {
        // Non-answer-key table (commonly 2x2 grid for A/B/C/D options)
        for (const row of matrix) {
          for (const cellText of row) {
            if (cellText) {
              questionLines.push(cellText);
            }
          }
        }
      }
      continue;
    }

    const lines = getElementLines(node);
    for (const line of lines) {
      if (!line) continue;
      if (isAnswerKeyHeading(line)) {
        inAnswerSection = true;
        continue;
      }
      if (inAnswerSection) {
        answerLines.push(line);
      } else {
        questionLines.push(line);
      }
    }
  }

  if (answerLines.length > 0) {
    extractAnswersFromLines(answerLines, answerMap);
  }

  return parseQuestionsAndAnswerKey(questionLines, preTitleCandidates, answerMap, defaultCategory);
}

export function parseTextExamStructured(
  rawText: string,
  defaultCategory: string
): WordParseResult {
  const lines = rawText
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .split('\n');

  const questionLines: string[] = [];
  const answerLines: string[] = [];
  const answerMap = new Map<number, number>();
  let inAnswerSection = false;

  for (const rawLine of lines) {
    const trimmed = rawLine.trim();
    if (!trimmed) continue;
    if (isAnswerKeyHeading(trimmed)) {
      inAnswerSection = true;
      continue;
    }
    if (inAnswerSection) {
      answerLines.push(trimmed);
    } else {
      questionLines.push(rawLine);
    }
  }

  if (answerLines.length > 0) {
    extractAnswersFromLines(answerLines, answerMap);
  }

  return parseQuestionsAndAnswerKey(questionLines, [], answerMap, defaultCategory);
}

export function fastParseTextQuestions(
  rawText: string,
  defaultCategory: string
): ParsedQuestionDraft[] {
  return parseTextExamStructured(rawText, defaultCategory).questions;
}

export async function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Không thể đọc tệp đã chọn.'));
    reader.readAsDataURL(file);
  });
}

export async function enrichQuestionsWithServerAI(
  questions: ParsedQuestionDraft[],
  defaultCategory: string,
  language: 'vi' | 'en'
): Promise<ParsedQuestionDraft[]> {
  if (questions.length === 0) return questions;

  const BATCH_SIZE = 15;
  const enriched = questions.map((q) => ({ ...q }));

  for (let start = 0; start < questions.length; start += BATCH_SIZE) {
    const slice = questions.slice(start, start + BATCH_SIZE);
    const response = await fetch('/api/parse-questions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        mode: 'enrich',
        questions: slice.map((q) => ({
          stem: q.stem,
          options: q.options,
          correctIndex: q.correctIndex,
        })),
        defaultCategory,
        language,
      }),
    });

    const data = await response.json();
    if (!response.ok) {
      throw new Error(data?.error || 'Lỗi bổ sung gợi ý và giải thích từ máy chủ.');
    }

    const list = Array.isArray(data?.enrichments) ? data.enrichments : [];
    for (const item of list) {
      const localIdx = typeof item?.index === 'number' ? item.index : -1;
      const targetIdx = start + localIdx;
      if (targetIdx < 0 || targetIdx >= enriched.length) continue;

      const current = enriched[targetIdx];
      enriched[targetIdx] = {
        ...current,
        hint: String(item.hint || current.hint).slice(0, 1000),
        explanation: String(item.explanation || current.explanation).slice(0, 2000),
        optionExplanations: [
          String(item.optionExplanations?.[0] || current.optionExplanations[0]).slice(0, 600),
          String(item.optionExplanations?.[1] || current.optionExplanations[1]).slice(0, 600),
          String(item.optionExplanations?.[2] || current.optionExplanations[2]).slice(0, 600),
          String(item.optionExplanations?.[3] || current.optionExplanations[3]).slice(0, 600),
        ],
        category: String(item.category || current.category || defaultCategory).slice(0, 80),
        difficulty: parseDifficulty(item.difficulty || current.difficulty),
      };
    }
  }

  return enriched;
}

export async function parseWithServerAI(payload: {
  text?: string;
  fileBase64?: string;
  mimeType?: string;
  defaultCategory: string;
  language: 'vi' | 'en';
}): Promise<ParsedQuestionDraft[]> {
  const response = await fetch('/api/parse-questions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data?.error || 'Lỗi trích xuất câu hỏi từ máy chủ.');
  }
  const list = Array.isArray(data.questions) ? data.questions : [];
  return list.map((q: any) => ({
    id: makeDraftId(),
    stem: String(q.stem || ''),
    options: [
      String(q.options?.[0] || 'Phương án A'),
      String(q.options?.[1] || 'Phương án B'),
      String(q.options?.[2] || 'Phương án C'),
      String(q.options?.[3] || 'Phương án D'),
    ] as [string, string, string, string],
    correctIndex: Math.max(0, Math.min(3, Number(q.correctIndex) || 0)),
    hint: String(q.hint || ''),
    explanation: String(q.explanation || ''),
    optionExplanations: [
      String(q.optionExplanations?.[0] || ''),
      String(q.optionExplanations?.[1] || ''),
      String(q.optionExplanations?.[2] || ''),
      String(q.optionExplanations?.[3] || ''),
    ] as [string, string, string, string],
    category: String(q.category || payload.defaultCategory),
    difficulty: parseDifficulty(q.difficulty),
  }));
}
