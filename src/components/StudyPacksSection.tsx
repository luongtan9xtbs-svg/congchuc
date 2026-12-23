import React, { useState } from 'react';
import { ArrowRight, BookOpen, Clock, Lock, Play, X } from 'lucide-react';
import type { Exam, ExamMode, Language, Question } from '../types';
import type { PortalField } from '../lib/portalMenu';
import {
  getPackExams,
  getPackTopics,
  getStudyPackFallbackImage,
  resolveStudyPackImage,
  STUDY_PACKS,
  type StudyPack,
} from '../lib/studyPacks';

interface StudyPacksSectionProps {
  lang: Language;
  exams: Exam[];
  questions: Question[];
  menuFields?: PortalField[];
  studyPacks?: StudyPack[];
  canAccessPaid: boolean;
  isAuthenticated: boolean;
  onBrowseCategory: (category: string, searchQuery?: string, label?: string) => void;
  onStartExam: (exam: Exam, mode: ExamMode) => void;
  onSignIn: () => void;
  onViewPricing: () => void;
}

export const StudyPacksSection: React.FC<StudyPacksSectionProps> = ({
  lang,
  exams,
  questions,
  menuFields,
  studyPacks = STUDY_PACKS,
  canAccessPaid,
  isAuthenticated,
  onBrowseCategory,
  onStartExam,
  onSignIn,
  onViewPricing,
}) => {
  const [selectedPack, setSelectedPack] = useState<StudyPack | null>(null);

  if (!studyPacks || studyPacks.length === 0) {
    return null;
  }

  const selectedTopics = selectedPack ? getPackTopics(selectedPack, menuFields) : [];
  const selectedExams = selectedPack ? getPackExams(selectedPack, exams) : [];

  const getQuestionCount = (exam: Exam) =>
    questions.filter((q) => q.examId === exam.id).length || exam.questionCount || 0;

  return (
    <section
      id="study-packs"
      className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-10 space-y-4"
    >
      <div className="flex flex-wrap items-end justify-between gap-3 border-b border-slate-200 dark:border-slate-700/80 pb-3">
        <div className="space-y-0.5">
          <h2 className="font-display text-lg sm:text-xl font-bold tracking-tight text-[#0F4C81] dark:text-slate-100">
            {lang === 'vi'
              ? 'Gói tài liệu ôn thi theo kỳ thi & địa phương'
              : 'Dedicated Exam Prep Packages'}
          </h2>
          <p className="text-xs text-slate-600 dark:text-slate-400">
            {lang === 'vi'
              ? 'Chọn gói để xem danh mục văn bản, số đề thi và bắt đầu ôn tập.'
              : 'Select a package to view included topics and exams.'}
          </p>
        </div>
        <button
          type="button"
          onClick={onViewPricing}
          className="text-xs font-semibold text-[#0F4C81] dark:text-sky-400 hover:underline cursor-pointer whitespace-nowrap"
        >
          {lang === 'vi' ? 'Xem bảng giá gói 1T · 3T · 1 Năm →' : 'View plans (1M · 3M · 1Y) →'}
        </button>
      </div>

      {/* Compact Responsive Image Card Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3.5 sm:gap-4">
        {studyPacks.map((pack) => {
          const topicCount = getPackTopics(pack, menuFields).length;
          const packExams = getPackExams(pack, exams);
          const freeCount = packExams.filter((e) => e.isFreeSample).length;
          const imgSrc = resolveStudyPackImage(pack);
          const fallbackSrc = getStudyPackFallbackImage(pack);

          return (
            <button
              key={pack.id}
              type="button"
              onClick={() => setSelectedPack(pack)}
              className="group text-left bg-white dark:bg-[#172033] border border-slate-200 dark:border-slate-700/80 hover:border-[#0F4C81] dark:hover:border-sky-400 rounded-xl overflow-hidden flex flex-col transition-colors cursor-pointer"
            >
              <div className="aspect-[16/10] w-full overflow-hidden bg-slate-200 dark:bg-slate-800">
                <img
                  src={imgSrc}
                  alt={pack.imageAlt}
                  loading="lazy"
                  referrerPolicy="no-referrer"
                  onError={(e) => {
                    if (e.currentTarget.src !== fallbackSrc) {
                      e.currentTarget.src = fallbackSrc;
                    }
                  }}
                  className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                />
              </div>

              <div className="p-3 sm:p-3.5 flex-1 flex flex-col justify-between gap-2">
                <div className="space-y-1">
                  <p className="text-[10.5px] font-medium text-[#0F4C81] dark:text-sky-400 truncate">
                    {lang === 'en' ? pack.regionOrGroupEn : pack.regionOrGroup}
                  </p>
                  <h3 className="font-display text-sm sm:text-[15px] font-bold text-slate-900 dark:text-slate-100 group-hover:text-[#0F4C81] dark:group-hover:text-sky-300 leading-snug line-clamp-2">
                    {lang === 'en' ? pack.titleEn : pack.title}
                  </h3>
                  <p className="text-[11.5px] sm:text-xs text-slate-600 dark:text-slate-400 leading-snug line-clamp-2">
                    {lang === 'en' ? pack.descriptionEn : pack.description}
                  </p>
                </div>

                <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-1.5 text-[11px] tabular-nums">
                  <span className="text-slate-500 dark:text-slate-400 truncate">
                    {topicCount} {lang === 'vi' ? 'CĐ' : 'topics'} · {packExams.length}{' '}
                    {lang === 'vi' ? 'đề' : 'exams'}
                    {freeCount > 0 && (
                      <span className="text-emerald-700 dark:text-emerald-400 font-medium">
                        {' '}({freeCount} {lang === 'vi' ? 'MP' : 'free'})
                      </span>
                    )}
                  </span>
                  <span className="inline-flex items-center gap-0.5 font-semibold text-[#0F4C81] dark:text-sky-400 shrink-0">
                    {lang === 'vi' ? 'Mở' : 'Open'}
                    <ArrowRight className="w-3 h-3 transition-transform group-hover:translate-x-0.5" />
                  </span>
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* Package Detail Modal */}
      {selectedPack && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setSelectedPack(null)}
          role="dialog"
          aria-modal="true"
          aria-labelledby="study-pack-modal-title"
        >
          <div
            className="w-full max-w-3xl max-h-[88vh] bg-white dark:bg-[#172033] border border-slate-200 dark:border-slate-700 rounded-xl overflow-hidden flex flex-col shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header Cover Image */}
            <div className="relative aspect-[21/9] max-h-52 w-full overflow-hidden bg-slate-200 dark:bg-slate-800 shrink-0">
              <img
                src={resolveStudyPackImage(selectedPack)}
                alt={selectedPack.imageAlt}
                referrerPolicy="no-referrer"
                onError={(e) => {
                  const fallbackSrc = getStudyPackFallbackImage(selectedPack);
                  if (e.currentTarget.src !== fallbackSrc) {
                    e.currentTarget.src = fallbackSrc;
                  }
                }}
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-slate-950/30 to-transparent" />
              <button
                type="button"
                onClick={() => setSelectedPack(null)}
                className="absolute top-3 right-3 p-2 rounded-lg bg-slate-950/60 text-white hover:bg-slate-950/80 cursor-pointer"
                aria-label={lang === 'vi' ? 'Đóng' : 'Close'}
              >
                <X className="w-4 h-4" />
              </button>
              <div className="absolute bottom-4 left-5 right-5 text-white space-y-0.5">
                <p className="text-xs font-medium text-sky-200">
                  {lang === 'en' ? selectedPack.regionOrGroupEn : selectedPack.regionOrGroup}
                </p>
                <h3
                  id="study-pack-modal-title"
                  className="font-display text-lg sm:text-2xl font-bold leading-tight"
                >
                  {lang === 'en' ? selectedPack.titleEn : selectedPack.title}
                </h3>
              </div>
            </div>

            {/* Modal Content */}
            <div className="flex-1 overflow-y-auto p-5 space-y-6">
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                {lang === 'en' ? selectedPack.descriptionEn : selectedPack.description}
              </p>

              {/* Matching Published Exams */}
              <div className="space-y-3">
                <h4 className="font-display text-sm font-bold text-[#0F4C81] dark:text-slate-100 flex items-center justify-between gap-2">
                  <span>
                    {lang === 'vi' ? 'Đề thi trắc nghiệm có sẵn trong gói' : 'Published Exams in This Pack'}
                  </span>
                  <span className="font-mono text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                    {selectedExams.length} {lang === 'vi' ? 'đề' : 'exams'}
                  </span>
                </h4>

                {selectedExams.length === 0 ? (
                  <p className="text-xs text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-lg p-3.5">
                    {lang === 'vi'
                      ? 'Bộ đề cho gói này đang được quản trị viên cập nhật liên tục. Bạn vẫn có thể xem đầy đủ danh sách chuyên đề văn bản bên dưới.'
                      : 'Exams for this pack are currently being populated. Browse the included legal topics below.'}
                  </p>
                ) : (
                  <div className="divide-y divide-slate-200 dark:divide-slate-700 border border-slate-200 dark:border-slate-700 rounded-lg overflow-hidden">
                    {selectedExams.map((ex) => {
                      const unlocked = ex.isFreeSample || canAccessPaid;
                      return (
                        <div
                          key={ex.id}
                          className="p-3.5 flex flex-wrap items-center justify-between gap-3 bg-white dark:bg-[#172033]"
                        >
                          <div className="min-w-0 flex-1 space-y-0.5">
                            <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 leading-snug">
                              {lang === 'en' && ex.titleEn ? ex.titleEn : ex.title}
                            </p>
                            <p className="text-xs text-slate-500 dark:text-slate-400 flex flex-wrap items-center gap-x-3 tabular-nums">
                              <span className="inline-flex items-center gap-1">
                                <Clock className="w-3 h-3" /> {ex.durationMinutes} {lang === 'vi' ? 'phút' : 'm'}
                              </span>
                              <span>{getQuestionCount(ex)} {lang === 'vi' ? 'câu' : 'Q'}</span>
                              <span
                                className={
                                  ex.isFreeSample
                                    ? 'text-emerald-700 dark:text-emerald-400 font-semibold'
                                    : 'text-amber-700 dark:text-amber-400 font-semibold'
                                }
                              >
                                {ex.isFreeSample
                                  ? lang === 'vi' ? 'Miễn phí' : 'Free'
                                  : lang === 'vi' ? 'Trả phí' : 'Paid'}
                              </span>
                            </p>
                          </div>

                          {ex.isFreeSample ? (
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedPack(null);
                                onStartExam(ex, 'exam');
                              }}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-[#0F4C81] hover:bg-[#0B3C66] dark:bg-sky-600 dark:hover:bg-sky-500 rounded-md cursor-pointer whitespace-nowrap shrink-0"
                            >
                              <Play className="w-3.5 h-3.5" />
                              {lang === 'vi' ? 'Bắt đầu làm bài' : 'Start Exam'}
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedPack(null);
                                if (unlocked) onStartExam(ex, 'exam');
                                else if (!isAuthenticated) onSignIn();
                                else onViewPricing();
                              }}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-amber-800 dark:text-amber-300 bg-amber-50 hover:bg-amber-100 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 rounded-md cursor-pointer whitespace-nowrap shrink-0"
                            >
                              {unlocked ? <Play className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
                              {lang === 'vi' ? 'Trả phí' : 'Paid'}
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Included Legal Documents & Topics */}
              <div className="space-y-2.5">
                <h4 className="font-display text-sm font-bold text-[#0F4C81] dark:text-slate-100 flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5">
                    <BookOpen className="w-4 h-4 text-[#0F4C81] dark:text-sky-400" />
                    {lang === 'vi' ? 'Danh mục tài liệu & chuyên đề trọng tâm' : 'Included Legal Topics'}
                  </span>
                  <span className="font-mono text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                    {selectedTopics.length} {lang === 'vi' ? 'chuyên đề' : 'topics'}
                  </span>
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-60 overflow-y-auto pr-1">
                  {selectedTopics.map((topic) => (
                    <button
                      key={topic.id}
                      type="button"
                      onClick={() => {
                        setSelectedPack(null);
                        onBrowseCategory(
                          topic.category,
                          topic.searchQuery,
                          lang === 'en' ? topic.labelEn : topic.label
                        );
                      }}
                      className="text-left px-3 py-2 text-xs text-slate-700 dark:text-slate-200 bg-slate-50 dark:bg-slate-800/60 hover:bg-[#EFF6FF] dark:hover:bg-slate-800 hover:text-[#0F4C81] dark:hover:text-sky-300 rounded-md border border-slate-200 dark:border-slate-700 transition-colors cursor-pointer leading-snug"
                    >
                      {lang === 'en' ? topic.labelEn : topic.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Footer Actions */}
            <div className="px-5 py-3.5 bg-slate-50 dark:bg-slate-800/60 border-t border-slate-200 dark:border-slate-700 flex flex-wrap items-center justify-between gap-3 shrink-0">
              <button
                type="button"
                onClick={() => {
                  const pack = selectedPack;
                  setSelectedPack(null);
                  onBrowseCategory(
                    pack.primaryCategory,
                    pack.searchQuery,
                    lang === 'en' ? pack.titleEn : pack.title
                  );
                }}
                className="text-xs sm:text-sm font-semibold text-[#0F4C81] dark:text-sky-400 hover:underline cursor-pointer"
              >
                {lang === 'vi' ? 'Lọc danh sách đề thuộc gói này →' : 'Filter catalog by this pack →'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setSelectedPack(null);
                  onViewPricing();
                }}
                className="px-4 py-2 text-xs font-bold text-white bg-[#0F4C81] hover:bg-[#0B3C66] dark:bg-sky-600 dark:hover:bg-sky-500 rounded-lg transition-colors cursor-pointer"
              >
                {lang === 'vi' ? 'Đăng ký gói tài khoản ôn thi' : 'View Subscription Plans'}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
