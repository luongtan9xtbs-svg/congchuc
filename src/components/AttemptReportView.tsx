import React, { useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Lightbulb,
  ShieldAlert,
  ShieldCheck,
  XCircle,
  Clock,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { ExamAttempt, Language, Question } from '../types';
import { getCopy } from '../lib/i18n';
import { formatDateTime, formatDuration } from '../lib/firebase';
import { exportAttemptToExcel, exportElementToPdf } from '../lib/exporters';

const OPTION_LETTERS = ['A', 'B', 'C', 'D'] as const;

interface AttemptReportViewProps {
  attempt: ExamAttempt;
  questions: Question[];
  lang: Language;
  onBack: () => void;
}

export const AttemptReportView: React.FC<AttemptReportViewProps> = ({
  attempt,
  questions,
  lang,
  onBack,
}) => {
  const t = getCopy(lang);
  const printRef = useRef<HTMLDivElement>(null);
  const [exportingPdf, setExportingPdf] = useState(false);
  const [filterMode, setFilterMode] = useState<'all' | 'wrong' | 'correct'>('all');

  const qMap = useMemo(() => new Map(questions.map((q) => [q.id, q])), [questions]);

  const filteredAnswers = useMemo(() => {
    return attempt.answers.filter((a) => {
      if (filterMode === 'wrong') return !a.isCorrect;
      if (filterMode === 'correct') return a.isCorrect;
      return true;
    });
  }, [attempt.answers, filterMode]);

  const handleExportPdf = async () => {
    if (!printRef.current) return;
    setExportingPdf(true);
    try {
      const safe = attempt.examTitle.replace(/[^a-zA-Z0-9]+/g, '_').slice(0, 28);
      await exportElementToPdf(printRef.current, `bao_cao_${safe}.pdf`);
    } finally {
      setExportingPdf(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] dark:bg-[#0B1120] text-[#0F172A] dark:text-[#F1F5F9]">
      {/* Action Header */}
      <header className="no-print sticky top-0 z-30 h-16 bg-white dark:bg-[#111827] border-b border-slate-200 dark:border-slate-800 px-4 sm:px-6 flex items-center justify-between gap-4">
        <button
          onClick={onBack}
          className="inline-flex items-center gap-2 text-sm font-medium text-slate-700 dark:text-slate-200 hover:text-[#0F4C81] dark:hover:text-[#38BDF8] cursor-pointer whitespace-nowrap"
        >
          <ArrowLeft className="w-4 h-4" />
          {t.backToDashboard}
        </button>

        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={() => exportAttemptToExcel(attempt, questions)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-medium border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#111827] hover:bg-slate-50 dark:hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
          >
            <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
            <span className="hidden sm:inline">{t.exportExcel}</span>
            <span className="sm:hidden">Excel</span>
          </button>
          <button
            onClick={handleExportPdf}
            disabled={exportingPdf}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-semibold text-white bg-[#0F4C81] hover:bg-[#0C3D68] dark:bg-[#0284C7] rounded-lg transition-colors whitespace-nowrap cursor-pointer disabled:opacity-60"
          >
            <Download className="w-4 h-4" />
            <span className="hidden sm:inline">{exportingPdf ? t.loading : t.exportPdf}</span>
            <span className="sm:hidden">PDF</span>
          </button>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-6">
        {/* Printable White Report Surface */}
        <div
          ref={printRef}
          className="bg-white text-[#0F172A] border border-slate-200 rounded-xl p-6 sm:p-8 space-y-8"
        >
          {/* Header Metadata */}
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-6 border-b border-slate-200">
            <div className="space-y-1.5">
              <p className="text-xs font-medium text-[#0F4C81]">CôngChức Pro · {t.reportTitle}</p>
              <h1 className="font-display text-xl sm:text-2xl font-bold text-[#0F172A]">
                {attempt.examTitle}
              </h1>
              <p className="text-xs sm:text-sm text-slate-600">
                {attempt.userName} · {attempt.userEmail} · {formatDateTime(attempt.submittedAt, lang)}
              </p>
            </div>

            <div
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg border text-sm font-bold shrink-0 ${
                attempt.passed
                  ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                  : 'bg-red-50 border-red-300 text-red-800'
              }`}
            >
              {attempt.passed ? <CheckCircle2 className="w-4 h-4" /> : <XCircle className="w-4 h-4" />}
              {attempt.passed ? t.passedStatus : t.failedStatus}
            </div>
          </div>

          {/* 4-column Score Grid */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-px bg-slate-200 border border-slate-200 rounded-xl overflow-hidden">
            <div className="bg-slate-50 p-4 space-y-1">
              <p className="text-xs text-slate-500">{t.scoreOn10}</p>
              <p className="font-mono text-2xl sm:text-3xl font-bold text-[#0F4C81] tabular-nums">
                {attempt.score.toFixed(2)}
              </p>
              <p className="text-xs text-slate-500 tabular-nums">{attempt.percentage.toFixed(1)}%</p>
            </div>
            <div className="bg-slate-50 p-4 space-y-1">
              <p className="text-xs text-slate-500">{t.correctAnswers}</p>
              <p className="font-mono text-2xl sm:text-3xl font-bold text-slate-900 tabular-nums">
                {attempt.correctCount}/{attempt.totalQuestions}
              </p>
              <p className="text-xs text-slate-500">
                {attempt.mode === 'exam' ? t.startExam : t.startPractice}
              </p>
            </div>
            <div className="bg-slate-50 p-4 space-y-1">
              <p className="text-xs text-slate-500">{t.timeSpent}</p>
              <p className="font-mono text-2xl sm:text-3xl font-bold text-slate-900 tabular-nums flex items-center gap-1.5">
                <Clock className="w-5 h-5 text-slate-400" />
                {formatDuration(attempt.timeSpentSeconds)}
              </p>
              <p className="text-xs text-slate-500">
                {attempt.autoSubmitted ? t.autoSubmittedTimeout : lang === 'vi' ? 'Nộp chủ động' : 'Manual submit'}
              </p>
            </div>
            <div className="bg-slate-50 p-4 space-y-1">
              <p className="text-xs text-slate-500">{t.integrityStatus}</p>
              <p
                className={`text-sm font-semibold flex items-center gap-1.5 pt-1 ${
                  attempt.violationCount > 0 ? 'text-amber-700' : 'text-emerald-700'
                }`}
              >
                {attempt.violationCount > 0 ? (
                  <ShieldAlert className="w-4 h-4 shrink-0" />
                ) : (
                  <ShieldCheck className="w-4 h-4 shrink-0" />
                )}
                <span className="tabular-nums">
                  {attempt.violationCount > 0
                    ? `${attempt.violationCount} ${t.violationCountLabel}`
                    : t.cleanIntegrity}
                </span>
              </p>
              <p className="text-xs text-slate-500">
                {attempt.status === 'flagged' ? t.flaggedIntegrity : 'Standard verified'}
              </p>
            </div>
          </div>

          {/* Topic Accuracy Chart */}
          {attempt.topicBreakdown && attempt.topicBreakdown.length > 0 && (
            <div className="space-y-3">
              <h2 className="font-display text-base font-semibold text-[#0F172A]">
                {t.accuracyByTopic}
              </h2>
              <div className="h-52 w-full border border-slate-200 rounded-xl p-4 bg-white">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={attempt.topicBreakdown}
                    layout="vertical"
                    margin={{ top: 4, right: 24, left: 16, bottom: 4 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                    <XAxis type="number" domain={[0, 100]} unit="%" tick={{ fontSize: 12, fill: '#475569' }} />
                    <YAxis
                      dataKey="category"
                      type="category"
                      width={130}
                      tick={{ fontSize: 12, fill: '#0F172A' }}
                    />
                    <Tooltip
                      formatter={(val: unknown) => [`${val}%`, lang === 'vi' ? 'Chính xác' : 'Accuracy']}
                    />
                    <Bar dataKey="accuracy" radius={[0, 4, 4, 0]}>
                      {attempt.topicBreakdown.map((entry) => (
                        <Cell
                          key={entry.category}
                          fill={entry.accuracy >= 70 ? '#059669' : entry.accuracy >= 50 ? '#0F4C81' : '#DC2626'}
                        />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}

          {/* Anti-Cheat Log */}
          {attempt.violations && attempt.violations.length > 0 && (
            <div className="space-y-3">
              <h2 className="font-display text-base font-semibold text-amber-800 flex items-center gap-2">
                <ShieldAlert className="w-4 h-4" />
                {t.violationTimeline}
              </h2>
              <div className="overflow-x-auto border border-amber-200 rounded-xl">
                <table className="w-full text-xs sm:text-sm">
                  <thead className="bg-amber-50 text-amber-900">
                    <tr>
                      <th className="text-left px-4 py-2 font-semibold">#</th>
                      <th className="text-left px-4 py-2 font-semibold">{lang === 'vi' ? 'Loại sự kiện' : 'Event'}</th>
                      <th className="text-left px-4 py-2 font-semibold">{lang === 'vi' ? 'Chi tiết' : 'Detail'}</th>
                      <th className="text-right px-4 py-2 font-semibold">{lang === 'vi' ? 'Thời điểm' : 'Time'}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-amber-100">
                    {attempt.violations.map((v, i) => (
                      <tr key={`${v.timestamp}_${i}`}>
                        <td className="px-4 py-2 font-mono tabular-nums">{i + 1}</td>
                        <td className="px-4 py-2 font-mono text-xs">{v.type}</td>
                        <td className="px-4 py-2">{v.detail}</td>
                        <td className="px-4 py-2 text-right font-mono tabular-nums">
                          {formatDateTime(v.timestamp, lang)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Question-by-question review with per-option explanations */}
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-display text-base font-semibold text-[#0F172A]">
                {t.detailedReview}
              </h2>
              <div className="no-print flex items-center gap-1 p-1 bg-slate-100 rounded-lg text-xs">
                {(['all', 'wrong', 'correct'] as const).map((m) => (
                  <button
                    key={m}
                    onClick={() => setFilterMode(m)}
                    className={`px-3 py-1 rounded-md font-medium transition-colors cursor-pointer ${
                      filterMode === m ? 'bg-white text-[#0F172A] shadow-sm' : 'text-slate-600'
                    }`}
                  >
                    {m === 'all'
                      ? lang === 'vi' ? 'Tất cả' : 'All'
                      : m === 'wrong'
                        ? lang === 'vi' ? 'Câu sai' : 'Wrong'
                        : lang === 'vi' ? 'Câu đúng' : 'Correct'}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-4">
              {filteredAnswers.map((ans, idx) => {
                const q = qMap.get(ans.questionId);
                const chosenLetter = ans.selectedIndex >= 0 ? OPTION_LETTERS[ans.selectedIndex] : null;
                const correctLetter = OPTION_LETTERS[ans.correctIndex];

                return (
                  <div
                    key={ans.questionId}
                    className="border border-slate-200 rounded-xl p-4 sm:p-5 space-y-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="font-mono font-semibold text-slate-500 tabular-nums">
                        {lang === 'vi' ? 'Câu' : 'Q'} {idx + 1} · {q?.category || attempt.category}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 font-semibold ${
                          ans.isCorrect ? 'text-emerald-700' : 'text-red-700'
                        }`}
                      >
                        {ans.isCorrect ? (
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
                    </div>

                    <p className="text-sm sm:text-[15px] font-medium text-[#0F172A] leading-relaxed">
                      {q?.stem || ans.questionId}
                    </p>

                    <div className="text-xs text-slate-600 flex flex-wrap gap-x-4 gap-y-1">
                      <span>
                        {t.yourChoice}:{' '}
                        <strong className={ans.isCorrect ? 'text-emerald-700' : 'text-red-700'}>
                          {chosenLetter || t.notAnswered}
                        </strong>
                      </span>
                      <span>
                        {t.correctAnswer}:{' '}
                        <strong className="text-emerald-700">{correctLetter}</strong>
                      </span>
                    </div>

                    {q && (
                      <div className="space-y-3 pt-2 border-t border-slate-100">
                        {q.hint && (
                          <p className="text-xs text-amber-900 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2 flex items-start gap-2">
                            <Lightbulb className="w-3.5 h-3.5 shrink-0 mt-0.5 text-amber-600" />
                            <span>
                              <strong>{t.hintLabel}:</strong> {q.hint}
                            </span>
                          </p>
                        )}
                        <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                          <strong className="text-[#0F4C81]">{t.overallExplanation}:</strong>{' '}
                          {q.explanation}
                        </p>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                          {OPTION_LETTERS.map((letter, oIdx) => {
                            const isRight = oIdx === q.correctIndex;
                            const isUserPick = oIdx === ans.selectedIndex;
                            return (
                              <div
                                key={letter}
                                className={`text-xs p-2.5 rounded-lg border ${
                                  isRight
                                    ? 'bg-emerald-50 border-emerald-200 text-emerald-950'
                                    : isUserPick
                                      ? 'bg-red-50 border-red-200 text-red-950'
                                      : 'bg-slate-50 border-slate-200 text-slate-700'
                                }`}
                              >
                                <p className="font-semibold mb-0.5">
                                  {letter}. {q.options[oIdx]}
                                </p>
                                <p className="text-slate-600">
                                  {q.optionExplanations?.[oIdx] || '—'}
                                </p>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};
