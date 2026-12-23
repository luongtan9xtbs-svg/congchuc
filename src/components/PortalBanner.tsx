import React from 'react';
import { ArrowRight, BookOpen, CheckCircle2 } from 'lucide-react';
import heroExamImg from '../assets/images/hero_exam_prep_1797691837116.jpg';
import type { Language, PlatformSettings } from '../types';

interface PortalBannerProps {
  settings: PlatformSettings;
  lang: Language;
  onViewPricing: () => void;
  primaryCtaLabel: string;
  onPrimaryCta: () => void;
  compact?: boolean;
  slim?: boolean;
}

export const PortalBanner: React.FC<PortalBannerProps> = ({
  settings,
  lang,
  onViewPricing,
  primaryCtaLabel,
  onPrimaryCta,
  compact = false,
  slim = false,
}) => {
  const formatShortPrice = (vnd: number) => {
    if (vnd >= 1000000) {
      const m = vnd / 1000000;
      return `${Number.isInteger(m) ? m : m.toFixed(1)}tr`;
    }
    return `${Math.round(vnd / 1000)}K`;
  };

  const quickPlans = [
    {
      key: '1m',
      label: lang === 'vi' ? '1 tháng' : '1 month',
      price: formatShortPrice(settings.price1Month),
      note: lang === 'vi' ? 'Ôn cấp tốc' : 'Quick prep',
      featured: false,
    },
    {
      key: '3m',
      label: lang === 'vi' ? '3 tháng' : '3 months',
      price: formatShortPrice(settings.price3Months),
      note: lang === 'vi' ? 'Phổ biến nhất' : 'Most popular',
      featured: true,
    },
    {
      key: '1y',
      label: lang === 'vi' ? '1 năm' : '1 year',
      price: formatShortPrice(settings.price1Year),
      note: lang === 'vi' ? 'Tiết kiệm nhất' : 'Best value',
      featured: false,
    },
  ];

  return (
    <section
      aria-label={lang === 'vi' ? 'Banner giới thiệu hệ thống' : 'Portal banner'}
      className="w-full rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-[#172033] shadow-xs"
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
        {/* Left Calm Editorial Content */}
        <div
          className={`${slim ? 'lg:col-span-8' : 'lg:col-span-7'} flex flex-col justify-between ${
            slim
              ? 'px-5 py-4 sm:px-6 sm:py-5 gap-3'
              : compact
                ? 'p-6 sm:p-7 gap-5'
                : 'p-6 sm:p-9 lg:p-11 gap-6'
          }`}
        >
          <div className={slim ? 'space-y-1.5' : 'space-y-3.5'}>
            <div className={`inline-flex items-center gap-1.5 font-medium text-[#0F4C81] dark:text-sky-300 ${slim ? 'text-[11px]' : 'text-xs'}`}>
              <BookOpen className={`${slim ? 'w-3.5 h-3.5' : 'w-4 h-4'} text-amber-600 dark:text-amber-400 shrink-0`} />
              <span>
                {settings.brandName || 'CôngChức Pro'}
                {' · '}
                {lang === 'vi'
                  ? 'Thư viện luyện thi công chức, viên chức'
                  : 'Civil & Public Service Exam Library'}
              </span>
            </div>

            <h1
              className={`font-display font-bold tracking-tight text-[#0F4C81] dark:text-slate-100 ${slim ? 'leading-[1.2]' : 'leading-[1.15]'}`}
              style={{
                fontSize: slim
                  ? 'clamp(1.2rem, 2vw, 1.6rem)'
                  : compact
                    ? 'clamp(1.55rem, 2.5vw, 2.1rem)'
                    : 'clamp(1.9rem, 3.3vw, 2.95rem)',
                textWrap: 'balance',
              }}
            >
              {lang === 'vi'
                ? 'Ôn thi công chức, viên chức bài bản — tự tin ngay từ lần đầu.'
                : 'Structured civil service exam prep, ready from day one.'}
            </h1>

            <p className={`text-slate-600 dark:text-slate-300 max-w-xl ${slim ? 'text-xs sm:text-[13px] leading-snug' : 'text-sm sm:text-[15.5px] leading-relaxed'}`}>
              {lang === 'vi'
                ? 'Ngân hàng câu hỏi chuẩn hóa theo luật, nghị định mới nhất. Làm thử đề miễn phí không cần đăng nhập, bấm giờ tự nộp bài kèm giải thích chi tiết từng đáp án A/B/C/D.'
                : 'Curated question banks mapped to the latest laws and decrees. Take free sample exams without login, with countdown auto-submit and per-option explanations.'}
            </p>
          </div>

          {/* Serene 3-Plan Strip */}
          <div className={`grid grid-cols-3 ${slim ? 'gap-2 max-w-md' : 'gap-2.5 sm:gap-3.5 max-w-lg'}`}>
            {quickPlans.map((p) => (
              <button
                key={p.key}
                type="button"
                onClick={onViewPricing}
                className={`text-left border transition-colors cursor-pointer flex flex-col ${
                  slim ? 'rounded-lg px-2.5 py-1.5 gap-0' : 'rounded-xl p-3 sm:p-3.5 gap-0.5'
                } ${
                  p.featured
                    ? 'bg-[#0F4C81] border-[#0F4C81] text-white dark:bg-sky-700 dark:border-sky-500'
                    : 'bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 hover:border-[#0F4C81]/50 dark:hover:border-sky-400'
                }`}
              >
                <span
                  className={`${slim ? 'text-[10.5px]' : 'text-[11px]'} font-medium ${
                    p.featured ? 'text-sky-100' : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  {p.label}
                </span>
                <span
                  className={`font-display font-bold tabular-nums leading-tight ${
                    slim ? 'text-base sm:text-lg' : compact ? 'text-lg sm:text-xl' : 'text-xl sm:text-2xl'
                  } ${p.featured ? 'text-white' : 'text-[#0F4C81] dark:text-white'}`}
                >
                  {p.price}
                </span>
                <span
                  className={`${slim ? 'text-[10px]' : 'text-[10.5px]'} ${
                    p.featured ? 'text-amber-200' : 'text-amber-700 dark:text-amber-400'
                  }`}
                >
                  {p.note}
                </span>
              </button>
            ))}
          </div>

          {/* Action Row */}
          <div className={`flex flex-wrap items-center ${slim ? 'gap-2 pt-0' : 'gap-3 pt-1'}`}>
            <button
              type="button"
              onClick={onPrimaryCta}
              className={`inline-flex items-center gap-1.5 font-semibold text-white bg-[#0F4C81] hover:bg-[#0B3C66] dark:bg-sky-600 dark:hover:bg-sky-500 rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                slim ? 'px-3.5 py-1.5 text-xs' : 'px-5 py-2.5 text-sm'
              }`}
            >
              <span>{primaryCtaLabel}</span>
              <ArrowRight className={slim ? 'w-3.5 h-3.5' : 'w-4 h-4'} />
            </button>
            <button
              type="button"
              onClick={onViewPricing}
              className={`inline-flex items-center gap-1.5 font-medium text-[#0F4C81] dark:text-slate-200 border border-slate-300 dark:border-slate-600 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                slim ? 'px-3 py-1.5 text-xs' : 'px-4 py-2.5 text-sm'
              }`}
            >
              {lang === 'vi' ? 'Xem bảng giá' : 'View pricing'}
            </button>
          </div>
        </div>

        {/* Right Editorial Framed Visual Panel */}
        <div
          className={`${slim ? 'lg:col-span-4 min-h-[140px] lg:max-h-[250px]' : 'lg:col-span-5'} relative overflow-hidden bg-[#1E3A5F] ${
            slim ? '' : compact ? 'min-h-[190px]' : 'min-h-[250px]'
          } lg:min-h-full`}
        >
          <img
            src={heroExamImg}
            alt={
              lang === 'vi'
                ? 'Không gian ôn thi công chức, viên chức hiện đại'
                : 'Civil service exam preparation study scene'
            }
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0F2942]/88 via-[#0F2942]/25 to-transparent" />
          <div className={`absolute left-4 right-4 text-white ${slim ? 'bottom-3 space-y-1' : 'bottom-4 left-5 right-5 space-y-1.5'}`}>
            <p className={`font-display font-semibold leading-snug ${slim ? 'text-xs sm:text-[13.5px]' : 'text-sm sm:text-base'}`}>
              {lang === 'vi'
                ? 'Đồng bộ thời gian thực trên Web & Di động'
                : 'Synced in real time on Web & Mobile'}
            </p>
            <div className={`flex flex-wrap items-center gap-x-3 gap-y-0.5 text-slate-200 ${slim ? 'text-[11px]' : 'text-xs'}`}>
              <span className="inline-flex items-center gap-1">
                <CheckCircle2 className={`${slim ? 'w-3 h-3' : 'w-3.5 h-3.5'} text-amber-300 shrink-0`} />
                {lang === 'vi' ? 'Giải thích A/B/C/D' : 'A/B/C/D explanations'}
              </span>
              <span className="inline-flex items-center gap-1">
                <CheckCircle2 className={`${slim ? 'w-3 h-3' : 'w-3.5 h-3.5'} text-amber-300 shrink-0`} />
                {lang === 'vi' ? `Hỗ trợ Zalo ${settings.contactPhone}` : `Support ${settings.contactPhone}`}
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
