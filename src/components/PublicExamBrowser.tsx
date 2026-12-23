import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Clock,
  Lock,
  Play,
  Search,
  X,
} from 'lucide-react';
import type { Exam, ExamMode, Language, Question } from '../types';
import { toDate } from '../lib/firebase';
import { examMatchesTopic, findMenuTopicInfo, type PortalField } from '../lib/portalMenu';
import { NewExamBadge, getNewExamIds } from './NewExamBadge';

export interface PublicMenuFilter {
  category: string;
  searchQuery: string;
  label: string;
  topicId?: string;
}

interface PublicExamBrowserProps {
  lang: Language;
  filter: PublicMenuFilter;
  exams: Exam[];
  questions: Question[];
  menuFields: PortalField[];
  canAccessPaid: boolean;
  isAuthenticated: boolean;
  onStartExam: (exam: Exam, mode: ExamMode) => void;
  onRequireAuth: (exam: Exam) => void;
  onViewPricing: () => void;
  onClearFilter: () => void;
  onShowAllExams: () => void;
}

export const PublicExamBrowser: React.FC<PublicExamBrowserProps> = ({
  lang,
  filter,
  exams,
  questions,
  menuFields,
  canAccessPaid,
  onStartExam,
  onRequireAuth,
  onViewPricing,
  onClearFilter,
  onShowAllExams,
}) => {
  const [accessTab, setAccessTab] = useState<'all' | 'free' | 'paid'>('all');
  const [localSearch, setLocalSearch] = useState(filter.searchQuery || '');

  React.useEffect(() => {
    setLocalSearch(filter.searchQuery || '');
    setAccessTab('all');
  }, [filter.category, filter.topicId, filter.searchQuery, filter.label]);

  const getQuestionCount = (exam: Exam) =>
    questions.filter((q) => q.examId === exam.id).length || exam.questionCount || 0;

  const topicInfo = useMemo(
    () => (filter.topicId ? findMenuTopicInfo(filter.topicId, menuFields) : null),
    [filter.topicId, menuFields]
  );

  const baseMatchedExams = useMemo(() => {
    const matched = topicInfo
      ? exams.filter((ex) => examMatchesTopic(ex, topicInfo.item))
      : exams.filter((ex) => {
          if (filter.category && ex.category !== filter.category) return false;
          if (filter.searchQuery) {
            const q = filter.searchQuery.trim().toLowerCase();
            const hay = `${ex.title} ${ex.titleEn || ''} ${ex.description || ''} ${ex.category}`.toLowerCase();
            if (!hay.includes(q)) return false;
          }
          return true;
        });
    return [...matched].sort((a, b) => {
      const bt = toDate(b.createdAt)?.getTime() || toDate(b.updatedAt)?.getTime() || 0;
      const at = toDate(a.createdAt)?.getTime() || toDate(a.updatedAt)?.getTime() || 0;
      if (bt !== at) return bt - at;
      return a.title.localeCompare(b.title, 'vi');
    });
  }, [exams, filter.category, filter.searchQuery, topicInfo]);

  const newExamIds = useMemo(() => getNewExamIds(exams), [exams]);

  const freeCount = useMemo(
    () => baseMatchedExams.filter((e) => e.isFreeSample).length,
    [baseMatchedExams]
  );
  const paidCount = baseMatchedExams.length - freeCount;

  const visibleExams = useMemo(() => {
    const q = localSearch.trim().toLowerCase();
    return baseMatchedExams.filter((ex) => {
      if (accessTab === 'free' && !ex.isFreeSample) return false;
      if (accessTab === 'paid' && ex.isFreeSample) return false;
      if (!q) return true;
      return `${ex.title} ${ex.titleEn || ''} ${ex.description || ''} ${ex.category}`
        .toLowerCase()
        .includes(q);
    });
  }, [accessTab, baseMatchedExams, localSearch]);

  const breadcrumb = topicInfo
    ? `${lang === 'en' ? topicInfo.field.labelEn : topicInfo.field.label} → ${
        lang === 'en' ? topicInfo.group.titleEn : topicInfo.group.title
      }`
    : '';

  const headingTitle =
    filter.label ||
    filter.category ||
    (lang === 'vi' ? 'Toàn bộ đề thi' : 'All Published Exams');

  return (
    <section
      id="public-exam-browser"
      className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-10 scroll-mt-20"
    >
      <div className="bg-white dark:bg-[#172033] border border-slate-200 dark:border-slate-700/80 rounded-2xl overflow-hidden shadow-xs">
        {/* Header */}
        <div className="px-5 py-4 bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-700/80 flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              <button
                type="button"
                onClick={onClearFilter}
                className="inline-flex items-center gap-1 font-semibold text-[#0F4C81] dark:text-sky-400 hover:underline cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                {lang === 'vi' ? 'Quay lại trang chủ' : 'Back to home'}
              </button>
              {breadcrumb && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="truncate">{breadcrumb}</span>
                </>
              )}
            </div>
            <h2 className="font-display text-lg sm:text-xl font-bold text-[#0F4C81] dark:text-slate-100">
              {headingTitle}
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-400 tabular-nums">
              {lang === 'vi'
                ? `Tìm thấy ${baseMatchedExams.length} đề thi (${freeCount} miễn phí làm ngay · ${paidCount} trả phí cần đăng nhập)`
                : `${baseMatchedExams.length} exams (${freeCount} free · ${paidCount} paid)`}
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {(filter.category || filter.topicId || filter.searchQuery) && (
              <button
                type="button"
                onClick={onShowAllExams}
                className="px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-[#172033] text-[#0F4C81] dark:text-slate-100 hover:border-[#0F4C81] cursor-pointer whitespace-nowrap"
              >
                {lang === 'vi' ? `Xem tất cả ${exams.length} đề` : `View all ${exams.length}`}
              </button>
            )}
            <button
              type="button"
              onClick={onClearFilter}
              aria-label={lang === 'vi' ? 'Đóng danh sách' : 'Close'}
              className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-200 dark:hover:bg-slate-700 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Filter & Search Bar */}
        <div className="px-5 py-3 border-b border-slate-200 dark:border-slate-700/80 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-900 rounded-lg text-xs">
            {([
              { id: 'all', label: lang === 'vi' ? `Tất cả (${baseMatchedExams.length})` : `All (${baseMatchedExams.length})` },
              { id: 'free', label: lang === 'vi' ? `Miễn phí (${freeCount})` : `Free (${freeCount})` },
              { id: 'paid', label: lang === 'vi' ? `Trả phí (${paidCount})` : `Paid (${paidCount})` },
            ] as const).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setAccessTab(tab.id)}
                className={`px-3 py-1.5 rounded-md font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  accessTab === tab.id
                    ? 'bg-white dark:bg-[#1E293B] text-[#0F4C81] dark:text-sky-300 font-semibold shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={localSearch}
              onChange={(e) => setLocalSearch(e.target.value)}
              placeholder={lang === 'vi' ? 'Tìm nhanh tên đề thi...' : 'Search exam title...'}
              className="w-full pl-8 pr-3 py-1.5 text-xs bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-[#0F4C81] dark:focus:border-sky-400"
            />
          </div>
        </div>

        {/* Exam List */}
        {visibleExams.length === 0 ? (
          <div className="p-10 text-center space-y-3">
            <p className="text-sm text-slate-600 dark:text-slate-400">
              {lang === 'vi'
                ? 'Hiện chưa có đề thi nào trong mục này.'
                : 'No exams are available in this topic yet.'}
            </p>
            <button
              type="button"
              onClick={onShowAllExams}
              className="px-4 py-2 text-xs font-semibold rounded-lg bg-[#0F4C81] text-white hover:bg-[#0B3C66] cursor-pointer"
            >
              {lang === 'vi' ? `Xem tất cả ${exams.length} đề thi hiện có` : `Browse all ${exams.length} exams`}
            </button>
          </div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {visibleExams.map((ex) => {
              const unlocked = ex.isFreeSample || canAccessPaid;
              const qCount = getQuestionCount(ex);
              return (
                <div
                  key={ex.id}
                  className="px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors"
                >
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`text-[11px] font-bold ${
                          ex.isFreeSample
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : 'text-amber-700 dark:text-amber-400'
                        }`}
                      >
                        {ex.isFreeSample
                          ? lang === 'vi'
                            ? 'MIỄN PHÍ'
                            : 'FREE'
                          : lang === 'vi'
                            ? 'TRẢ PHÍ'
                            : 'PAID'}
                      </span>
                      <span aria-hidden="true" className="text-xs text-slate-300 dark:text-slate-600">·</span>
                      <span className="text-xs text-slate-500 dark:text-slate-400">{ex.category}</span>
                    </div>
                    <h3 className="font-display text-sm sm:text-[15px] font-bold text-slate-900 dark:text-slate-100 flex flex-wrap items-center gap-1.5">
                      <span>{lang === 'en' && ex.titleEn ? ex.titleEn : ex.title}</span>
                      {newExamIds.has(ex.id) && <NewExamBadge lang={lang} />}
                    </h3>
                    {ex.description && (
                      <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-1">
                        {ex.description}
                      </p>
                    )}
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 flex flex-wrap items-center gap-x-2.5 tabular-nums">
                      <span className="inline-flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        {ex.durationMinutes} {lang === 'vi' ? 'phút' : 'min'}
                      </span>
                      <span>{qCount} {lang === 'vi' ? 'câu hỏi' : 'questions'}</span>
                      <span>
                        {lang === 'vi' ? `Đạt ≥ ${ex.passingScore}/10` : `Pass ≥ ${ex.passingScore}/10`}
                      </span>
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {ex.isFreeSample ? (
                      <button
                        type="button"
                        onClick={() => onStartExam(ex, 'exam')}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg bg-[#0F4C81] hover:bg-[#0B3C66] dark:bg-sky-600 dark:hover:bg-sky-500 text-white cursor-pointer whitespace-nowrap"
                      >
                        <Play className="w-3.5 h-3.5" />
                        {lang === 'vi' ? 'Bắt đầu làm bài' : 'Start Exam'}
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          if (unlocked) onStartExam(ex, 'exam');
                          else onRequireAuth(ex);
                        }}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg bg-amber-50 hover:bg-amber-100 dark:bg-amber-950/40 dark:hover:bg-amber-900/50 border border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-300 cursor-pointer whitespace-nowrap"
                      >
                        {unlocked ? <Play className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
                        {lang === 'vi' ? 'Trả phí' : 'Paid'}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Helpful Guest Footer Hint */}
        {paidCount > 0 && !canAccessPaid && (
          <div className="px-5 py-3 bg-slate-50 dark:bg-slate-800/50 border-t border-slate-200 dark:border-slate-700/80 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-400">
            <span>
              {lang === 'vi'
                ? 'Đề miễn phí làm ngay không cần tài khoản. Để làm đề trả phí, vui lòng đăng nhập / đăng ký và kích hoạt gói cước.'
                : 'Free exams open instantly. Paid exams require signing in and an active plan.'}
            </span>
            <button
              type="button"
              onClick={onViewPricing}
              className="font-semibold text-[#0F4C81] dark:text-sky-400 hover:underline cursor-pointer whitespace-nowrap"
            >
              {lang === 'vi' ? 'Xem gói cước →' : 'View plans →'}
            </button>
          </div>
        )}
      </div>
    </section>
  );
};
