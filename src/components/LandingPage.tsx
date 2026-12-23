import React, { useMemo, useState } from 'react';
import { CheckCircle2, Lock, X } from 'lucide-react';
import type { Exam, ExamMode, Language, NewsItem, PlatformSettings, Question, UserProfile } from '../types';
import { getCopy } from '../lib/i18n';
import { formatCurrencyVND } from '../lib/firebase';
import { PORTAL_FIELDS, type PortalField } from '../lib/portalMenu';
import { PortalMenuBar } from './PortalMenuBar';
import { PortalFooter } from './PortalFooter';
import { PortalBanner } from './PortalBanner';
import { FeaturedExamsSection } from './FeaturedExamsSection';
import { CompactExamCatalog } from './CompactExamCatalog';
import { StudyPacksSection } from './StudyPacksSection';
import { NewsSection } from './NewsSection';
import { PublicExamBrowser, type PublicMenuFilter } from './PublicExamBrowser';
import type { StudyPack } from '../lib/studyPacks';
import {
  buildDefaultPricingPlans,
  type PricingPlan,
} from '../lib/pricingPlans';

interface LandingPageProps {
  lang: Language;
  isDark: boolean;
  onToggleTheme: () => void;
  onSignIn: () => void;
  onGoogleSignIn?: () => void;
  onOpenEmailAuth?: (mode: 'login' | 'register') => void;
  onSignOut?: () => void;
  profile?: UserProfile | null;
  isAuthenticated: boolean;
  canAccessPaid: boolean;
  authLoading: boolean;
  onEnterApp: () => void;
  onOpenCategory: (category: string, searchQuery?: string, label?: string, topicId?: string) => void;
  onStartExam: (exam: Exam, mode: ExamMode) => void;
  exams: Exam[];
  questions: Question[];
  news?: NewsItem[];
  settings: PlatformSettings;
  menuFields?: PortalField[];
  studyPacks?: StudyPack[];
  pricingPlans?: PricingPlan[];
  candidateBenefits?: string[];
}

