export type Role = 'student' | 'instructor' | 'admin';
export type PlanKey = 'none' | '1_month' | '3_months' | '1_year';
export type SubscriptionStatus = 'inactive' | 'active' | 'expired' | 'locked';
export type Difficulty = 'easy' | 'medium' | 'hard';
export type ExamMode = 'practice' | 'exam';
export type Language = 'vi' | 'en';

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  phone?: string;
  photoURL?: string;
  role: Role;
  plan: PlanKey;
  subscriptionStatus: SubscriptionStatus;
  subscriptionExpiresAt?: unknown;
  groupIds?: string[];
  note?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ManualGrant {
  id: string;
  email: string;
  displayName: string;
  phone?: string;
  role: Role;
  plan: Exclude<PlanKey, 'none'>;
  durationDays: number;
  status: 'pending' | 'claimed';
  groupIds?: string[];
  note?: string;
  createdBy: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface PlatformSettings {
  brandName: string;
  contactPhone: string;
  contactZalo?: string;
  contactEmail: string;
  bankName?: string;
  bankAccountNumber?: string;
  bankAccountOwner?: string;
  price1Month: number;
  price3Months: number;
  price1Year: number;
  defaultMaxViolations: number;
  facebookPageName?: string;
  facebookPageUrl?: string;
  facebookPageDesc?: string;
  updatedAt?: unknown;
}

export interface Exam {
  id: string;
  title: string;
  titleEn?: string;
  description?: string;
  category: string;
  difficulty: Difficulty;
  durationMinutes: number;
  passingScore: number;
  questionCount: number;
  mode: 'practice' | 'exam' | 'both';
  allowHintsInExam: boolean;
  requireFullscreen: boolean;
  maxViolations: number;
  isFreeSample: boolean;
  isPublished: boolean;
  menuTopicId?: string;
  shuffleQuestions?: boolean;
  shuffleOptions?: boolean;
  allowedGroupIds?: string[];
  createdBy: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type NewsCategory = 'announcement' | 'recruitment' | 'policy' | 'guide';

export interface NewsItem {
  id: string;
  title: string;
  summary: string;
  content: string;
  category: NewsCategory;
  isPinned: boolean;
  isPublished: boolean;
  coverImageUrl?: string;
  createdBy: string;
  authorName: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Question {
  id: string;
  examId: string;
  category: string;
  difficulty: Difficulty;
  stem: string;
  options: [string, string, string, string];
  correctIndex: number;
  hint: string;
  explanation: string;
  optionExplanations: [string, string, string, string];
  isFreeSample: boolean;
  createdBy: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ParsedQuestionDraft {
  id: string;
  stem: string;
  options: [string, string, string, string];
  correctIndex: number;
  hint: string;
  explanation: string;
  optionExplanations: [string, string, string, string];
  category: string;
  difficulty: Difficulty;
}

export interface ViolationEvent {
  type:
    | 'tab_switch'
    | 'window_blur'
    | 'fullscreen_exit'
    | 'copy_attempt'
    | 'context_menu'
    | 'shortcut_blocked';
  timestamp: string;
  detail: string;
}

export interface AttemptAnswer {
  questionId: string;
  selectedIndex: number;
  correctIndex: number;
  isCorrect: boolean;
  flagged: boolean;
}

export interface TopicStat {
  category: string;
  correct: number;
  total: number;
  accuracy: number;
}

export interface ExamAttempt {
  id: string;
  userId: string;
  userName: string;
  userEmail: string;
  examId: string;
  examTitle: string;
  category: string;
  mode: ExamMode;
  score: number;
  correctCount: number;
  totalQuestions: number;
  percentage: number;
  passed: boolean;
  timeSpentSeconds: number;
  autoSubmitted: boolean;
  violationCount: number;
  violations: ViolationEvent[];
  answers: AttemptAnswer[];
  topicBreakdown: TopicStat[];
  status: 'completed' | 'flagged';
  submittedAt?: unknown;
}

export const PLAN_META: Record<PlanKey, { vi: string; en: string; days: number }> = {
  none: { vi: 'Miễn phí', en: 'Free', days: 0 },
  '1_month': { vi: '1 tháng', en: '1 Month', days: 30 },
  '3_months': { vi: '3 tháng', en: '3 Months', days: 90 },
  '1_year': { vi: '1 năm', en: '1 Year', days: 365 },
};

export const SUBJECT_CATEGORIES = [
  'Kiến thức chung',
  'Quản lý nhà nước',
  'Đảng - Đoàn thể',
  'Luật Viên chức',
  'Giáo dục',
  'Y tế',
  'Tài chính - Kế toán',
  'Thanh tra - Hải quan - Tòa án',
  'Địa phương',
  'Tiếng Anh hành chính',
  'Tin học văn phòng',
];
