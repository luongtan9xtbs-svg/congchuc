import React, { useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Database,
  Download,
  FileSpreadsheet,
  Lock,
  Plus,
  Search,
  ShieldAlert,
  Trash2,
  Unlock,
  Upload,
  UserPlus,
  Pencil,
  Users,
  X,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type {
  Difficulty,
  Exam,
  ExamAttempt,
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
import { formatCurrencyVND, formatDateShort, formatDateTime, formatDuration } from '../lib/firebase';
import { exportAllAttemptsToExcel, exportElementToPdf } from '../lib/exporters';
import { BulkImportModal } from './BulkImportModal';
import { MenuManagerTab } from './MenuManagerTab';
import { NewsManagerTab } from './NewsManagerTab';
import { StudyPacksManagerTab } from './StudyPacksManagerTab';
import { PlansManagerTab } from './PlansManagerTab';
import { MemberGroupsManagerTab } from './MemberGroupsManagerTab';
import { STUDY_PACKS, type StudyPack } from '../lib/studyPacks';
import {
  DEFAULT_MEMBER_GROUPS,
  getGroupNames,
  getMemberGroupBadgeClass,
  type MemberGroup,
} from '../lib/memberGroups';
import {
  buildDefaultPricingPlans,
  DEFAULT_CANDIDATE_BENEFITS_VI,
  type PricingPlan,
} from '../lib/pricingPlans';
import {
  findMenuTopicInfo,
  getMenuCategories,
  PORTAL_FIELDS,
  type PortalField,
} from '../lib/portalMenu';

interface AdminPanelProps {
  profile: UserProfile;
  users: UserProfile[];
  manualGrants: ManualGrant[];
  exams: Exam[];
  questions: Question[];
  attempts: ExamAttempt[];
  settings: PlatformSettings;
  lang: Language;
  onUpdateUser: (uid: string, patch: {
    role?: Role;
    plan?: PlanKey;
    subscriptionStatus?: UserProfile['subscriptionStatus'];
    addDays?: number;
    groupIds?: string[];
    note?: string;
  }) => Promise<void>;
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
  onSaveExam: (exam: Omit<Exam, 'id' | 'createdBy' | 'createdAt' | 'updatedAt' | 'questionCount'>, existingId?: string) => Promise<string>;
  onDeleteExam: (examId: string) => Promise<void>;
  onSaveQuestion: (data: Omit<Question, 'id' | 'createdBy' | 'createdAt' | 'updatedAt'>, existingId?: string) => Promise<void>;
  onDeleteQuestion: (questionId: string, examId: string) => Promise<void>;
  onSaveBulkQuestions: (examId: string, drafts: ParsedQuestionDraft[]) => Promise<void>;
  onSeedSampleData: () => Promise<void>;
  onSaveSettings: (patch: Omit<PlatformSettings, 'updatedAt'>) => Promise<void>;
  onViewAttemptReport: (attempt: ExamAttempt) => void;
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
}

const LETTERS = ['A', 'B', 'C', 'D'] as const;

export const AdminPanel: React.FC<AdminPanelProps> = ({
  profile,
  users,
  manualGrants,
  exams,
  questions,
  attempts,
  settings,
  lang,
  onUpdateUser,
  onCreateGrant,
  onDeleteGrant,
  onSaveExam,
  onDeleteExam,
  onSaveQuestion,
  onDeleteQuestion,
  onSaveBulkQuestions,
  onSeedSampleData,
  onSaveSettings,
  onViewAttemptReport,
  menuFields = PORTAL_FIELDS,
  onSaveMenuFields,
  onResetMenuFields,
  news = [],
  onSaveNews,
  onDeleteNews,
  onSeedSampleNews,
  studyPacks = STUDY_PACKS,
  onSaveStudyPacks,
  onResetStudyPacks,
  pricingPlans,
  candidateBenefits = DEFAULT_CANDIDATE_BENEFITS_VI,
  onSavePlansConfig,
  onResetPlansConfig,
  memberGroups = DEFAULT_MEMBER_GROUPS,
  onSaveMemberGroups,
  onResetMemberGroups,
}) => {
  const t = getCopy(lang);
  const isAdmin = profile.role === 'admin';
  const resolvedPlans = useMemo(
    () => (pricingPlans && pricingPlans.length > 0 ? pricingPlans : buildDefaultPricingPlans(settings)),
    [pricingPlans, settings]
  );
  const [tab, setTab] = useState<'users' | 'groups' | 'exams' | 'packs' | 'plans' | 'menu' | 'news' | 'reports' | 'settings'>(
    isAdmin ? 'users' : 'exams'
  );
  const [feedback, setFeedback] = useState<string | null>(null);

  // Users tab state
  const [userSearch, setUserSearch] = useState('');
  const [userGroupFilter, setUserGroupFilter] = useState<string>('all');
  const [grantFormOpen, setGrantFormOpen] = useState(false);
  const [grantEmail, setGrantEmail] = useState('');
  const [grantName, setGrantName] = useState('');
  const [grantPhone, setGrantPhone] = useState('');
  const [grantRole, setGrantRole] = useState<Role>('student');
  const [grantPlan, setGrantPlan] = useState<Exclude<PlanKey, 'none'>>('3_months');
  const [grantGroupIds, setGrantGroupIds] = useState<string[]>([]);
  const [grantNote, setGrantNote] = useState('');

  // Exams tab state
  const [selectedExamId, setSelectedExamId] = useState(exams[0]?.id || '');
  const [bulkOpen, setBulkOpen] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [examModalOpen, setExamModalOpen] = useState(false);
  const [editingExamId, setEditingExamId] = useState<string | undefined>(undefined);
  const [examTitle, setExamTitle] = useState('');
  const [examDesc, setExamDesc] = useState('');
  const [examCategory, setExamCategory] = useState(SUBJECT_CATEGORIES[0]);
  const [examDifficulty, setExamDifficulty] = useState<Difficulty>('medium');
  const [examDuration, setExamDuration] = useState(30);
  const [examPass, setExamPass] = useState(5);
  const [examMaxViolations, setExamMaxViolations] = useState(settings.defaultMaxViolations || 3);
  const [examAllowHints, setExamAllowHints] = useState(false);
  const [examFullscreen, setExamFullscreen] = useState(true);
  const [examFree, setExamFree] = useState(false);
  const [examPublished, setExamPublished] = useState(true);
  const [examMenuTopicId, setExamMenuTopicId] = useState('');
  const [examShuffleQuestions, setExamShuffleQuestions] = useState(false);
  const [examShuffleOptions, setExamShuffleOptions] = useState(false);
  const [examAllowedGroupIds, setExamAllowedGroupIds] = useState<string[]>([]);

  const availableCategories = useMemo(
    () => getMenuCategories(menuFields, SUBJECT_CATEGORIES),
    [menuFields]
  );

  // Single question modal state
  const [qModalOpen, setQModalOpen] = useState(false);
  const [editingQId, setEditingQId] = useState<string | undefined>(undefined);
  const [qStem, setQStem] = useState('');
  const [qOptions, setQOptions] = useState<[string, string, string, string]>(['', '', '', '']);
  const [qCorrect, setQCorrect] = useState(0);
  const [qHint, setQHint] = useState('');
  const [qExplanation, setQExplanation] = useState('');
  const [qOptExplanations, setQOptExplanations] = useState<[string, string, string, string]>(['', '', '', '']);
  const [qCategory, setQCategory] = useState(SUBJECT_CATEGORIES[0]);
  const [qDifficulty, setQDifficulty] = useState<Difficulty>('medium');

  // Reports tab state
  const [reportSearch, setReportSearch] = useState('');
  const [onlyFlagged, setOnlyFlagged] = useState(false);
  const [exportingPdf, setExportingPdf] = useState(false);
  const reportPdfRef = useRef<HTMLDivElement>(null);

  // Settings tab state
  const [cfg, setCfg] = useState<Omit<PlatformSettings, 'updatedAt'>>({
    brandName: settings.brandName,
    contactPhone: settings.contactPhone,
    contactZalo: settings.contactZalo || '',
    contactEmail: settings.contactEmail,
    bankName: settings.bankName || '',
    bankAccountNumber: settings.bankAccountNumber || '',
    bankAccountOwner: settings.bankAccountOwner || '',
    price1Month: settings.price1Month,
    price3Months: settings.price3Months,
    price1Year: settings.price1Year,
    defaultMaxViolations: settings.defaultMaxViolations,
    facebookPageName: settings.facebookPageName || '',
    facebookPageUrl: settings.facebookPageUrl || '',
    facebookPageDesc: settings.facebookPageDesc || '',
  });

  const flash = (msg: string) => {
    setFeedback(msg);
    window.setTimeout(() => setFeedback(null), 4000);
  };

  const filteredUsers = useMemo(() => {
    const q = userSearch.trim().toLowerCase();
    return users.filter((u) => {
      if (
        q &&
        !u.displayName.toLowerCase().includes(q) &&
        !u.email.toLowerCase().includes(q)
      ) {
        return false;
      }
      if (userGroupFilter === 'none') {
        return !u.groupIds || u.groupIds.length === 0;
      }
      if (userGroupFilter !== 'all') {
        return (u.groupIds || []).includes(userGroupFilter);
      }
      return true;
    });
  }, [userGroupFilter, userSearch, users]);

  const activeExamQuestions = useMemo(
    () => questions.filter((q) => q.examId === selectedExamId),
    [questions, selectedExamId]
  );

  const filteredAttempts = useMemo(() => {
    const q = reportSearch.trim().toLowerCase();
    return attempts.filter((a) => {
      if (onlyFlagged && a.violationCount === 0) return false;
      if (!q) return true;
      return (
        a.userName.toLowerCase().includes(q) ||
        a.userEmail.toLowerCase().includes(q) ||
        a.examTitle.toLowerCase().includes(q)
      );
    });
  }, [attempts, onlyFlagged, reportSearch]);

  const scoreDistribution = useMemo(() => {
    const buckets = [
      { range: '0-2', count: 0 },
      { range: '2-4', count: 0 },
      { range: '4-6', count: 0 },
      { range: '6-8', count: 0 },
      { range: '8-10', count: 0 },
    ];
    attempts.forEach((a) => {
      if (a.score < 2) buckets[0].count += 1;
      else if (a.score < 4) buckets[1].count += 1;
      else if (a.score < 6) buckets[2].count += 1;
      else if (a.score < 8) buckets[3].count += 1;
      else buckets[4].count += 1;
    });
    return buckets;
  }, [attempts]);

  const avgScore = useMemo(
    () =>
      attempts.length > 0
        ? attempts.reduce((acc, a) => acc + a.score, 0) / attempts.length
        : 0,
    [attempts]
  );
  const passRate = useMemo(
    () =>
      attempts.length > 0
        ? (attempts.filter((a) => a.passed).length / attempts.length) * 100
        : 0,
    [attempts]
  );

  const openCreateExam = () => {
    setEditingExamId(undefined);
    setExamTitle('');
    setExamDesc('');
    setExamCategory(SUBJECT_CATEGORIES[0]);
    setExamDifficulty('medium');
    setExamDuration(30);
    setExamPass(5);
    setExamMaxViolations(settings.defaultMaxViolations || 3);
    setExamAllowHints(false);
    setExamFullscreen(true);
    setExamFree(false);
    setExamPublished(true);
    setExamMenuTopicId('');
    setExamShuffleQuestions(false);
    setExamShuffleOptions(false);
    setExamAllowedGroupIds([]);
    setExamModalOpen(true);
  };

  const openEditExam = (ex: Exam) => {
    setEditingExamId(ex.id);
    setExamTitle(ex.title);
    setExamDesc(ex.description || '');
    setExamCategory(ex.category);
    setExamDifficulty(ex.difficulty);
    setExamDuration(ex.durationMinutes);
    setExamPass(ex.passingScore);
    setExamMaxViolations(ex.maxViolations);
    setExamAllowHints(ex.allowHintsInExam);
    setExamFullscreen(ex.requireFullscreen);
    setExamFree(ex.isFreeSample);
    setExamPublished(ex.isPublished);
    setExamMenuTopicId(ex.menuTopicId || '');
    setExamShuffleQuestions(!!ex.shuffleQuestions);
    setExamShuffleOptions(!!ex.shuffleOptions);
    setExamAllowedGroupIds(ex.allowedGroupIds ? [...ex.allowedGroupIds] : []);
    setExamModalOpen(true);
  };

  const openAddQuestion = () => {
    setEditingQId(undefined);
    setQStem('');
    setQOptions(['', '', '', '']);
    setQCorrect(0);
    setQHint('');
    setQExplanation('');
    setQOptExplanations(['', '', '', '']);
    setQCategory(exams.find((e) => e.id === selectedExamId)?.category || SUBJECT_CATEGORIES[0]);
    setQDifficulty('medium');
    setQModalOpen(true);
  };

  const openEditQuestion = (q: Question) => {
    setEditingQId(q.id);
    setQStem(q.stem);
    setQOptions([...q.options] as [string, string, string, string]);
    setQCorrect(q.correctIndex);
    setQHint(q.hint);
    setQExplanation(q.explanation);
    setQOptExplanations([...q.optionExplanations] as [string, string, string, string]);
    setQCategory(q.category);
    setQDifficulty(q.difficulty);
    setQModalOpen(true);
  };

  const handleSeed = async () => {
    setSeeding(true);
    try {
      await onSeedSampleData();
      flash(lang === 'vi' ? 'Đã đồng bộ dữ liệu đề thi mẫu thành công!' : 'Sample exams & questions loaded!');
    } catch (err) {
      console.error('Seed failed:', err);
      flash(
        lang === 'vi'
          ? 'Không thể nạp dữ liệu mẫu. Vui lòng kiểm tra quyền quản trị và thử lại.'
          : 'Could not load sample data. Please verify admin permissions and try again.'
      );
    } finally {
      setSeeding(false);
    }
  };

  const handleExportSummaryPdf = async () => {
    if (!reportPdfRef.current) return;
    setExportingPdf(true);
    try {
      await exportElementToPdf(
        reportPdfRef.current,
        `thong_ke_thi_${new Date().toISOString().slice(0, 10)}.pdf`
      );
    } finally {
      setExportingPdf(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#0F172A] dark:text-white">
            {t.menuAdmin}
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            {isAdmin
              ? lang === 'vi'
                ? 'Quản lý tài khoản thủ công, gói cước, ngân hàng câu hỏi và thống kê toàn hệ thống.'
                : 'Manage accounts, manual subscriptions, question banks, and platform reports.'
              : lang === 'vi'
                ? 'Quản lý đề thi, nhập câu hỏi hàng loạt và theo dõi kết quả học viên.'
                : 'Manage exams, bulk question imports, and student performance reports.'}
          </p>
        </div>

        {feedback && (
          <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-xs font-medium text-emerald-800 dark:text-emerald-300">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            {feedback}
          </div>
        )}
      </div>

      {/* Tab Navigation */}
      <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800/80 rounded-lg w-fit">
        {isAdmin && (
          <button
            onClick={() => setTab('users')}
            className={`px-3.5 py-2 text-xs sm:text-sm font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
              tab === 'users'
                ? 'bg-white dark:bg-[#111827] text-[#0F172A] dark:text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            {t.tabUsers}
          </button>
        )}
        {isAdmin && (
          <button
            onClick={() => setTab('groups')}
            className={`px-3.5 py-2 text-xs sm:text-sm font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
              tab === 'groups'
                ? 'bg-white dark:bg-[#111827] text-[#0F172A] dark:text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            {lang === 'vi' ? 'Nhóm TV' : 'Groups'}
          </button>
        )}
        <button
          onClick={() => setTab('exams')}
          className={`px-3.5 py-2 text-xs sm:text-sm font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
            tab === 'exams'
              ? 'bg-white dark:bg-[#111827] text-[#0F172A] dark:text-white shadow-sm'
              : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          {t.tabExams}
        </button>
        {isAdmin && (
          <button
            onClick={() => setTab('menu')}
            className={`px-3.5 py-2 text-xs sm:text-sm font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
              tab === 'menu'
                ? 'bg-white dark:bg-[#111827] text-[#0F172A] dark:text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            {lang === 'vi' ? 'Menu & Chủ đề' : 'Menu & Topics'}
          </button>
        )}
        {isAdmin && (
          <button
            onClick={() => setTab('packs')}
            className={`px-3.5 py-2 text-xs sm:text-sm font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
              tab === 'packs'
                ? 'bg-white dark:bg-[#111827] text-[#0F172A] dark:text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            {lang === 'vi' ? 'Gói tài liệu' : 'Study Packs'}
          </button>
        )}
        {isAdmin && (
          <button
            onClick={() => setTab('plans')}
            className={`px-3.5 py-2 text-xs sm:text-sm font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
              tab === 'plans'
                ? 'bg-white dark:bg-[#111827] text-[#0F172A] dark:text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            {lang === 'vi' ? 'Gói cước' : 'Plans'}
          </button>
        )}
        <button
          onClick={() => setTab('news')}
          className={`px-3.5 py-2 text-xs sm:text-sm font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
            tab === 'news'
              ? 'bg-white dark:bg-[#111827] text-[#0F172A] dark:text-white shadow-sm'
              : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          {lang === 'vi' ? 'Tin tức' : 'News'}
        </button>
        <button
          onClick={() => setTab('reports')}
          className={`px-3.5 py-2 text-xs sm:text-sm font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
            tab === 'reports'
              ? 'bg-white dark:bg-[#111827] text-[#0F172A] dark:text-white shadow-sm'
              : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          {t.tabReports}
        </button>
        {isAdmin && (
          <button
            onClick={() => setTab('settings')}
            className={`px-3.5 py-2 text-xs sm:text-sm font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
              tab === 'settings'
                ? 'bg-white dark:bg-[#111827] text-[#0F172A] dark:text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            {t.tabSettings}
          </button>
        )}
      </div>

      {/* TAB: NEWS MANAGER */}
      {tab === 'news' && onSaveNews && onDeleteNews && onSeedSampleNews && (
        <NewsManagerTab
          lang={lang}
          news={news}
          onSaveNews={onSaveNews}
          onDeleteNews={onDeleteNews}
          onSeedSampleNews={onSeedSampleNews}
          onNotify={flash}
        />
      )}

      {/* TAB: MENU & TOPICS MANAGER (ADMIN ONLY) */}
      {tab === 'menu' && isAdmin && onSaveMenuFields && onResetMenuFields && (
        <MenuManagerTab
          lang={lang}
          menuFields={menuFields}
          onSaveMenuFields={onSaveMenuFields}
          onResetMenuFields={onResetMenuFields}
          onNotify={flash}
        />
      )}

      {/* TAB: STUDY PACKS MANAGER (ADMIN ONLY) */}
      {tab === 'packs' && isAdmin && onSaveStudyPacks && onResetStudyPacks && (
        <StudyPacksManagerTab
          lang={lang}
          packs={studyPacks}
          exams={exams}
          menuFields={menuFields}
          onSavePacks={onSaveStudyPacks}
          onResetPacks={onResetStudyPacks}
          onNotify={flash}
        />
      )}

      {/* TAB: PRICING PLANS & BENEFITS MANAGER (ADMIN ONLY) */}
      {tab === 'plans' && isAdmin && onSavePlansConfig && onResetPlansConfig && (
        <PlansManagerTab
          lang={lang}
          plans={resolvedPlans}
          benefits={candidateBenefits}
          onSavePlansConfig={onSavePlansConfig}
          onResetPlansConfig={onResetPlansConfig}
          onNotify={flash}
        />
      )}

      {/* TAB: MEMBER GROUPS MANAGER (ADMIN ONLY) */}
      {tab === 'groups' && isAdmin && onSaveMemberGroups && onResetMemberGroups && (
        <MemberGroupsManagerTab
          lang={lang}
          groups={memberGroups}
          users={users}
          exams={exams}
          onSaveGroups={onSaveMemberGroups}
          onResetGroups={onResetMemberGroups}
          onNotify={flash}
        />
      )}

      {/* TAB 1: USERS & MANUAL SUBSCRIPTIONS */}
      {tab === 'users' && isAdmin && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2 flex-1 min-w-[260px]">
              <div className="relative flex-1 min-w-[200px] max-w-sm">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  value={userSearch}
                  onChange={(e) => setUserSearch(e.target.value)}
                  placeholder={lang === 'vi' ? 'Tìm tên hoặc email học viên...' : 'Search name or email...'}
                  className="w-full pl-9 pr-3 py-2 text-sm bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-700 rounded-lg"
                />
              </div>
              <select
                value={userGroupFilter}
                onChange={(e) => setUserGroupFilter(e.target.value)}
                aria-label={lang === 'vi' ? 'Lọc theo nhóm thành viên' : 'Filter by member group'}
                className="px-3 py-2 text-sm bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-700 rounded-lg"
              >
                <option value="all">{lang === 'vi' ? 'Tất cả nhóm' : 'All groups'}</option>
                <option value="none">{lang === 'vi' ? 'Chưa gán nhóm' : 'Unassigned'}</option>
                {memberGroups.map((g) => (
                  <option key={g.id} value={g.id}>{g.name}</option>
                ))}
              </select>
            </div>

            <button
              onClick={() => setGrantFormOpen(true)}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-[#0F4C81] hover:bg-[#0C3D68] dark:bg-[#0284C7] rounded-lg cursor-pointer whitespace-nowrap"
            >
              <UserPlus className="w-4 h-4" />
              {t.addManualGrant}
            </button>
          </div>

          <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 dark:bg-slate-900/70 text-xs text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
                  <tr>
                    <th className="text-left px-4 py-3 font-semibold">{lang === 'vi' ? 'Tài khoản' : 'Account'}</th>
                    <th className="text-left px-4 py-3 font-semibold">{lang === 'vi' ? 'Phân quyền' : 'Role'}</th>
                    <th className="text-left px-4 py-3 font-semibold">{lang === 'vi' ? 'Nhóm thành viên' : 'Member Groups'}</th>
                    <th className="text-left px-4 py-3 font-semibold">{lang === 'vi' ? 'Gói / Hạn dùng' : 'Plan / Expiry'}</th>
                    <th className="text-left px-4 py-3 font-semibold">{lang === 'vi' ? 'Gia hạn thủ công' : 'Manual Extend'}</th>
                    <th className="text-right px-4 py-3 font-semibold">{lang === 'vi' ? 'Trạng thái' : 'Status'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                  {filteredUsers.map((u) => {
                    const currentGroups = u.groupIds || [];
                    return (
                      <tr key={u.uid} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                        <td className="px-4 py-3">
                          <p className="font-medium text-[#0F172A] dark:text-white">{u.displayName}</p>
                          <p className="text-xs text-slate-500 dark:text-slate-400 font-mono">{u.email}</p>
                        </td>
                        <td className="px-4 py-3">
                          <select
                            value={u.role}
                            onChange={async (e) => {
                              await onUpdateUser(u.uid, { role: e.target.value as Role });
                              flash(lang === 'vi' ? `Đã cập nhật vai trò cho ${u.email}` : `Updated role for ${u.email}`);
                            }}
                            className="px-2.5 py-1 text-xs bg-white dark:bg-[#0B1120] border border-slate-300 dark:border-slate-700 rounded-md"
                          >
                            <option value="student">{t.roleStudent}</option>
                            <option value="instructor">{t.roleInstructor}</option>
                            <option value="admin">{t.roleAdmin}</option>
                          </select>
                        </td>
                        <td className="px-4 py-3">
                          {memberGroups.length === 0 ? (
                            <span className="text-xs text-slate-400">—</span>
                          ) : (
                            <div className="flex flex-wrap gap-1 max-w-[260px]">
                              {memberGroups.map((g) => {
                                const active = currentGroups.includes(g.id);
                                return (
                                  <button
                                    key={g.id}
                                    type="button"
                                    onClick={async () => {
                                      const nextGroups = active
                                        ? currentGroups.filter((id) => id !== g.id)
                                        : [...currentGroups, g.id];
                                      await onUpdateUser(u.uid, { groupIds: nextGroups });
                                      flash(
                                        active
                                          ? lang === 'vi'
                                            ? `Đã gỡ ${u.displayName} khỏi ${g.name}`
                                            : `Removed ${u.displayName} from ${g.name}`
                                          : lang === 'vi'
                                            ? `Đã thêm ${u.displayName} vào ${g.name}`
                                            : `Added ${u.displayName} to ${g.name}`
                                      );
                                    }}
                                    className={`px-2 py-0.5 text-[11px] font-medium rounded border transition-colors cursor-pointer whitespace-nowrap ${
                                      active
                                        ? getMemberGroupBadgeClass(g.color)
                                        : 'border-dashed border-slate-300 dark:border-slate-700 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200'
                                    }`}
                                  >
                                    {active ? '✓ ' : '+ '}{g.name}
                                  </button>
                                );
                              })}
                            </div>
                          )}
                        </td>
                        <td className="px-4 py-3 text-xs tabular-nums">
                          <p className="font-medium text-[#0F172A] dark:text-slate-100">
                            {PLAN_META[u.plan]?.[lang] || u.plan}
                          </p>
                          <p className="text-slate-500 dark:text-slate-400">
                            {formatDateShort(u.subscriptionExpiresAt, lang)}
                          </p>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex flex-wrap items-center gap-1.5">
                            {(['1_month', '3_months', '1_year'] as const).map((planKey) => (
                              <button
                                key={planKey}
                                onClick={async () => {
                                  await onUpdateUser(u.uid, {
                                    plan: planKey,
                                    subscriptionStatus: 'active',
                                    addDays: PLAN_META[planKey].days,
                                  });
                                  flash(
                                    lang === 'vi'
                                      ? `Đã kích hoạt +${PLAN_META[planKey].vi} cho ${u.displayName}`
                                      : `Added +${PLAN_META[planKey].en} for ${u.displayName}`
                                  );
                                }}
                                className="px-2 py-1 text-[11px] font-medium border border-slate-300 dark:border-slate-700 hover:border-[#0F4C81] hover:text-[#0F4C81] dark:hover:border-[#38BDF8] dark:hover:text-[#38BDF8] rounded-md transition-colors cursor-pointer whitespace-nowrap"
                              >
                                +{planKey === '1_month' ? '1T' : planKey === '3_months' ? '3T' : '1N'}
                              </button>
                            ))}
                          </div>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <button
                            onClick={async () => {
                              const next = u.subscriptionStatus === 'locked' ? 'active' : 'locked';
                              await onUpdateUser(u.uid, { subscriptionStatus: next });
                              flash(
                                next === 'locked'
                                  ? lang === 'vi' ? 'Đã khóa tài khoản' : 'Account locked'
                                  : lang === 'vi' ? 'Đã mở khóa tài khoản' : 'Account unlocked'
                              );
                            }}
                            className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-md border cursor-pointer whitespace-nowrap ${
                              u.subscriptionStatus === 'active'
                                ? 'border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/30'
                                : u.subscriptionStatus === 'locked'
                                  ? 'border-red-200 dark:border-red-800 text-red-700 dark:text-red-400 bg-red-50 dark:bg-red-950/30'
                                  : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                            }`}
                          >
                            {u.subscriptionStatus === 'locked' ? (
                              <>
                                <Lock className="w-3 h-3" /> {t.statusLocked}
                              </>
                            ) : u.subscriptionStatus === 'active' ? (
                              <>
                                <Unlock className="w-3 h-3" /> {t.statusActive}
                              </>
                            ) : (
                              t.statusInactive
                            )}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                  {filteredUsers.length === 0 && (
                    <tr>
                      <td colSpan={6} className="px-4 py-8 text-center text-sm text-slate-500">
                        {lang === 'vi' ? 'Không tìm thấy tài khoản nào.' : 'No accounts found.'}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Pre-provisioned Manual Grants */}
          {manualGrants.length > 0 && (
            <div className="space-y-3">
              <h3 className="text-sm font-semibold text-[#0F172A] dark:text-white">
                {lang === 'vi' ? 'Danh sách cấp quyền thủ công (chờ/đã áp dụng)' : 'Pre-provisioned Manual Grants'}
              </h3>
              <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl overflow-x-auto">
                <table className="w-full text-xs sm:text-sm">
                  <thead className="bg-slate-50 dark:bg-slate-900/70 text-xs text-slate-500 border-b border-slate-200 dark:border-slate-800">
                    <tr>
                      <th className="text-left px-4 py-2.5">Email</th>
                      <th className="text-left px-4 py-2.5">{lang === 'vi' ? 'Họ tên' : 'Name'}</th>
                      <th className="text-left px-4 py-2.5">{lang === 'vi' ? 'Gói / Vai trò' : 'Plan / Role'}</th>
                      <th className="text-left px-4 py-2.5">{lang === 'vi' ? 'Nhóm' : 'Groups'}</th>
                      <th className="text-left px-4 py-2.5">{lang === 'vi' ? 'Ghi chú' : 'Note'}</th>
                      <th className="text-right px-4 py-2.5"></th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                    {manualGrants.map((g) => {
                      const groupNames = getGroupNames(g.groupIds, memberGroups);
                      return (
                        <tr key={g.id}>
                          <td className="px-4 py-2.5 font-mono text-xs">{g.email}</td>
                          <td className="px-4 py-2.5">{g.displayName}</td>
                          <td className="px-4 py-2.5 text-xs">
                            {PLAN_META[g.plan]?.[lang]} · {g.role}
                          </td>
                          <td className="px-4 py-2.5 text-xs text-slate-600 dark:text-slate-300">
                            {groupNames.length > 0 ? groupNames.join(', ') : '—'}
                          </td>
                          <td className="px-4 py-2.5 text-xs text-slate-500">{g.note || '—'}</td>
                          <td className="px-4 py-2.5 text-right">
                            <button
                              onClick={() => onDeleteGrant(g.id)}
                              className="p-1 text-slate-400 hover:text-red-600 cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: EXAMS & QUESTION BANK */}
      {tab === 'exams' && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center gap-3">
            <button
              onClick={openCreateExam}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-[#0F4C81] hover:bg-[#0C3D68] dark:bg-[#0284C7] rounded-lg cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              {t.createExamBtn}
            </button>
            <button
              onClick={() => setBulkOpen(true)}
              disabled={exams.length === 0}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#111827] hover:bg-slate-50 dark:hover:bg-slate-800 rounded-lg cursor-pointer disabled:opacity-50 whitespace-nowrap"
            >
              <Upload className="w-4 h-4 text-[#0F4C81] dark:text-[#38BDF8]" />
              {t.bulkImportBtn}
            </button>
            <button
              onClick={handleSeed}
              disabled={seeding}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#111827] hover:bg-slate-50 dark:hover:bg-slate-800 rounded-lg cursor-pointer disabled:opacity-50 whitespace-nowrap"
            >
              <Database className="w-4 h-4 text-emerald-600" />
              {seeding ? t.loading : t.seedSampleBtn}
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Exams List */}
            <div className="lg:col-span-5 bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden divide-y divide-slate-200 dark:divide-slate-800">
              {exams.length === 0 ? (
                <div className="p-6 text-center text-sm text-slate-500">
                  {lang === 'vi'
                    ? 'Chưa có đề thi nào. Bấm "Khởi tạo dữ liệu mẫu" để thêm ngay 4 đề thi công chức, viên chức.'
                    : 'No exams yet. Click "Load Sample Data" to seed 4 starter exams.'}
                </div>
              ) : (
                exams.map((ex) => {
                  const active = ex.id === selectedExamId;
                  return (
                    <div
                      key={ex.id}
                      onClick={() => setSelectedExamId(ex.id)}
                      className={`p-4 cursor-pointer transition-colors space-y-1.5 ${
                        active
                          ? 'bg-[#0F4C81]/5 dark:bg-[#0284C7]/15'
                          : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <p className="font-semibold text-sm text-[#0F172A] dark:text-white leading-snug">
                          {ex.title}
                        </p>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              openEditExam(ex);
                            }}
                            className="p-1 text-slate-400 hover:text-[#0F4C81] cursor-pointer"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              void onDeleteExam(ex.id);
                            }}
                            className="p-1 text-slate-400 hover:text-red-600 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                      <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                        {ex.category} · {ex.durationMinutes} {t.minutes} · {questions.filter((q) => q.examId === ex.id).length} {t.questions} ·{' '}
                        <span className={ex.isFreeSample ? 'text-emerald-700 dark:text-emerald-400 font-semibold' : 'text-amber-700 dark:text-amber-400 font-semibold'}>
                          {ex.isFreeSample ? (lang === 'vi' ? 'Miễn phí' : 'Free') : (lang === 'vi' ? 'Trả phí' : 'Paid')}
                        </span>{' '}
                        · {ex.isPublished ? (lang === 'vi' ? 'Đã xuất bản' : 'Published') : (lang === 'vi' ? 'Nháp' : 'Draft')}
                        {ex.shuffleQuestions ? (lang === 'vi' ? ' · Đảo câu' : ' · Shuffle Q') : ''}
                        {ex.shuffleOptions ? (lang === 'vi' ? ' · Đảo đáp án' : ' · Shuffle A-D') : ''}
                      </p>
                      {ex.menuTopicId && (() => {
                        const info = findMenuTopicInfo(ex.menuTopicId, menuFields);
                        return info ? (
                          <p className="text-[11px] text-[#0F4C81] dark:text-sky-400 truncate">
                            {lang === 'vi' ? 'Menu:' : 'Menu:'} {lang === 'en' ? info.group.titleEn : info.group.title} → {lang === 'en' ? info.item.labelEn : info.item.label}
                          </p>
                        ) : null;
                      })()}
                      {ex.allowedGroupIds && ex.allowedGroupIds.length > 0 && (() => {
                        const names = getGroupNames(ex.allowedGroupIds, memberGroups);
                        return names.length > 0 ? (
                          <p className="inline-flex items-center gap-1 text-[11px] text-amber-700 dark:text-amber-400">
                            <Users className="w-3 h-3 shrink-0" />
                            <span>{lang === 'vi' ? 'Chỉ nhóm:' : 'Groups:'} {names.join(', ')}</span>
                          </p>
                        ) : null;
                      })()}
                    </div>
                  );
                })
              )}
            </div>

            {/* Selected Exam Questions */}
            <div className="lg:col-span-7 bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-200 dark:border-slate-800">
                <h3 className="font-display text-sm font-bold tabular-nums">
                  {lang === 'vi'
                    ? `Ngân hàng câu hỏi (${activeExamQuestions.length})`
                    : `Questions (${activeExamQuestions.length})`}
                </h3>
                {selectedExamId && (
                  <button
                    onClick={openAddQuestion}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-[#0F4C81] dark:bg-[#0284C7] rounded-lg cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    {lang === 'vi' ? 'Thêm 1 câu' : 'Add Question'}
                  </button>
                )}
              </div>

              {activeExamQuestions.length === 0 ? (
                <p className="text-sm text-slate-500 py-8 text-center">
                  {lang === 'vi'
                    ? 'Chọn đề thi và thêm câu hỏi thủ công hoặc nhập hàng loạt từ Excel/Word/PDF.'
                    : 'Select an exam to add questions manually or bulk import from Excel/Word/PDF.'}
                </p>
              ) : (
                <div className="space-y-3 max-h-[540px] overflow-y-auto pr-1">
                  {activeExamQuestions.map((q, idx) => (
                    <div
                      key={q.id}
                      className="p-3.5 rounded-lg border border-slate-200 dark:border-slate-800 space-y-1.5"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-sm font-medium leading-snug">
                          <span className="font-mono text-xs text-[#0F4C81] dark:text-[#38BDF8] mr-1.5 tabular-nums">
                            {idx + 1}.
                          </span>
                          {q.stem}
                        </p>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            onClick={() => openEditQuestion(q)}
                            className="p-1 text-slate-400 hover:text-[#0F4C81] cursor-pointer"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => onDeleteQuestion(q.id, q.examId)}
                            className="p-1 text-slate-400 hover:text-red-600 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {lang === 'vi' ? 'Đáp án đúng' : 'Correct'}:{' '}
                        <strong className="text-emerald-700 dark:text-emerald-400">
                          {LETTERS[q.correctIndex]}
                        </strong>
                        {' · '}
                        {q.category} · {q.difficulty}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: ANALYTICS & EXPORT REPORTS */}
      {tab === 'reports' && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-3 flex-1">
              <div className="relative min-w-[220px] max-w-sm flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  value={reportSearch}
                  onChange={(e) => setReportSearch(e.target.value)}
                  placeholder={lang === 'vi' ? 'Tìm thí sinh hoặc đề thi...' : 'Search candidate or exam...'}
                  className="w-full pl-9 pr-3 py-2 text-sm bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-700 rounded-lg"
                />
              </div>
              <label className="inline-flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={onlyFlagged}
                  onChange={(e) => setOnlyFlagged(e.target.checked)}
                  className="accent-amber-600"
                />
                {lang === 'vi' ? 'Chỉ hiện bài có vi phạm' : 'Flagged only'}
              </label>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => exportAllAttemptsToExcel(filteredAttempts)}
                disabled={filteredAttempts.length === 0}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-medium border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#111827] rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50 cursor-pointer whitespace-nowrap"
              >
                <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
                {t.exportAllExcel}
              </button>
              <button
                onClick={handleExportSummaryPdf}
                disabled={exportingPdf || filteredAttempts.length === 0}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-semibold text-white bg-[#0F4C81] dark:bg-[#0284C7] rounded-lg disabled:opacity-50 cursor-pointer whitespace-nowrap"
              >
                <Download className="w-4 h-4" />
                {exportingPdf ? t.loading : t.exportAllPdf}
              </button>
            </div>
          </div>

          <div ref={reportPdfRef} className="space-y-6 bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-6">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-px bg-slate-200 dark:bg-slate-800 border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
              <div className="bg-slate-50 dark:bg-[#0B1120] p-4">
                <p className="text-xs text-slate-500">{lang === 'vi' ? 'Tổng lượt thi' : 'Total Attempts'}</p>
                <p className="font-mono text-2xl font-bold tabular-nums mt-1">{attempts.length}</p>
              </div>
              <div className="bg-slate-50 dark:bg-[#0B1120] p-4">
                <p className="text-xs text-slate-500">{t.avgScore}</p>
                <p className="font-mono text-2xl font-bold tabular-nums mt-1">{avgScore.toFixed(2)}</p>
              </div>
              <div className="bg-slate-50 dark:bg-[#0B1120] p-4">
                <p className="text-xs text-slate-500">{t.passRate}</p>
                <p className="font-mono text-2xl font-bold text-emerald-700 dark:text-emerald-400 tabular-nums mt-1">
                  {passRate.toFixed(1)}%
                </p>
              </div>
              <div className="bg-slate-50 dark:bg-[#0B1120] p-4">
                <p className="text-xs text-slate-500">{lang === 'vi' ? 'Cảnh báo vi phạm' : 'Flagged Attempts'}</p>
                <p className="font-mono text-2xl font-bold text-amber-600 tabular-nums mt-1">
                  {attempts.filter((a) => a.violationCount > 0).length}
                </p>
              </div>
            </div>

            <div className="h-56 w-full">
              <h3 className="text-sm font-semibold mb-2">
                {lang === 'vi' ? 'Phổ điểm thí sinh (thang 10)' : 'Score Distribution (10-pt scale)'}
              </h3>
              <ResponsiveContainer width="100%" height="88%">
                <BarChart data={scoreDistribution}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#33415533" />
                  <XAxis dataKey="range" tick={{ fontSize: 12 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <Bar dataKey="count" fill="#0F4C81" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>

            <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-lg">
              <table className="w-full text-xs sm:text-sm">
                <thead className="bg-slate-50 dark:bg-slate-900/70 text-xs text-slate-500 border-b border-slate-200 dark:border-slate-800">
                  <tr>
                    <th className="text-left px-4 py-2.5">{lang === 'vi' ? 'Thí sinh' : 'Candidate'}</th>
                    <th className="text-left px-4 py-2.5">{lang === 'vi' ? 'Đề thi' : 'Exam'}</th>
                    <th className="text-right px-4 py-2.5">{lang === 'vi' ? 'Điểm' : 'Score'}</th>
                    <th className="text-right px-4 py-2.5">{lang === 'vi' ? 'Thời gian' : 'Time'}</th>
                    <th className="text-center px-4 py-2.5">{lang === 'vi' ? 'Vi phạm' : 'Flags'}</th>
                    <th className="text-right px-4 py-2.5">{lang === 'vi' ? 'Ngày nộp' : 'Submitted'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                  {filteredAttempts.map((a) => (
                    <tr
                      key={a.id}
                      onClick={() => onViewAttemptReport(a)}
                      className="hover:bg-slate-50 dark:hover:bg-slate-800/40 cursor-pointer"
                    >
                      <td className="px-4 py-2.5">
                        <p className="font-medium">{a.userName}</p>
                        <p className="text-xs text-slate-500 font-mono">{a.userEmail}</p>
                      </td>
                      <td className="px-4 py-2.5">{a.examTitle}</td>
                      <td className="px-4 py-2.5 text-right font-mono font-bold tabular-nums">
                        <span className={a.passed ? 'text-emerald-700 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'}>
                          {a.score.toFixed(2)}
                        </span>
                      </td>
                      <td className="px-4 py-2.5 text-right font-mono tabular-nums">
                        {formatDuration(a.timeSpentSeconds)}
                      </td>
                      <td className="px-4 py-2.5 text-center">
                        {a.violationCount > 0 ? (
                          <span className="inline-flex items-center gap-1 text-amber-700 dark:text-amber-400 font-mono text-xs font-semibold">
                            <ShieldAlert className="w-3.5 h-3.5" /> {a.violationCount}
                          </span>
                        ) : (
                          <span className="text-xs text-slate-400">0</span>
                        )}
                      </td>
                      <td className="px-4 py-2.5 text-right font-mono text-xs tabular-nums">
                        {formatDateTime(a.submittedAt, lang)}
                      </td>
                    </tr>
                  ))}
                  {filteredAttempts.length === 0 && (
                    <tr>
                      <td colSpan={6} className="px-4 py-8 text-center text-slate-500">
                        {lang === 'vi' ? 'Chưa có lượt làm bài nào.' : 'No attempts recorded yet.'}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: SETTINGS & PRICING */}
      {tab === 'settings' && isAdmin && (
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            const rawFbUrl = (cfg.facebookPageUrl || '').trim();
            const normalizedFbUrl =
              !rawFbUrl
                ? ''
                : rawFbUrl.startsWith('https://')
                  ? rawFbUrl
                  : rawFbUrl.startsWith('http://')
                    ? `https://${rawFbUrl.slice(7)}`
                    : `https://${rawFbUrl}`;
            await onSaveSettings({
              ...cfg,
              facebookPageName: (cfg.facebookPageName || '').trim().slice(0, 120),
              facebookPageUrl: normalizedFbUrl.slice(0, 500),
              facebookPageDesc: (cfg.facebookPageDesc || '').trim().slice(0, 300),
            });
            setCfg((prev) => ({ ...prev, facebookPageUrl: normalizedFbUrl }));
            flash(lang === 'vi' ? 'Đã lưu cấu hình bảng giá, liên hệ & Fanpage!' : 'Settings saved!');
          }}
          className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-5 max-w-3xl"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="space-y-1 text-xs font-medium">
              <span>{lang === 'vi' ? 'Tên thương hiệu' : 'Brand Name'}</span>
              <input
                value={cfg.brandName}
                onChange={(e) => setCfg({ ...cfg, brandName: e.target.value })}
                className="w-full px-3 py-2 text-sm bg-white dark:bg-[#0B1120] border border-slate-300 dark:border-slate-700 rounded-lg"
                required
              />
            </label>
            <label className="space-y-1 text-xs font-medium">
              <span>{lang === 'vi' ? 'Số điện thoại / Hotline' : 'Hotline'}</span>
              <input
                value={cfg.contactPhone}
                onChange={(e) => setCfg({ ...cfg, contactPhone: e.target.value })}
                className="w-full px-3 py-2 text-sm bg-white dark:bg-[#0B1120] border border-slate-300 dark:border-slate-700 rounded-lg"
                required
              />
            </label>
            <label className="space-y-1 text-xs font-medium">
              <span>Zalo</span>
              <input
                value={cfg.contactZalo}
                onChange={(e) => setCfg({ ...cfg, contactZalo: e.target.value })}
                className="w-full px-3 py-2 text-sm bg-white dark:bg-[#0B1120] border border-slate-300 dark:border-slate-700 rounded-lg"
              />
            </label>
            <label className="space-y-1 text-xs font-medium">
              <span>Email</span>
              <input
                type="email"
                value={cfg.contactEmail}
                onChange={(e) => setCfg({ ...cfg, contactEmail: e.target.value })}
                className="w-full px-3 py-2 text-sm bg-white dark:bg-[#0B1120] border border-slate-300 dark:border-slate-700 rounded-lg"
                required
              />
            </label>
          </div>

          <div className="pt-4 border-t border-slate-200 dark:border-slate-800 grid grid-cols-1 sm:grid-cols-3 gap-4">
            <label className="space-y-1 text-xs font-medium">
              <span>{lang === 'vi' ? 'Giá gói 1 tháng (VNĐ)' : '1-Month Price (VND)'}</span>
              <input
                type="number"
                value={cfg.price1Month}
                onChange={(e) => setCfg({ ...cfg, price1Month: Number(e.target.value) })}
                className="w-full px-3 py-2 text-sm font-mono bg-white dark:bg-[#0B1120] border border-slate-300 dark:border-slate-700 rounded-lg"
              />
            </label>
            <label className="space-y-1 text-xs font-medium">
              <span>{lang === 'vi' ? 'Giá gói 3 tháng (VNĐ)' : '3-Month Price (VND)'}</span>
              <input
                type="number"
                value={cfg.price3Months}
                onChange={(e) => setCfg({ ...cfg, price3Months: Number(e.target.value) })}
                className="w-full px-3 py-2 text-sm font-mono bg-white dark:bg-[#0B1120] border border-slate-300 dark:border-slate-700 rounded-lg"
              />
            </label>
            <label className="space-y-1 text-xs font-medium">
              <span>{lang === 'vi' ? 'Giá gói 1 năm (VNĐ)' : '1-Year Price (VND)'}</span>
              <input
                type="number"
                value={cfg.price1Year}
                onChange={(e) => setCfg({ ...cfg, price1Year: Number(e.target.value) })}
                className="w-full px-3 py-2 text-sm font-mono bg-white dark:bg-[#0B1120] border border-slate-300 dark:border-slate-700 rounded-lg"
              />
            </label>
          </div>

          <div className="pt-4 border-t border-slate-200 dark:border-slate-800 grid grid-cols-1 sm:grid-cols-3 gap-4">
            <label className="space-y-1 text-xs font-medium">
              <span>{lang === 'vi' ? 'Ngân hàng nhận chuyển khoản' : 'Bank Name'}</span>
              <input
                value={cfg.bankName}
                onChange={(e) => setCfg({ ...cfg, bankName: e.target.value })}
                className="w-full px-3 py-2 text-sm bg-white dark:bg-[#0B1120] border border-slate-300 dark:border-slate-700 rounded-lg"
              />
            </label>
            <label className="space-y-1 text-xs font-medium">
              <span>{lang === 'vi' ? 'Số tài khoản' : 'Account Number'}</span>
              <input
                value={cfg.bankAccountNumber}
                onChange={(e) => setCfg({ ...cfg, bankAccountNumber: e.target.value })}
                className="w-full px-3 py-2 text-sm font-mono bg-white dark:bg-[#0B1120] border border-slate-300 dark:border-slate-700 rounded-lg"
              />
            </label>
            <label className="space-y-1 text-xs font-medium">
              <span>{lang === 'vi' ? 'Chủ tài khoản' : 'Account Holder'}</span>
              <input
                value={cfg.bankAccountOwner}
                onChange={(e) => setCfg({ ...cfg, bankAccountOwner: e.target.value })}
                className="w-full px-3 py-2 text-sm bg-white dark:bg-[#0B1120] border border-slate-300 dark:border-slate-700 rounded-lg"
              />
            </label>
          </div>

          <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-3">
            <div>
              <h3 className="text-sm font-semibold text-[#0F172A] dark:text-white">
                {lang === 'vi' ? 'Fanpage Facebook & Cộng đồng' : 'Facebook Fanpage & Community'}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {lang === 'vi'
                  ? 'Thông tin này hiển thị trực tiếp tại mục "FACEBOOK & CỘNG ĐỒNG" ở cuối trang chủ.'
                  : 'Displayed directly inside the "COMMUNITY & SUPPORT" section in the homepage footer.'}
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="space-y-1 text-xs font-medium">
                <span>{lang === 'vi' ? 'Tên Fanpage hiển thị' : 'Fanpage display name'}</span>
                <input
                  maxLength={120}
                  value={cfg.facebookPageName || ''}
                  onChange={(e) => setCfg({ ...cfg, facebookPageName: e.target.value })}
                  placeholder={lang === 'vi' ? 'VD: Ôn Thi Công Chức Pro' : 'e.g. CongChuc Pro Official'}
                  className="w-full px-3 py-2 text-sm bg-white dark:bg-[#0B1120] border border-slate-300 dark:border-slate-700 rounded-lg"
                />
              </label>
              <label className="space-y-1 text-xs font-medium">
                <span>{lang === 'vi' ? 'Link Fanpage Facebook (https://...)' : 'Facebook Fanpage URL (https://...)'}</span>
                <input
                  maxLength={500}
                  value={cfg.facebookPageUrl || ''}
                  onChange={(e) => setCfg({ ...cfg, facebookPageUrl: e.target.value })}
                  placeholder="https://www.facebook.com/tenfanpage"
                  className="w-full px-3 py-2 text-sm bg-white dark:bg-[#0B1120] border border-slate-300 dark:border-slate-700 rounded-lg"
                />
              </label>
            </div>
            <label className="block space-y-1 text-xs font-medium">
              <span>{lang === 'vi' ? 'Mô tả ngắn dưới Fanpage' : 'Short fanpage description'}</span>
              <textarea
                rows={2}
                maxLength={300}
                value={cfg.facebookPageDesc || ''}
                onChange={(e) => setCfg({ ...cfg, facebookPageDesc: e.target.value })}
                placeholder={
                  lang === 'vi'
                    ? 'VD: Cập nhật đề thi thử, tài liệu và lịch tuyển dụng công chức, viên chức mới nhất.'
                    : 'Optional short description shown in the footer community card.'
                }
                className="w-full px-3 py-2 text-sm bg-white dark:bg-[#0B1120] border border-slate-300 dark:border-slate-700 rounded-lg"
              />
            </label>
          </div>

          <p className="text-xs text-slate-500">
            {formatCurrencyVND(cfg.price1Month)} · {formatCurrencyVND(cfg.price3Months)} · {formatCurrencyVND(cfg.price1Year)}
          </p>

          <button
            type="submit"
            className="px-5 py-2.5 text-sm font-semibold text-white bg-[#0F4C81] hover:bg-[#0C3D68] dark:bg-[#0284C7] rounded-lg cursor-pointer"
          >
            {lang === 'vi' ? 'Lưu cấu hình' : 'Save Settings'}
          </button>
        </form>
      )}

      {/* Bulk Import Modal */}
      {bulkOpen && (
        <BulkImportModal
          exams={exams}
          defaultExamId={selectedExamId}
          lang={lang}
          onClose={() => setBulkOpen(false)}
          onSaveBatch={async (examId, drafts) => {
            await onSaveBulkQuestions(examId, drafts);
            setSelectedExamId(examId);
            flash(lang === 'vi' ? `Đã nhập ${drafts.length} câu hỏi thành công!` : `Imported ${drafts.length} questions!`);
          }}
        />
      )}

      {/* Manual Grant Modal */}
      {grantFormOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await onCreateGrant({
                email: grantEmail.trim().toLowerCase(),
                displayName: grantName.trim(),
                phone: grantPhone.trim(),
                role: grantRole,
                plan: grantPlan,
                groupIds: grantGroupIds,
                note: grantNote.trim(),
              });
              setGrantFormOpen(false);
              setGrantEmail('');
              setGrantName('');
              setGrantPhone('');
              setGrantGroupIds([]);
              setGrantNote('');
              flash(lang === 'vi' ? 'Đã tạo bản ghi cấp quyền thủ công!' : 'Manual grant created!');
            }}
            className="max-w-md w-full bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-bold">{t.addManualGrant}</h3>
              <button type="button" onClick={() => setGrantFormOpen(false)} className="p-1 text-slate-400 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <input
              required
              type="email"
              value={grantEmail}
              onChange={(e) => setGrantEmail(e.target.value)}
              placeholder="Email Google"
              className="w-full px-3 py-2 text-sm bg-white dark:bg-[#0B1120] border border-slate-300 dark:border-slate-700 rounded-lg"
            />
            <input
              required
              value={grantName}
              onChange={(e) => setGrantName(e.target.value)}
              placeholder={lang === 'vi' ? 'Họ và tên học viên' : 'Full Name'}
              className="w-full px-3 py-2 text-sm bg-white dark:bg-[#0B1120] border border-slate-300 dark:border-slate-700 rounded-lg"
            />
            <input
              value={grantPhone}
              onChange={(e) => setGrantPhone(e.target.value)}
              placeholder={lang === 'vi' ? 'Số điện thoại / Zalo' : 'Phone / Zalo'}
              className="w-full px-3 py-2 text-sm bg-white dark:bg-[#0B1120] border border-slate-300 dark:border-slate-700 rounded-lg"
            />
            <div className="grid grid-cols-2 gap-3">
              <select
                value={grantRole}
                onChange={(e) => setGrantRole(e.target.value as Role)}
                className="px-3 py-2 text-sm bg-white dark:bg-[#0B1120] border border-slate-300 dark:border-slate-700 rounded-lg"
              >
                <option value="student">{t.roleStudent}</option>
                <option value="instructor">{t.roleInstructor}</option>
                <option value="admin">{t.roleAdmin}</option>
              </select>
              <select
                value={grantPlan}
                onChange={(e) => setGrantPlan(e.target.value as Exclude<PlanKey, 'none'>)}
                className="px-3 py-2 text-sm bg-white dark:bg-[#0B1120] border border-slate-300 dark:border-slate-700 rounded-lg"
              >
                <option value="1_month">{PLAN_META['1_month'][lang]}</option>
                <option value="3_months">{PLAN_META['3_months'][lang]}</option>
                <option value="1_year">{PLAN_META['1_year'][lang]}</option>
              </select>
            </div>
            {memberGroups.length > 0 && (
              <div className="space-y-1.5">
                <span className="block text-xs font-medium text-slate-600 dark:text-slate-300">
                  {lang === 'vi' ? 'Nhóm thành viên' : 'Member groups'}
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {memberGroups.map((g) => {
                    const checked = grantGroupIds.includes(g.id);
                    return (
                      <button
                        key={g.id}
                        type="button"
                        onClick={() =>
                          setGrantGroupIds((prev) =>
                            checked ? prev.filter((id) => id !== g.id) : [...prev, g.id]
                          )
                        }
                        className={`px-2.5 py-1 text-xs font-medium rounded-md border cursor-pointer transition-colors ${
                          checked
                            ? getMemberGroupBadgeClass(g.color)
                            : 'border-slate-300 dark:border-slate-700 text-slate-500 hover:text-slate-700'
                        }`}
                      >
                        {checked ? '✓ ' : '+ '}{g.name}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
            <input
              value={grantNote}
              onChange={(e) => setGrantNote(e.target.value)}
              placeholder={lang === 'vi' ? 'Ghi chú (VD: Đã nhận CK ngày...)' : 'Note (e.g. transfer ref)'}
              className="w-full px-3 py-2 text-sm bg-white dark:bg-[#0B1120] border border-slate-300 dark:border-slate-700 rounded-lg"
            />
            <button
              type="submit"
              className="w-full py-2.5 text-sm font-semibold text-white bg-[#0F4C81] dark:bg-[#0284C7] rounded-lg cursor-pointer"
            >
              {lang === 'vi' ? 'Lưu cấp quyền' : 'Save Grant'}
            </button>
          </form>
        </div>
      )}

      {/* Exam Create/Edit Modal */}
      {examModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4 overflow-y-auto">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const id = await onSaveExam(
                {
                  title: examTitle.trim(),
                  description: examDesc.trim(),
                  category: examCategory,
                  difficulty: examDifficulty,
                  durationMinutes: Number(examDuration) || 30,
                  passingScore: Number(examPass) || 5,
                  mode: 'both',
                  allowHintsInExam: examAllowHints,
                  requireFullscreen: examFullscreen,
                  maxViolations: Number(examMaxViolations) || 3,
                  isFreeSample: examFree,
                  isPublished: examPublished,
                  menuTopicId: examMenuTopicId,
                  shuffleQuestions: examShuffleQuestions,
                  shuffleOptions: examShuffleOptions,
                  allowedGroupIds: examAllowedGroupIds,
                },
                editingExamId
              );
              setSelectedExamId(id);
              setExamModalOpen(false);
              flash(lang === 'vi' ? 'Đã lưu thông tin đề thi!' : 'Exam saved!');
            }}
            className="max-w-xl w-full max-h-[90vh] overflow-y-auto bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4 my-auto"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-bold">
                {editingExamId
                  ? lang === 'vi' ? 'Cập nhật đề thi' : 'Edit Exam'
                  : t.createExamBtn}
              </h3>
              <button type="button" onClick={() => setExamModalOpen(false)} className="p-1 text-slate-400 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <label className="block space-y-1 text-xs font-medium">
              <span>{lang === 'vi' ? 'Tên đề thi' : 'Exam title'}</span>
              <input
                required
                value={examTitle}
                onChange={(e) => setExamTitle(e.target.value)}
                placeholder={lang === 'vi' ? 'Tên đề thi...' : 'Exam title...'}
                className="w-full px-3 py-2 text-sm bg-white dark:bg-[#0B1120] border border-slate-300 dark:border-slate-700 rounded-lg"
              />
            </label>
            <label className="block space-y-1 text-xs font-medium">
              <span>{lang === 'vi' ? 'Mô tả ngắn' : 'Short description'}</span>
              <textarea
                value={examDesc}
                onChange={(e) => setExamDesc(e.target.value)}
                rows={2}
                placeholder={lang === 'vi' ? 'Mô tả ngắn về phạm vi kiến thức...' : 'Short description...'}
                className="w-full px-3 py-2 text-sm bg-white dark:bg-[#0B1120] border border-slate-300 dark:border-slate-700 rounded-lg"
              />
            </label>

            {/* Menu Topic Picker */}
            <label className="block space-y-1 text-xs font-medium">
              <span>{lang === 'vi' ? 'Gắn vào mục menu chủ đề' : 'Assign to menu topic'}</span>
              <select
                value={examMenuTopicId}
                onChange={(e) => {
                  const nextId = e.target.value;
                  setExamMenuTopicId(nextId);
                  if (nextId) {
                    const info = findMenuTopicInfo(nextId, menuFields);
                    if (info?.item.category) {
                      setExamCategory(info.item.category);
                    }
                  }
                }}
                className="w-full px-3 py-2 text-sm bg-white dark:bg-[#0B1120] border border-slate-300 dark:border-slate-700 rounded-lg"
              >
                <option value="">
                  {lang === 'vi'
                    ? '-- Không gắn cố định (tự khớp theo chuyên mục / từ khóa) --'
                    : '-- Unassigned (auto-match by category/keywords) --'}
                </option>
                {menuFields.map((field) =>
                  field.groups.map((group) => (
                    <optgroup
                      key={group.id}
                      label={`${lang === 'en' ? field.labelEn : field.label} · ${lang === 'en' ? group.titleEn : group.title}`}
                    >
                      {group.items.map((item) => (
                        <option key={item.id} value={item.id}>
                          {lang === 'en' ? item.labelEn : item.label}
                        </option>
                      ))}
                    </optgroup>
                  ))
                )}
              </select>
              <span className="block text-[11px] font-normal text-slate-500">
                {lang === 'vi'
                  ? 'Chọn đúng chủ đề trên thanh menu để đề thi hiển thị và cộng số lượng ngay tại mục đó.'
                  : 'Exam will appear and be counted directly under the selected menu topic.'}
              </span>
            </label>

            <div className="grid grid-cols-2 gap-3">
              <label className="space-y-1 text-xs font-medium">
                <span>{lang === 'vi' ? 'Chuyên mục' : 'Category'}</span>
                <select
                  value={examCategory}
                  onChange={(e) => setExamCategory(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-white dark:bg-[#0B1120] border border-slate-300 dark:border-slate-700 rounded-lg"
                >
                  {availableCategories.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </label>
              <label className="space-y-1 text-xs font-medium">
                <span>{lang === 'vi' ? 'Độ khó' : 'Difficulty'}</span>
                <select
                  value={examDifficulty}
                  onChange={(e) => setExamDifficulty(e.target.value as Difficulty)}
                  className="w-full px-3 py-2 text-sm bg-white dark:bg-[#0B1120] border border-slate-300 dark:border-slate-700 rounded-lg"
                >
                  <option value="easy">{t.easy}</option>
                  <option value="medium">{t.medium}</option>
                  <option value="hard">{t.hard}</option>
                </select>
              </label>
            </div>

            {/* Free vs Paid explicit choice */}
            <div className="space-y-1.5">
              <span className="block text-xs font-medium">
                {lang === 'vi' ? 'Phân loại hiển thị đề thi' : 'Exam access tier'}
              </span>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setExamFree(true)}
                  className={`px-3 py-2.5 rounded-lg border text-left transition-colors cursor-pointer ${
                    examFree
                      ? 'border-emerald-600 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-200'
                      : 'border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800'
                  }`}
                >
                  <span className="block text-xs font-semibold">
                    {lang === 'vi' ? 'Đề miễn phí' : 'Free Exam'}
                  </span>
                  <span className="block text-[11px] opacity-80">
                    {lang === 'vi' ? 'Khách làm ngay không cần đăng nhập' : 'Open to guests without login'}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => setExamFree(false)}
                  className={`px-3 py-2.5 rounded-lg border text-left transition-colors cursor-pointer ${
                    !examFree
                      ? 'border-amber-600 bg-amber-50 dark:bg-amber-950/40 text-amber-900 dark:text-amber-200'
                      : 'border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800'
                  }`}
                >
                  <span className="block text-xs font-semibold">
                    {lang === 'vi' ? 'Đề trả phí (Pro)' : 'Paid Exam (Pro)'}
                  </span>
                  <span className="block text-[11px] opacity-80">
                    {lang === 'vi' ? 'Dành cho tài khoản đã kích hoạt gói' : 'Requires active paid plan'}
                  </span>
                </button>
              </div>
            </div>

            {/* Question order & Answer option shuffle choices */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <span className="block text-xs font-medium">
                  {lang === 'vi' ? 'Thứ tự câu hỏi' : 'Question order'}
                </span>
                <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg text-xs">
                  <button
                    type="button"
                    onClick={() => setExamShuffleQuestions(false)}
                    className={`py-1.5 px-2 rounded-md font-medium transition-colors cursor-pointer ${
                      !examShuffleQuestions
                        ? 'bg-white dark:bg-[#111827] text-[#0F4C81] dark:text-[#38BDF8] shadow-sm font-semibold'
                        : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    {lang === 'vi' ? 'Giữ nguyên' : 'Original'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setExamShuffleQuestions(true)}
                    className={`py-1.5 px-2 rounded-md font-medium transition-colors cursor-pointer ${
                      examShuffleQuestions
                        ? 'bg-white dark:bg-[#111827] text-[#0F4C81] dark:text-[#38BDF8] shadow-sm font-semibold'
                        : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    {lang === 'vi' ? 'Đảo câu hỏi' : 'Shuffle'}
                  </button>
                </div>
              </div>

              <div className="space-y-1.5">
                <span className="block text-xs font-medium">
                  {lang === 'vi' ? 'Thứ tự đáp án A/B/C/D' : 'Answer options order'}
                </span>
                <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg text-xs">
                  <button
                    type="button"
                    onClick={() => setExamShuffleOptions(false)}
                    className={`py-1.5 px-2 rounded-md font-medium transition-colors cursor-pointer ${
                      !examShuffleOptions
                        ? 'bg-white dark:bg-[#111827] text-[#0F4C81] dark:text-[#38BDF8] shadow-sm font-semibold'
                        : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    {lang === 'vi' ? 'Giữ nguyên' : 'Original'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setExamShuffleOptions(true)}
                    className={`py-1.5 px-2 rounded-md font-medium transition-colors cursor-pointer ${
                      examShuffleOptions
                        ? 'bg-white dark:bg-[#111827] text-[#0F4C81] dark:text-[#38BDF8] shadow-sm font-semibold'
                        : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    {lang === 'vi' ? 'Ngẫu nhiên' : 'Shuffle'}
                  </button>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3 text-xs">
              <label className="space-y-1">
                <span>{lang === 'vi' ? 'Số phút' : 'Minutes'}</span>
                <input type="number" min={1} max={300} value={examDuration} onChange={(e) => setExamDuration(Number(e.target.value))} className="w-full px-2.5 py-2 text-sm font-mono bg-white dark:bg-[#0B1120] border border-slate-300 dark:border-slate-700 rounded-lg" />
              </label>
              <label className="space-y-1">
                <span>{t.passingScore}</span>
                <input type="number" min={1} max={10} step={0.5} value={examPass} onChange={(e) => setExamPass(Number(e.target.value))} className="w-full px-2.5 py-2 text-sm font-mono bg-white dark:bg-[#0B1120] border border-slate-300 dark:border-slate-700 rounded-lg" />
              </label>
              <label className="space-y-1">
                <span>{lang === 'vi' ? 'Vi phạm tối đa' : 'Max Flags'}</span>
                <input type="number" min={1} max={20} value={examMaxViolations} onChange={(e) => setExamMaxViolations(Number(e.target.value))} className="w-full px-2.5 py-2 text-sm font-mono bg-white dark:bg-[#0B1120] border border-slate-300 dark:border-slate-700 rounded-lg" />
              </label>
            </div>
            {/* Member Group Restriction */}
            <div className="space-y-2 p-3 rounded-lg bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0F172A] dark:text-white">
                  <Users className="w-3.5 h-3.5 text-[#0F4C81] dark:text-sky-400" />
                  {lang === 'vi' ? 'Nhóm thành viên được phép làm bài' : 'Allowed member groups'}
                </span>
                {examAllowedGroupIds.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setExamAllowedGroupIds([])}
                    className="text-[11px] font-medium text-[#0F4C81] dark:text-sky-400 hover:underline cursor-pointer"
                  >
                    {lang === 'vi' ? 'Cho phép tất cả' : 'Allow all'}
                  </button>
                )}
              </div>
              {memberGroups.length === 0 ? (
                <p className="text-[11px] text-slate-500">
                  {lang === 'vi'
                    ? 'Chưa có nhóm thành viên nào. Tạo nhóm trong tab "Nhóm TV" để giới hạn đề thi theo nhóm.'
                    : 'No member groups yet. Create groups in the "Groups" tab first.'}
                </p>
              ) : (
                <div className="flex flex-wrap gap-1.5">
                  {memberGroups.map((g) => {
                    const checked = examAllowedGroupIds.includes(g.id);
                    return (
                      <label
                        key={g.id}
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-md border cursor-pointer transition-colors ${
                          checked
                            ? getMemberGroupBadgeClass(g.color)
                            : 'bg-white dark:bg-[#0B1120] border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() =>
                            setExamAllowedGroupIds((prev) =>
                              checked ? prev.filter((id) => id !== g.id) : [...prev, g.id]
                            )
                          }
                          className="accent-[#0F4C81]"
                        />
                        {g.name}
                      </label>
                    );
                  })}
                </div>
              )}
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                {lang === 'vi'
                  ? 'Không chọn nhóm nào = cho phép tất cả thành viên đủ điều kiện. Chọn 1 hoặc nhiều nhóm = chỉ thành viên thuộc nhóm đó (và quản trị viên) mới được làm.'
                  : 'None selected = all eligible members. Selecting groups restricts access to members in those groups (plus admins/instructors).'}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs pt-1">
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={examFullscreen} onChange={(e) => setExamFullscreen(e.target.checked)} />
                {lang === 'vi' ? 'Toàn màn hình' : 'Require fullscreen'}
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={examAllowHints} onChange={(e) => setExamAllowHints(e.target.checked)} />
                {lang === 'vi' ? 'Gợi ý khi thi thật' : 'Allow hints in exam'}
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={examPublished} onChange={(e) => setExamPublished(e.target.checked)} />
                {lang === 'vi' ? 'Xuất bản ngay' : 'Published'}
              </label>
            </div>
            <button type="submit" className="w-full py-2.5 text-sm font-semibold text-white bg-[#0F4C81] dark:bg-[#0284C7] rounded-lg cursor-pointer">
              {lang === 'vi' ? 'Lưu đề thi' : 'Save Exam'}
            </button>
          </form>
        </div>
      )}

      {/* Single Question Modal */}
      {qModalOpen && selectedExamId && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4 overflow-y-auto">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const targetExam = exams.find((ex) => ex.id === selectedExamId);
              await onSaveQuestion(
                {
                  examId: selectedExamId,
                  category: qCategory,
                  difficulty: qDifficulty,
                  stem: qStem.trim(),
                  options: qOptions,
                  correctIndex: qCorrect,
                  hint: qHint.trim() || 'Đọc kỹ từ khóa chính trong câu hỏi.',
                  explanation: qExplanation.trim() || `Đáp án đúng là ${LETTERS[qCorrect]}.`,
                  optionExplanations: qOptExplanations.map((s, i) =>
                    s.trim() || (i === qCorrect ? 'Đây là phương án chính xác.' : 'Phương án chưa chính xác.')
                  ) as [string, string, string, string],
                  isFreeSample: !!targetExam?.isFreeSample,
                },
                editingQId
              );
              setQModalOpen(false);
              flash(lang === 'vi' ? 'Đã lưu câu hỏi!' : 'Question saved!');
            }}
            className="max-w-2xl w-full bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4 max-h-[92vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-bold">
                {editingQId ? (lang === 'vi' ? 'Chỉnh sửa câu hỏi' : 'Edit Question') : (lang === 'vi' ? 'Thêm câu hỏi mới' : 'New Question')}
              </h3>
              <button type="button" onClick={() => setQModalOpen(false)} className="p-1 text-slate-400 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <textarea
              required
              rows={3}
              value={qStem}
              onChange={(e) => setQStem(e.target.value)}
              placeholder={lang === 'vi' ? 'Nội dung câu hỏi...' : 'Question stem...'}
              className="w-full px-3 py-2 text-sm bg-white dark:bg-[#0B1120] border border-slate-300 dark:border-slate-700 rounded-lg"
            />
            <div className="space-y-2.5">
              {LETTERS.map((letter, idx) => (
                <div key={letter} className="grid grid-cols-1 sm:grid-cols-2 gap-2 items-center">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setQCorrect(idx)}
                      className={`w-8 h-8 rounded font-mono text-xs font-bold shrink-0 cursor-pointer ${
                        qCorrect === idx ? 'bg-emerald-600 text-white' : 'bg-slate-200 dark:bg-slate-800'
                      }`}
                    >
                      {letter}
                    </button>
                    <input
                      required
                      value={qOptions[idx]}
                      onChange={(e) => {
                        const next = [...qOptions] as [string, string, string, string];
                        next[idx] = e.target.value;
                        setQOptions(next);
                      }}
                      placeholder={`${lang === 'vi' ? 'Đáp án' : 'Option'} ${letter}`}
                      className="flex-1 px-2.5 py-1.5 text-sm bg-white dark:bg-[#0B1120] border border-slate-300 dark:border-slate-700 rounded-lg"
                    />
                  </div>
                  <input
                    value={qOptExplanations[idx]}
                    onChange={(e) => {
                      const next = [...qOptExplanations] as [string, string, string, string];
                      next[idx] = e.target.value;
                      setQOptExplanations(next);
                    }}
                    placeholder={`${lang === 'vi' ? 'Giải thích phương án' : 'Why'} ${letter}...`}
                    className="px-2.5 py-1.5 text-xs bg-white dark:bg-[#0B1120] border border-slate-200 dark:border-slate-700 rounded-lg"
                  />
                </div>
              ))}
            </div>
            <input
              value={qHint}
              onChange={(e) => setQHint(e.target.value)}
              placeholder={lang === 'vi' ? 'Gợi ý trả lời...' : 'Hint...'}
              className="w-full px-3 py-2 text-sm bg-white dark:bg-[#0B1120] border border-slate-300 dark:border-slate-700 rounded-lg"
            />
            <textarea
              rows={2}
              value={qExplanation}
              onChange={(e) => setQExplanation(e.target.value)}
              placeholder={lang === 'vi' ? 'Giải thích tổng quát (căn cứ pháp lý)...' : 'Overall explanation...'}
              className="w-full px-3 py-2 text-sm bg-white dark:bg-[#0B1120] border border-slate-300 dark:border-slate-700 rounded-lg"
            />
            <button type="submit" className="w-full py-2.5 text-sm font-semibold text-white bg-[#0F4C81] dark:bg-[#0284C7] rounded-lg cursor-pointer">
              {lang === 'vi' ? 'Lưu câu hỏi' : 'Save Question'}
            </button>
          </form>
        </div>
      )}
    </div>
  );
};