export const LandingPage: React.FC<LandingPageProps> = ({
  lang,
  isDark,
  onToggleTheme,
  onSignIn,
  onGoogleSignIn,
  onOpenEmailAuth,
  onSignOut,
  profile = null,
  isAuthenticated,
  canAccessPaid,
  authLoading,
  onEnterApp,
  onOpenCategory,
  onStartExam,
  exams,
  questions,
  news = [],
  settings,
  menuFields,
  studyPacks,
  pricingPlans,
  candidateBenefits,
}) => {
  const t = getCopy(lang);
  const resolvedPlans = useMemo(
    () => (pricingPlans && pricingPlans.length > 0 ? pricingPlans : buildDefaultPricingPlans(settings)),
    [pricingPlans, settings]
  );
  const [activeMenuLabel, setActiveMenuLabel] = useState<string | null>(null);
  const [guestFilter, setGuestFilter] = useState<PublicMenuFilter | null>(null);
  const [lockedExamPrompt, setLockedExamPrompt] = useState<Exam | null>(null);

  const activeMenuFields = useMemo(
    () => (menuFields && menuFields.length > 0 ? menuFields : PORTAL_FIELDS),
    [menuFields]
  );

  const openPublicBrowser = (next: PublicMenuFilter) => {
    setGuestFilter(next);
    window.setTimeout(() => {
      document.getElementById('public-exam-browser')?.scrollIntoView({
        behavior: 'smooth',
        block: 'start',
      });
    }, 50);
  };

  const handleBrowseCategory = (category: string, searchQuery = '', label = '', topicId = '') => {
    setActiveMenuLabel(label || category || null);
    onOpenCategory(category, searchQuery, label, topicId);
    openPublicBrowser({
      category,
      searchQuery,
      label: label || category,
      topicId: topicId || undefined,
    });
  };

  const handleExamAction = (exam: Exam, mode: ExamMode) => {
    const isGroupRestricted = !!(exam.allowedGroupIds && exam.allowedGroupIds.length > 0);
    const unlocked = exam.isFreeSample || canAccessPaid;
    if ((!unlocked || isGroupRestricted) && !isAuthenticated) {
      setLockedExamPrompt(exam);
      return;
    }
    onStartExam(exam, mode);
  };

  const handleShowAllPublicExams = () => {
    setActiveMenuLabel(null);
    openPublicBrowser({
      category: '',
      searchQuery: '',
      label: lang === 'vi' ? 'Tất cả đề thi trên hệ thống' : 'All Published Exams',
    });
  };

  const handlePrimaryAction = () => {
    if (isAuthenticated) {
      onEnterApp();
    } else {
      onSignIn();
    }
  };

  const scrollToPricing = () => {
    document.getElementById('pricing')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F5F7FA] dark:bg-[#0F172A] text-slate-800 dark:text-slate-100 transition-colors">
      {/* Multi-level Field Menu Bar + Live Exam Counts + Live Clock Bar */}
      <PortalMenuBar
        lang={lang}
        isDark={isDark}
        onToggleTheme={onToggleTheme}
        onSelectHome={() => {
          setActiveMenuLabel(null);
          setGuestFilter(null);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onSelectPricing={scrollToPricing}
        onSelectNews={() => {
          document.getElementById('news')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }}
        newsCount={news.filter((n) => n.isPublished).length}
        onSelectMember={handlePrimaryAction}
        onSelectCategory={handleBrowseCategory}
        rightActionLabel={
          isAuthenticated
            ? profile?.role === 'admin' || profile?.role === 'instructor'
              ? lang === 'vi' ? 'Quản trị / TK' : 'Admin / Account'
              : lang === 'vi' ? 'Tài khoản' : 'Account'
            : t.signIn
        }
        onRightAction={handlePrimaryAction}
        activeMenuLabel={activeMenuLabel}
        exams={exams}
        fields={activeMenuFields}
      />

      <main className="flex-1">
        {/* Public Topic / Category Exam Browser (No Login Required) */}
        {guestFilter && (
          <PublicExamBrowser
            lang={lang}
            filter={guestFilter}
            exams={exams}
            questions={questions}
            menuFields={activeMenuFields}
            canAccessPaid={canAccessPaid}
            isAuthenticated={isAuthenticated}
            onStartExam={handleExamAction}
            onRequireAuth={(exam) => setLockedExamPrompt(exam)}
            onViewPricing={() => {
              setGuestFilter(null);
              scrollToPricing();
            }}
            onClearFilter={() => {
              setGuestFilter(null);
              setActiveMenuLabel(null);
            }}
            onShowAllExams={handleShowAllPublicExams}
          />
        )}

        {/* Prominent Full-Width Commercial Banner for Every Visitor */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-4 pb-6">
          <PortalBanner
            settings={settings}
            lang={lang}
            slim
            onViewPricing={scrollToPricing}
            primaryCtaLabel={isAuthenticated ? t.enterApp : t.heroCtaPrimary}
            onPrimaryCta={handlePrimaryAction}
          />
        </section>

        {/* New & Free Exams Highlight for Visitors */}
        <FeaturedExamsSection
          lang={lang}
          exams={exams}
          questions={questions}
          canAccessPaid={canAccessPaid}
          isAuthenticated={isAuthenticated}
          onStartExam={handleExamAction}
          onSignIn={onSignIn}
          onViewAll={handleShowAllPublicExams}
        />

        {/* Compact, Simple Multiple-Choice Exam List */}
        <CompactExamCatalog
          lang={lang}
          exams={exams}
          questions={questions}
          canAccessPaid={canAccessPaid}
          isAuthenticated={isAuthenticated}
          onStartExam={handleExamAction}
          onRequireAuth={(exam) => setLockedExamPrompt(exam)}
          onViewPricing={scrollToPricing}
        />

        {/* Dedicated Study Packages by Field & Province */}
        <StudyPacksSection
          lang={lang}
          exams={exams}
          questions={questions}
          menuFields={activeMenuFields}
          studyPacks={studyPacks}
          canAccessPaid={canAccessPaid}
          isAuthenticated={isAuthenticated}
          onBrowseCategory={handleBrowseCategory}
          onStartExam={handleExamAction}
          onSignIn={onSignIn}
          onViewPricing={scrollToPricing}
        />

        {/* News & Exam Guides Section */}
        <NewsSection
          lang={lang}
          news={news}
          exams={exams}
          onStartExam={(exam) => handleExamAction(exam, 'practice')}
        />

        {/* Compact Subscription Pricing Section */}
        <section
          id="pricing"
          className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-10 scroll-mt-16"
        >
          <div className="bg-white dark:bg-[#172033] border border-slate-200 dark:border-slate-700/80 rounded-xl p-4 sm:p-5 space-y-3.5">
            <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-slate-200 dark:border-slate-700/80 pb-2.5">
              <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
                <h2 className="font-display text-base sm:text-lg font-bold text-[#0F4C81] dark:text-slate-100">
                  {lang === 'vi' ? 'Gói cước học phí' : 'Subscription Plans'}
                </h2>
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  {lang === 'vi'
                    ? 'Kích hoạt thủ công, không tự động gia hạn'
                    : 'Manual activation · no auto-renewal'}
                </span>
              </div>
              <span className="text-[11px] font-medium text-amber-700 dark:text-amber-400 tabular-nums">
                Zalo / Hotline: {settings.contactZalo || settings.contactPhone}
              </span>
            </div>

            <div
              className={`grid grid-cols-1 sm:grid-cols-2 ${
                resolvedPlans.length >= 4 ? 'lg:grid-cols-4' : 'lg:grid-cols-3'
              } gap-3`}
            >
              {resolvedPlans.map((plan) => {
                const planBenefits =
                  lang === 'en' && plan.benefitsEn && plan.benefitsEn.length > 0
                    ? plan.benefitsEn
                    : plan.benefits || [];

                return (
                  <div
                    key={plan.id}
                    className={`rounded-lg p-3.5 border flex flex-col justify-between gap-2.5 ${
                      plan.featured
                        ? 'bg-[#EFF6FF] dark:bg-sky-950/35 border-[#0F4C81] dark:border-sky-400'
                        : 'bg-slate-50 dark:bg-slate-800/50 border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-display text-sm font-bold text-[#0F4C81] dark:text-slate-100 truncate">
                          {lang === 'en' ? plan.nameEn : plan.name}
                        </span>
                        {plan.badge && (
                          <span
                            className={`text-[10.5px] font-semibold shrink-0 ${
                              plan.featured
                                ? 'text-[#0F4C81] dark:text-sky-300'
                                : 'text-amber-700 dark:text-amber-400'
                            }`}
                          >
                            {lang === 'en' ? plan.badgeEn : plan.badge}
                          </span>
                        )}
                      </div>
                      <div className="flex items-baseline gap-1.5 tabular-nums">
                        <span className="font-display text-lg sm:text-xl font-bold text-slate-900 dark:text-white">
                          {formatCurrencyVND(plan.price)}
                        </span>
                        <span className="text-[11px] text-slate-500 dark:text-slate-400">
                          / {lang === 'en' ? plan.durationLabelEn : plan.durationLabel}
                        </span>
                      </div>
                      {plan.description && (
                        <p className="text-[11.5px] text-slate-600 dark:text-slate-300 leading-snug line-clamp-2">
                          {lang === 'en' ? plan.descriptionEn : plan.description}
                        </p>
                      )}
                      {planBenefits.length > 0 && (
                        <ul className="space-y-1 pt-1.5 border-t border-slate-200/80 dark:border-slate-700/80">
                          {planBenefits.map((benefit, idx) => (
                            <li
                              key={idx}
                              className="flex items-start gap-1.5 text-[11px] text-slate-700 dark:text-slate-200 leading-snug"
                            >
                              <CheckCircle2 className="w-3 h-3 text-[#0F4C81] dark:text-sky-400 shrink-0 mt-0.5" />
                              <span>{benefit}</span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={handlePrimaryAction}
                      className={`w-full py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                        plan.featured
                          ? 'bg-[#0F4C81] hover:bg-[#0B3C66] dark:bg-sky-600 dark:hover:bg-sky-500 text-white'
                          : 'bg-white dark:bg-[#172033] border border-slate-300 dark:border-slate-600 text-[#0F4C81] dark:text-slate-100 hover:border-[#0F4C81] dark:hover:border-sky-400'
                      }`}
                    >
                      {isAuthenticated
                        ? lang === 'vi'
                          ? 'Xem hướng dẫn kích hoạt'
                          : 'Activation Guide'
                        : lang === 'vi'
                          ? 'Đăng ký gói này'
                          : 'Select Plan'}
                    </button>
                  </div>
                );
              })}
            </div>

            {(settings.bankName || settings.bankAccountNumber) && (
              <p className="text-[11.5px] text-slate-600 dark:text-slate-400 text-center sm:text-left tabular-nums">
                {lang === 'vi' ? 'Chuyển khoản: ' : 'Bank transfer: '}
                <strong className="text-slate-900 dark:text-slate-100">
                  {[settings.bankName, settings.bankAccountNumber, settings.bankAccountOwner]
                    .filter(Boolean)
                    .join(' · ')}
                </strong>
                {lang === 'vi'
                  ? ' — ghi rõ email đăng ký và nhắn Zalo để kích hoạt nhanh.'
                  : ' — include your email and message Zalo for fast activation.'}
              </p>
            )}
          </div>
        </section>

        {/* Compact FAQ Section */}
        <section id="faq" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-8">
          <div className="bg-white dark:bg-[#172033] border border-slate-200 dark:border-slate-700/80 rounded-xl p-4 sm:p-5 space-y-2.5">
            <div className="flex flex-wrap items-baseline justify-between gap-2 pb-2 border-b border-slate-200 dark:border-slate-700/80">
              <h2 className="font-display text-base sm:text-lg font-bold text-[#0F4C81] dark:text-slate-100">
                Câu hỏi thường gặp
              </h2>
              <span className="text-xs text-slate-500 dark:text-slate-400">
                Nhấn vào câu hỏi để xem giải đáp
              </span>
            </div>

            <div className="divide-y divide-slate-200/80 dark:divide-slate-700/70">
              {[
                {
                  q: 'Chưa đăng ký tài khoản có làm đề miễn phí được không?',
                  a: 'Có. Bạn có thể xem toàn bộ danh sách đề và làm ngay các đề miễn phí không cần đăng nhập, vẫn được chấm điểm và xem giải thích chi tiết.',
                },
                {
                  q: 'Tài khoản trả phí kích hoạt như thế nào?',
                  a: `Đăng nhập hoặc đăng ký tài khoản, chọn gói 1 tháng / 3 tháng / 1 năm rồi chuyển khoản kèm email đăng ký hoặc nhắn Zalo ${settings.contactZalo || settings.contactPhone} để quản trị viên kích hoạt.`,
                },
                {
                  q: 'Mỗi gói tài liệu địa phương gồm những nội dung gì?',
                  a: 'Mỗi thẻ ở mục Gói tài liệu gom đúng bộ chuyên đề văn bản pháp luật liên quan và các đề thi tương ứng để bạn tra cứu nhanh theo kỳ thi.',
                },
                {
                  q: 'Có thể ôn thi trên điện thoại và xuất báo cáo điểm số không?',
                  a: 'Có. Giao diện tối ưu cho cả máy tính và điện thoại, đồng bộ thời gian thực và hỗ trợ xuất báo cáo Excel/PDF sau khi nộp bài.',
                },
                {
                  q: 'Phòng thi mô phỏng có chống gian lận không?',
                  a: 'Có. Chế độ thi thật có đồng hồ đếm ngược tự nộp bài, cảnh báo chuyển tab hoặc thoát toàn màn hình và lưu lịch sử vi phạm.',
                },
              ].map((item) => (
                <details key={item.q} className="group py-2.5">
                  <summary className="flex items-center justify-between gap-3 cursor-pointer list-none text-xs sm:text-sm font-semibold text-slate-800 dark:text-slate-100 hover:text-[#0F4C81] dark:hover:text-sky-300">
                    <span>{item.q}</span>
                    <span className="text-amber-600 dark:text-amber-400 text-base font-normal leading-none shrink-0 transition-transform group-open:rotate-45">
                      +
                    </span>
                  </summary>
                  <p className="mt-1.5 text-xs sm:text-[13px] text-slate-600 dark:text-slate-300 leading-relaxed pr-6">
                    {item.a}
                  </p>
                </details>
              ))}
            </div>
          </div>
        </section>
      </main>

      {/* 3-Column Commercial Portal Footer */}
      <PortalFooter
        settings={settings}
        lang={lang}
        examCount={exams.length}
        questionCount={questions.length}
        onOpenPricing={scrollToPricing}
      />

      {/* Paid Exam Auth Required Modal for Guests */}
      {lockedExamPrompt && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          onClick={(e) => {
            if (e.target === e.currentTarget) setLockedExamPrompt(null);
          }}
        >
          <div className="w-full max-w-md bg-white dark:bg-[#172033] border border-slate-200 dark:border-slate-700 rounded-2xl p-6 shadow-2xl space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="p-2 rounded-lg bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400">
                  <Lock className="w-4 h-4" />
                </span>
                <h3 className="font-display text-base sm:text-lg font-bold text-[#0F4C81] dark:text-slate-100">
                  {lang === 'vi' ? 'Cần đăng nhập / đăng ký' : 'Sign in required'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setLockedExamPrompt(null)}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              <p>
                {lockedExamPrompt.isFreeSample && lockedExamPrompt.allowedGroupIds?.length ? (
                  lang === 'vi' ? (
                    <>
                      Đề thi <strong className="text-slate-900 dark:text-white">{lockedExamPrompt.title}</strong> chỉ dành cho{' '}
                      <strong className="text-[#0F4C81] dark:text-sky-400">nhóm thành viên được phân quyền</strong>.
                    </>
                  ) : (
                    <>
                      <strong className="text-slate-900 dark:text-white">{lockedExamPrompt.titleEn || lockedExamPrompt.title}</strong> is restricted to{' '}
                      <strong className="text-[#0F4C81] dark:text-sky-400">specific member groups</strong>.
                    </>
                  )
                ) : lang === 'vi' ? (
                  <>
                    Đề thi <strong className="text-slate-900 dark:text-white">{lockedExamPrompt.title}</strong> thuộc nhóm{' '}
                    <strong className="text-amber-700 dark:text-amber-400">Trả phí</strong>.
                  </>
                ) : (
                  <>
                    <strong className="text-slate-900 dark:text-white">{lockedExamPrompt.titleEn || lockedExamPrompt.title}</strong> is a{' '}
                    <strong className="text-amber-700 dark:text-amber-400">Paid</strong> exam.
                  </>
                )}
              </p>
              <p className="text-xs">
                {lockedExamPrompt.isFreeSample && lockedExamPrompt.allowedGroupIds?.length
                  ? lang === 'vi'
                    ? 'Vui lòng đăng nhập hoặc đăng ký tài khoản để hệ thống kiểm tra quyền truy cập theo nhóm thành viên của bạn.'
                    : 'Please sign in or register so we can verify your member group access.'
                  : lang === 'vi'
                    ? 'Vui lòng đăng nhập hoặc đăng ký tài khoản (bằng Google hoặc email), sau đó kích hoạt gói cước để mở khóa toàn bộ đề thi trả phí.'
                    : 'Please sign in or register (with Google or email) and activate a subscription plan to unlock all paid exams.'}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  setLockedExamPrompt(null);
                  if (onOpenEmailAuth) onOpenEmailAuth('login');
                  else onSignIn();
                }}
                className="flex-1 min-w-[120px] py-2 px-4 text-xs sm:text-sm font-semibold rounded-lg bg-[#0F4C81] hover:bg-[#0B3C66] dark:bg-sky-600 dark:hover:bg-sky-500 text-white cursor-pointer"
              >
                {lang === 'vi' ? 'Đăng nhập' : 'Sign in'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setLockedExamPrompt(null);
                  if (onOpenEmailAuth) onOpenEmailAuth('register');
                  else onSignIn();
                }}
                className="flex-1 min-w-[120px] py-2 px-4 text-xs sm:text-sm font-semibold rounded-lg border border-[#0F4C81] dark:border-sky-400 text-[#0F4C81] dark:text-sky-300 hover:bg-[#EFF6FF] dark:hover:bg-sky-950/40 cursor-pointer"
              >
                {lang === 'vi' ? 'Đăng ký tài khoản' : 'Register'}
              </button>
            </div>

            <button
              type="button"
              onClick={() => {
                setLockedExamPrompt(null);
                scrollToPricing();
              }}
              className="w-full text-center text-xs font-semibold text-amber-700 dark:text-amber-400 hover:underline cursor-pointer"
            >
              {lang === 'vi' ? 'Xem các gói cước học phí →' : 'View subscription plans →'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
