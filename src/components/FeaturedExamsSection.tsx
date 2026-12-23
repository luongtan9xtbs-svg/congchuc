import React, { useMemo } from 'react';
import { ArrowRight, Clock, Lock, Play, Sparkles } from 'lucide-react';
import type { Exam, ExamMode, Language, Question } from '../types';
import { formatDateShort, toDate } from '../lib/firebase';
import { NewExamBadge, getNewExamIds } from './NewExamBadge';

interface FeaturedExamsSectionProps {
  lang: Language;
  exams: Exam[];
  questions: Question[];
  canAccessPaid: boolean;
  isAuthenticated: boolean;
  onStartExam: (exam: Exam, mode: ExamMode) => void;
  onSignIn: () => void;
  onViewAll: () => void;
}

const MAX_ITEMS = 5;

export const FeaturedExamsSection: React.FC<FeaturedExamsSectionProps> = ({
  lang,
  exams,
  questions,
  canAccessPaid,
  isAuthenticated,
  onStartExam,
  onSignIn,
  onViewAll,
}) => {
  const getQuestionCount = (exam: Exam) =>
    questions.filter((q) => q.examId === exam.id).length || exam.questionCount || 0;

  const latestExams = useMemo(() => {
    return [...exams]
      .sort((a, b) => {
        const bt = toDate(b.updatedAt)?.getTime() || toDate(b.createdAt)?.getTime() || 0;
        const at = toDate(a.updatedAt)?.getTime() || toDate(a.createdAt)?.getTime() || 0;
        return bt - at;
      })
      .slice(0, MAX_ITEMS);
  }, [exams]);

  const freeExams = useMemo(() => {
    return [...exams]
      .filter((e) => e.isFreeSample)
      .sort((a, b) => {
        const bt = toDate(b.updatedAt)?.getTime() || toDate(b.createdAt)?.getTime() || 0;
        const at = toDate(a.updatedAt)?.getTime() || toDate(a.createdAt)?.getTime() || 0;
        return bt - at;
      });
  }, [exams]);

  const visibleFreeExams = freeExams.slice(0, MAX_ITEMS);
  const newExamIds = useMemo(() => getNewExamIds(exams), [exams]);

  const handleOpenExam = (exam: Exam) => {
    const unlocked = exam.isFreeSample || canAccessPaid;
    if (unlocked) {
      onStartExam(exam, 'practice');
    } else if (!isAuthenticated) {
      onSignIn();
    } else {
      onViewAll();
    }
  };

  if (exams.length === 0) {
    return null;
  }

  return (
    <section
      id="featured-exams"
      className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-10"
    >
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-5">
        {/* Column 1 (Left): Free Exams */}
        <div className="bg-white dark:bg-[#172033] border border-slate-200 dark:border-slate-700/80 rounded-xl overflow-hidden flex flex-col">
          <div className="px-4 py-3 bg-[#EFF6FF] dark:bg-sky-950/35 border-b border-sky-100 dark:border-slate-700/80 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 min-w-0">
              <Play className="w-4 h-4 text-[#0F4C81] dark:text-sky-400 shrink-0" />
              <h2 className="font-display text-base sm:text-[17px] font-bold text-[#0F4C81] dark:text-slate-100 truncate">
                {lang === 'vi' ? 'Đề thi miễn phí làm ngay' : 'Free Exams'}
              </h2>
              <span className="font-mono text-[11px] font-semibold text-[#0F4C81] dark:text-sky-400 tabular-nums shrink-0">
                ({freeExams.length})
              </span>
            </div>
            <span className="text-[11px] font-medium text-slate-600 dark:text-sky-300 whitespace-nowrap shrink-0">
              {lang === 'vi' ? 'Không cần đăng nhập' : 'No sign-in needed'}
            </span>
          </div>

          {visibleFreeExams.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-500 dark:text-slate-400 flex-1 flex items-center justify-center">
              {lang === 'vi'
                ? 'Hiện chưa có đề thi miễn phí nào được xuất bản.'
                : 'No free sample exams are published yet.'}
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800 flex-1">
              {visibleFreeExams.map((ex) => {
                const qCount = getQuestionCount(ex);
                return (
                  <div
                    key={ex.id}
                    onClick={() => onStartExam(ex, 'practice')}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        onStartExam(ex, 'practice');
                      }
                    }}
                    className="px-4 py-2.5 flex items-center justify-between gap-3 hover:bg-sky-50/60 dark:hover:bg-slate-800/50 transition-colors cursor-pointer group"
                  >
                    <div className="min-w-0 flex-1 space-y-0.5">
                      <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 group-hover:text-[#0F4C81] dark:group-hover:text-sky-300 transition-colors flex items-center gap-1.5 min-w-0">
                        <span className="truncate">{lang === 'en' && ex.titleEn ? ex.titleEn : ex.title}</span>
                        {newExamIds.has(ex.id) && <NewExamBadge lang={lang} />}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 flex flex-wrap items-center gap-x-2 tabular-nums">
                        <span>{ex.category}</span>
                        <span aria-hidden="true">·</span>
                        <span className="inline-flex items-center gap-0.5">
                          <Clock className="w-3 h-3" />
                          {ex.durationMinutes} {lang === 'vi' ? 'phút' : 'm'}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>
                          {qCount} {lang === 'vi' ? 'câu' : 'Q'}
                        </span>
                      </p>
                    </div>

                    <span className="inline-flex items-center gap-1 px-3 py-1 rounded-md text-[11px] font-semibold bg-[#0F4C81] group-hover:bg-[#0B3C66] dark:bg-sky-600 dark:group-hover:bg-sky-500 text-white whitespace-nowrap shrink-0 transition-colors">
                      {lang === 'vi' ? 'Bắt đầu làm bài' : 'Start Exam'}
                      <ArrowRight className="w-3 h-3" />
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Column 2 (Right): Latest / New Exams */}
        <div className="bg-white dark:bg-[#172033] border border-slate-200 dark:border-slate-700/80 rounded-xl overflow-hidden flex flex-col">
          <div className="px-4 py-3 bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-700/80 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 min-w-0">
              <Sparkles className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
              <h2 className="font-display text-base sm:text-[17px] font-bold text-[#0F4C81] dark:text-slate-100 truncate">
                {lang === 'vi' ? 'Đề thi mới cập nhật' : 'Latest Exams'}
              </h2>
              <span className="font-mono text-[11px] font-semibold text-slate-500 dark:text-slate-400 tabular-nums shrink-0">
                ({exams.length})
              </span>
            </div>
            <button
              type="button"
              onClick={onViewAll}
              className="text-xs font-semibold text-[#0F4C81] dark:text-sky-400 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
            >
              {lang === 'vi' ? 'Xem tất cả →' : 'View all →'}
            </button>
          </div>

          <div className="divide-y divide-slate-100 dark:divide-slate-800 flex-1">
            {latestExams.map((ex) => {
              const unlocked = ex.isFreeSample || canAccessPaid;
              const qCount = getQuestionCount(ex);
              const dateLabel = formatDateShort(ex.updatedAt || ex.createdAt, lang);
              return (
                <div
                  key={ex.id}
                  onClick={() => handleOpenExam(ex)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      handleOpenExam(ex);
                    }
                  }}
                  className="px-4 py-2.5 flex items-center justify-between gap-3 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors cursor-pointer group"
                >
                  <div className="min-w-0 flex-1 space-y-0.5">
                    <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 group-hover:text-[#0F4C81] dark:group-hover:text-sky-300 transition-colors flex items-center gap-1.5 min-w-0">
                      <span className="truncate">{lang === 'en' && ex.titleEn ? ex.titleEn : ex.title}</span>
                      {newExamIds.has(ex.id) && <NewExamBadge lang={lang} />}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 flex flex-wrap items-center gap-x-2 tabular-nums">
                      <span
                        className={
                          ex.isFreeSample
                            ? 'text-emerald-700 dark:text-emerald-400 font-semibold'
                            : 'text-amber-700 dark:text-amber-400 font-semibold'
                        }
                      >
                        {ex.isFreeSample
                          ? lang === 'vi'
                            ? 'Miễn phí'
                            : 'Free'
                          : lang === 'vi'
                            ? 'Trả phí'
                            : 'Pro'}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{ex.category}</span>
                      <span aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-0.5">
                        <Clock className="w-3 h-3" />
                        {ex.durationMinutes} {lang === 'vi' ? 'phút' : 'm'}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>
                        {qCount} {lang === 'vi' ? 'câu' : 'Q'}
                      </span>
                      {dateLabel && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>{dateLabel}</span>
                        </>
                      )}
                    </p>
                  </div>

                  <span
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-semibold whitespace-nowrap shrink-0 transition-colors ${
                      ex.isFreeSample
                        ? 'bg-[#EFF6FF] text-[#0F4C81] dark:bg-sky-950/50 dark:text-sky-300'
                        : 'bg-amber-50 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300 border border-amber-200/80 dark:border-amber-800/70'
                    }`}
                  >
                    {ex.isFreeSample ? (
                      <>
                        <Play className="w-3 h-3" />
                        {lang === 'vi' ? 'Bắt đầu làm bài' : 'Start Exam'}
                      </>
                    ) : (
                      <>
                        {unlocked ? <Play className="w-3 h-3" /> : <Lock className="w-3 h-3" />}
                        {lang === 'vi' ? 'Trả phí' : 'Paid'}
                      </>
                    )}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
};
