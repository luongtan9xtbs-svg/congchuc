import React, { useMemo } from 'react';
import {
  Clock,
  FileCheck2,
  Flame,
  Gift,
  Lock,
  LogIn,
  LogOut,
  Mail,
  Newspaper,
  Phone,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import type { Exam, ExamMode, Language, PlatformSettings, Question, UserProfile } from '../types';
import { PLAN_META } from '../types';
import { formatDateShort, toDate } from '../lib/firebase';
import { NewExamBadge, getNewExamIds } from './NewExamBadge';

interface PortalSidebarProps {
  lang: Language;
  exams: Exam[];
  questions: Question[];
  settings: PlatformSettings;
  isAuthenticated: boolean;
  canAccessPaid: boolean;
  authLoading: boolean;
  profile: UserProfile | null;
  onSignIn: () => void;
  onGoogleSignIn?: () => void;
  onOpenEmailAuth?: (mode: 'login' | 'register') => void;
  onSignOut?: () => void;
  onEnterApp: () => void;
  onViewPricing: () => void;
  onStartExam: (exam: Exam, mode: ExamMode) => void;
}

export const PortalSidebar: React.FC<PortalSidebarProps> = ({
  lang,
  exams,
  questions,
  settings,
  isAuthenticated,
  canAccessPaid,
  authLoading,
  profile,
  onSignIn,
  onGoogleSignIn,
  onOpenEmailAuth,
  onSignOut,
  onEnterApp,
  onViewPricing,
  onStartExam,
}) => {
  const freeExams = useMemo(() => {
    return exams
      .filter((e) => e.isFreeSample)
      .sort((a, b) => (toDate(b.createdAt)?.getTime() || 0) - (toDate(a.createdAt)?.getTime() || 0))
      .slice(0, 6);
  }, [exams]);

  const newestExams = useMemo(() => {
    return [...exams]
      .sort((a, b) => (toDate(b.createdAt)?.getTime() || 0) - (toDate(a.createdAt)?.getTime() || 0))
      .slice(0, 6);
  }, [exams]);

  const newExamIds = useMemo(() => getNewExamIds(exams), [exams]);

  const latestUpdates = useMemo(() => {
    return [...exams]
      .sort((a, b) => {
        const bTime = toDate(b.updatedAt)?.getTime() || toDate(b.createdAt)?.getTime() || 0;
        const aTime = toDate(a.updatedAt)?.getTime() || toDate(a.createdAt)?.getTime() || 0;
        return bTime - aTime;
      })
      .slice(0, 4);
  }, [exams]);

  const getQuestionCount = (exam: Exam) =>
    questions.filter((q) => q.examId === exam.id).length || exam.questionCount || 0;

  const handleOpenExam = (exam: Exam) => {
    if (exam.isFreeSample || canAccessPaid) {
      onStartExam(exam, 'exam');
      return;
    }
    if (!isAuthenticated) {
      onSignIn();
    } else {
      onViewPricing();
    }
  };

  const planLabel = profile ? PLAN_META[profile.plan]?.[lang] || PLAN_META.none[lang] : PLAN_META.none[lang];
  const contactPhone = settings.contactZalo || settings.contactPhone;

  return (
    <aside className="space-y-5" aria-label={lang === 'vi' ? 'Thanh tiện ích trang chủ' : 'Portal sidebar'}>
      {/* 1. ĐĂNG KÝ / ĐĂNG NHẬP */}
      <div className="bg-white dark:bg-[#172033] border border-slate-200 dark:border-slate-700/80 rounded-xl overflow-hidden shadow-xs">
        <div className="bg-[#1E3A5F] dark:bg-[#0F1E33] px-4 py-2.5 flex items-center gap-2 text-white">
          <LogIn className="w-4 h-4 shrink-0" />
          <h3 className="font-display text-xs font-bold uppercase tracking-wider">
            {isAuthenticated
              ? lang === 'vi' ? 'Tài khoản thành viên' : 'Member Account'
              : lang === 'vi' ? 'Đăng ký / Đăng nhập' : 'Sign Up / Sign In'}
          </h3>
        </div>

        <div className="p-4 space-y-3.5">
          {isAuthenticated && profile ? (
            <>
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-center text-[#0F4C81] dark:text-sky-300 shrink-0">
                  <UserCheck className="w-5 h-5" />
                </div>
                <div className="min-w-0 space-y-0.5">
                  <p className="text-sm font-bold text-slate-900 dark:text-white truncate">
                    {profile.displayName}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                    {profile.email}
                  </p>
                  <p className="text-[11px] font-semibold text-[#0F4C81] dark:text-sky-400 pt-0.5">
                    {lang === 'vi' ? 'Gói hiện tại:' : 'Current plan:'} {planLabel}
                    {canAccessPaid && (
                      <span className="text-emerald-700 dark:text-emerald-400 font-medium">
                        {' '}· {lang === 'vi' ? 'Đã mở khoá' : 'Unlocked'}
                      </span>
                    )}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={onEnterApp}
                className="w-full py-2 px-3 text-xs font-bold text-white bg-[#0F4C81] hover:bg-[#0B3C66] dark:bg-sky-600 dark:hover:bg-sky-500 rounded-lg transition-colors cursor-pointer"
              >
                {lang === 'vi' ? 'Vào khu vực học viên' : 'Enter Dashboard'}
              </button>

              <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-200 dark:border-slate-700 text-xs">
                <button
                  type="button"
                  onClick={onViewPricing}
                  className="text-[#0F4C81] dark:text-sky-400 hover:underline cursor-pointer"
                >
                  {lang === 'vi' ? 'Xem gói cước' : 'View plans'}
                </button>
                {onSignOut && (
                  <button
                    type="button"
                    onClick={onSignOut}
                    className="inline-flex items-center gap-1 text-slate-500 hover:text-red-600 dark:text-slate-400 dark:hover:text-red-400 cursor-pointer"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>{lang === 'vi' ? 'Đăng xuất' : 'Sign out'}</span>
                  </button>
                )}
              </div>
            </>
          ) : (
            <>
              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                {lang === 'vi'
                  ? 'Chọn 1 trong 2 cách để lưu lịch sử làm bài và mở khoá toàn bộ đề thi trả phí:'
                  : 'Choose Google or Email & Password to save your history and unlock paid exams:'}
              </p>

              <div className="space-y-2">
                <button
                  type="button"
                  disabled={authLoading}
                  onClick={onGoogleSignIn || onSignIn}
                  className="w-full py-2.5 px-3 inline-flex items-center justify-center gap-2 text-xs font-bold text-slate-800 dark:text-slate-100 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 border border-slate-300 dark:border-slate-600 disabled:opacity-60 rounded-lg transition-colors cursor-pointer"
                >
                  <LogIn className="w-3.5 h-3.5 shrink-0 text-[#0F4C81] dark:text-sky-400" />
                  <span>
                    {authLoading
                      ? lang === 'vi' ? 'Đang mở đăng nhập...' : 'Signing in...'
                      : lang === 'vi' ? '1. Tiếp tục với Google' : '1. Continue with Google'}
                  </span>
                </button>

                <button
                  type="button"
                  disabled={authLoading}
                  onClick={() => (onOpenEmailAuth ? onOpenEmailAuth('register') : onSignIn())}
                  className="w-full py-2.5 px-3 inline-flex items-center justify-center gap-2 text-xs font-bold text-white bg-[#0F4C81] hover:bg-[#0B3C66] dark:bg-sky-600 dark:hover:bg-sky-500 disabled:opacity-60 rounded-lg transition-colors cursor-pointer"
                >
                  <Mail className="w-3.5 h-3.5 shrink-0" />
                  <span>
                    {lang === 'vi' ? '2. Đăng ký bằng Email & MK' : '2. Sign up with Email'}
                  </span>
                </button>

                <p className="text-center text-[11px] text-slate-500 dark:text-slate-400">
                  {lang === 'vi' ? 'Đã có tài khoản Email? ' : 'Have an email account? '}
                  <button
                    type="button"
                    onClick={() => (onOpenEmailAuth ? onOpenEmailAuth('login') : onSignIn())}
                    className="font-semibold text-amber-700 dark:text-amber-400 hover:underline cursor-pointer"
                  >
                    {lang === 'vi' ? 'Đăng nhập' : 'Sign in'}
                  </button>
                </p>
              </div>

              <div className="space-y-1.5 pt-2 border-t border-slate-200 dark:border-slate-700 text-xs">
                <button
                  type="button"
                  onClick={onViewPricing}
                  className="w-full text-left text-[#0F4C81] dark:text-sky-400 font-medium hover:underline cursor-pointer"
                >
                  {lang === 'vi' ? 'Xem bảng giá gói cước (1T · 3T · 1 Năm) →' : 'View plans (1M · 3M · 1Y) →'}
                </button>
                {contactPhone && (
                  <p className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400">
                    <Phone className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                    <span className="tabular-nums">
                      {lang === 'vi' ? `Hỗ trợ kích hoạt: ${contactPhone}` : `Activation support: ${contactPhone}`}
                    </span>
                  </p>
                )}
              </div>
            </>
          )}
        </div>
      </div>

      {/* 2. ĐỀ THI MIỄN PHÍ */}
      <div className="bg-white dark:bg-[#172033] border border-slate-200 dark:border-slate-700/80 rounded-xl overflow-hidden shadow-xs">
        <div className="bg-[#0F4C81] dark:bg-sky-900/70 px-4 py-2.5 flex items-center justify-between gap-2 text-white">
          <div className="flex items-center gap-2 min-w-0">
            <Gift className="w-4 h-4 shrink-0" />
            <h3 className="font-display text-xs font-bold uppercase tracking-wider truncate">
              {lang === 'vi' ? 'Đề thi miễn phí' : 'Free Exams'}
            </h3>
          </div>
          <span className="font-mono text-[11px] font-semibold tabular-nums text-sky-100 shrink-0">
            {exams.filter((e) => e.isFreeSample).length}
          </span>
        </div>

        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {freeExams.length === 0 ? (
            <p className="p-4 text-xs text-slate-500 dark:text-slate-400">
              {lang === 'vi' ? 'Chưa có đề miễn phí nào được xuất bản.' : 'No free exams published yet.'}
            </p>
          ) : (
            freeExams.map((ex) => (
              <button
                key={ex.id}
                type="button"
                onClick={() => onStartExam(ex, 'exam')}
                className="w-full text-left px-4 py-3 hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors cursor-pointer space-y-1 group"
              >
                <p className="text-[12.5px] font-semibold text-slate-900 dark:text-slate-100 group-hover:text-[#0F4C81] dark:group-hover:text-sky-300 leading-snug line-clamp-2">
                  {lang === 'en' && ex.titleEn ? ex.titleEn : ex.title}
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center justify-between gap-2 tabular-nums">
                  <span className="truncate">{ex.category}</span>
                  <span className="font-medium text-emerald-700 dark:text-emerald-400 shrink-0">
                    {getQuestionCount(ex)} {lang === 'vi' ? 'câu' : 'Q'} · {ex.durationMinutes}′
                  </span>
                </p>
              </button>
            ))
          )}
        </div>
      </div>

      {/* 3. ĐỀ THI MỚI */}
      <div className="bg-white dark:bg-[#172033] border border-slate-200 dark:border-slate-700/80 rounded-xl overflow-hidden shadow-xs">
        <div className="bg-amber-700 dark:bg-amber-800 px-4 py-2.5 flex items-center justify-between gap-2 text-white">
          <div className="flex items-center gap-2 min-w-0">
            <Flame className="w-4 h-4 text-amber-200 shrink-0" />
            <h3 className="font-display text-xs font-bold uppercase tracking-wider truncate">
              {lang === 'vi' ? 'Đề thi mới' : 'New Exams'}
            </h3>
          </div>
          <span className="font-mono text-[11px] font-semibold tabular-nums text-amber-100 shrink-0">
            {newestExams.length}
          </span>
        </div>

        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {newestExams.length === 0 ? (
            <p className="p-4 text-xs text-slate-500 dark:text-slate-400">
              {lang === 'vi' ? 'Chưa có đề thi mới.' : 'No published exams yet.'}
            </p>
          ) : (
            newestExams.map((ex) => {
              const isFree = ex.isFreeSample;
              return (
                <button
                  key={ex.id}
                  type="button"
                  onClick={() => handleOpenExam(ex)}
                  className="w-full text-left px-4 py-3 hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors cursor-pointer space-y-1 group"
                >
                  <p className="text-[12.5px] font-medium text-slate-900 dark:text-slate-100 group-hover:text-[#0F4C81] dark:group-hover:text-sky-300 leading-snug line-clamp-2">
                    <span className="align-middle">{lang === 'en' && ex.titleEn ? ex.titleEn : ex.title}</span>
                    {newExamIds.has(ex.id) && (
                      <NewExamBadge lang={lang} className="ml-1.5" />
                    )}
                  </p>
                  <p className="text-[11px] flex items-center justify-between gap-2 tabular-nums">
                    <span className="text-slate-500 dark:text-slate-400 inline-flex items-center gap-1">
                      <Clock className="w-3 h-3 shrink-0" />
                      {getQuestionCount(ex)} {lang === 'vi' ? 'câu' : 'Q'} · {ex.durationMinutes} {lang === 'vi' ? 'phút' : 'm'}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 font-semibold shrink-0 ${
                        isFree
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : 'text-amber-700 dark:text-amber-400'
                      }`}
                    >
                      {!isFree && <Lock className="w-3 h-3" />}
                      {isFree ? (lang === 'vi' ? 'Miễn phí' : 'Free') : lang === 'vi' ? 'Trả phí' : 'Paid'}
                    </span>
                  </p>
                </button>
              );
            })
          )}
        </div>
      </div>

      {/* 4. TIN MỚI NHẤT */}
      <div className="bg-white dark:bg-[#172033] border border-slate-200 dark:border-slate-700/80 rounded-xl overflow-hidden shadow-xs">
        <div className="bg-slate-800 dark:bg-slate-800 px-4 py-2.5 flex items-center gap-2 text-white">
          <Newspaper className="w-4 h-4 text-sky-300 shrink-0" />
          <h3 className="font-display text-xs font-bold uppercase tracking-wider">
            {lang === 'vi' ? 'Tin mới nhất' : 'Latest Updates'}
          </h3>
        </div>

        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {latestUpdates.length === 0 ? (
            <p className="p-4 text-xs text-slate-500 dark:text-slate-400">
              {lang === 'vi' ? 'Chưa có cập nhật mới.' : 'No updates yet.'}
            </p>
          ) : (
            latestUpdates.map((ex) => {
              const dateLabel = formatDateShort(ex.updatedAt || ex.createdAt, lang);
              return (
                <button
                  key={ex.id}
                  type="button"
                  onClick={() => handleOpenExam(ex)}
                  className="w-full text-left px-4 py-3 hover:bg-slate-50 dark:hover:bg-slate-800/70 transition-colors cursor-pointer flex items-start gap-3 group"
                >
                  <div
                    className={`w-10 h-10 rounded-lg border flex items-center justify-center shrink-0 mt-0.5 ${
                      ex.isFreeSample
                        ? 'bg-emerald-50 border-emerald-200 text-emerald-700 dark:bg-emerald-950/40 dark:border-emerald-800 dark:text-emerald-400'
                        : 'bg-amber-50 border-amber-200 text-amber-700 dark:bg-amber-950/40 dark:border-amber-800 dark:text-amber-400'
                    }`}
                  >
                    <FileCheck2 className="w-4.5 h-4.5" />
                  </div>
                  <div className="min-w-0 space-y-1">
                    <p className="text-[12.5px] font-semibold text-slate-900 dark:text-slate-100 group-hover:text-[#0F4C81] dark:group-hover:text-sky-300 leading-snug line-clamp-2">
                      {lang === 'vi' ? 'Cập nhật: ' : 'Updated: '}
                      {lang === 'en' && ex.titleEn ? ex.titleEn : ex.title}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 flex flex-wrap items-center gap-x-2 tabular-nums">
                      <span>{getQuestionCount(ex)} {lang === 'vi' ? 'câu hỏi' : 'questions'}</span>
                      {dateLabel !== '—' && <span>· {dateLabel}</span>}
                    </p>
                  </div>
                </button>
              );
            })
          )}
        </div>

        <div className="px-4 py-2.5 bg-slate-50 dark:bg-slate-800/50 border-t border-slate-200 dark:border-slate-700 flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
          <ShieldCheck className="w-3.5 h-3.5 text-[#0F4C81] dark:text-sky-400 shrink-0" />
          <span>
            {lang === 'vi' ? 'Đồng bộ trực tiếp từ ngân hàng đề thi' : 'Synced live from exam bank'}
          </span>
        </div>
      </div>
    </aside>
  );
};
