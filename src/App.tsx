import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  auth,
  BOOTSTRAPPED_ADMIN_EMAIL,
  db,
  googleProvider,
  handleFirestoreError,
  isSubscriptionActive,
  OperationType,
  testConnection,
  toDate,
} from './lib/firebase';
import { DEFAULT_SETTINGS, SEED_EXAMS } from './lib/seedData';
import { PORTAL_FIELDS, type PortalField } from './lib/portalMenu';
import { sanitizeStudyPack, STUDY_PACKS, type StudyPack } from './lib/studyPacks';
import {
  buildDefaultPricingPlans,
  DEFAULT_CANDIDATE_BENEFITS_VI,
  sanitizeBenefits,
  sanitizePricingPlan,
  type PricingPlan,
} from './lib/pricingPlans';
import {
  canMemberAccessExam,
  DEFAULT_MEMBER_GROUPS,
  getGroupNames,
  sanitizeGroupIdList,
  sanitizeMemberGroup,
  type MemberGroup,
} from './lib/memberGroups';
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
} from './types';
import { ErrorBoundary } from './components/ErrorBoundary';
import { LandingPage } from './components/LandingPage';
import { DashboardApp } from './components/DashboardApp';
import { ExamWorkspace, type ExamSubmitPayload } from './components/ExamWorkspace';
import { AttemptReportView } from './components/AttemptReportView';
import { AuthModal, type AuthModalMode } from './components/AuthModal';

function makeSafeId(prefix: string): string {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

function mapFirebaseAuthError(err: any, lang: Language): string | null {
  const code = err?.code || '';
  if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
    return null;
  }
  const viMap: Record<string, string> = {
    'auth/operation-not-allowed':
      'Phương thức Email/Mật khẩu chưa được bật trong Firebase Console. Quản trị viên hãy vào Authentication → Sign-in method → bật Email/Password.',
    'auth/email-already-in-use':
      'Email này đã được đăng ký. Vui lòng chuyển sang tab Đăng nhập hoặc dùng Quên mật khẩu.',
    'auth/invalid-email': 'Địa chỉ email không đúng định dạng.',
    'auth/weak-password': 'Mật khẩu quá yếu. Vui lòng chọn mật khẩu tối thiểu 6 ký tự.',
    'auth/invalid-credential': 'Email hoặc mật khẩu không chính xác.',
    'auth/wrong-password': 'Mật khẩu không chính xác.',
    'auth/user-not-found': 'Không tìm thấy tài khoản với email này.',
    'auth/user-disabled': 'Tài khoản này đã bị vô hiệu hóa.',
    'auth/too-many-requests': 'Bạn thao tác quá nhiều lần. Vui lòng thử lại sau ít phút.',
    'auth/network-request-failed': 'Lỗi kết nối mạng. Vui lòng kiểm tra internet và thử lại.',
    'auth/account-exists-with-different-credential':
      'Email này đã đăng ký bằng phương thức khác (ví dụ Google). Vui lòng đăng nhập bằng Google.',
  };
  const enMap: Record<string, string> = {
    'auth/operation-not-allowed':
      'Email/Password sign-in is not enabled yet in Firebase Console (Authentication → Sign-in method → Email/Password).',
    'auth/email-already-in-use':
      'This email is already registered. Please sign in or reset your password.',
    'auth/invalid-email': 'Invalid email format.',
    'auth/weak-password': 'Password is too weak. Please use at least 6 characters.',
    'auth/invalid-credential': 'Incorrect email or password.',
    'auth/wrong-password': 'Incorrect password.',
    'auth/user-not-found': 'No account found with this email.',
    'auth/user-disabled': 'This account has been disabled.',
    'auth/too-many-requests': 'Too many attempts. Please wait a few minutes and try again.',
    'auth/network-request-failed': 'Network error. Please check your connection and try again.',
    'auth/account-exists-with-different-credential':
      'This email is registered with another sign-in method (such as Google).',
  };
  const dict = lang === 'vi' ? viMap : enMap;
  if (dict[code]) return dict[code];
  return err?.message || (lang === 'vi' ? 'Xác thực không thành công.' : 'Authentication failed.');
}

