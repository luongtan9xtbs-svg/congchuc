import React, { useEffect, useMemo, useState } from 'react';
import {
  BarChart3,
  BookOpen,
  Check,
  Clock,
  Copy,
  CreditCard,
  History,
  LayoutDashboard,
  Lock,
  LogOut,
  Menu,
  Moon,
  Newspaper,
  Play,
  Search,
  Settings,
  ShieldCheck,
  Sun,
  User,
  Users,
  X,
} from 'lucide-react';
import type {
  Exam,
  ExamAttempt,
  ExamMode,
  Language,
  ManualGrant,
  NewsItem,
  ParsedQuestionDraft,
  PlanKey,
  PlatformSettings,
  Question,
  Role,
  UserProfile,
} from '../types';
import { PLAN_META, SUBJECT_CATEGORIES } from '../types';
import { getCopy } from '../lib/i18n';
import {
  formatCurrencyVND,
  formatDateShort,
  formatDateTime,
  formatDuration,
  toDate,
  isSubscriptionActive,
} from '../lib/firebase';
import { AdminPanel } from './AdminPanel';
import { PortalMenuBar } from './PortalMenuBar';
import { PortalFooter } from './PortalFooter';
import { PortalBanner } from './PortalBanner';
import { NewsSection } from './NewsSection';
import { NewExamBadge, getNewExamIds } from './NewExamBadge';
import type { StudyPack } from '../lib/studyPacks';
import {
  DEFAULT_MEMBER_GROUPS,
  getGroupNames,
  type MemberGroup,
} from '../lib/memberGroups';
import {
  buildDefaultPricingPlans,
  DEFAULT_CANDIDATE_BENEFITS_EN,
  DEFAULT_CANDIDATE_BENEFITS_VI,
  type PricingPlan,
} from '../lib/pricingPlans';
import {
  examMatchesTopic,
  findMenuTopicInfo,
  getMenuCategories,
  PORTAL_FIELDS,
  type PortalField,
} from '../lib/portalMenu';

type NavView = 'overview' | 'exams' | 'news' | 'history' | 'subscription' | 'admin' | 'profile';

interface DashboardAppProps {
  profile: UserProfile;
  exams: Exam[];
  questions: Question[];
  myAttempts: ExamAttempt[];
  allUsers: UserProfile[];
  allAttempts: ExamAttempt[];
  manualGrants: ManualGrant[];
  settings: PlatformSettings;
  lang: Language;
  isDark: boolean;
  onToggleTheme: () => void;
  onSignOut: () => void;
  onStartExam: (exam: Exam, mode: ExamMode) => void;
  onViewAttemptReport: (attempt: ExamAttempt) => void;
  onUpdateProfile: (patch: { displayName: string; phone: string }) => Promise<void>;
  onUpdateUserAdmin: (
    uid: string,
    patch: {
      role?: Role;
      plan?: PlanKey;
      subscriptionStatus?: UserProfile['subscriptionStatus'];
      addDays?: number;
      groupIds?: string[];
      note?: string;
    }
  ) => Promise<void>;
  onCreateGrant: (data: {
    email: string;
    displayName: string;
    phone: string;
    role: Role;
    plan: Exclude<PlanKey, 'none'>;
    groupIds?: string[];
    note: string;
  }) => Promise<void>;
  onDeleteGrant: (id: string) => Promise<void>;
  onSaveExam: (
    exam: Omit<Exam, 'id' | 'createdBy' | 'createdAt' | 'updatedAt' | 'questionCount'>,
    existingId?: string
  ) => Promise<string>;
  onDeleteExam: (examId: string) => Promise<void>;
  onSaveQuestion: (
    data: Omit<Question, 'id' | 'createdBy' | 'createdAt' | 'updatedAt'>,
    existingId?: string
  ) => Promise<void>;
  onDeleteQuestion: (questionId: string, examId: string) => Promise<void>;
  onSaveBulkQuestions: (examId: string, drafts: ParsedQuestionDraft[]) => Promise<void>;
  onSeedSampleData: () => Promise<void>;
  onSaveSettings: (patch: Omit<PlatformSettings, 'updatedAt'>) => Promise<void>;
  menuFields?: PortalField[];
  onSaveMenuFields?: (fields: PortalField[]) => Promise<void>;
  onResetMenuFields?: () => Promise<void>;
  news?: NewsItem[];
  onSaveNews?: (
    data: Omit<NewsItem, 'id' | 'createdBy' | 'authorName' | 'createdAt' | 'updatedAt'>,
    existingId?: string
  ) => Promise<void>;
  onDeleteNews?: (id: string) => Promise<void>;
  onSeedSampleNews?: () => Promise<void>;
  studyPacks?: StudyPack[];
  onSaveStudyPacks?: (packs: StudyPack[]) => Promise<void>;
  onResetStudyPacks?: () => Promise<void>;
  pricingPlans?: PricingPlan[];
  candidateBenefits?: string[];
  onSavePlansConfig?: (plans: PricingPlan[], benefits: string[]) => Promise<void>;
  onResetPlansConfig?: () => Promise<void>;
  memberGroups?: MemberGroup[];
  onSaveMemberGroups?: (groups: MemberGroup[]) => Promise<void>;
  onResetMemberGroups?: () => Promise<void>;
  accessNotice?: string | null;
  onClearAccessNotice?: () => void;
  emailVerified?: boolean;
  onResendVerification?: () => Promise<boolean>;
  initialMenuFilter?: { category: string; searchQuery: string; label: string; topicId?: string } | null;
  onClearInitialMenuFilter?: () => void;
  onGoHome?: () => void;
}

