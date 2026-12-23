import React, { useMemo, useState } from 'react';
import { ChevronDown, ChevronUp, Clock, Lock, Play, Search } from 'lucide-react';
import type { Exam, ExamMode, Language, Question } from '../types';
import { toDate } from '../lib/firebase';
import { NewExamBadge, getNewExamIds } from './NewExamBadge';

interface CompactExamCatalogProps {
  lang: Language;
  exams: Exam[];
  questions: Question[];
  canAccessPaid: boolean;
  isAuthenticated: boolean;
  onStartExam: (exam: Exam, mode: ExamMode) => void;
  onRequireAuth: (exam: Exam) => void;
  onViewPricing: () => void;
}

const INITIAL_ROWS = 8;

export const CompactExamCatalog: React.FC<CompactExamCatalogProps> = ({
  lang,
  exams,
  questions,
  canAccessPaid,
  isAuthenticated,
  onStartExam,
  onRequireAuth,
  onViewPricing,
}) => {
  const [accessTab, setAccessTab] = useState<'all' | 'free' | 'paid'>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [expanded, setExpanded] = useState(false);

  const sortedExams = useMemo(() => {
    return [...exams].sort((a, b) => {
      const bt = toDate(b.createdAt)?.getTime() || toDate(b.updatedAt)?.getTime() || 0;
      const at = toDate(a.createdAt)?.getTime() || toDate(a.updatedAt)?.getTime() || 0;
      if (bt !== at) return bt - at;
      return a.title.localeCompare(b.title, 'vi');
    });
  }, [exams]);

  const newExamIds = useMemo(() => getNewExamIds(exams), [exams]);

  const categories = useMemo(() => {
    const set = new Set<string>();
    sortedExams.forEach((ex) => {
      if (ex.category) set.add(ex.category);
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'vi'));
  }, [sortedExams]);

  const freeCount = useMemo(
    () => sortedExams.filter((e) => e.isFreeSample).length,
    [sortedExams]
  );
  const paidCount = sortedExams.length - freeCount;

  const filteredExams = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return sortedExams.filter((ex) => {
      if (accessTab === 'free' && !ex.isFreeSample) return false;
      if (accessTab === 'paid' && ex.isFreeSample) return false;
      if (categoryFilter !== 'all' && ex.category !== categoryFilter) return false;
      if (!q) return true;
      return `${ex.title} ${ex.titleEn || ''} ${ex.category}`.toLowerCase().includes(q);
    });
  }, [accessTab, categoryFilter, searchQuery, sortedExams]);

  const visibleExams = expanded ? filteredExams : filteredExams.slice(0, INITIAL_ROWS);
  const hasMore = filteredExams.length > INITIAL_ROWS;

  const getQuestionCount = (exam: Exam) =>
    questions.filter((q) => q.examId === exam.id).length || exam.questionCount || 0;

  if (exams.length === 0) return null;

  return (
    <section
      id="exam-catalog"
      className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-10 scroll-mt-16"
    >
      <div className="bg-white dark:bg-[#172033] border border-slate-200 dark:border-slate-700/80 rounded-xl overflow-hidden">
        {/* Compact Header & Controls */}
        <div className="px-4 py-3 bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-700/80 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-2.5">
          <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5 min-w-0">
            <h2 className="font-display text-base sm:text-lg font-bold text-[#0F4C81] dark:text-slate-100">
              {lang === 'vi' ? 'Danh sách đề thi trắc nghiệm' : 'Exam Catalog'}
            </h2>
            <span className="font-mono text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              ({filteredExams.length})
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Access Segmented Filter */}
            <div className="inline-flex items-center gap-0.5 p-0.5 bg-slate-200/80 dark:bg-slate-900/80 rounded-lg text-xs">
              {(
                [
                  { id: 'all', label: lang === 'vi' ? `Tất cả (${sortedExams.length})` : `All (${sortedExams.length})` },
                  { id: 'free', label: lang === 'vi' ? `Miễn phí (${freeCount})` : `Free (${freeCount})` },
                  { id: 'paid', label: lang === 'vi' ? `Trả phí (${paidCount})` : `Paid (${paidCount})` },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setAccessTab(tab.id);
                    setExpanded(false);
                  }}
                  className={`px-2.5 py-1 rounded-md font-medium whitespace-nowrap transition-colors cursor-pointer ${
                    accessTab === tab.id
                      ? 'bg-white dark:bg-[#1E293B] text-[#0F4C81] dark:text-sky-300 font-semibold shadow-2xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Category Dropdown */}
            {categories.length > 1 && (
              <select
                value={categoryFilter}
                onChange={(e) => {
                  setCategoryFilter(e.target.value);
                  setExpanded(false);
                }}
                aria-label={lang === 'vi' ? 'Lọc theo lĩnh vực' : 'Filter by category'}
                className="h-7 px-2.5 text-xs bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-700 dark:text-slate-200 focus:outline-none focus:border-[#0F4C81] dark:focus:border-sky-400 max-w-[180px]"
              >
                <option value="all">{lang === 'vi' ? 'Mọi lĩnh vực' : 'All fields'}</option>
                {categories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            )}

            {/* Compact Search */}
            <div className="relative flex-1 sm:flex-none sm:w-52 min-w-[150px]">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setExpanded(false);
                }}
                placeholder={lang === 'vi' ? 'Tìm tên đề thi...' : 'Search exams...'}
                className="w-full h-7 pl-8 pr-2.5 text-xs bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-800 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-[#0F4C81] dark:focus:border-sky-400"
              />
            </div>
          </div>
        </div>

        {/* Simple Compact Rows */}
        {visibleExams.length === 0 ? (
          <div className="px-4 py-8 text-center text-xs text-slate-500 dark:text-slate-400 space-y-2">
            <p>
              {lang === 'vi'
                ? 'Không tìm thấy đề thi nào phù hợp với bộ lọc.'
                : 'No exams match the current filter.'}
            </p>
            <button
              type="button"
              onClick={() => {
                setAccessTab('all');
                setCategoryFilter('all');
                setSearchQuery('');
              }}
              className="font-semibold text-[#0F4C81] dark:text-sky-400 hover:underline cursor-pointer"
            >
              {lang === 'vi' ? 'Xóa bộ lọc' : 'Reset filters'}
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
                  onClick={() => {
                    if (unlocked) onStartExam(ex, 'practice');
                    else if (!isAuthenticated) onRequireAuth(ex);
                    else onViewPricing();
                  }}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      if (unlocked) onStartExam(ex, 'practice');
                      else if (!isAuthenticated) onRequireAuth(ex);
                      else onViewPricing();
                    }
                  }}
                  className="px-4 py-2.5 flex items-center justify-between gap-3 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors cursor-pointer group"
                >
                  <div className="min-w-0 flex-1 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-0.5 sm:gap-4">
                    <div className="min-w-0 flex items-center gap-2">
                      <span
                        className={`text-[11px] font-semibold shrink-0 w-14 ${
                          ex.isFreeSample
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : 'text-amber-700 dark:text-amber-400'
                        }`}
                      >
                        {ex.isFreeSample
                          ? lang === 'vi' ? 'Miễn phí' : 'Free'
                          : lang === 'vi' ? 'Trả phí' : 'Paid'}
                      </span>
                      <span className="text-sm font-medium text-slate-900 dark:text-slate-100 group-hover:text-[#0F4C81] dark:group-hover:text-sky-300 truncate transition-colors">
                        {lang === 'en' && ex.titleEn ? ex.titleEn : ex.title}
                      </span>
                      {newExamIds.has(ex.id) && <NewExamBadge lang={lang} />}
                    </div>

                    <div className="pl-16 sm:pl-0 flex items-center gap-2 text-[11.5px] text-slate-500 dark:text-slate-400 shrink-0 tabular-nums">
                      <span className="hidden md:inline truncate max-w-[160px]">{ex.category}</span>
                      <span aria-hidden="true" className="hidden md:inline text-slate-300 dark:text-slate-600">·</span>
                      <span className="inline-flex items-center gap-1 whitespace-nowrap">
                        <Clock className="w-3 h-3" />
                        {ex.durationMinutes}′
                      </span>
                      <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">·</span>
                      <span className="whitespace-nowrap">
                        {qCount} {lang === 'vi' ? 'câu' : 'Q'}
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      if (unlocked) onStartExam(ex, 'practice');
                      else if (!isAuthenticated) onRequireAuth(ex);
                      else onViewPricing();
                    }}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                      ex.isFreeSample
                        ? 'bg-[#0F4C81] hover:bg-[#0B3C66] dark:bg-sky-600 dark:hover:bg-sky-500 text-white'
                        : 'bg-amber-50 hover:bg-amber-100 dark:bg-amber-950/40 dark:hover:bg-amber-900/50 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800/70'
                    }`}
                  >
                    {ex.isFreeSample ? (
                      <>
                        <Play className="w-3 h-3" />
                        <span>{lang === 'vi' ? 'Bắt đầu làm bài' : 'Start Exam'}</span>
                      </>
                    ) : (
                      <>
                        {unlocked ? <Play className="w-3 h-3" /> : <Lock className="w-3 h-3" />}
                        <span>{lang === 'vi' ? 'Trả phí' : 'Paid'}</span>
                      </>
                    )}
                  </button>
                </div>
              );
            })}
          </div>
        )}

        {/* Footer Expand Toggle */}
        {hasMore && (
          <div className="px-4 py-2 bg-slate-50 dark:bg-slate-800/40 border-t border-slate-200 dark:border-slate-700/80 flex justify-center">
            <button
              type="button"
              onClick={() => setExpanded((prev) => !prev)}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#0F4C81] dark:text-sky-400 hover:underline py-0.5 cursor-pointer"
            >
              {expanded ? (
                <>
                  <ChevronUp className="w-3.5 h-3.5" />
                  {lang === 'vi' ? `Thu gọn còn ${INITIAL_ROWS} đề mới nhất` : `Show latest ${INITIAL_ROWS}`}
                </>
              ) : (
                <>
                  <ChevronDown className="w-3.5 h-3.5" />
                  {lang === 'vi'
                    ? `Xem tất cả ${filteredExams.length} đề thi`
                    : `Show all ${filteredExams.length} exams`}
                </>
              )}
            </button>
          </div>
        )}
      </div>
    </section>
  );
};
