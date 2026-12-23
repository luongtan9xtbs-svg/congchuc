import React, { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  FileText,
  Loader2,
  Sparkles,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import type { Exam, Language, ParsedQuestionDraft } from '../types';
import { SUBJECT_CATEGORIES } from '../types';
import {
  downloadExcelTemplate,
  enrichQuestionsWithServerAI,
  extractWordText,
  fileToBase64,
  parseExcelFile,
  parseTextExamStructured,
  parseWithServerAI,
  parseWordDocxFile,
  type WordParseResult,
} from '../lib/importers';

interface BulkImportModalProps {
  exams: Exam[];
  defaultExamId: string;
  lang: Language;
  onClose: () => void;
  onSaveBatch: (examId: string, drafts: ParsedQuestionDraft[]) => Promise<void>;
}

const LETTERS = ['A', 'B', 'C', 'D'] as const;

export const BulkImportModal: React.FC<BulkImportModalProps> = ({
  exams,
  defaultExamId,
  lang,
  onClose,
  onSaveBatch,
}) => {
  const [targetExamId, setTargetExamId] = useState(defaultExamId || exams[0]?.id || '');
  const [defaultCategory, setDefaultCategory] = useState(
    exams.find((e) => e.id === defaultExamId)?.category || SUBJECT_CATEGORIES[0]
  );
  const [sourceTab, setSourceTab] = useState<'file' | 'text'>('file');
  const [rawText, setRawText] = useState('');
  const [useAiForWordText, setUseAiForWordText] = useState(false);
  const [loading, setLoading] = useState(false);
  const [loadingStatus, setLoadingStatus] = useState('');
  const [enriching, setEnriching] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [drafts, setDrafts] = useState<ParsedQuestionDraft[]>([]);
  const [sourceLabel, setSourceLabel] = useState('');
  const [parseMeta, setParseMeta] = useState<Omit<WordParseResult, 'questions'> | null>(null);

  const handleEnrichDrafts = async (baseQuestions?: ParsedQuestionDraft[]) => {
    const target = baseQuestions || drafts;
    if (target.length === 0) return;
    setEnriching(true);
    setError(null);
    setNotice(null);
    try {
      const enriched = await enrichQuestionsWithServerAI(target, defaultCategory, lang);
      setDrafts(enriched);
      setNotice(
        lang === 'vi'
          ? `Đã bổ sung gợi ý và giải thích chi tiết A/B/C/D cho ${enriched.length} câu hỏi (giữ nguyên đáp án gốc).`
          : `Added hints and A/B/C/D explanations for ${enriched.length} questions (original answer key preserved).`
      );
    } catch (err: any) {
      setNotice(
        lang === 'vi'
          ? `Đã giữ nguyên câu hỏi & đáp án đã tách. Chưa tạo được giải thích AI: ${err?.message || 'Lỗi máy chủ.'}`
          : `Kept extracted questions & answers. Could not generate AI explanations: ${err?.message || 'Server error.'}`
      );
    } finally {
      setEnriching(false);
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    setNotice(null);
    setParseMeta(null);
    setLoading(true);
    setSourceLabel(file.name);
    setLoadingStatus(
      lang === 'vi' ? `Đang phân tích ${file.name}...` : `Parsing ${file.name}...`
    );

    try {
      const ext = file.name.split('.').pop()?.toLowerCase() || '';
      if (['xlsx', 'xls', 'csv'].includes(ext)) {
        const list = await parseExcelFile(file, defaultCategory);
        if (list.length === 0) {
          throw new Error(
            lang === 'vi'
              ? 'Không tìm thấy dòng câu hỏi hợp lệ trong file Excel. Hãy tải file mẫu để kiểm tra tên cột.'
              : 'No valid question rows found in the spreadsheet. Download the template to verify column headers.'
          );
        }
        setDrafts(list);
      } else if (ext === 'docx') {
        const parsed = await parseWordDocxFile(file, defaultCategory);

        if (parsed.questions.length > 0) {
          setParseMeta({
            suggestedTitle: parsed.suggestedTitle,
            answerKeyCount: parsed.answerKeyCount,
            matchedAnswerCount: parsed.matchedAnswerCount,
            unmatchedQuestionNumbers: parsed.unmatchedQuestionNumbers,
          });
          setDrafts(parsed.questions);

          if (useAiForWordText) {
            setLoadingStatus(
              lang === 'vi'
                ? `Đã tách ${parsed.questions.length} câu, đang tạo gợi ý & giải thích chi tiết...`
                : `Extracted ${parsed.questions.length} questions, generating hints & explanations...`
            );
            try {
              const enriched = await enrichQuestionsWithServerAI(
                parsed.questions,
                defaultCategory,
                lang
              );
              setDrafts(enriched);
              setNotice(
                lang === 'vi'
                  ? `Đã bổ sung gợi ý và giải thích chi tiết cho ${enriched.length} câu hỏi (giữ nguyên đáp án từ bảng ĐÁP ÁN).`
                  : `Added hints and detailed explanations for ${enriched.length} questions (answer key preserved).`
              );
            } catch (aiErr: any) {
              setNotice(
                lang === 'vi'
                  ? `Đã tách thành công ${parsed.questions.length} câu hỏi & khớp đáp án. Chưa tạo được giải thích AI: ${aiErr?.message || 'Lỗi máy chủ.'}`
                  : `Extracted ${parsed.questions.length} questions & answers. AI explanations skipped: ${aiErr?.message || 'Server error.'}`
              );
            }
          }
        } else {
          // Fallback for non-standard Word layouts
          setLoadingStatus(
            lang === 'vi'
              ? 'Cấu trúc file Word đặc biệt, đang trích xuất thông minh...'
              : 'Non-standard Word layout, running smart extraction...'
          );
          const extractedText = await extractWordText(file);
          if (!extractedText.trim()) {
            throw new Error(
              lang === 'vi'
                ? 'Không đọc được nội dung văn bản trong tệp Word.'
                : 'Could not extract text from Word file.'
            );
          }
          const list = await parseWithServerAI({
            text: extractedText,
            defaultCategory,
            language: lang,
          });
          if (list.length === 0) {
            throw new Error(
              lang === 'vi'
                ? 'Không trích xuất được câu hỏi từ file Word. Hãy kiểm tra định dạng Câu 1. / A. B. C. D. / bảng ĐÁP ÁN.'
                : 'No questions extracted from the Word file.'
            );
          }
          setDrafts(list);
        }
      } else if (ext === 'pdf') {
        const base64 = await fileToBase64(file);
        const list = await parseWithServerAI({
          fileBase64: base64,
          mimeType: 'application/pdf',
          defaultCategory,
          language: lang,
        });
        setDrafts(list);
      } else {
        throw new Error(
          lang === 'vi'
            ? 'Chỉ hỗ trợ tệp .xlsx, .xls, .csv, .docx hoặc .pdf.'
            : 'Only .xlsx, .xls, .csv, .docx, or .pdf files are supported.'
        );
      }
    } catch (err: any) {
      setError(err?.message || 'Lỗi xử lý tệp.');
    } finally {
      setLoading(false);
      setLoadingStatus('');
      e.target.value = '';
    }
  };

  const handleParseText = async () => {
    if (!rawText.trim()) return;
    setError(null);
    setNotice(null);
    setParseMeta(null);
    setLoading(true);
    setSourceLabel(lang === 'vi' ? 'Văn bản dán trực tiếp' : 'Pasted text');
    try {
      const parsed = parseTextExamStructured(rawText, defaultCategory);
      if (parsed.questions.length > 0) {
        setParseMeta({
          suggestedTitle: parsed.suggestedTitle,
          answerKeyCount: parsed.answerKeyCount,
          matchedAnswerCount: parsed.matchedAnswerCount,
          unmatchedQuestionNumbers: parsed.unmatchedQuestionNumbers,
        });
        setDrafts(parsed.questions);
        if (useAiForWordText) {
          setLoadingStatus(
            lang === 'vi'
              ? `Đã tách ${parsed.questions.length} câu, đang tạo gợi ý & giải thích...`
              : `Extracted ${parsed.questions.length} questions, generating explanations...`
          );
          try {
            const enriched = await enrichQuestionsWithServerAI(
              parsed.questions,
              defaultCategory,
              lang
            );
            setDrafts(enriched);
          } catch (aiErr: any) {
            setNotice(
              lang === 'vi'
                ? `Đã tách câu hỏi & đáp án. Chưa tạo được giải thích AI: ${aiErr?.message || 'Lỗi máy chủ.'}`
                : `Extracted questions & answers. AI explanations skipped: ${aiErr?.message || 'Server error.'}`
            );
          }
        }
      } else {
        const list = await parseWithServerAI({
          text: rawText,
          defaultCategory,
          language: lang,
        });
        if (list.length === 0) {
          throw new Error(
            lang === 'vi'
              ? 'Không trích xuất được câu hỏi. Hãy kiểm tra định dạng Câu 1. / A. / B. / C. / D. và phần ĐÁP ÁN.'
              : 'No questions detected. Check Câu 1. / A. / B. / C. / D. and ĐÁP ÁN formatting.'
          );
        }
        setDrafts(list);
      }
    } catch (err: any) {
      setError(err?.message || 'Không thể phân tích văn bản.');
    } finally {
      setLoading(false);
      setLoadingStatus('');
    }
  };

  const updateDraft = (id: string, patch: Partial<ParsedQuestionDraft>) => {
    setDrafts((prev) => prev.map((d) => (d.id === id ? { ...d, ...patch } : d)));
  };

  const removeDraft = (id: string) => {
    setDrafts((prev) => prev.filter((d) => d.id !== id));
  };

  const handleSave = async () => {
    if (!targetExamId) {
      setError(lang === 'vi' ? 'Vui lòng chọn đề thi đích.' : 'Please select a target exam.');
      return;
    }
    if (drafts.length === 0) return;
    setSaving(true);
    setError(null);
    try {
      await onSaveBatch(targetExamId, drafts);
      onClose();
    } catch (err: any) {
      setError(err?.message || 'Không thể lưu câu hỏi.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4 overflow-y-auto">
      <div className="max-w-5xl w-full bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-lg font-bold text-[#0F172A] dark:text-white">
              {lang === 'vi' ? 'Nhập câu hỏi hàng loạt (Excel · Word · PDF)' : 'Bulk Question Importer (Excel · Word · PDF)'}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {lang === 'vi'
                ? 'Hỗ trợ file Word có Câu 1., đáp án lưới 2x2 A/B/C/D và bảng ĐÁP ÁN cuối trang.'
                : 'Supports Word exams with Câu 1., 2x2 A/B/C/D options, and end-of-doc answer key tables.'}
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-slate-500 hover:text-slate-900 dark:hover:text-white rounded-lg cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto space-y-5 flex-1">
          {/* Target Exam & Category */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="space-y-1.5 text-xs font-medium text-slate-600 dark:text-slate-300">
              <span>{lang === 'vi' ? 'Đề thi đích' : 'Target Exam'}</span>
              <select
                value={targetExamId}
                onChange={(e) => setTargetExamId(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white dark:bg-[#0B1120] border border-slate-300 dark:border-slate-700 rounded-lg text-[#0F172A] dark:text-white"
              >
                {exams.length === 0 && (
                  <option value="">{lang === 'vi' ? 'Chưa có đề thi' : 'No exams yet'}</option>
                )}
                {exams.map((ex) => (
                  <option key={ex.id} value={ex.id}>
                    {ex.title}
                  </option>
                ))}
              </select>
            </label>

            <label className="space-y-1.5 text-xs font-medium text-slate-600 dark:text-slate-300">
              <span>{lang === 'vi' ? 'Chuyên đề mặc định' : 'Default Category'}</span>
              <select
                value={defaultCategory}
                onChange={(e) => setDefaultCategory(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white dark:bg-[#0B1120] border border-slate-300 dark:border-slate-700 rounded-lg text-[#0F172A] dark:text-white"
              >
                {SUBJECT_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </label>
          </div>

          {/* Input Source Switch */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg text-xs">
              <button
                onClick={() => setSourceTab('file')}
                className={`px-3 py-1.5 rounded-md font-medium transition-colors cursor-pointer ${
                  sourceTab === 'file'
                    ? 'bg-white dark:bg-[#111827] text-[#0F172A] dark:text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                {lang === 'vi' ? 'Tải tệp Excel / Word / PDF' : 'Upload File'}
              </button>
              <button
                onClick={() => setSourceTab('text')}
                className={`px-3 py-1.5 rounded-md font-medium transition-colors cursor-pointer ${
                  sourceTab === 'text'
                    ? 'bg-white dark:bg-[#111827] text-[#0F172A] dark:text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                {lang === 'vi' ? 'Dán văn bản đề thi' : 'Paste Text'}
              </button>
            </div>

            <button
              onClick={downloadExcelTemplate}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#0F4C81] dark:text-[#38BDF8] border border-slate-300 dark:border-slate-700 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              {lang === 'vi' ? 'Tải file Excel mẫu' : 'Download Excel Template'}
            </button>
          </div>

          <label className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={useAiForWordText}
              onChange={(e) => setUseAiForWordText(e.target.checked)}
              className="rounded border-slate-300 accent-[#0F4C81]"
            />
            <Sparkles className="w-3.5 h-3.5 text-[#0F4C81] dark:text-[#38BDF8]" />
            <span>
              {lang === 'vi'
                ? 'Tự động tạo gợi ý & giải thích chi tiết A/B/C/D sau khi tách Word (luôn giữ nguyên đáp án từ bảng ĐÁP ÁN)'
                : 'Auto-generate hints & A/B/C/D explanations after parsing Word (always keeps answer key intact)'}
            </span>
          </label>

          {sourceTab === 'file' ? (
            <div className="space-y-3">
              <label className="block border-2 border-dashed border-slate-300 dark:border-slate-700 hover:border-[#0F4C81] dark:hover:border-[#38BDF8] rounded-xl p-7 text-center transition-colors cursor-pointer bg-slate-50/70 dark:bg-[#0B1120]/50">
                <input
                  type="file"
                  accept=".xlsx,.xls,.csv,.docx,.pdf"
                  onChange={handleFileChange}
                  className="hidden"
                  disabled={loading}
                />
                <div className="flex flex-col items-center gap-3">
                  {loading ? (
                    <Loader2 className="w-8 h-8 text-[#0F4C81] dark:text-[#38BDF8] animate-spin" />
                  ) : (
                    <Upload className="w-8 h-8 text-slate-400" />
                  )}
                  <div className="space-y-1">
                    <p className="text-sm font-semibold text-[#0F172A] dark:text-white">
                      {loading
                        ? loadingStatus ||
                          (lang === 'vi' ? `Đang phân tích ${sourceLabel}...` : `Parsing ${sourceLabel}...`)
                        : lang === 'vi'
                          ? 'Chọn tệp Excel (.xlsx/.csv), Word (.docx) hoặc PDF (.pdf)'
                          : 'Select Excel (.xlsx/.csv), Word (.docx), or PDF (.pdf)'}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 flex items-center justify-center gap-3">
                      <span className="inline-flex items-center gap-1">
                        <FileSpreadsheet className="w-3.5 h-3.5" /> Excel
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-1">
                        <FileText className="w-3.5 h-3.5" /> Word (.docx) / PDF
                      </span>
                    </p>
                  </div>
                </div>
              </label>

              {/* Supported Word structure summary */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 p-3.5 rounded-lg bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-300">
                <div>
                  <p className="font-semibold text-[#0F172A] dark:text-white mb-0.5">
                    {lang === 'vi' ? '1. Tiêu đề đề thi' : '1. Exam Header'}
                  </p>
                  <p className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                    ĐỀ THI → Tên bộ đề trắc nghiệm
                  </p>
                </div>
                <div>
                  <p className="font-semibold text-[#0F172A] dark:text-white mb-0.5">
                    {lang === 'vi' ? '2. Câu hỏi & Lưới 2×2' : '2. Questions & 2×2 Options'}
                  </p>
                  <p className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                    Câu 1. ... · A. ... B. ... / C. ... D. ...
                  </p>
                </div>
                <div>
                  <p className="font-semibold text-[#0F172A] dark:text-white mb-0.5">
                    {lang === 'vi' ? '3. Bảng ĐÁP ÁN cuối file' : '3. End Answer Table'}
                  </p>
                  <p className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                    ĐÁP ÁN → Bảng cột Câu | Đáp án (1 | D, 2 | B...)
                  </p>
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              <textarea
                value={rawText}
                onChange={(e) => setRawText(e.target.value)}
                rows={7}
                placeholder={
                  lang === 'vi'
                    ? 'ĐỀ THI\nCâu 1. Nội dung câu hỏi?\nA. Phương án A\tB. Phương án B\nC. Phương án C\tD. Phương án D\n\nĐÁP ÁN\nCâu\tĐáp án\n1\tD'
                    : 'Câu 1. Question text?\nA. Option A\tB. Option B\nC. Option C\tD. Option D\n\nĐÁP ÁN\n1\tD'
                }
                className="w-full p-3 text-sm bg-white dark:bg-[#0B1120] border border-slate-300 dark:border-slate-700 rounded-lg text-[#0F172A] dark:text-white font-mono"
              />
              <button
                onClick={handleParseText}
                disabled={loading || !rawText.trim()}
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-[#0F4C81] hover:bg-[#0C3D68] dark:bg-[#0284C7] rounded-lg disabled:opacity-50 cursor-pointer"
              >
                {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                {lang === 'vi' ? 'Trích xuất câu hỏi' : 'Extract Questions'}
              </button>
            </div>
          )}

          {error && (
            <div className="p-3 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-xs sm:text-sm text-red-700 dark:text-red-300">
              {error}
            </div>
          )}

          {notice && (
            <div className="p-3 rounded-lg bg-sky-50 dark:bg-sky-950/40 border border-sky-200 dark:border-sky-900 text-xs text-sky-800 dark:text-sky-200">
              {notice}
            </div>
          )}

          {/* Editable Preview List */}
          {drafts.length > 0 && (
            <div className="space-y-4 pt-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="space-y-0.5">
                  <p className="text-sm font-semibold text-emerald-700 dark:text-emerald-400 flex items-center gap-1.5 tabular-nums">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    {lang === 'vi'
                      ? `Đã trích xuất ${drafts.length} câu hỏi (${sourceLabel})`
                      : `Extracted ${drafts.length} questions (${sourceLabel})`}
                  </p>
                  {parseMeta?.suggestedTitle && (
                    <p className="text-xs text-slate-600 dark:text-slate-300">
                      <span className="font-semibold">
                        {lang === 'vi' ? 'Tên đề phát hiện:' : 'Detected title:'}
                      </span>{' '}
                      {parseMeta.suggestedTitle}
                    </p>
                  )}
                  {parseMeta && parseMeta.answerKeyCount > 0 && (
                    <p className="text-xs text-slate-600 dark:text-slate-300 tabular-nums">
                      {lang === 'vi'
                        ? `Đã khớp tự động ${parseMeta.matchedAnswerCount}/${drafts.length} đáp án từ bảng ĐÁP ÁN (${parseMeta.answerKeyCount} dòng đáp án).`
                        : `Auto-matched ${parseMeta.matchedAnswerCount}/${drafts.length} answers from the answer key (${parseMeta.answerKeyCount} rows).`}
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleEnrichDrafts()}
                    disabled={enriching}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#0F4C81] dark:text-[#38BDF8] border border-slate-300 dark:border-slate-700 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50 cursor-pointer whitespace-nowrap"
                  >
                    {enriching ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Sparkles className="w-3.5 h-3.5" />
                    )}
                    {lang === 'vi' ? 'Tạo gợi ý & giải thích (AI)' : 'Generate hints & explanations'}
                  </button>
                  <button
                    onClick={() => {
                      setDrafts([]);
                      setParseMeta(null);
                      setNotice(null);
                    }}
                    className="text-xs text-slate-500 hover:text-red-600 cursor-pointer px-2 py-1"
                  >
                    {lang === 'vi' ? 'Xóa danh sách' : 'Clear all'}
                  </button>
                </div>
              </div>

              {parseMeta && parseMeta.unmatchedQuestionNumbers.length > 0 && (
                <div className="flex items-start gap-2 p-3 rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900 text-xs text-amber-800 dark:text-amber-200">
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>
                    {lang === 'vi'
                      ? `Chưa tìm thấy đáp án trong bảng ĐÁP ÁN cho câu số: ${parseMeta.unmatchedQuestionNumbers.join(', ')}. Vui lòng chọn lại đáp án đúng bên dưới trước khi lưu.`
                      : `No answer key entry found for question number(s): ${parseMeta.unmatchedQuestionNumbers.join(', ')}. Please verify below before saving.`}
                  </span>
                </div>
              )}

              <div className="space-y-3">
                {drafts.map((q, idx) => (
                  <div
                    key={q.id}
                    className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-[#0B1120]/50 space-y-3"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <span className="font-mono text-xs font-semibold text-[#0F4C81] dark:text-[#38BDF8] tabular-nums pt-1.5 whitespace-nowrap">
                        {lang === 'vi' ? `Câu ${idx + 1}` : `#${idx + 1}`}
                      </span>
                      <input
                        value={q.stem}
                        onChange={(e) => updateDraft(q.id, { stem: e.target.value })}
                        className="flex-1 px-2.5 py-1.5 text-sm font-medium bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-700 rounded-md"
                      />
                      <button
                        onClick={() => removeDraft(q.id)}
                        className="p-1.5 text-slate-400 hover:text-red-600 cursor-pointer"
                        title={lang === 'vi' ? 'Xóa câu' : 'Remove question'}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {LETTERS.map((letter, oIdx) => (
                        <div key={letter} className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => updateDraft(q.id, { correctIndex: oIdx })}
                            className={`w-7 h-7 rounded font-mono text-xs font-bold shrink-0 cursor-pointer ${
                              q.correctIndex === oIdx
                                ? 'bg-emerald-600 text-white'
                                : 'bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                            }`}
                            title={lang === 'vi' ? 'Chọn làm đáp án đúng' : 'Mark as correct'}
                          >
                            {letter}
                          </button>
                          <input
                            value={q.options[oIdx]}
                            onChange={(e) => {
                              const next = [...q.options] as [string, string, string, string];
                              next[oIdx] = e.target.value;
                              updateDraft(q.id, { options: next });
                            }}
                            className="flex-1 px-2.5 py-1 text-xs bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-700 rounded-md"
                          />
                        </div>
                      ))}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                      <input
                        value={q.hint}
                        onChange={(e) => updateDraft(q.id, { hint: e.target.value })}
                        placeholder={lang === 'vi' ? 'Gợi ý trả lời...' : 'Answer hint...'}
                        className="px-2.5 py-1.5 bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-700 rounded-md"
                      />
                      <input
                        value={q.explanation}
                        onChange={(e) => updateDraft(q.id, { explanation: e.target.value })}
                        placeholder={lang === 'vi' ? 'Giải thích tổng quát...' : 'Overall explanation...'}
                        className="px-2.5 py-1.5 bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-700 rounded-md"
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-end gap-3 bg-slate-50/70 dark:bg-[#0B1120]/40">
          <button
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium border border-slate-300 dark:border-slate-700 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            {lang === 'vi' ? 'Đóng' : 'Cancel'}
          </button>
          <button
            onClick={handleSave}
            disabled={saving || loading || enriching || drafts.length === 0 || !targetExamId}
            className="inline-flex items-center gap-2 px-5 py-2 text-sm font-semibold text-white bg-[#0F4C81] hover:bg-[#0C3D68] dark:bg-[#0284C7] rounded-lg disabled:opacity-50 cursor-pointer"
          >
            {saving && <Loader2 className="w-4 h-4 animate-spin" />}
            {lang === 'vi'
              ? `Lưu ${drafts.length} câu hỏi vào đề`
              : `Save ${drafts.length} Questions`}
          </button>
        </div>
      </div>
    </div>
  );
};