export const DashboardApp: React.FC<DashboardAppProps> = ({
  profile,
  exams,
  questions,
  myAttempts,
  allUsers,
  allAttempts,
  manualGrants,
  settings,
  lang,
  isDark,
  onToggleTheme,
  onSignOut,
  onStartExam,
  onViewAttemptReport,
  onUpdateProfile,
  onUpdateUserAdmin,
  onCreateGrant,
  onDeleteGrant,
  onSaveExam,
  onDeleteExam,
  onSaveQuestion,
  onDeleteQuestion,
  onSaveBulkQuestions,
  onSeedSampleData,
  onSaveSettings,
  menuFields,
  onSaveMenuFields,
  onResetMenuFields,
  news = [],
  onSaveNews,
  onDeleteNews,
  onSeedSampleNews,
  studyPacks,
  onSaveStudyPacks,
  onResetStudyPacks,
  pricingPlans,
  candidateBenefits,
  onSavePlansConfig,
  onResetPlansConfig,
  memberGroups = DEFAULT_MEMBER_GROUPS,
  onSaveMemberGroups,
  onResetMemberGroups,
  accessNotice = null,
  onClearAccessNotice,
  emailVerified = true,
  onResendVerification,
  initialMenuFilter,
  onClearInitialMenuFilter,
  onGoHome,
}) => {
  const t = getCopy(lang);
  const resolvedPlans = useMemo(
    () => (pricingPlans && pricingPlans.length > 0 ? pricingPlans : buildDefaultPricingPlans(settings)),
    [pricingPlans, settings]
  );
  const resolvedBenefits = useMemo(() => {
    if (candidateBenefits && candidateBenefits.length > 0) return candidateBenefits;
    return lang === 'en' ? DEFAULT_CANDIDATE_BENEFITS_EN : DEFAULT_CANDIDATE_BENEFITS_VI;
  }, [candidateBenefits, lang]);
  const activeMenuFields = useMemo(
    () => (menuFields && menuFields.length > 0 ? menuFields : PORTAL_FIELDS),
    [menuFields]
  );
  const availableCategories = useMemo(
    () => getMenuCategories(activeMenuFields, SUBJECT_CATEGORIES),
    [activeMenuFields]
  );
  const [view, setView] = useState<NavView>('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Filters
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [levelFilter, setLevelFilter] = useState('all');
  const [accessFilter, setAccessFilter] = useState<'all' | 'free' | 'paid'>('all');
  const [activeMenuLabel, setActiveMenuLabel] = useState<string | null>(null);
  const [topicIdFilter, setTopicIdFilter] = useState<string | null>(null);

  useEffect(() => {
    if (initialMenuFilter) {
      if (initialMenuFilter.topicId) {
        setTopicIdFilter(initialMenuFilter.topicId);
        setCategoryFilter('all');
        setSearch('');
      } else {
        setTopicIdFilter(null);
        setCategoryFilter(initialMenuFilter.category || 'all');
        setSearch(initialMenuFilter.searchQuery || '');
      }
      setActiveMenuLabel(initialMenuFilter.label || initialMenuFilter.category || null);
      setView('exams');
      onClearInitialMenuFilter?.();
    }
  }, [initialMenuFilter, onClearInitialMenuFilter]);

  // Copy helper
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const copyText = (key: string, text: string) => {
    void navigator.clipboard.writeText(text);
    setCopiedKey(key);
    window.setTimeout(() => setCopiedKey(null), 1800);
  };

  // Profile form
  const [editName, setEditName] = useState(profile.displayName);
  const [editPhone, setEditPhone] = useState(profile.phone || '');
  const [profileSaved, setProfileSaved] = useState(false);
  const [verifySending, setVerifySending] = useState(false);
  const [verifySent, setVerifySent] = useState(false);

  const canManage = profile.role === 'admin' || profile.role === 'instructor';
  const activeSub = isSubscriptionActive(profile);

  const roleLabel =
    profile.role === 'admin'
      ? t.roleAdmin
      : profile.role === 'instructor'
        ? t.roleInstructor
        : t.roleStudent;

  const navItems: Array<{ id: NavView; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    { id: 'overview', label: t.menuOverview, icon: LayoutDashboard },
    { id: 'exams', label: t.menuExams, icon: BookOpen },
    { id: 'news', label: lang === 'vi' ? 'Tin tức' : 'News', icon: Newspaper },
    { id: 'history', label: t.menuHistory, icon: History },
    { id: 'subscription', label: t.menuSubscription, icon: CreditCard },
    ...(canManage ? [{ id: 'admin' as NavView, label: t.menuAdmin, icon: Settings }] : []),
    { id: 'profile', label: t.menuProfile, icon: User },
  ];

  const publishedExams = useMemo(
    () => (canManage ? exams : exams.filter((e) => e.isPublished)),
    [canManage, exams]
  );

  const newExamIds = useMemo(() => getNewExamIds(publishedExams), [publishedExams]);

  const freeExamCount = useMemo(
    () => publishedExams.filter((e) => e.isFreeSample).length,
    [publishedExams]
  );
  const paidExamCount = publishedExams.length - freeExamCount;

  const filteredExams = useMemo(() => {
    const q = search.trim().toLowerCase();
    const topicInfo = topicIdFilter ? findMenuTopicInfo(topicIdFilter, activeMenuFields) : null;
    return publishedExams
      .filter((ex) => {
        if (accessFilter === 'free' && !ex.isFreeSample) return false;
        if (accessFilter === 'paid' && ex.isFreeSample) return false;
        if (topicInfo) {
          if (!examMatchesTopic(ex, topicInfo.item)) return false;
        } else if (categoryFilter !== 'all' && ex.category !== categoryFilter) {
          return false;
        }
        if (levelFilter !== 'all' && ex.difficulty !== levelFilter) return false;
        if (!q) return true;
        return (
          ex.title.toLowerCase().includes(q) ||
          ex.category.toLowerCase().includes(q) ||
          (ex.description || '').toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        const bt = toDate(b.createdAt)?.getTime() || toDate(b.updatedAt)?.getTime() || 0;
        const at = toDate(a.createdAt)?.getTime() || toDate(a.updatedAt)?.getTime() || 0;
        if (bt !== at) return bt - at;
        return a.title.localeCompare(b.title, 'vi');
      });
  }, [accessFilter, activeMenuFields, categoryFilter, levelFilter, publishedExams, search, topicIdFilter]);

  const myAvgScore = useMemo(
    () =>
      myAttempts.length > 0
        ? myAttempts.reduce((acc, a) => acc + a.score, 0) / myAttempts.length
        : 0,
    [myAttempts]
  );

  const myPassRate = useMemo(
    () =>
      myAttempts.length > 0
        ? (myAttempts.filter((a) => a.passed).length / myAttempts.length) * 100
        : 0,
    [myAttempts]
  );

  const sidebarContent = (
    <div className="flex flex-col h-full">
      <div className="h-16 px-5 flex items-center justify-between border-b border-slate-200 dark:border-slate-800 shrink-0">
        <span className="font-display text-lg font-bold tracking-tight text-[#0F4C81] dark:text-[#38BDF8] whitespace-nowrap">
          {settings.brandName || t.brand}
        </span>
        <button
          onClick={() => setMobileMenuOpen(false)}
          className="lg:hidden p-1.5 text-slate-500 cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = view === item.id;
          return (
            <button
              key={item.id}
              onClick={() => {
                setView(item.id);
                setMobileMenuOpen(false);
              }}
              className={`w-full flex items-center gap-3 px-3 py-2.5 text-sm font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                active
                  ? 'bg-[#0F4C81] text-white dark:bg-[#0284C7]'
                  : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}
      </nav>

      <div className="p-4 border-t border-slate-200 dark:border-slate-800 space-y-3 shrink-0">
        <div className="space-y-0.5">
          <p className="text-sm font-semibold text-[#0F172A] dark:text-white truncate">
            {profile.displayName}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
            {roleLabel} · {PLAN_META[profile.plan]?.[lang]}
          </p>
        </div>

        <div className="flex items-center text-xs text-slate-600 dark:text-slate-400">
          <button
            onClick={onToggleTheme}
            className="w-full inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-md border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            {isDark ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
            {isDark ? t.lightMode : t.darkMode}
          </button>
        </div>

        <button
          onClick={onSignOut}
          className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
        >
          <LogOut className="w-3.5 h-3.5" />
          {t.signOut}
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F8FAFC] dark:bg-[#0B1120] text-[#0F172A] dark:text-[#F1F5F9] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 bg-white dark:bg-[#111827] border-r border-slate-200 dark:border-slate-800 shrink-0 sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden bg-slate-950/60 flex">
          <div className="w-72 max-w-[85vw] bg-white dark:bg-[#111827] h-full shadow-xl">
            {sidebarContent}
          </div>
          <div className="flex-1" onClick={() => setMobileMenuOpen(false)} />
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Multi-row Category Menu + Submenu Dropdowns + Clock Bar */}
        <PortalMenuBar
          lang={lang}
          isDark={isDark}
          onToggleTheme={onToggleTheme}
          onSelectHome={() => {
            if (onGoHome) {
              onGoHome();
              return;
            }
            setActiveMenuLabel(null);
            setTopicIdFilter(null);
            setCategoryFilter('all');
            setSearch('');
            setView('overview');
          }}
          onSelectPricing={() => setView('subscription')}
          onSelectNews={() => setView('news')}
          newsCount={news.filter((n) => n.isPublished).length}
          onSelectMember={() => setView('profile')}
          onSelectCategory={(category, searchQuery = '', label = '', topicId = '') => {
            if (topicId) {
              setTopicIdFilter(topicId);
              setCategoryFilter('all');
              setSearch('');
            } else {
              setTopicIdFilter(null);
              setCategoryFilter(category || 'all');
              setSearch(searchQuery);
            }
            setActiveMenuLabel(label || category || null);
            setView('exams');
          }}
          rightActionLabel={t.browseExams}
          onRightAction={() => {
            setActiveMenuLabel(null);
            setTopicIdFilter(null);
            setCategoryFilter('all');
            setSearch('');
            setView('exams');
          }}
          activeMenuLabel={activeMenuLabel}
          exams={publishedExams}
          fields={activeMenuFields}
        />

        {/* Mobile sidebar trigger bar */}
        <div className="lg:hidden bg-white dark:bg-[#111827] border-b border-slate-200 dark:border-slate-800 px-4 py-2 flex items-center justify-between">
          <button
            onClick={() => setMobileMenuOpen(true)}
            className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
          >
            <Menu className="w-4 h-4" />
            <span>{navItems.find((n) => n.id === view)?.label}</span>
          </button>
          <span className="text-xs text-slate-500 truncate max-w-[55vw]">{profile.displayName}</span>
        </div>

        <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-8">
          {/* Subscription Notice Banner for inactive students */}
          {!activeSub && view !== 'subscription' && view !== 'admin' && (
            <div className="mb-6 p-4 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 text-sm text-amber-900 dark:text-amber-200">
                <Lock className="w-4 h-4 shrink-0" />
                <span>{t.lockedPlanNotice}</span>
              </div>
              <button
                onClick={() => setView('subscription')}
                className="px-3.5 py-1.5 text-xs font-semibold text-amber-950 dark:text-amber-100 border border-amber-400 dark:border-amber-700 rounded-lg hover:bg-amber-100 dark:hover:bg-amber-900/40 whitespace-nowrap cursor-pointer"
              >
                {t.activateNow}
              </button>
            </div>
          )}

          {/* Email Verification Notice for Email/Password accounts */}
          {!emailVerified && onResendVerification && (
            <div className="mb-6 p-3.5 rounded-xl bg-sky-50 dark:bg-sky-950/30 border border-sky-200 dark:border-sky-900 flex flex-wrap items-center justify-between gap-3 text-xs sm:text-sm text-sky-900 dark:text-sky-200">
              <span>
                {lang === 'vi'
                  ? `Email ${profile.email} chưa được xác thực. Vui lòng kiểm tra hộp thư để xác thực tài khoản và bảo mật khi kích hoạt gói.`
                  : `Email ${profile.email} is not verified yet. Please check your inbox to verify your account.`}
              </span>
              <button
                type="button"
                disabled={verifySending || verifySent}
                onClick={async () => {
                  setVerifySending(true);
                  const ok = await onResendVerification();
                  setVerifySending(false);
                  if (ok) setVerifySent(true);
                }}
                className="px-3 py-1.5 text-xs font-semibold rounded-lg border border-sky-400 dark:border-sky-700 hover:bg-sky-100 dark:hover:bg-sky-900/40 whitespace-nowrap disabled:opacity-60 cursor-pointer"
              >
                {verifySent
                  ? lang === 'vi' ? 'Đã gửi lại email' : 'Verification sent'
                  : verifySending
                    ? lang === 'vi' ? 'Đang gửi...' : 'Sending...'
                    : lang === 'vi' ? 'Gửi lại email xác thực' : 'Resend email'}
              </button>
            </div>
          )}

          {/* Locked Account Warning */}
          {profile.subscriptionStatus === 'locked' && (
            <div className="mb-6 p-4 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-300 dark:border-red-900 text-sm text-red-800 dark:text-red-200">
              {lang === 'vi'
                ? 'Tài khoản của bạn hiện đang tạm khóa bởi quản trị viên. Vui lòng liên hệ Hotline/Zalo để được hỗ trợ.'
                : 'Your account is temporarily locked by an administrator. Please contact support.'}
            </div>
          )}

          {/* Group / Exam Access Notice */}
          {accessNotice && (
            <div className="mb-6 flex items-start justify-between gap-3 p-4 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-800 text-sm text-amber-900 dark:text-amber-200">
              <span>{accessNotice}</span>
              {onClearAccessNotice && (
                <button
                  type="button"
                  onClick={onClearAccessNotice}
                  className="p-0.5 text-amber-700 dark:text-amber-300 hover:opacity-75 cursor-pointer shrink-0"
                  aria-label="Đóng"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          )}

          {/* VIEW: OVERVIEW */}
          {view === 'overview' && (
            <div className="space-y-8">
              <PortalBanner
                settings={settings}
                lang={lang}
                compact
                onViewPricing={() => setView('subscription')}
                primaryCtaLabel={t.browseExams}
                onPrimaryCta={() => setView('exams')}
              />

              <div className="space-y-1">
                <h2 className="font-display text-xl sm:text-2xl font-bold tracking-tight">
                  {t.welcome}, {profile.displayName}
                </h2>
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  {roleLabel} · {profile.email}
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-px bg-slate-200 dark:bg-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
                <div className="bg-white dark:bg-[#111827] p-5 space-y-1">
                  <p className="text-xs text-slate-500 dark:text-slate-400">{t.attemptsDone}</p>
                  <p className="font-mono text-2xl font-bold tabular-nums">{myAttempts.length}</p>
                </div>
                <div className="bg-white dark:bg-[#111827] p-5 space-y-1">
                  <p className="text-xs text-slate-500 dark:text-slate-400">{t.avgScore}</p>
                  <p className="font-mono text-2xl font-bold text-[#0F4C81] dark:text-[#38BDF8] tabular-nums">
                    {myAvgScore.toFixed(2)}
                  </p>
                </div>
                <div className="bg-white dark:bg-[#111827] p-5 space-y-1">
                  <p className="text-xs text-slate-500 dark:text-slate-400">{t.passRate}</p>
                  <p className="font-mono text-2xl font-bold text-emerald-700 dark:text-emerald-400 tabular-nums">
                    {myPassRate.toFixed(0)}%
                  </p>
                </div>
                <div className="bg-white dark:bg-[#111827] p-5 space-y-1">
                  <p className="text-xs text-slate-500 dark:text-slate-400">{t.planStatus}</p>
                  <p className="font-display text-lg font-bold">
                    {canManage ? roleLabel : PLAN_META[profile.plan]?.[lang]}
                  </p>
                  {!canManage && profile.subscriptionExpiresAt ? (
                    <p className="text-xs text-slate-500 tabular-nums">
                      {t.expiresOn}: {formatDateShort(profile.subscriptionExpiresAt, lang)}
                    </p>
                  ) : null}
                </div>
              </div>

              {/* Recent Attempts */}
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-lg font-bold">{t.recentAttempts}</h2>
                  {myAttempts.length > 0 && (
                    <button
                      onClick={() => setView('history')}
                      className="text-xs font-medium text-[#0F4C81] dark:text-[#38BDF8] hover:underline cursor-pointer"
                    >
                      {lang === 'vi' ? 'Xem tất cả' : 'View all'}
                    </button>
                  )}
                </div>

                {myAttempts.length === 0 ? (
                  <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-8 text-center space-y-4">
                    <BarChart3 className="w-8 h-8 text-slate-400 mx-auto" />
                    <p className="text-sm text-slate-600 dark:text-slate-400 max-w-md mx-auto">
                      {t.noAttemptsYet}
                    </p>
                    <button
                      onClick={() => setView('exams')}
                      className="px-5 py-2.5 text-sm font-semibold text-white bg-[#0F4C81] dark:bg-[#0284C7] rounded-lg cursor-pointer"
                    >
                      {t.browseExams}
                    </button>
                  </div>
                ) : (
                  <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead className="bg-slate-50 dark:bg-slate-900/70 text-xs text-slate-500 border-b border-slate-200 dark:border-slate-800">
                        <tr>
                          <th className="text-left px-4 py-3">{lang === 'vi' ? 'Đề thi' : 'Exam'}</th>
                          <th className="text-left px-4 py-3">{lang === 'vi' ? 'Chế độ' : 'Mode'}</th>
                          <th className="text-right px-4 py-3">{lang === 'vi' ? 'Điểm' : 'Score'}</th>
                          <th className="text-right px-4 py-3">{lang === 'vi' ? 'Thời gian' : 'Time'}</th>
                          <th className="text-right px-4 py-3">{lang === 'vi' ? 'Ngày nộp' : 'Date'}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                        {myAttempts.slice(0, 6).map((a) => (
                          <tr
                            key={a.id}
                            onClick={() => onViewAttemptReport(a)}
                            className="hover:bg-slate-50 dark:hover:bg-slate-800/40 cursor-pointer"
                          >
                            <td className="px-4 py-3 font-medium">{a.examTitle}</td>
                            <td className="px-4 py-3 text-xs text-slate-500">
                              {a.mode === 'exam' ? t.startExam : t.startPractice}
                            </td>
                            <td className="px-4 py-3 text-right font-mono font-bold tabular-nums">
                              <span className={a.passed ? 'text-emerald-700 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'}>
                                {a.score.toFixed(2)}
                              </span>
                            </td>
                            <td className="px-4 py-3 text-right font-mono text-xs tabular-nums">
                              {formatDuration(a.timeSpentSeconds)}
                            </td>
                            <td className="px-4 py-3 text-right font-mono text-xs tabular-nums text-slate-500">
                              {formatDateTime(a.submittedAt, lang)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* VIEW: EXAM LIBRARY */}
          {view === 'exams' && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 tabular-nums">
                  {lang === 'vi'
                    ? `Hiện có ${publishedExams.length} đề thi: ${freeExamCount} miễn phí · ${paidExamCount} trả phí`
                    : `${publishedExams.length} exams: ${freeExamCount} free · ${paidExamCount} paid`}
                </p>
                <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg text-xs">
                  {([
                    { id: 'all', label: lang === 'vi' ? `Tất cả (${publishedExams.length})` : `All (${publishedExams.length})` },
                    { id: 'free', label: lang === 'vi' ? `Miễn phí (${freeExamCount})` : `Free (${freeExamCount})` },
                    { id: 'paid', label: lang === 'vi' ? `Trả phí (${paidExamCount})` : `Paid (${paidExamCount})` },
                  ] as const).map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setAccessFilter(tab.id)}
                      className={`px-3 py-1.5 rounded-md font-medium transition-colors whitespace-nowrap tabular-nums cursor-pointer ${
                        accessFilter === tab.id
                          ? 'bg-white dark:bg-[#111827] text-[#0F4C81] dark:text-[#38BDF8] shadow-sm font-semibold'
                          : 'text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <div className="relative flex-1 min-w-[220px]">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder={t.searchExams}
                    className="w-full pl-9 pr-3 py-2 text-sm bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-700 rounded-lg"
                  />
                </div>
                <select
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value)}
                  className="px-3 py-2 text-sm bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-700 rounded-lg"
                >
                  <option value="all">{t.allCategories}</option>
                  {availableCategories.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
                <select
                  value={levelFilter}
                  onChange={(e) => setLevelFilter(e.target.value)}
                  className="px-3 py-2 text-sm bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-700 rounded-lg"
                >
                  <option value="all">{t.allLevels}</option>
                  <option value="easy">{t.easy}</option>
                  <option value="medium">{t.medium}</option>
                  <option value="hard">{t.hard}</option>
                </select>
                {(topicIdFilter || categoryFilter !== 'all' || search || levelFilter !== 'all' || accessFilter !== 'all') && (
                  <button
                    type="button"
                    onClick={() => {
                      setTopicIdFilter(null);
                      setActiveMenuLabel(null);
                      setCategoryFilter('all');
                      setSearch('');
                      setLevelFilter('all');
                      setAccessFilter('all');
                    }}
                    className="px-3 py-2 text-xs font-medium text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    {lang === 'vi' ? 'Xóa bộ lọc' : 'Clear filters'}
                  </button>
                )}
              </div>
              {topicIdFilter && activeMenuLabel && (
                <p className="text-xs text-[#0F4C81] dark:text-sky-400">
                  {lang === 'vi' ? 'Đang lọc theo chủ đề menu:' : 'Filtered by menu topic:'}{' '}
                  <strong>{activeMenuLabel}</strong>
                </p>
              )}

              {filteredExams.length === 0 ? (
                <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-10 text-center space-y-4">
                  <BookOpen className="w-8 h-8 text-slate-400 mx-auto" />
                  <p className="text-sm text-slate-600 dark:text-slate-400">{t.noExamsFound}</p>
                  {canManage && (
                    <button
                      onClick={() => setView('admin')}
                      className="px-4 py-2 text-sm font-semibold text-white bg-[#0F4C81] dark:bg-[#0284C7] rounded-lg cursor-pointer"
                    >
                      {t.menuAdmin}
                    </button>
                  )}
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  {filteredExams.map((ex) => {
                    const unlocked = activeSub || ex.isFreeSample;
                    const qCount = questions.filter((q) => q.examId === ex.id).length || ex.questionCount;
                    return (
                      <div
                        key={ex.id}
                        className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-col justify-between gap-4"
                      >
                        <div className="space-y-2">
                          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                            <span>
                              {ex.category} ·{' '}
                              {ex.difficulty === 'easy' ? t.easy : ex.difficulty === 'hard' ? t.hard : t.medium}
                            </span>
                            <span
                              className={`inline-flex items-center gap-1 font-semibold whitespace-nowrap ${
                                ex.isFreeSample
                                  ? 'text-emerald-700 dark:text-emerald-400'
                                  : 'text-amber-700 dark:text-amber-400'
                              }`}
                            >
                              {!ex.isFreeSample && !unlocked && <Lock className="w-3 h-3" />}
                              {ex.isFreeSample
                                ? lang === 'vi' ? 'Miễn phí' : 'Free'
                                : lang === 'vi' ? 'Trả phí' : 'Paid'}
                            </span>
                          </div>
                          <h3 className="font-display text-base font-bold text-[#0F172A] dark:text-white leading-snug">
                            <span className="align-middle">{lang === 'en' && ex.titleEn ? ex.titleEn : ex.title}</span>
                            {newExamIds.has(ex.id) && (
                              <NewExamBadge lang={lang} className="ml-2" />
                            )}
                          </h3>
                          {ex.description && (
                            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                              {ex.description}
                            </p>
                          )}
                          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500 dark:text-slate-400 pt-1 tabular-nums">
                            <span className="inline-flex items-center gap-1">
                              <Clock className="w-3.5 h-3.5" /> {ex.durationMinutes} {t.minutes}
                            </span>
                            <span>{qCount} {t.questions}</span>
                            <span>{t.passingScore}: {ex.passingScore}/10</span>
                            {ex.requireFullscreen && (
                              <span className="inline-flex items-center gap-1 text-slate-600 dark:text-slate-300">
                                <ShieldCheck className="w-3.5 h-3.5" /> Anti-cheat
                              </span>
                            )}
                          </div>
                          {ex.allowedGroupIds && ex.allowedGroupIds.length > 0 && (() => {
                            const names = getGroupNames(ex.allowedGroupIds, memberGroups);
                            return names.length > 0 ? (
                              <p className="inline-flex items-center gap-1 text-[11px] font-medium text-amber-700 dark:text-amber-400">
                                <Users className="w-3 h-3 shrink-0" />
                                <span>{lang === 'vi' ? 'Nhóm được làm:' : 'Groups:'} {names.join(', ')}</span>
                              </p>
                            ) : null;
                          })()}
                        </div>

                        {ex.isFreeSample ? (
                          <div className="pt-3 border-t border-slate-100 dark:border-slate-800">
                            <button
                              type="button"
                              onClick={() => onStartExam(ex, 'exam')}
                              className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-[#0F4C81] hover:bg-[#0B3C66] dark:bg-sky-600 dark:hover:bg-sky-500 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                            >
                              <Play className="w-3.5 h-3.5" />
                              {lang === 'vi' ? 'Bắt đầu làm bài' : 'Start Exam'}
                            </button>
                          </div>
                        ) : (
                          <div className="pt-3 border-t border-slate-100 dark:border-slate-800">
                            <button
                              type="button"
                              onClick={() => {
                                if (unlocked && profile.subscriptionStatus !== 'locked') {
                                  onStartExam(ex, 'exam');
                                } else {
                                  setView('subscription');
                                }
                              }}
                              className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-amber-800 dark:text-amber-300 bg-amber-50 hover:bg-amber-100 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900 rounded-lg cursor-pointer"
                            >
                              {unlocked && profile.subscriptionStatus !== 'locked' ? (
                                <Play className="w-3.5 h-3.5" />
                              ) : (
                                <Lock className="w-3.5 h-3.5" />
                              )}
                              {lang === 'vi' ? 'Trả phí' : 'Paid'}
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* VIEW: NEWS */}
          {view === 'news' && (
            <div className="-mx-4 sm:-mx-6 lg:-mx-8">
              <NewsSection
                lang={lang}
                news={news}
                exams={publishedExams}
                defaultShowAll
                onStartExam={(ex) => {
                  if (activeSub || ex.isFreeSample) {
                    onStartExam(ex, 'exam');
                  } else {
                    setView('subscription');
                  }
                }}
              />
            </div>
          )}

          {/* VIEW: MY HISTORY */}
          {view === 'history' && (
            <div className="space-y-4">
              <h1 className="font-display text-2xl font-bold">{t.menuHistory}</h1>
              {myAttempts.length === 0 ? (
                <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-10 text-center text-sm text-slate-500">
                  {t.noAttemptsYet}
                </div>
              ) : (
                <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead className="bg-slate-50 dark:bg-slate-900/70 text-xs text-slate-500 border-b border-slate-200 dark:border-slate-800">
                      <tr>
                        <th className="text-left px-4 py-3">{lang === 'vi' ? 'Đề thi' : 'Exam'}</th>
                        <th className="text-left px-4 py-3">{lang === 'vi' ? 'Chuyên đề' : 'Subject'}</th>
                        <th className="text-right px-4 py-3">{lang === 'vi' ? 'Điểm (10)' : 'Score'}</th>
                        <th className="text-right px-4 py-3">{lang === 'vi' ? 'Đúng' : 'Correct'}</th>
                        <th className="text-right px-4 py-3">{lang === 'vi' ? 'Thời gian' : 'Time'}</th>
                        <th className="text-right px-4 py-3">{lang === 'vi' ? 'Kết quả' : 'Result'}</th>
                        <th className="text-right px-4 py-3">{lang === 'vi' ? 'Ngày nộp' : 'Submitted'}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                      {myAttempts.map((a) => (
                        <tr
                          key={a.id}
                          onClick={() => onViewAttemptReport(a)}
                          className="hover:bg-slate-50 dark:hover:bg-slate-800/40 cursor-pointer"
                        >
                          <td className="px-4 py-3 font-medium">{a.examTitle}</td>
                          <td className="px-4 py-3 text-xs text-slate-500">{a.category}</td>
                          <td className="px-4 py-3 text-right font-mono font-bold tabular-nums">{a.score.toFixed(2)}</td>
                          <td className="px-4 py-3 text-right font-mono text-xs tabular-nums">
                            {a.correctCount}/{a.totalQuestions}
                          </td>
                          <td className="px-4 py-3 text-right font-mono text-xs tabular-nums">
                            {formatDuration(a.timeSpentSeconds)}
                          </td>
                          <td className="px-4 py-3 text-right text-xs font-semibold">
                            <span className={a.passed ? 'text-emerald-700 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'}>
                              {a.passed ? t.passedStatus : t.failedStatus}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-right font-mono text-xs tabular-nums text-slate-500">
                            {formatDateTime(a.submittedAt, lang)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* VIEW: SUBSCRIPTION & MANUAL ACTIVATION */}
          {view === 'subscription' && (
            <div className="space-y-8">
              <div>
                <h1 className="font-display text-2xl font-bold">{t.menuSubscription}</h1>
                <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                  {lang === 'vi'
                    ? 'Không cần cổng thanh toán — chuyển khoản theo hướng dẫn và gửi email tài khoản cho quản trị viên để kích hoạt thủ công.'
                    : 'No payment gateway required — transfer and share your account email with admin for manual activation.'}
                </p>
              </div>

              <div className={`grid grid-cols-1 sm:grid-cols-2 ${resolvedPlans.length >= 4 ? 'lg:grid-cols-4' : 'lg:grid-cols-3'} gap-4`}>
                {resolvedPlans.map((p) => {
                  const planBenefits =
                    lang === 'en' && p.benefitsEn && p.benefitsEn.length > 0
                      ? p.benefitsEn
                      : p.benefits || [];

                  return (
                    <div
                      key={p.id}
                      className={`bg-white dark:bg-[#111827] border rounded-xl p-5 flex flex-col gap-2.5 ${
                        p.featured
                          ? 'border-[#0F4C81] dark:border-sky-400'
                          : 'border-slate-200 dark:border-slate-800'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="text-slate-500">{lang === 'en' ? p.durationLabelEn : p.durationLabel}</span>
                        {p.badge && (
                          <span className="font-semibold text-[#C86428] dark:text-[#E89B6C]">
                            {lang === 'en' ? p.badgeEn : p.badge}
                          </span>
                        )}
                      </div>
                      <h3 className="font-display text-lg font-bold">{lang === 'en' ? p.nameEn : p.name}</h3>
                      <p className="font-mono text-2xl font-bold text-[#0F4C81] dark:text-[#38BDF8] tabular-nums">
                        {formatCurrencyVND(p.price)}
                      </p>
                      {p.description && (
                        <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                          {lang === 'en' ? p.descriptionEn : p.description}
                        </p>
                      )}
                      {planBenefits.length > 0 && (
                        <ul className="space-y-1 pt-2 border-t border-slate-100 dark:border-slate-800">
                          {planBenefits.map((item, idx) => (
                            <li key={idx} className="flex items-start gap-1.5 text-xs text-slate-700 dark:text-slate-300 leading-snug">
                              <span className="text-emerald-600 dark:text-emerald-400 font-bold shrink-0">✓</span>
                              <span>{item}</span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  );
                })}
              </div>

              <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
                <h2 className="font-display text-base font-bold">
                  {lang === 'vi' ? 'Thông tin chuyển khoản & kích hoạt thủ công' : 'Manual Activation Details'}
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                  <div className="space-y-1 p-3.5 rounded-lg bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800">
                    <p className="text-xs text-slate-500">{lang === 'vi' ? 'Email đăng ký của bạn' : 'Your Registered Email'}</p>
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono font-medium truncate">{profile.email}</span>
                      <button
                        onClick={() => copyText('email', profile.email)}
                        className="p-1.5 text-slate-500 hover:text-[#0F4C81] cursor-pointer"
                      >
                        {copiedKey === 'email' ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>
                  <div className="space-y-1 p-3.5 rounded-lg bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800">
                    <p className="text-xs text-slate-500">{lang === 'vi' ? 'Số tài khoản ngân hàng' : 'Bank Account Number'}</p>
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono font-medium">
                        {settings.bankName} · {settings.bankAccountNumber}
                      </span>
                      <button
                        onClick={() => copyText('bank', settings.bankAccountNumber || '')}
                        className="p-1.5 text-slate-500 hover:text-[#0F4C81] cursor-pointer"
                      >
                        {copiedKey === 'bank' ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>
                </div>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  {lang === 'vi' ? 'Chủ tài khoản:' : 'Account holder:'}{' '}
                  <strong>{settings.bankAccountOwner}</strong> · Hotline/Zalo:{' '}
                  <strong className="font-mono">{settings.contactPhone}</strong> · Email:{' '}
                  <strong>{settings.contactEmail}</strong>
                </p>
              </div>
            </div>
          )}

          {/* VIEW: ADMIN / INSTRUCTOR */}
          {view === 'admin' && canManage && (
            <AdminPanel
              profile={profile}
              users={allUsers}
              manualGrants={manualGrants}
              exams={exams}
              questions={questions}
              attempts={allAttempts}
              settings={settings}
              lang={lang}
              onUpdateUser={onUpdateUserAdmin}
              onCreateGrant={onCreateGrant}
              onDeleteGrant={onDeleteGrant}
              onSaveExam={onSaveExam}
              onDeleteExam={onDeleteExam}
              onSaveQuestion={onSaveQuestion}
              onDeleteQuestion={onDeleteQuestion}
              onSaveBulkQuestions={onSaveBulkQuestions}
              onSeedSampleData={onSeedSampleData}
              onSaveSettings={onSaveSettings}
              menuFields={activeMenuFields}
              onSaveMenuFields={onSaveMenuFields}
              onResetMenuFields={onResetMenuFields}
              news={news}
              onSaveNews={onSaveNews}
              onDeleteNews={onDeleteNews}
              onSeedSampleNews={onSeedSampleNews}
              studyPacks={studyPacks}
              onSaveStudyPacks={onSaveStudyPacks}
              onResetStudyPacks={onResetStudyPacks}
              pricingPlans={resolvedPlans}
              candidateBenefits={resolvedBenefits}
              onSavePlansConfig={onSavePlansConfig}
              onResetPlansConfig={onResetPlansConfig}
              memberGroups={memberGroups}
              onSaveMemberGroups={onSaveMemberGroups}
              onResetMemberGroups={onResetMemberGroups}
              onViewAttemptReport={onViewAttemptReport}
            />
          )}

          {/* VIEW: PROFILE */}
          {view === 'profile' && (
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                await onUpdateProfile({ displayName: editName.trim(), phone: editPhone.trim() });
                setProfileSaved(true);
                window.setTimeout(() => setProfileSaved(false), 3000);
              }}
              className="max-w-lg bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-5"
            >
              <h1 className="font-display text-xl font-bold">{t.menuProfile}</h1>
              <label className="block space-y-1 text-xs font-medium">
                <span>Email</span>
                <input
                  disabled
                  value={profile.email}
                  className="w-full px-3 py-2 text-sm font-mono bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-500"
                />
              </label>
              <label className="block space-y-1 text-xs font-medium">
                <span>{lang === 'vi' ? 'Họ và tên' : 'Display Name'}</span>
                <input
                  required
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-white dark:bg-[#0B1120] border border-slate-300 dark:border-slate-700 rounded-lg"
                />
              </label>
              <label className="block space-y-1 text-xs font-medium">
                <span>{lang === 'vi' ? 'Số điện thoại / Zalo' : 'Phone / Zalo'}</span>
                <input
                  value={editPhone}
                  onChange={(e) => setEditPhone(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-white dark:bg-[#0B1120] border border-slate-300 dark:border-slate-700 rounded-lg"
                />
              </label>
              <div className="flex items-center gap-3">
                <button
                  type="submit"
                  className="px-5 py-2.5 text-sm font-semibold text-white bg-[#0F4C81] dark:bg-[#0284C7] rounded-lg cursor-pointer"
                >
                  {lang === 'vi' ? 'Lưu thay đổi' : 'Save Changes'}
                </button>
                {profileSaved && (
                  <span className="text-xs text-emerald-700 dark:text-emerald-400 font-medium">
                    {lang === 'vi' ? 'Đã cập nhật hồ sơ!' : 'Profile updated!'}
                  </span>
                )}
              </div>
            </form>
          )}
        </main>

        <PortalFooter
          settings={settings}
          lang={lang}
          examCount={publishedExams.length}
          questionCount={questions.length}
          onOpenPricing={() => setView('subscription')}
          userEmail={profile.email}
        />
      </div>
    </div>
  );
};
