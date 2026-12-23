import React from 'react';
import type { Exam, Language } from '../types';
import { toDate } from '../lib/firebase';

const FOURTEEN_DAYS_MS = 14 * 24 * 60 * 60 * 1000;

function getExamTimestamp(exam: Exam): number {
  return toDate(exam.createdAt)?.getTime() || toDate(exam.updatedAt)?.getTime() || 0;
}

/**
 * Returns IDs of exams that should display the blinking red "MỚI" badge.
 * Picks recent exams (within 14 days, capped at maxCount) and always falls back
 * to the newest minCount exams so newly added/top exams stay highlighted.
 */
export function getNewExamIds(
  exams: Exam[],
  options: { days?: number; minCount?: number; maxCount?: number } = {}
): Set<string> {
  const { days = 14, minCount = 3, maxCount = 5 } = options;
  if (exams.length === 0) return new Set();

  const cutoff = Date.now() - (days === 14 ? FOURTEEN_DAYS_MS : days * 24 * 60 * 60 * 1000);
  const sorted = [...exams].sort((a, b) => getExamTimestamp(b) - getExamTimestamp(a));

  const recent = sorted.filter((ex) => {
    const ts = getExamTimestamp(ex);
    return ts > 0 && ts >= cutoff;
  });

  const picked =
    recent.length >= minCount
      ? recent.slice(0, maxCount)
      : sorted.slice(0, Math.min(minCount, sorted.length));

  return new Set(picked.map((ex) => ex.id));
}

interface NewExamBadgeProps {
  lang?: Language;
  className?: string;
}

export const NewExamBadge: React.FC<NewExamBadgeProps> = ({ lang = 'vi', className = '' }) => (
  <span
    aria-label={lang === 'vi' ? 'Đề thi mới' : 'New exam'}
    className={`animate-new-blink inline-flex items-center justify-center align-middle px-1.5 py-[1px] rounded-[4px] bg-red-600 text-white text-[9.5px] font-extrabold uppercase tracking-wider leading-tight whitespace-nowrap shrink-0 select-none ${className}`}
  >
    {lang === 'vi' ? 'MỚI' : 'NEW'}
  </span>
);
