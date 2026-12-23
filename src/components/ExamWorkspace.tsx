import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock,
  Flag,
  Grid,
  Lightbulb,
  Maximize2,
  Send,
  ShieldAlert,
  ShieldCheck,
  X,
  XCircle,
} from 'lucide-react';
import type {
  AttemptAnswer,
  Exam,
  ExamMode,
  Language,
  Question,
  TopicStat,
  UserProfile,
  ViolationEvent,
} from '../types';
import { getCopy } from '../lib/i18n';
import { formatDuration } from '../lib/firebase';

export interface ExamSubmitPayload {
  exam: Exam;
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
}

interface ExamWorkspaceProps {
  exam: Exam;
  questions: Question[];
  mode: ExamMode;
  profile: UserProfile;
  lang: Language;
  submitting: boolean;
  onCancel: () => void;
  onSubmit: (payload: ExamSubmitPayload) => Promise<void>;
}

const OPTION_LETTERS = ['A', 'B', 'C', 'D'] as const;

type PreparedQuestion = Question & {
  originalIndices: [number, number, number, number];
  originalCorrectIndex: number;
};

function shuffleArray<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export const ExamWorkspace: React.FC<ExamWorkspaceProps> = ({
  exam,
  questions,
  mode,
  profile,
  lang,
  submitting,
  onCancel,
  onSubmit,
}) => {
  const t = getCopy(lang);
  const totalSeconds = Math.max(60, exam.durationMinutes * 60);

  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedMap, setSelectedMap] = useState<Record<string, number>>({});
  const [flaggedMap, setFlaggedMap] = useState<Record<string, boolean>>({});
  const [hintOpenMap, setHintOpenMap] = useState<Record<string, boolean>>({});
  const [checkedMap, setCheckedMap] = useState<Record<string, boolean>>({});
  const [secondsLeft, setSecondsLeft] = useState(totalSeconds);
  const [violations, setViolations] = useState<ViolationEvent[]>([]);
  const [warningToast, setWarningToast] = useState<string | null>(null);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(!!document.fullscreenElement);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);

  const submittedRef = useRef(false);
  const startTimeRef = useRef<number>(Date.now());
  const toastTimerRef = useRef<number | null>(null);

  const questionIdsKey = useMemo(() => questions.map((q) => q.id).join(','), [questions]);

  const preparedQuestions = useMemo<PreparedQuestion[]>(() => {
    const base = exam.shuffleQuestions ? shuffleArray(questions) : [...questions];
    return base.map((q) => {
      const perm = exam.shuffleOptions
        ? (shuffleArray([0, 1, 2, 3]) as [number, number, number, number])
        : ([0, 1, 2, 3] as [number, number, number, number]);
      const options = perm.map((origIdx) => q.options[origIdx]) as [string, string, string, string];
      const optionExplanations = perm.map(
        (origIdx) => q.optionExplanations?.[origIdx] || ''
      ) as [string, string, string, string];
      const newCorrectIndex = perm.indexOf(q.correctIndex);
      return {
        ...q,
        options,
        optionExplanations,
        correctIndex: newCorrectIndex >= 0 ? newCorrectIndex : 0,
        originalIndices: perm,
        originalCorrectIndex: q.correctIndex,
      };
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [exam.id, exam.shuffleQuestions, exam.shuffleOptions, questionIdsKey]);

  const currentQuestion = preparedQuestions[currentIndex];
  const answeredCount = useMemo(
    () => preparedQuestions.filter((q) => selectedMap[q.id] !== undefined).length,
    [preparedQuestions, selectedMap]
  );

  const canShowHints = mode === 'practice' || exam.allowHintsInExam;

  const finalizeSubmit = useCallback(
    async (autoSubmitted: boolean, forcedViolations?: ViolationEvent[]) => {
      if (submittedRef.current) return;
      submittedRef.current = true;

      const finalViolations = forcedViolations ?? violations;
      const elapsed = Math.min(
        totalSeconds,
        Math.max(1, Math.round((Date.now() - startTimeRef.current) / 1000))
      );

      let correctCount = 0;
      const topicAcc = new Map<string, { correct: number; total: number }>();

      const answers: AttemptAnswer[] = preparedQuestions.map((q) => {
        const displaySelected = selectedMap[q.id] !== undefined ? selectedMap[q.id] : -1;
        const isCorrect = displaySelected === q.correctIndex;
        if (isCorrect) correctCount += 1;
        const prev = topicAcc.get(q.category) || { correct: 0, total: 0 };
        prev.total += 1;
        if (isCorrect) prev.correct += 1;
        topicAcc.set(q.category, prev);

        const canonicalSelected =
          displaySelected >= 0 && displaySelected <= 3 ? q.originalIndices[displaySelected] : -1;

        return {
          questionId: q.id,
          selectedIndex: canonicalSelected,
          correctIndex: q.originalCorrectIndex,
          isCorrect,
          flagged: !!flaggedMap[q.id],
        };
      });

      const totalQ = Math.max(1, preparedQuestions.length);
      const percentage = (correctCount / totalQ) * 100;
      const score = Number(((correctCount / totalQ) * 10).toFixed(2));
      const passed = score >= exam.passingScore;
      const topicBreakdown: TopicStat[] = Array.from(topicAcc.entries()).map(([category, v]) => ({
        category,
        correct: v.correct,
        total: v.total,
        accuracy: Number(((v.correct / Math.max(1, v.total)) * 100).toFixed(1)),
      }));

      const payload: ExamSubmitPayload = {
        exam,
        mode,
        score,
        correctCount,
        totalQuestions: preparedQuestions.length,
        percentage: Number(percentage.toFixed(1)),
        passed,
        timeSpentSeconds: elapsed,
        autoSubmitted,
        violationCount: finalViolations.length,
        violations: finalViolations.slice(0, 40),
        answers,
        topicBreakdown,
        status: finalViolations.length > 0 ? 'flagged' : 'completed',
      };

      if (document.fullscreenElement) {
        try {
          await document.exitFullscreen();
        } catch {
          // ignore
        }
      }

      try {
        await onSubmit(payload);
      } catch {
        submittedRef.current = false;
      }
    },
    [exam, flaggedMap, mode, onSubmit, preparedQuestions, selectedMap, totalSeconds, violations]
  );

  // Countdown timer with automatic submission on timeout
  useEffect(() => {
    const interval = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(interval);
          void finalizeSubmit(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(interval);
  }, [finalizeSubmit]);

  const recordViolation = useCallback(
    (type: ViolationEvent['type'], detail: string) => {
      if (mode !== 'exam' || submittedRef.current) return;
      const event: ViolationEvent = {
        type,
        timestamp: new Date().toISOString(),
        detail,
      };
      setViolations((prev) => {
        const next = [...prev, event];
        setWarningToast(
          `${lang === 'vi' ? 'Cảnh báo chống gian lận' : 'Anti-cheat warning'} (${next.length}/${exam.maxViolations}): ${detail}`
        );
        if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
        toastTimerRef.current = window.setTimeout(() => setWarningToast(null), 5000);

        if (next.length >= exam.maxViolations) {
          void finalizeSubmit(true, next);
        }
        return next;
      });
    },
    [exam.maxViolations, finalizeSubmit, lang, mode]
  );

  // Anti-cheat listeners in strict exam mode
  useEffect(() => {
    if (mode !== 'exam') return;

    const handleVisibility = () => {
      if (document.hidden) {
        recordViolation(
          'tab_switch',
          lang === 'vi' ? 'Chuyển sang tab hoặc ứng dụng khác' : 'Switched tab or minimized window'
        );
      }
    };

    const handleBlur = () => {
      if (!document.hidden) {
        recordViolation(
          'window_blur',
          lang === 'vi' ? 'Rời khỏi cửa sổ làm bài' : 'Left the exam window'
        );
      }
    };

    const handleFullscreenChange = () => {
      const fs = !!document.fullscreenElement;
      setIsFullscreen(fs);
      if (!fs && exam.requireFullscreen && !submittedRef.current) {
        recordViolation(
          'fullscreen_exit',
          lang === 'vi' ? 'Thoát chế độ toàn màn hình' : 'Exited fullscreen mode'
        );
      }
    };

    const handleCopyCut = (e: ClipboardEvent) => {
      e.preventDefault();
      recordViolation(
        'copy_attempt',
        lang === 'vi' ? 'Thao tác sao chép/cắt nội dung bị chặn' : 'Copy/cut attempt blocked'
      );
    };

    const handleContextMenu = (e: MouseEvent) => {
      e.preventDefault();
      recordViolation(
        'context_menu',
        lang === 'vi' ? 'Mở menu chuột phải bị chặn' : 'Right-click menu blocked'
      );
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      const ctrlOrMeta = e.ctrlKey || e.metaKey;
      if (
        e.key === 'F12' ||
        e.key === 'PrintScreen' ||
        (ctrlOrMeta && ['c', 'u', 'p', 's'].includes(key)) ||
        (ctrlOrMeta && e.shiftKey && ['i', 'j', 'c'].includes(key))
      ) {
        e.preventDefault();
        recordViolation(
          'shortcut_blocked',
          lang === 'vi' ? `Phím tắt bị khóa (${e.key})` : `Blocked shortcut (${e.key})`
        );
      }
    };

    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('blur', handleBlur);
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    document.addEventListener('copy', handleCopyCut);
    document.addEventListener('cut', handleCopyCut);
    document.addEventListener('contextmenu', handleContextMenu);
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('blur', handleBlur);
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
      document.removeEventListener('copy', handleCopyCut);
      document.removeEventListener('cut', handleCopyCut);
      document.removeEventListener('contextmenu', handleContextMenu);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [exam.requireFullscreen, lang, mode, recordViolation]);

  // Keyboard shortcuts for quick answering
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (confirmOpen || !currentQuestion) return;
      const k = e.key.toLowerCase();
      if (k === 'arrowright' && currentIndex < questions.length - 1) setCurrentIndex((i) => i + 1);
      if (k === 'arrowleft' && currentIndex > 0) setCurrentIndex((i) => i - 1);
      const map: Record<string, number> = { a: 0, b: 1, c: 2, d: 3, '1': 0, '2': 1, '3': 2, '4': 3 };
      if (k in map) {
        setSelectedMap((prev) => ({ ...prev, [currentQuestion.id]: map[k] }));
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [confirmOpen, currentIndex, currentQuestion, preparedQuestions.length]);

  const requestFullscreen = async () => {
    try {
      await document.documentElement.requestFullscreen();
    } catch {
      // browser may block fullscreen in sandboxed iframe
    }
  };

  const timerTone =
    secondsLeft <= 60
      ? 'text-red-600 dark:text-red-400 border-red-300 dark:border-red-800 bg-red-50 dark:bg-red-950/40'
      : secondsLeft <= 300
        ? 'text-amber-700 dark:text-amber-400 border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40'
        : 'text-[#0F4C81] dark:text-[#38BDF8] border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900';

  if (!currentQuestion) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F8FAFC] dark:bg-[#0B1120] p-6">
        <div className="max-w-md w-full bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-6 text-center space-y-4">
          <p className="text-sm text-slate-600 dark:text-slate-300">
            {lang === 'vi'
              ? 'Đề thi này chưa có câu hỏi nào. Vui lòng quay lại hoặc thêm câu hỏi trong mục Quản trị.'
              : 'This exam has no questions yet. Please return and add questions in Admin Console.'}
          </p>
          <button
            onClick={onCancel}
            className="px-4 py-2 text-sm font-medium text-white bg-[#0F4C81] rounded-lg cursor-pointer"
          >
            {t.backToDashboard}
          </button>
        </div>
      </div>
    );
  }

  const selected = selectedMap[currentQuestion.id];
  const isFlagged = !!flaggedMap[currentQuestion.id];
  const isHintOpen = !!hintOpenMap[currentQuestion.id];
  const isChecked = !!checkedMap[currentQuestion.id];

  const paletteContent = (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-[#0F172A] dark:text-white">
          {t.questionPalette}
        </h3>
        <span className="font-mono text-xs text-slate-500 dark:text-slate-400 tabular-nums">
          {answeredCount}/{preparedQuestions.length}
        </span>
      </div>

      <div className="grid grid-cols-5 gap-2">
        {preparedQuestions.map((q, idx) => {
          const done = selectedMap[q.id] !== undefined;
          const flag = !!flaggedMap[q.id];
          const active = idx === currentIndex;
          return (
            <button
              key={q.id}
              onClick={() => {
                setCurrentIndex(idx);
                setPaletteOpen(false);
              }}
              className={`relative h-10 rounded-lg font-mono text-xs font-semibold tabular-nums border transition-colors cursor-pointer ${
                active
                  ? 'border-[#0F4C81] bg-[#0F4C81] text-white dark:border-[#38BDF8] dark:bg-[#0284C7]'
                  : done
                    ? 'border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300'
                    : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
              }`}
            >
              {idx + 1}
              {flag && (
                <Flag className="w-2.5 h-2.5 text-amber-500 fill-amber-500 absolute top-1 right-1" />
              )}
            </button>
          );
        })}
      </div>

      <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-2 text-xs text-slate-500 dark:text-slate-400">
        <div className="flex items-center justify-between">
          <span>{t.answered}</span>
          <span className="font-mono font-medium text-emerald-700 dark:text-emerald-400 tabular-nums">{answeredCount}</span>
        </div>
        <div className="flex items-center justify-between">
          <span>{t.unanswered}</span>
          <span className="font-mono font-medium text-slate-700 dark:text-slate-300 tabular-nums">{preparedQuestions.length - answeredCount}</span>
        </div>
        <div className="flex items-center justify-between">
          <span>{t.flagged}</span>
          <span className="font-mono font-medium text-amber-600 dark:text-amber-400 tabular-nums">
            {preparedQuestions.filter((q) => flaggedMap[q.id]).length}
          </span>
        </div>
      </div>

      <button
        onClick={() => setConfirmOpen(true)}
        disabled={submitting}
        className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 text-sm font-semibold text-white bg-[#0F4C81] hover:bg-[#0C3D68] dark:bg-[#0284C7] dark:hover:bg-[#0369A1] rounded-lg transition-colors cursor-pointer disabled:opacity-60"
      >
        <Send className="w-4 h-4" />
        {t.submitExam}
      </button>
    </div>
  );

  return (
    <div className={`min-h-screen bg-[#F8FAFC] dark:bg-[#0B1120] text-[#0F172A] dark:text-[#F1F5F9] flex flex-col ${mode === 'exam' ? 'select-none' : ''}`}>
      {/* Sticky compact top bar (<= 64px for mobile 15% cap) */}
      <header className="sticky top-0 z-30 h-16 bg-white dark:bg-[#111827] border-b border-slate-200 dark:border-slate-800 px-4 sm:px-6 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <button
            onClick={() => setConfirmOpen(true)}
            className="p-2 -ml-2 text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white rounded-lg cursor-pointer shrink-0"
            title={t.backToDashboard}
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div className="min-w-0">
            <h1 className="font-display text-sm sm:text-base font-semibold truncate">
              {exam.title}
            </h1>
            <p className="hidden sm:block text-xs text-slate-500 dark:text-slate-400 truncate">
              {profile.displayName} · {profile.email} ·{' '}
              {mode === 'exam' ? t.startExam : t.startPractice}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          {/* Anti-cheat violation badge (dual-coded icon + text) */}
          {mode === 'exam' && (
            <div
              className={`hidden md:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-medium tabular-nums ${
                violations.length > 0
                  ? 'border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300'
                  : 'border-emerald-200 dark:border-emerald-900 bg-emerald-50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-400'
              }`}
            >
              {violations.length > 0 ? (
                <ShieldAlert className="w-3.5 h-3.5" />
              ) : (
                <ShieldCheck className="w-3.5 h-3.5" />
              )}
              <span>
                {t.violationCountLabel}: {violations.length}/{exam.maxViolations}
              </span>
            </div>
          )}

          {/* Countdown Timer */}
          <div
            className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border font-mono text-sm sm:text-base font-bold tabular-nums ${timerTone}`}
            aria-live="polite"
          >
            <Clock className="w-4 h-4 shrink-0" />
            <span>{formatDuration(secondsLeft)}</span>
          </div>

          {/* Mobile question grid toggle */}
          <button
            onClick={() => setPaletteOpen(true)}
            className="lg:hidden p-2 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-700 dark:text-slate-200 cursor-pointer"
            aria-label={t.questionPalette}
          >
            <Grid className="w-4 h-4" />
          </button>

          <button
            onClick={() => setConfirmOpen(true)}
            disabled={submitting}
            className="hidden sm:inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold text-white bg-[#0F4C81] hover:bg-[#0C3D68] dark:bg-[#0284C7] dark:hover:bg-[#0369A1] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
          >
            {t.submitExam}
          </button>
        </div>
      </header>

      {/* Anti-cheat toast alert */}
      {warningToast && (
        <div className="bg-amber-50 dark:bg-amber-950/60 border-b border-amber-300 dark:border-amber-800 px-4 py-2.5 text-xs sm:text-sm text-amber-900 dark:text-amber-200 flex items-center justify-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>{warningToast}</span>
        </div>
      )}

      {/* Optional fullscreen prompt banner */}
      {mode === 'exam' && exam.requireFullscreen && !isFullscreen && (
        <div className="bg-slate-100 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 px-4 py-2.5 text-xs sm:text-sm flex flex-wrap items-center justify-between gap-3 max-w-full">
          <span className="text-slate-700 dark:text-slate-300">{t.exitFullscreenWarn}</span>
          <button
            onClick={requestFullscreen}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-[#0F4C81] dark:bg-[#0284C7] rounded-lg cursor-pointer whitespace-nowrap"
          >
            <Maximize2 className="w-3.5 h-3.5" />
            {t.enableFullscreen}
          </button>
        </div>
      )}

      {/* Main Split Layout */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-8 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Question Card */}
        <section className="lg:col-span-8 xl:col-span-9 space-y-5">
          {/* Progress indicator */}
          <div className="h-1.5 bg-slate-200 dark:bg-slate-800 rounded-full overflow-hidden">
            <div
              className="h-full bg-[#0F4C81] dark:bg-[#38BDF8] transition-all duration-200"
              style={{ width: `${((currentIndex + 1) / preparedQuestions.length) * 100}%` }}
            />
          </div>

          <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-5 sm:p-7 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500 dark:text-slate-400">
              <div className="flex items-center gap-2">
                <span className="font-mono font-semibold text-[#0F4C81] dark:text-[#38BDF8] tabular-nums">
                  {lang === 'vi' ? 'Câu' : 'Q'} {currentIndex + 1}/{preparedQuestions.length}
                </span>
                <span aria-hidden="true">·</span>
                <span>{currentQuestion.category}</span>
                <span aria-hidden="true">·</span>
                <span>
                  {currentQuestion.difficulty === 'easy'
                    ? t.easy
                    : currentQuestion.difficulty === 'hard'
                      ? t.hard
                      : t.medium}
                </span>
              </div>

              <button
                onClick={() =>
                  setFlaggedMap((prev) => ({
                    ...prev,
                    [currentQuestion.id]: !prev[currentQuestion.id],
                  }))
                }
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-xs font-medium transition-colors cursor-pointer ${
                  isFlagged
                    ? 'border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300'
                    : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                }`}
              >
                <Flag className={`w-3.5 h-3.5 ${isFlagged ? 'fill-current' : ''}`} />
                {isFlagged ? t.unflagQuestion : t.flagQuestion}
              </button>
            </div>

            <h2 className="text-base sm:text-lg font-semibold leading-relaxed text-[#0F172A] dark:text-white">
              {currentQuestion.stem}
            </h2>

            {/* 4 Options */}
            <div className="space-y-3">
              {currentQuestion.options.map((option, idx) => {
                const isSelected = selected === idx;
                const isCorrectOpt = idx === currentQuestion.correctIndex;
                const showResult = mode === 'practice' && isChecked;

                let stateClass =
                  'border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600 bg-white dark:bg-[#0F172A]/40';
                if (showResult) {
                  if (isCorrectOpt) {
                    stateClass =
                      'border-emerald-500 dark:border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40';
                  } else if (isSelected && !isCorrectOpt) {
                    stateClass =
                      'border-red-500 dark:border-red-500 bg-red-50 dark:bg-red-950/40';
                  }
                } else if (isSelected) {
                  stateClass =
                    'border-[#0F4C81] dark:border-[#38BDF8] bg-[#0F4C81]/5 dark:bg-[#0284C7]/15';
                }

                return (
                  <button
                    key={OPTION_LETTERS[idx]}
                    onClick={() =>
                      setSelectedMap((prev) => ({ ...prev, [currentQuestion.id]: idx }))
                    }
                    className={`w-full text-left p-4 rounded-xl border transition-colors flex items-start gap-3.5 cursor-pointer ${stateClass}`}
                  >
                    <span
                      className={`w-7 h-7 rounded-md font-mono text-xs font-bold flex items-center justify-center shrink-0 mt-0.5 ${
                        showResult && isCorrectOpt
                          ? 'bg-emerald-600 text-white'
                          : showResult && isSelected && !isCorrectOpt
                            ? 'bg-red-600 text-white'
                            : isSelected
                              ? 'bg-[#0F4C81] dark:bg-[#0284C7] text-white'
                              : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      {OPTION_LETTERS[idx]}
                    </span>
                    <div className="flex-1 min-w-0 space-y-1">
                      <span className="text-sm sm:text-[15px] text-[#0F172A] dark:text-slate-100 leading-relaxed block">
                        {option}
                      </span>
                      {showResult && (isCorrectOpt || isSelected) && (
                        <span
                          className={`inline-flex items-center gap-1 text-xs font-medium ${
                            isCorrectOpt
                              ? 'text-emerald-700 dark:text-emerald-400'
                              : 'text-red-700 dark:text-red-400'
                          }`}
                        >
                          {isCorrectOpt ? (
                            <>
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              {t.correctLabel}
                            </>
                          ) : (
                            <>
                              <XCircle className="w-3.5 h-3.5" />
                              {t.wrongLabel}
                            </>
                          )}
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Inline Hint & Practice Check Controls */}
            <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
              {canShowHints && (
                <button
                  onClick={() =>
                    setHintOpenMap((prev) => ({
                      ...prev,
                      [currentQuestion.id]: !prev[currentQuestion.id],
                    }))
                  }
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium border border-slate-200 dark:border-slate-700 rounded-lg text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  <Lightbulb className="w-3.5 h-3.5 text-amber-500" />
                  {isHintOpen ? t.hideHint : t.showHint}
                </button>
              )}

              {mode === 'practice' && (
                <button
                  onClick={() =>
                    setCheckedMap((prev) => ({
                      ...prev,
                      [currentQuestion.id]: !prev[currentQuestion.id],
                    }))
                  }
                  disabled={selected === undefined}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg transition-colors disabled:opacity-40 cursor-pointer"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  {t.checkAnswer}
                </button>
              )}

              {!canShowHints && (
                <span className="text-xs text-slate-400 dark:text-slate-500">
                  {lang === 'vi'
                    ? 'Gợi ý và giải thích chi tiết sẽ hiển thị ngay sau khi nộp bài.'
                    : 'Hints and detailed explanations unlock immediately after submission.'}
                </span>
              )}
            </div>

            {/* Hint Display Below Question */}
            {canShowHints && isHintOpen && (
              <div className="p-4 rounded-lg bg-amber-50/80 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/60 space-y-1">
                <p className="text-xs font-semibold text-amber-800 dark:text-amber-300 flex items-center gap-1.5">
                  <Lightbulb className="w-3.5 h-3.5" />
                  {t.hintLabel}
                </p>
                <p className="text-sm text-amber-950 dark:text-amber-100 leading-relaxed">
                  {currentQuestion.hint}
                </p>
              </div>
            )}

            {/* Practice Mode Per-Option Detailed Explanation */}
            {mode === 'practice' && isChecked && (
              <div className="p-5 rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 space-y-4">
                <div className="space-y-1">
                  <p className="text-xs font-semibold text-[#0F4C81] dark:text-[#38BDF8]">
                    {t.overallExplanation}
                  </p>
                  <p className="text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
                    {currentQuestion.explanation}
                  </p>
                </div>

                <div className="space-y-2 pt-3 border-t border-slate-200 dark:border-slate-800">
                  <p className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                    {t.optionBreakdown}
                  </p>
                  <div className="space-y-2">
                    {OPTION_LETTERS.map((letter, idx) => {
                      const isRight = idx === currentQuestion.correctIndex;
                      return (
                        <div
                          key={letter}
                          className={`text-xs sm:text-sm p-3 rounded-lg border ${
                            isRight
                              ? 'border-emerald-200 dark:border-emerald-900 bg-emerald-50/70 dark:bg-emerald-950/30 text-emerald-950 dark:text-emerald-200'
                              : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] text-slate-700 dark:text-slate-300'
                          }`}
                        >
                          <span className="font-mono font-bold mr-2">{letter}.</span>
                          <span>{currentQuestion.optionExplanations?.[idx] || '—'}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Prev / Next Navigation */}
          <div className="flex items-center justify-between gap-4">
            <button
              onClick={() => setCurrentIndex((i) => Math.max(0, i - 1))}
              disabled={currentIndex === 0}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#111827] rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40 transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              {t.prevQuestion}
            </button>

            {currentIndex < preparedQuestions.length - 1 ? (
              <button
                onClick={() => setCurrentIndex((i) => Math.min(preparedQuestions.length - 1, i + 1))}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#0F4C81] hover:bg-[#0C3D68] dark:bg-[#0284C7] dark:hover:bg-[#0369A1] rounded-lg transition-colors cursor-pointer"
              >
                {t.nextQuestion}
                <ArrowRight className="w-4 h-4" />
              </button>
            ) : (
              <button
                onClick={() => setConfirmOpen(true)}
                disabled={submitting}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg transition-colors cursor-pointer disabled:opacity-60"
              >
                <Send className="w-4 h-4" />
                {t.submitExam}
              </button>
            )}
          </div>
        </section>

        {/* Desktop Sidebar Palette */}
        <aside className="hidden lg:block lg:col-span-4 xl:col-span-3 sticky top-24 bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          {paletteContent}
        </aside>
      </main>

      {/* Mobile Palette Drawer */}
      {paletteOpen && (
        <div className="fixed inset-0 z-50 lg:hidden bg-slate-950/60 flex justify-end">
          <div className="w-80 max-w-full h-full bg-white dark:bg-[#111827] p-5 overflow-y-auto space-y-4">
            <div className="flex justify-end">
              <button
                onClick={() => setPaletteOpen(false)}
                className="p-2 text-slate-500 hover:text-slate-900 dark:hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {paletteContent}
          </div>
        </div>
      )}

      {/* Submit Confirmation Modal */}
      {confirmOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4">
          <div className="max-w-md w-full bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-5">
            <h3 className="font-display text-lg font-bold">{t.confirmSubmit}</h3>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed tabular-nums">
              {lang === 'vi'
                ? `Bạn đã hoàn thành ${answeredCount}/${preparedQuestions.length} câu hỏi. Thời gian còn lại: ${formatDuration(secondsLeft)}.`
                : `You have answered ${answeredCount}/${preparedQuestions.length} questions. Time remaining: ${formatDuration(secondsLeft)}.`}
            </p>
            <div className="flex items-center justify-end gap-3">
              <button
                onClick={() => setConfirmOpen(false)}
                className="px-4 py-2 text-sm font-medium border border-slate-300 dark:border-slate-700 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
              >
                {lang === 'vi' ? 'Tiếp tục làm' : 'Continue'}
              </button>
              <button
                onClick={() => {
                  setConfirmOpen(false);
                  void finalizeSubmit(false);
                }}
                disabled={submitting}
                className="px-5 py-2 text-sm font-semibold text-white bg-[#0F4C81] hover:bg-[#0C3D68] dark:bg-[#0284C7] rounded-lg cursor-pointer disabled:opacity-60"
              >
                {submitting ? t.loading : t.submitExam}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