export function AppContent() {
  const [isDark, setIsDark] = useState<boolean>(() => {
    try {
      return localStorage.getItem('cc_theme') === 'dark';
    } catch {
      return false;
    }
  });
  const lang: Language = 'vi';

  const [authReady, setAuthReady] = useState(false);
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(false);
  const [profile, setProfile] = useState<UserProfile | null>(null);

  const [settings, setSettings] = useState<PlatformSettings>({
    ...DEFAULT_SETTINGS,
  });
  const [menuFields, setMenuFields] = useState<PortalField[]>(PORTAL_FIELDS);
  const [studyPacks, setStudyPacks] = useState<StudyPack[]>(STUDY_PACKS);
  const [pricingPlans, setPricingPlans] = useState<PricingPlan[]>(() =>
    buildDefaultPricingPlans(DEFAULT_SETTINGS)
  );
  const [candidateBenefits, setCandidateBenefits] = useState<string[]>(
    DEFAULT_CANDIDATE_BENEFITS_VI
  );
  const [memberGroups, setMemberGroups] = useState<MemberGroup[]>(DEFAULT_MEMBER_GROUPS);
  const [exams, setExams] = useState<Exam[]>([]);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [news, setNews] = useState<NewsItem[]>([]);
  const [myAttempts, setMyAttempts] = useState<ExamAttempt[]>([]);
  const [allUsers, setAllUsers] = useState<UserProfile[]>([]);
  const [allAttempts, setAllAttempts] = useState<ExamAttempt[]>([]);
  const [manualGrants, setManualGrants] = useState<ManualGrant[]>([]);

  const [screen, setScreen] = useState<'landing' | 'dashboard' | 'exam' | 'report'>('landing');
  const [returnScreen, setReturnScreen] = useState<'landing' | 'dashboard'>('landing');
  const [activeExamSession, setActiveExamSession] = useState<{
    exam: Exam;
    questions: Question[];
    mode: ExamMode;
  } | null>(null);
  const [activeReport, setActiveReport] = useState<{
    attempt: ExamAttempt;
    questions: Question[];
  } | null>(null);
  const [submittingExam, setSubmittingExam] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalMode, setAuthModalMode] = useState<AuthModalMode>('register');
  const pendingDisplayNameRef = useRef<string | null>(null);
  const emailSignUpInProgressRef = useRef(false);
  const [menuFilter, setMenuFilter] = useState<{
    category: string;
    searchQuery: string;
    label: string;
    topicId?: string;
  } | null>(null);

  // Sync Tailwind dark mode class
  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark);
    try {
      localStorage.setItem('cc_theme', isDark ? 'dark' : 'light');
    } catch {
      // ignore
    }
  }, [isDark]);

  useEffect(() => {
    document.documentElement.lang = 'vi';
  }, []);

  // Startup connection check & public settings + menu config load
  useEffect(() => {
    void testConnection();
    const unsubSettings = onSnapshot(
      doc(db, 'settings', 'public'),
      (snap) => {
        if (snap.exists()) {
          setSettings({ ...DEFAULT_SETTINGS, ...(snap.data() as PlatformSettings) });
        }
      },
      () => {
        // Public settings fallback gracefully to DEFAULT_SETTINGS if not created yet
      }
    );
    const unsubMenu = onSnapshot(
      doc(db, 'settings', 'menu'),
      (snap) => {
        const data = snap.data();
        if (snap.exists() && Array.isArray(data?.fields) && data.fields.length > 0) {
          setMenuFields(data.fields as PortalField[]);
        } else {
          setMenuFields(PORTAL_FIELDS);
        }
      },
      () => {
        setMenuFields(PORTAL_FIELDS);
      }
    );
    const unsubStudyPacks = onSnapshot(
      doc(db, 'settings', 'study_packs'),
      (snap) => {
        const data = snap.data();
        if (snap.exists() && Array.isArray(data?.packs)) {
          setStudyPacks(
            data.packs.map((item, idx) => sanitizeStudyPack(item as Partial<StudyPack>, idx))
          );
        } else {
          setStudyPacks(STUDY_PACKS);
        }
      },
      () => {
        setStudyPacks(STUDY_PACKS);
      }
    );
    const unsubPlans = onSnapshot(
      doc(db, 'settings', 'plans'),
      (snap) => {
        const data = snap.data();
        if (snap.exists() && Array.isArray(data?.plans)) {
          setPricingPlans(
            data.plans.map((item, idx) => sanitizePricingPlan(item as Partial<PricingPlan>, idx))
          );
          setCandidateBenefits(sanitizeBenefits(data?.benefits));
        } else {
          setPricingPlans(buildDefaultPricingPlans(DEFAULT_SETTINGS));
          setCandidateBenefits(DEFAULT_CANDIDATE_BENEFITS_VI);
        }
      },
      () => {
        setPricingPlans(buildDefaultPricingPlans(DEFAULT_SETTINGS));
        setCandidateBenefits(DEFAULT_CANDIDATE_BENEFITS_VI);
      }
    );
    return () => {
      unsubSettings();
      unsubMenu();
      unsubStudyPacks();
      unsubPlans();
    };
  }, []);

  // Auth Readiness Gate + user profile provisioning
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      setAuthUser(user);
      if (!user) {
        setProfile(null);
        setAuthReady(true);
        setScreen('landing');
        return;
      }

      if (emailSignUpInProgressRef.current) {
        setAuthReady(true);
        return;
      }

      const userRef = doc(db, 'users', user.uid);
      try {
        const snap = await getDoc(userRef);
        if (!snap.exists()) {
          const isBootstrap =
            user.emailVerified && user.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase();
          const chosenName = pendingDisplayNameRef.current || user.displayName || user.email || 'Học viên';
          pendingDisplayNameRef.current = null;
          const newProfile = {
            uid: user.uid,
            email: user.email || '',
            displayName: chosenName.slice(0, 120),
            phone: '',
            photoURL: (user.photoURL || '').slice(0, 600),
            role: (isBootstrap ? 'admin' : 'student') as Role,
            plan: 'none' as PlanKey,
            subscriptionStatus: isBootstrap ? 'active' : 'inactive',
            subscriptionExpiresAt: null,
            note: '',
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          };
          await setDoc(userRef, newProfile);
          if (isBootstrap) {
            try {
              await setDoc(doc(db, 'admins', user.uid), {
                uid: user.uid,
                email: user.email || BOOTSTRAPPED_ADMIN_EMAIL,
                grantedAt: serverTimestamp(),
              });
            } catch {
              // marker write optional if email rule already grants admin
            }
          }
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `users/${user.uid}`);
      } finally {
        setAuthReady(true);
      }
    });
    return unsub;
  }, []);

  // Live user profile listener (real-time subscription sync across devices!)
  useEffect(() => {
    if (!authReady || !authUser) return;
    const path = `users/${authUser.uid}`;
    const unsub = onSnapshot(
      doc(db, 'users', authUser.uid),
      (snap) => {
        if (snap.exists()) {
          setProfile(snap.data() as UserProfile);
        }
      },
      (err) => {
        handleFirestoreError(err, OperationType.GET, path);
      }
    );
    return unsub;
  }, [authReady, authUser]);

  const role = profile?.role;
  const canManage = role === 'admin' || role === 'instructor';
  const activeSub = isSubscriptionActive(profile);

  // Live member groups listener (signed-in users only, matches settings/member_groups rule)
  useEffect(() => {
    if (!authReady || !authUser) {
      setMemberGroups(DEFAULT_MEMBER_GROUPS);
      return;
    }
    const unsub = onSnapshot(
      doc(db, 'settings', 'member_groups'),
      (snap) => {
        const data = snap.data();
        if (snap.exists() && Array.isArray(data?.groups)) {
          setMemberGroups(
            data.groups.map((item, idx) => sanitizeMemberGroup(item as Partial<MemberGroup>, idx))
          );
        } else {
          setMemberGroups(DEFAULT_MEMBER_GROUPS);
        }
      },
      () => {
        setMemberGroups(DEFAULT_MEMBER_GROUPS);
      }
    );
    return unsub;
  }, [authReady, authUser]);

  // Live exams catalog listener (public published catalog for guests + full catalog for managers)
  useEffect(() => {
    if (!authReady) return;
    if (authUser && !profile) return;
    const q = canManage
      ? query(collection(db, 'exams'), limit(100))
      : query(collection(db, 'exams'), where('isPublished', '==', true), limit(100));

    const unsub = onSnapshot(
      q,
      (snap) => {
        const list = snap.docs
          .map((d) => ({ id: d.id, ...d.data() }) as Exam)
          .sort((a, b) => {
            const bt = toDate(b.createdAt)?.getTime() || toDate(b.updatedAt)?.getTime() || 0;
            const at = toDate(a.createdAt)?.getTime() || toDate(a.updatedAt)?.getTime() || 0;
            if (bt !== at) return bt - at;
            return a.title.localeCompare(b.title, 'vi');
          });
        setExams(list);
      },
      (err) => {
        handleFirestoreError(err, OperationType.LIST, 'exams');
      }
    );
    return unsub;
  }, [authReady, authUser, canManage, profile]);

  // Live news listener (published notices for guests/students, all for staff)
  useEffect(() => {
    if (!authReady) return;
    if (authUser && !profile) return;
    const q = canManage
      ? query(collection(db, 'news'), limit(50))
      : query(collection(db, 'news'), where('isPublished', '==', true), limit(50));

    const unsub = onSnapshot(
      q,
      (snap) => {
        const list = snap.docs
          .map((d) => ({ id: d.id, ...d.data() }) as NewsItem)
          .sort((a, b) => {
            if (a.isPinned !== b.isPinned) return a.isPinned ? -1 : 1;
            return (toDate(b.createdAt)?.getTime() || 0) - (toDate(a.createdAt)?.getTime() || 0);
          });
        setNews(list);
      },
      (err) => {
        handleFirestoreError(err, OperationType.LIST, 'news');
      }
    );
    return unsub;
  }, [authReady, authUser, canManage, profile]);

  // Live questions listener (free sample questions open to guests; paid questions require active plan or staff role)
  useEffect(() => {
    if (!authReady) return;
    if (authUser && !profile) return;
    const q =
      canManage || activeSub
        ? query(collection(db, 'questions'), limit(300))
        : query(collection(db, 'questions'), where('isFreeSample', '==', true), limit(200));

    const unsub = onSnapshot(
      q,
      (snap) => {
        const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }) as Question);
        setQuestions(list);
      },
      (err) => {
        handleFirestoreError(err, OperationType.LIST, 'questions');
      }
    );
    return unsub;
  }, [activeSub, authReady, authUser, canManage, profile]);

  // Live personal attempts listener
  useEffect(() => {
    if (!authReady || !authUser || !profile) return;
    const q = query(
      collection(db, 'exam_attempts'),
      where('userId', '==', authUser.uid),
      limit(100)
    );
    const unsub = onSnapshot(
      q,
      (snap) => {
        const list = snap.docs
          .map((d) => ({ id: d.id, ...d.data() }) as ExamAttempt)
          .sort((a, b) => (toDate(b.submittedAt)?.getTime() || 0) - (toDate(a.submittedAt)?.getTime() || 0));
        setMyAttempts(list);
      },
      (err) => {
        handleFirestoreError(err, OperationType.LIST, 'exam_attempts');
      }
    );
    return unsub;
  }, [authReady, authUser, profile]);

  // Admin / Instructor listeners
  useEffect(() => {
    if (!authReady || !authUser || !canManage) {
      setAllAttempts([]);
      return;
    }
    const q = query(collection(db, 'exam_attempts'), limit(200));
    const unsub = onSnapshot(
      q,
      (snap) => {
        const list = snap.docs
          .map((d) => ({ id: d.id, ...d.data() }) as ExamAttempt)
          .sort((a, b) => (toDate(b.submittedAt)?.getTime() || 0) - (toDate(a.submittedAt)?.getTime() || 0));
        setAllAttempts(list);
      },
      (err) => {
        handleFirestoreError(err, OperationType.LIST, 'exam_attempts');
      }
    );
    return unsub;
  }, [authReady, authUser, canManage]);

  useEffect(() => {
    if (!authReady || !authUser || role !== 'admin') {
      setAllUsers([]);
      setManualGrants([]);
      return;
    }
    const unsubUsers = onSnapshot(
      query(collection(db, 'users'), limit(200)),
      (snap) => {
        setAllUsers(snap.docs.map((d) => d.data() as UserProfile));
      },
      (err) => {
        handleFirestoreError(err, OperationType.LIST, 'users');
      }
    );
    const unsubGrants = onSnapshot(
      query(collection(db, 'manual_grants'), limit(100)),
      (snap) => {
        setManualGrants(snap.docs.map((d) => ({ id: d.id, ...d.data() }) as ManualGrant));
      },
      (err) => {
        handleFirestoreError(err, OperationType.LIST, 'manual_grants');
      }
    );
    return () => {
      unsubUsers();
      unsubGrants();
    };
  }, [authReady, authUser, role]);

  const openAuthModal = useCallback((mode: AuthModalMode = 'login') => {
    setAuthError(null);
    setAuthModalMode(mode);
    setAuthModalOpen(true);
  }, []);

  const handleClearAuthError = useCallback(() => {
    setAuthError(null);
  }, []);

  const handleGoogleSignIn = useCallback(async () => {
    setAuthLoading(true);
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
      setAuthModalOpen(false);
      setScreen('landing');
    } catch (err: any) {
      setAuthError(mapFirebaseAuthError(err, lang));
    } finally {
      setAuthLoading(false);
    }
  }, [lang]);

  const handleEmailSignIn = useCallback(
    async (email: string, password: string) => {
      setAuthLoading(true);
      setAuthError(null);
      try {
        await signInWithEmailAndPassword(auth, email, password);
        setAuthModalOpen(false);
        setScreen('landing');
      } catch (err: any) {
        setAuthError(mapFirebaseAuthError(err, lang));
      } finally {
        setAuthLoading(false);
      }
    },
    [lang]
  );

  const handleEmailSignUp = useCallback(
    async (displayName: string, email: string, password: string) => {
      setAuthLoading(true);
      setAuthError(null);
      pendingDisplayNameRef.current = displayName;
      emailSignUpInProgressRef.current = true;
      try {
        const cred = await createUserWithEmailAndPassword(auth, email, password);
        try {
          await updateProfile(cred.user, { displayName: displayName.slice(0, 120) });
        } catch {
          // non-fatal; Firestore profile uses displayName directly
        }
        try {
          await sendEmailVerification(cred.user);
        } catch {
          // non-fatal; user can resend verification from Dashboard
        }
        const userRef = doc(db, 'users', cred.user.uid);
        const snap = await getDoc(userRef);
        if (!snap.exists()) {
          await setDoc(userRef, {
            uid: cred.user.uid,
            email: cred.user.email || email,
            displayName: displayName.slice(0, 120),
            phone: '',
            photoURL: '',
            role: 'student' as Role,
            plan: 'none' as PlanKey,
            subscriptionStatus: 'inactive',
            subscriptionExpiresAt: null,
            note: '',
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } else {
          await updateDoc(userRef, {
            displayName: displayName.slice(0, 120),
            updatedAt: serverTimestamp(),
          });
        }
        setAuthModalOpen(false);
        setScreen('landing');
      } catch (err: any) {
        setAuthError(mapFirebaseAuthError(err, lang));
      } finally {
        pendingDisplayNameRef.current = null;
        emailSignUpInProgressRef.current = false;
        setAuthLoading(false);
      }
    },
    [lang]
  );

  const handleResetPassword = useCallback(
    async (email: string): Promise<boolean> => {
      setAuthLoading(true);
      setAuthError(null);
      try {
        await sendPasswordResetEmail(auth, email);
        return true;
      } catch (err: any) {
        if (err?.code === 'auth/user-not-found') {
          return true;
        }
        setAuthError(mapFirebaseAuthError(err, lang));
        return false;
      } finally {
        setAuthLoading(false);
      }
    },
    [lang]
  );

  const handleResendVerification = useCallback(async (): Promise<boolean> => {
    if (!auth.currentUser) return false;
    try {
      await sendEmailVerification(auth.currentUser);
      return true;
    } catch {
      return false;
    }
  }, []);

  const handleSignIn = useCallback(() => {
    openAuthModal('login');
  }, [openAuthModal]);

  const handleSignOut = useCallback(async () => {
    await signOut(auth);
    setScreen('landing');
    setActiveExamSession(null);
    setActiveReport(null);
  }, []);

  const handleStartExam = useCallback(
    async (exam: Exam, mode: ExamMode) => {
      setAuthError(null);
      const isGroupRestricted = !!(exam.allowedGroupIds && exam.allowedGroupIds.length > 0);
      const isAuthorizedForPaid = !!(authUser && profile && (canManage || activeSub));
      if (isGroupRestricted && !authUser) {
        void handleSignIn();
        return;
      }
      if (!exam.isFreeSample && !isAuthorizedForPaid) {
        if (!authUser) {
          void handleSignIn();
        } else {
          setAuthError(
            lang === 'vi'
              ? 'Đề thi này thuộc nhóm Trả phí. Vui lòng kích hoạt gói cước để làm bài.'
              : 'This exam is Paid. Please activate a subscription plan to start.'
          );
        }
        return;
      }
      if (!canMemberAccessExam(exam, profile, canManage)) {
        const groupNames = getGroupNames(exam.allowedGroupIds, memberGroups);
        const label = groupNames.length > 0
          ? groupNames.join(', ')
          : lang === 'vi'
            ? 'nhóm được phân quyền'
            : 'authorized groups';
        setAuthError(
          lang === 'vi'
            ? `Đề thi này chỉ dành cho thành viên thuộc nhóm: ${label}. Vui lòng liên hệ quản trị viên để được thêm vào nhóm.`
            : `This exam is restricted to member groups: ${label}. Please contact an administrator to be added.`
        );
        return;
      }

      let examQuestions = questions.filter((q) => q.examId === exam.id);
      if (examQuestions.length === 0) {
        try {
          const snap = await getDocs(
            query(
              collection(db, 'questions'),
              where('examId', '==', exam.id),
              ...(isAuthorizedForPaid ? [] : [where('isFreeSample', '==', true)]),
              limit(150)
            )
          );
          examQuestions = snap.docs.map((d) => ({ id: d.id, ...d.data() }) as Question);
        } catch (err) {
          handleFirestoreError(err, OperationType.LIST, 'questions');
        }
      }

      if (examQuestions.length === 0) {
        setAuthError(
          lang === 'vi'
            ? 'Đề thi này hiện chưa có câu hỏi nào. Vui lòng chọn đề khác.'
            : 'This exam does not have any questions yet. Please pick another exam.'
        );
        return;
      }

      setReturnScreen(screen === 'dashboard' ? 'dashboard' : 'landing');
      setActiveExamSession({ exam, questions: examQuestions, mode });
      setScreen('exam');
    },
    [activeSub, authUser, canManage, handleSignIn, lang, memberGroups, profile, questions, screen]
  );

  const handleSubmitExam = useCallback(
    async (payload: ExamSubmitPayload) => {
      const attemptId = makeSafeId('att');
      // Guests taking free exams get full instant grading & detailed explanations without writing to Firestore
      if (!authUser || !profile) {
        const guestAttempt: ExamAttempt = {
          id: attemptId,
          userId: 'guest',
          userName: lang === 'vi' ? 'Khách làm thử' : 'Guest',
          userEmail: '',
          examId: payload.exam.id,
          examTitle: payload.exam.title.slice(0, 200),
          category: payload.exam.category.slice(0, 80),
          mode: payload.mode,
          score: payload.score,
          correctCount: payload.correctCount,
          totalQuestions: payload.totalQuestions,
          percentage: payload.percentage,
          passed: payload.passed,
          timeSpentSeconds: payload.timeSpentSeconds,
          autoSubmitted: payload.autoSubmitted,
          violationCount: payload.violationCount,
          violations: payload.violations,
          answers: payload.answers,
          topicBreakdown: payload.topicBreakdown,
          status: payload.status,
          submittedAt: new Date(),
        };
        setActiveReport({
          attempt: guestAttempt,
          questions: activeExamSession?.questions || questions.filter((q) => q.examId === payload.exam.id),
        });
        setActiveExamSession(null);
        setScreen('report');
        return;
      }

      setSubmittingExam(true);
      const docData = {
        userId: authUser.uid,
        userName: profile.displayName.slice(0, 120),
        userEmail: profile.email.slice(0, 200),
        examId: payload.exam.id,
        examTitle: payload.exam.title.slice(0, 200),
        category: payload.exam.category.slice(0, 80),
        mode: payload.mode,
        score: payload.score,
        correctCount: payload.correctCount,
        totalQuestions: payload.totalQuestions,
        percentage: payload.percentage,
        passed: payload.passed,
        timeSpentSeconds: payload.timeSpentSeconds,
        autoSubmitted: payload.autoSubmitted,
        violationCount: payload.violationCount,
        violations: payload.violations,
        answers: payload.answers,
        topicBreakdown: payload.topicBreakdown,
        status: payload.status,
        submittedAt: serverTimestamp(),
      };
      try {
        await setDoc(doc(db, 'exam_attempts', attemptId), docData);
        const savedAttempt: ExamAttempt = {
          id: attemptId,
          ...docData,
          submittedAt: new Date(),
        };
        setActiveReport({
          attempt: savedAttempt,
          questions: activeExamSession?.questions || questions.filter((q) => q.examId === payload.exam.id),
        });
        setActiveExamSession(null);
        setScreen('report');
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `exam_attempts/${attemptId}`);
      } finally {
        setSubmittingExam(false);
      }
    },
    [activeExamSession?.questions, authUser, lang, profile, questions]
  );

  const handleViewAttemptReport = useCallback(
    (attempt: ExamAttempt) => {
      const qs = questions.filter((q) => q.examId === attempt.examId);
      setActiveReport({ attempt, questions: qs });
      setScreen('report');
    },
    [questions]
  );

  const handleUpdateProfile = useCallback(
    async (patch: { displayName: string; phone: string }) => {
      if (!authUser) return;
      try {
        await updateDoc(doc(db, 'users', authUser.uid), {
          displayName: patch.displayName.slice(0, 120),
          phone: patch.phone.slice(0, 30),
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `users/${authUser.uid}`);
      }
    },
    [authUser]
  );

  const handleUpdateUserAdmin = useCallback(
    async (
      uid: string,
      patch: {
        role?: Role;
        plan?: PlanKey;
        subscriptionStatus?: UserProfile['subscriptionStatus'];
        addDays?: number;
        groupIds?: string[];
        note?: string;
      }
    ) => {
      const target = allUsers.find((u) => u.uid === uid);
      const updatePayload: Record<string, unknown> = { updatedAt: serverTimestamp() };
      if (patch.role) updatePayload.role = patch.role;
      if (patch.plan) updatePayload.plan = patch.plan;
      if (patch.subscriptionStatus) updatePayload.subscriptionStatus = patch.subscriptionStatus;
      if (patch.groupIds !== undefined) updatePayload.groupIds = sanitizeGroupIdList(patch.groupIds, 30);
      if (patch.note !== undefined) updatePayload.note = patch.note.slice(0, 500);
      if (patch.addDays) {
        const currentExp = toDate(target?.subscriptionExpiresAt);
        const baseMs = currentExp && currentExp.getTime() > Date.now() ? currentExp.getTime() : Date.now();
        const nextExp = new Date(baseMs + patch.addDays * 24 * 60 * 60 * 1000);
        updatePayload.subscriptionExpiresAt = Timestamp.fromDate(nextExp);
      }

      try {
        await updateDoc(doc(db, 'users', uid), updatePayload);
        if (patch.role === 'admin' && target) {
          await setDoc(doc(db, 'admins', uid), {
            uid,
            email: target.email,
            grantedAt: serverTimestamp(),
          });
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `users/${uid}`);
      }
    },
    [allUsers]
  );

  const handleCreateGrant = useCallback(
    async (data: {
      email: string;
      displayName: string;
      phone: string;
      role: Role;
      plan: Exclude<PlanKey, 'none'>;
      groupIds?: string[];
      note: string;
    }) => {
      if (!authUser) return;
      const grantId = makeSafeId('grant');
      const daysMap = { '1_month': 30, '3_months': 90, '1_year': 365 };
      try {
        await setDoc(doc(db, 'manual_grants', grantId), {
          email: data.email.slice(0, 200),
          displayName: data.displayName.slice(0, 120),
          phone: data.phone.slice(0, 30),
          role: data.role,
          plan: data.plan,
          durationDays: daysMap[data.plan],
          status: 'pending',
          groupIds: sanitizeGroupIdList(data.groupIds, 30),
          note: data.note.slice(0, 500),
          createdBy: authUser.uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `manual_grants/${grantId}`);
      }
    },
    [authUser]
  );

  const handleDeleteGrant = useCallback(async (id: string) => {
    try {
      await deleteDoc(doc(db, 'manual_grants', id));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `manual_grants/${id}`);
    }
  }, []);

  const handleSaveExam = useCallback(
    async (
      examData: Omit<Exam, 'id' | 'createdBy' | 'createdAt' | 'updatedAt' | 'questionCount'>,
      existingId?: string
    ): Promise<string> => {
      if (!authUser) return '';
      const id = existingId || makeSafeId('exam');
      const rawTopicId = (examData.menuTopicId || '').trim();
      const menuTopicId = /^[a-zA-Z0-9_-]{1,128}$/.test(rawTopicId) ? rawTopicId : '';
      const shuffleQuestions = !!examData.shuffleQuestions;
      const shuffleOptions = !!examData.shuffleOptions;
      const allowedGroupIds = sanitizeGroupIdList(examData.allowedGroupIds, 50);
      try {
        if (existingId) {
          const prevExam = exams.find((e) => e.id === id);
          await updateDoc(doc(db, 'exams', id), {
            title: examData.title.slice(0, 200),
            description: (examData.description || '').slice(0, 1000),
            category: examData.category.slice(0, 80),
            difficulty: examData.difficulty,
            durationMinutes: examData.durationMinutes,
            passingScore: examData.passingScore,
            mode: examData.mode,
            allowHintsInExam: examData.allowHintsInExam,
            requireFullscreen: examData.requireFullscreen,
            maxViolations: examData.maxViolations,
            isFreeSample: examData.isFreeSample,
            isPublished: examData.isPublished,
            menuTopicId,
            shuffleQuestions,
            shuffleOptions,
            allowedGroupIds,
            updatedAt: serverTimestamp(),
          });
          // Sync child questions' isFreeSample flag when toggled so guests can access Free exams
          if (prevExam && prevExam.isFreeSample !== examData.isFreeSample) {
            const qSnap = await getDocs(
              query(collection(db, 'questions'), where('examId', '==', id), limit(500))
            );
            if (!qSnap.empty) {
              const docs = qSnap.docs;
              for (let i = 0; i < docs.length; i += 400) {
                const batch = writeBatch(db);
                for (const d of docs.slice(i, i + 400)) {
                  batch.update(d.ref, {
                    isFreeSample: examData.isFreeSample,
                    updatedAt: serverTimestamp(),
                  });
                }
                await batch.commit();
              }
            }
          }
        } else {
          await setDoc(doc(db, 'exams', id), {
            title: examData.title.slice(0, 200),
            description: (examData.description || '').slice(0, 1000),
            category: examData.category.slice(0, 80),
            difficulty: examData.difficulty,
            durationMinutes: examData.durationMinutes,
            passingScore: examData.passingScore,
            questionCount: 0,
            mode: examData.mode,
            allowHintsInExam: examData.allowHintsInExam,
            requireFullscreen: examData.requireFullscreen,
            maxViolations: examData.maxViolations,
            isFreeSample: examData.isFreeSample,
            isPublished: examData.isPublished,
            menuTopicId,
            shuffleQuestions,
            shuffleOptions,
            allowedGroupIds,
            createdBy: authUser.uid,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
        return id;
      } catch (err) {
        handleFirestoreError(err, existingId ? OperationType.UPDATE : OperationType.CREATE, `exams/${id}`);
      }
    },
    [authUser, exams]
  );

  const handleDeleteExam = useCallback(async (examId: string) => {
    try {
      await deleteDoc(doc(db, 'exams', examId));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `exams/${examId}`);
    }
  }, []);

  const handleSaveQuestion = useCallback(
    async (
      qData: Omit<Question, 'id' | 'createdBy' | 'createdAt' | 'updatedAt'>,
      existingId?: string
    ) => {
      if (!authUser) return;
      const id = existingId || makeSafeId('q');
      try {
        if (existingId) {
          await updateDoc(doc(db, 'questions', id), {
            examId: qData.examId,
            category: qData.category.slice(0, 80),
            difficulty: qData.difficulty,
            stem: qData.stem.slice(0, 2000),
            options: qData.options,
            correctIndex: qData.correctIndex,
            hint: qData.hint.slice(0, 1000),
            explanation: qData.explanation.slice(0, 2000),
            optionExplanations: qData.optionExplanations,
            isFreeSample: qData.isFreeSample,
            updatedAt: serverTimestamp(),
          });
        } else {
          await setDoc(doc(db, 'questions', id), {
            examId: qData.examId,
            category: qData.category.slice(0, 80),
            difficulty: qData.difficulty,
            stem: qData.stem.slice(0, 2000),
            options: qData.options,
            correctIndex: qData.correctIndex,
            hint: qData.hint.slice(0, 1000),
            explanation: qData.explanation.slice(0, 2000),
            optionExplanations: qData.optionExplanations,
            isFreeSample: qData.isFreeSample,
            createdBy: authUser.uid,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          const count = questions.filter((q) => q.examId === qData.examId).length + 1;
          await updateDoc(doc(db, 'exams', qData.examId), {
            questionCount: count,
            updatedAt: serverTimestamp(),
          });
        }
      } catch (err) {
        handleFirestoreError(err, existingId ? OperationType.UPDATE : OperationType.CREATE, `questions/${id}`);
      }
    },
    [authUser, questions]
  );

  const handleDeleteQuestion = useCallback(
    async (questionId: string, examId: string) => {
      try {
        await deleteDoc(doc(db, 'questions', questionId));
        const nextCount = Math.max(0, questions.filter((q) => q.examId === examId && q.id !== questionId).length);
        await updateDoc(doc(db, 'exams', examId), {
          questionCount: nextCount,
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `questions/${questionId}`);
      }
    },
    [questions]
  );

  const handleSaveBulkQuestions = useCallback(
    async (examId: string, drafts: ParsedQuestionDraft[]) => {
      if (!authUser) return;
      const targetExam = exams.find((e) => e.id === examId);
      const batch = writeBatch(db);
      drafts.forEach((d) => {
        const qId = makeSafeId('q');
        batch.set(doc(db, 'questions', qId), {
          examId,
          category: d.category.slice(0, 80),
          difficulty: d.difficulty,
          stem: d.stem.slice(0, 2000),
          options: d.options,
          correctIndex: d.correctIndex,
          hint: d.hint.slice(0, 1000),
          explanation: d.explanation.slice(0, 2000),
          optionExplanations: d.optionExplanations,
          isFreeSample: !!targetExam?.isFreeSample,
          createdBy: authUser.uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      });
      const existingCount = questions.filter((q) => q.examId === examId).length;
      batch.update(doc(db, 'exams', examId), {
        questionCount: existingCount + drafts.length,
        updatedAt: serverTimestamp(),
      });
      try {
        await batch.commit();
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, 'questions');
      }
    },
    [authUser, exams, questions]
  );

  const handleSeedSampleData = useCallback(async () => {
    if (!authUser) return;
    const isBootstrapAdmin =
      authUser.emailVerified &&
      authUser.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase();
    const isAdminUser = profile?.role === 'admin' || isBootstrapAdmin;

    try {
      const batch = writeBatch(db);
      let writeCount = 0;

      const examSnapshots = await Promise.all(
        SEED_EXAMS.map((ex) => getDoc(doc(db, 'exams', ex.id)))
      );

      for (let i = 0; i < SEED_EXAMS.length; i += 1) {
        const ex = SEED_EXAMS[i];
        const examSnap = examSnapshots[i];
        const examRef = doc(db, 'exams', ex.id);

        if (!examSnap.exists()) {
          batch.set(examRef, {
            title: ex.title,
            titleEn: ex.titleEn,
            description: ex.description,
            category: ex.category,
            difficulty: ex.difficulty,
            durationMinutes: ex.durationMinutes,
            passingScore: ex.passingScore,
            questionCount: ex.questions.length,
            mode: ex.mode,
            allowHintsInExam: ex.allowHintsInExam,
            requireFullscreen: ex.requireFullscreen,
            maxViolations: ex.maxViolations,
            isFreeSample: ex.isFreeSample,
            isPublished: ex.isPublished,
            createdBy: authUser.uid,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          writeCount += 1;
        }

        const qSnapshots = await Promise.all(
          ex.questions.map((q) => getDoc(doc(db, 'questions', q.id)))
        );
        let addedQuestions = 0;
        for (let j = 0; j < ex.questions.length; j += 1) {
          const q = ex.questions[j];
          if (!qSnapshots[j].exists()) {
            batch.set(doc(db, 'questions', q.id), {
              examId: ex.id,
              category: q.category,
              difficulty: q.difficulty,
              stem: q.stem,
              options: q.options,
              correctIndex: q.correctIndex,
              hint: q.hint,
              explanation: q.explanation,
              optionExplanations: q.optionExplanations,
              isFreeSample: ex.isFreeSample,
              createdBy: authUser.uid,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
            addedQuestions += 1;
            writeCount += 1;
          }
        }

        if (examSnap.exists() && addedQuestions > 0) {
          const currentCount = Number(examSnap.data()?.questionCount) || 0;
          batch.update(examRef, {
            questionCount: Math.max(currentCount + addedQuestions, ex.questions.length),
            updatedAt: serverTimestamp(),
          });
          writeCount += 1;
        }
      }

      if (isAdminUser) {
        const settingsRef = doc(db, 'settings', 'public');
        const settingsSnap = await getDoc(settingsRef);
        if (!settingsSnap.exists()) {
          batch.set(settingsRef, {
            ...DEFAULT_SETTINGS,
            updatedAt: serverTimestamp(),
          });
          writeCount += 1;
        }
      }

      if (writeCount > 0) {
        await batch.commit();
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'exams');
    }
  }, [authUser, profile?.role]);

  const handleSaveSettings = useCallback(async (patch: Omit<PlatformSettings, 'updatedAt'>) => {
    const rawFb = (patch.facebookPageUrl || '').trim().slice(0, 500);
    const facebookPageUrl = rawFb.startsWith('https://') ? rawFb : '';
    try {
      await setDoc(doc(db, 'settings', 'public'), {
        ...patch,
        facebookPageName: (patch.facebookPageName || '').trim().slice(0, 120),
        facebookPageUrl,
        facebookPageDesc: (patch.facebookPageDesc || '').trim().slice(0, 300),
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'settings/public');
    }
  }, []);

  const handleSaveMenuFields = useCallback(async (fields: PortalField[]) => {
    try {
      await setDoc(doc(db, 'settings', 'menu'), {
        fields,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'settings/menu');
    }
  }, []);

  const handleResetMenuFields = useCallback(async () => {
    try {
      await deleteDoc(doc(db, 'settings', 'menu'));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, 'settings/menu');
    }
  }, []);

  const handleSaveStudyPacks = useCallback(async (packs: StudyPack[]) => {
    try {
      const sanitized = packs.slice(0, 30).map((p, idx) => sanitizeStudyPack(p, idx));
      await setDoc(doc(db, 'settings', 'study_packs'), {
        packs: sanitized,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'settings/study_packs');
    }
  }, []);

  const handleResetStudyPacks = useCallback(async () => {
    try {
      await deleteDoc(doc(db, 'settings', 'study_packs'));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, 'settings/study_packs');
    }
  }, []);

  const handleSavePlansConfig = useCallback(async (plans: PricingPlan[], benefits: string[]) => {
    try {
      const cleanPlans = plans.slice(0, 20).map((p, idx) => sanitizePricingPlan(p, idx));
      const cleanBenefits = sanitizeBenefits(benefits);
      await setDoc(doc(db, 'settings', 'plans'), {
        plans: cleanPlans,
        benefits: cleanBenefits,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'settings/plans');
    }
  }, []);

  const handleResetPlansConfig = useCallback(async () => {
    try {
      await deleteDoc(doc(db, 'settings', 'plans'));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, 'settings/plans');
    }
  }, []);

  const handleSaveMemberGroups = useCallback(async (groups: MemberGroup[]) => {
    try {
      const cleanGroups = groups.slice(0, 50).map((g, idx) => sanitizeMemberGroup(g, idx));
      await setDoc(doc(db, 'settings', 'member_groups'), {
        groups: cleanGroups,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'settings/member_groups');
    }
  }, []);

  const handleResetMemberGroups = useCallback(async () => {
    try {
      await deleteDoc(doc(db, 'settings', 'member_groups'));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, 'settings/member_groups');
    }
  }, []);

  const handleSaveNews = useCallback(
    async (
      data: Omit<NewsItem, 'id' | 'createdBy' | 'authorName' | 'createdAt' | 'updatedAt'>,
      existingId?: string
    ) => {
      if (!authUser || !profile) return;
      const id = existingId || makeSafeId('news');
      const rawCover = (data.coverImageUrl || '').trim().slice(0, 600);
      const coverImageUrl = rawCover.startsWith('https://') ? rawCover : '';
      try {
        if (existingId) {
          await updateDoc(doc(db, 'news', id), {
            title: data.title.slice(0, 200),
            summary: data.summary.slice(0, 500),
            content: data.content.slice(0, 10000),
            category: data.category,
            isPinned: data.isPinned,
            isPublished: data.isPublished,
            coverImageUrl,
            authorName: profile.displayName.slice(0, 120),
            updatedAt: serverTimestamp(),
          });
        } else {
          await setDoc(doc(db, 'news', id), {
            title: data.title.slice(0, 200),
            summary: data.summary.slice(0, 500),
            content: data.content.slice(0, 10000),
            category: data.category,
            isPinned: data.isPinned,
            isPublished: data.isPublished,
            coverImageUrl,
            createdBy: authUser.uid,
            authorName: profile.displayName.slice(0, 120),
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
      } catch (err) {
        handleFirestoreError(err, existingId ? OperationType.UPDATE : OperationType.CREATE, `news/${id}`);
      }
    },
    [authUser, profile]
  );

  const handleDeleteNews = useCallback(async (newsId: string) => {
    try {
      await deleteDoc(doc(db, 'news', newsId));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `news/${newsId}`);
    }
  }, []);

  const handleSeedSampleNews = useCallback(async () => {
    if (!authUser || !profile) return;
    const samples = [
      {
        id: 'news_seed_01',
        title: 'Cập nhật ngân hàng câu hỏi Nghị định 170/2025 và Luật Cán bộ, công chức mới',
        summary: 'Hệ thống đã bổ sung thêm các bộ câu hỏi trắc nghiệm bám sát quy định mới về tuyển dụng, sử dụng và quản lý công chức.',
        content:
          'Ban nội dung vừa hoàn tất rà soát và cập nhật hệ thống câu hỏi theo các văn bản pháp luật mới ban hành.\n\n1. Bổ sung câu hỏi chuyên đề Nghị định 170/2025/NĐ-CP và 300/2026/NĐ-CP.\n2. Cập nhật giải thích chi tiết từng phương án A/B/C/D kèm điều khoản trích dẫn.\n3. Khách truy cập có thể làm thử các đề gắn nhãn Miễn phí ngay không cần đăng nhập.',
        category: 'policy' as const,
        isPinned: true,
        isPublished: true,
      },
      {
        id: 'news_seed_02',
        title: 'Những sai lầm thường gặp khi làm bài thi trắc nghiệm vòng 1 công chức',
        summary: 'Phân tích các lỗi mất điểm đáng tiếc về thời gian, bẫy câu chữ phủ định trong văn bản luật và cách khắc phục hiệu quả.',
        content:
          'Nhiều thí sinh nắm chắc kiến thức nhưng vẫn mất điểm ở vòng 1 do chủ quan với các câu hỏi trắc nghiệm:\n\n• Đọc lướt bỏ qua từ khóa "không", "trừ trường hợp", "ngoại trừ".\n• Nhầm lẫn thẩm quyền ban hành giữa Quốc hội, Chính phủ và Bộ trưởng.\n• Dành quá nhiều thời gian cho một câu khó khiến thiếu giờ rà soát cuối bài.\n• Không luyện tập bấm giờ thực tế trước ngày thi.',
        category: 'guide' as const,
        isPinned: false,
        isPublished: true,
      },
      {
        id: 'news_seed_03',
        title: 'Tổng hợp thông báo tuyển dụng công chức, viên chức các tỉnh năm 2026',
        summary: 'Cập nhật danh sách chỉ tiêu, điều kiện dự tuyển và mốc thời gian ôn tập vòng 1, vòng 2 tại Sơn La, Hà Nội, Huế, Quảng Ninh.',
        content:
          'Trong năm 2026, nhiều địa phương tiếp tục tổ chức tuyển dụng công chức, viên chức khối hành chính, Đảng - đoàn thể, giáo dục và y tế.\n\nThí sinh nên theo dõi sát thông báo của Sở Nội vụ và trang thông tin điện tử của tỉnh, chuẩn bị sớm hồ sơ và luyện đề bám sát cấu trúc đề thi từng địa phương.',
        category: 'recruitment' as const,
        isPinned: false,
        isPublished: true,
      },
      {
        id: 'news_seed_04',
        title: 'Lịch ôn tập gợi ý 4 tuần cho kỳ thi tuyển dụng công chức, viên chức 2026',
        summary: 'Phân bổ khoa học giữa kiến thức chung, văn bản Đảng, ngoại ngữ B1/B2 và đề chuyên ngành nghiệp vụ.',
        content:
          'Để đạt điểm cao vòng 1, thí sinh nên chia lộ trình thành 3 giai đoạn:\n\n• Tuần 1–2: Hệ thống hóa Hiến pháp, Luật Cán bộ công chức, Luật Viên chức và các Nghị định trọng tâm.\n• Tuần 3: Luyện đề chuyên ngành theo từng gói tài liệu địa phương (Sơn La, Hà Nội, Y tế Lâm Đồng...).\n• Tuần 4: Làm đề thi thử có bấm giờ chống gian lận và rà soát lại các câu trả lời sai trong báo cáo kết quả.',
        category: 'guide' as const,
        isPinned: false,
        isPublished: true,
      },
      {
        id: 'news_seed_05',
        title: 'Các mẹo làm bài trắc nghiệm Tiếng Anh B1/B2 cho người mất gốc',
        summary: 'Chiến lược ưu tiên câu ngữ pháp dễ, nhận diện nhanh từ loại và quản lý 30 phút làm bài đạt trên 50% điểm.',
        content:
          'Phần thi Ngoại ngữ thường là rào cản với nhiều thí sinh đã lâu không sử dụng tiếng Anh. Bạn có thể áp dụng 3 bước:\n\n1. Làm trước nhóm câu ngữ pháp cơ bản (thì động từ, giới từ, liên từ).\n2. Nhận diện dấu hiệu từ loại ở đuôi danh từ, tính từ, trạng từ để loại trừ đáp án sai.\n3. Khi đọc đoạn văn, tìm từ khóa chính trong câu hỏi rồi đối chiếu nhanh thay vì dịch cả bài.',
        category: 'guide' as const,
        isPinned: false,
        isPublished: true,
      },
      {
        id: 'news_seed_06',
        title: 'Hướng dẫn đăng ký thành viên và kích hoạt gói cước thủ công',
        summary: 'Hỗ trợ 2 hình thức đăng ký (Google hoặc Email & mật khẩu tự chọn) và kích hoạt nhanh trong vài phút.',
        content:
          'Người dùng mới có thể chọn đăng ký nhanh bằng tài khoản Google hoặc tự tạo tài khoản bằng Email & mật khẩu.\n\nSau khi đăng ký, bạn có thể vào mục Gói cước để xem bảng giá 1 tháng / 3 tháng / 1 năm và liên hệ Zalo quản trị viên kèm email đăng ký để được kích hoạt mở toàn bộ kho đề trả phí.',
        category: 'announcement' as const,
        isPinned: false,
        isPublished: true,
      },
    ];
    try {
      const batch = writeBatch(db);
      let added = 0;
      for (const s of samples) {
        const ref = doc(db, 'news', s.id);
        const snap = await getDoc(ref);
        if (!snap.exists()) {
          batch.set(ref, {
            title: s.title,
            summary: s.summary,
            content: s.content,
            category: s.category,
            isPinned: s.isPinned,
            isPublished: s.isPublished,
            createdBy: authUser.uid,
            authorName: profile.displayName.slice(0, 120),
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          added += 1;
        }
      }
      if (added > 0) await batch.commit();
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'news');
    }
  }, [authUser, profile]);

  if (!authReady) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F8FAFC] dark:bg-[#0B1120] text-slate-600 dark:text-slate-300 text-sm">
        Đang khởi tạo hệ thống...
      </div>
    );
  }

  const guestProfile: UserProfile = {
    uid: 'guest',
    email: '',
    displayName: lang === 'vi' ? 'Khách làm thử' : 'Guest',
    role: 'student',
    plan: 'none',
    subscriptionStatus: 'inactive',
  };

  if (screen === 'exam' && activeExamSession) {
    return (
      <ExamWorkspace
        exam={activeExamSession.exam}
        questions={activeExamSession.questions}
        mode={activeExamSession.mode}
        profile={profile || guestProfile}
        lang={lang}
        submitting={submittingExam}
        onCancel={() => {
          setActiveExamSession(null);
          setScreen(returnScreen);
        }}
        onSubmit={handleSubmitExam}
      />
    );
  }

  if (screen === 'report' && activeReport) {
    return (
      <AttemptReportView
        attempt={activeReport.attempt}
        questions={activeReport.questions}
        lang={lang}
        onBack={() => {
          setActiveReport(null);
          setScreen(returnScreen);
        }}
      />
    );
  }

  if (screen === 'dashboard' && authUser && profile) {
    return (
      <DashboardApp
        profile={profile}
        exams={exams}
        questions={questions}
        myAttempts={myAttempts}
        allUsers={allUsers}
        allAttempts={allAttempts}
        manualGrants={manualGrants}
        settings={settings}
        lang={lang}
        isDark={isDark}
        onToggleTheme={() => setIsDark((d) => !d)}
        onSignOut={handleSignOut}
        onStartExam={handleStartExam}
        onViewAttemptReport={handleViewAttemptReport}
        onUpdateProfile={handleUpdateProfile}
        onUpdateUserAdmin={handleUpdateUserAdmin}
        onCreateGrant={handleCreateGrant}
        onDeleteGrant={handleDeleteGrant}
        onSaveExam={handleSaveExam}
        onDeleteExam={handleDeleteExam}
        onSaveQuestion={handleSaveQuestion}
        onDeleteQuestion={handleDeleteQuestion}
        onSaveBulkQuestions={handleSaveBulkQuestions}
        onSeedSampleData={handleSeedSampleData}
        onSaveSettings={handleSaveSettings}
        menuFields={menuFields}
        onSaveMenuFields={handleSaveMenuFields}
        onResetMenuFields={handleResetMenuFields}
        news={news}
        onSaveNews={handleSaveNews}
        onDeleteNews={handleDeleteNews}
        onSeedSampleNews={handleSeedSampleNews}
        studyPacks={studyPacks}
        onSaveStudyPacks={handleSaveStudyPacks}
        onResetStudyPacks={handleResetStudyPacks}
        pricingPlans={pricingPlans}
        candidateBenefits={candidateBenefits}
        onSavePlansConfig={handleSavePlansConfig}
        onResetPlansConfig={handleResetPlansConfig}
        memberGroups={memberGroups}
        onSaveMemberGroups={handleSaveMemberGroups}
        onResetMemberGroups={handleResetMemberGroups}
        accessNotice={authError}
        onClearAccessNotice={handleClearAuthError}
        emailVerified={authUser.emailVerified}
        onResendVerification={handleResendVerification}
        initialMenuFilter={menuFilter}
        onClearInitialMenuFilter={() => setMenuFilter(null)}
        onGoHome={() => setScreen('landing')}
      />
    );
  }

  return (
    <>
      {authError && !authModalOpen && (
        <div className="sticky top-0 z-40 bg-amber-50 dark:bg-amber-950/95 border-b border-amber-200 dark:border-amber-800 px-4 py-2.5 flex items-center justify-center gap-3 text-xs sm:text-sm text-amber-900 dark:text-amber-200 shadow-sm">
          <span>{authError}</span>
          <button
            type="button"
            onClick={handleClearAuthError}
            className="px-2 py-0.5 text-xs font-semibold rounded border border-amber-300 dark:border-amber-700 hover:bg-amber-100 dark:hover:bg-amber-900/40 cursor-pointer shrink-0"
          >
            {lang === 'vi' ? 'Đóng' : 'Dismiss'}
          </button>
        </div>
      )}
      <LandingPage
        lang={lang}
        isDark={isDark}
        onToggleTheme={() => setIsDark((d) => !d)}
        onSignIn={handleSignIn}
        onGoogleSignIn={() => void handleGoogleSignIn()}
        onOpenEmailAuth={(mode) => openAuthModal(mode)}
        onSignOut={handleSignOut}
        profile={profile}
        isAuthenticated={!!authUser && !!profile}
        canAccessPaid={!!(authUser && profile && (canManage || activeSub))}
        authLoading={authLoading}
        onEnterApp={() => setScreen('dashboard')}
        onOpenCategory={(category, searchQuery = '', label = '', topicId = '') => {
          setMenuFilter({ category, searchQuery, label, topicId: topicId || undefined });
        }}
        onStartExam={handleStartExam}
        exams={exams.filter((e) => e.isPublished)}
        questions={questions}
        news={news}
        settings={settings}
        menuFields={menuFields}
        studyPacks={studyPacks}
        pricingPlans={pricingPlans}
        candidateBenefits={candidateBenefits}
      />
      <AuthModal
        open={authModalOpen}
        initialMode={authModalMode}
        lang={lang}
        authLoading={authLoading}
        authError={authError}
        onClose={() => setAuthModalOpen(false)}
        onClearError={handleClearAuthError}
        onGoogleSignIn={handleGoogleSignIn}
        onEmailSignIn={handleEmailSignIn}
        onEmailSignUp={handleEmailSignUp}
        onResetPassword={handleResetPassword}
      />
    </>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AppContent />
    </ErrorBoundary>
  );
}
