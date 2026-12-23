import React, { useState } from 'react';
import {
  Check,
  Copy,
  ExternalLink,
  Facebook,
  Flag,
  Globe,
  MessageCircle,
  Phone,
  ShieldCheck,
  BookOpen,
} from 'lucide-react';
import type { Language, PlatformSettings } from '../types';

interface PortalFooterProps {
  settings: PlatformSettings;
  lang: Language;
  examCount?: number;
  questionCount?: number;
  onOpenPricing: () => void;
  userEmail?: string;
}

export const PortalFooter: React.FC<PortalFooterProps> = ({
  settings,
  lang,
  examCount,
  questionCount,
  onOpenPricing,
  userEmail,
}) => {
  const [copied, setCopied] = useState(false);

  const handleCopyAccount = () => {
    if (!settings.bankAccountNumber) return;
    void navigator.clipboard.writeText(settings.bankAccountNumber);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  const fanpageUrl = (() => {
    const raw = (settings.facebookPageUrl || '').trim();
    if (!raw.startsWith('https://')) return '';
    try {
      const parsed = new URL(raw);
      return parsed.protocol === 'https:' ? parsed.toString() : '';
    } catch {
      return '';
    }
  })();

  const isFacebookDomain = (() => {
    if (!fanpageUrl) return false;
    try {
      const host = new URL(fanpageUrl).hostname.toLowerCase();
      return host === 'facebook.com' || host.endsWith('.facebook.com') || host === 'fb.com' || host.endsWith('.fb.com');
    } catch {
      return false;
    }
  })();

  const fanpagePluginSrc = isFacebookDomain
    ? `https://www.facebook.com/plugins/page.php?href=${encodeURIComponent(fanpageUrl)}&tabs=&width=380&height=130&small_header=true&adapt_container_width=true&hide_cover=false&show_facepile=false`
    : '';

  const fanpageTitle =
    (settings.facebookPageName || '').trim() ||
    `${settings.brandName} — ${lang === 'vi' ? 'Ôn thi công chức, viên chức' : 'Civil Service Prep'}`;

  const fanpageDesc =
    (settings.facebookPageDesc || '').trim() ||
    (lang === 'vi'
      ? 'Cập nhật đề thi thử kiến thức chung, Luật Cán bộ công chức, Luật Viên chức, Tiếng Anh hành chính và Tin học văn phòng hàng tuần.'
      : 'Weekly updates for General Law, Public Employee Law, Administrative English, and Office IT practice sets.');

  return (
    <footer className="bg-slate-100 dark:bg-[#0B1220] border-t-2 border-[#0F4C81] dark:border-sky-500 text-slate-800 dark:text-slate-100 mt-auto">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-10">
          {/* Column 1: VỀ CHÚNG TÔI & THỐNG KÊ KHO ĐỀ */}
          <div className="space-y-6">
            <div className="space-y-3">
              <h3 className="font-display text-sm font-bold tracking-wide text-[#0F4C81] dark:text-sky-400 pb-2 border-b-2 border-slate-300 dark:border-slate-700">
                {lang === 'vi' ? 'VỀ CHÚNG TÔI' : 'ABOUT US'}
              </h3>
              <p className="text-sm font-semibold leading-relaxed text-slate-900 dark:text-slate-100">
                {lang === 'vi'
                  ? 'HỆ THỐNG TRẮC NGHIỆM ÔN THI CÔNG CHỨC, VIÊN CHỨC TRỰC TUYẾN'
                  : 'ONLINE CIVIL SERVICE & PUBLIC EMPLOYEE EXAM PREP PLATFORM'}
              </p>
              <ul className="space-y-2.5 text-sm text-slate-600 dark:text-slate-300">
                <li className="flex items-start gap-2.5">
                  <Flag className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                  <span>
                    {lang === 'vi' ? 'Đơn vị vận hành:' : 'Operated by:'}{' '}
                    <strong className="text-slate-900 dark:text-white">{settings.brandName}</strong>
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <Phone className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                  <span>
                    {lang === 'vi' ? 'Điện thoại / Zalo:' : 'Phone / Zalo:'}{' '}
                    <strong className="font-mono text-slate-900 dark:text-white">
                      {settings.contactPhone}
                    </strong>{' '}
                    ({lang === 'vi' ? 'Hỗ trợ 24/7' : '24/7 Support'})
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <Globe className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                  <span className="break-all">{settings.contactEmail}</span>
                </li>
              </ul>
            </div>

            <div className="space-y-2.5">
              <h3 className="font-display text-sm font-bold tracking-wide text-[#0F4C81] dark:text-sky-400 pb-2 border-b-2 border-slate-300 dark:border-slate-700">
                {lang === 'vi' ? 'THỐNG KÊ HỆ THỐNG' : 'PLATFORM STATS'}
              </h3>
              <div className="flex flex-wrap items-center gap-3 text-xs">
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#0F4C81] text-white font-mono tabular-nums">
                  <BookOpen className="w-3.5 h-3.5" />
                  {typeof examCount === 'number' && examCount > 0
                    ? `${examCount} ${lang === 'vi' ? 'bộ đề thi' : 'exams'}`
                    : lang === 'vi' ? 'Kho đề cập nhật liên tục' : 'Live exam bank'}
                </span>
                {typeof questionCount === 'number' && questionCount > 0 && (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-mono tabular-nums">
                    {questionCount} {lang === 'vi' ? 'câu hỏi' : 'questions'}
                  </span>
                )}
              </div>
              <div className="pt-1">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-slate-800 dark:bg-slate-800 text-white text-[11px] font-semibold">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                  {lang === 'vi' ? 'BẢO VỆ NỘI DUNG & CHỐNG GIAN LẬN' : 'ANTI-CHEAT PROTECTED'}
                </span>
              </div>
            </div>
          </div>

          {/* Column 2: CỘNG ĐỒNG / FANPAGE */}
          <div className="space-y-3">
            <h3 className="font-display text-sm font-bold tracking-wide text-[#0F4C81] dark:text-sky-400 pb-2 border-b-2 border-slate-300 dark:border-slate-700">
              {lang === 'vi' ? 'FACEBOOK & CỘNG ĐỒNG' : 'COMMUNITY & SUPPORT'}
            </h3>
            <div className="rounded-xl border border-slate-200 dark:border-slate-700 overflow-hidden bg-white dark:bg-[#172033]">
              <div className="bg-gradient-to-r from-[#1E3A5F] to-[#0F4C81] px-4 py-4 text-white space-y-1">
                <p className="inline-flex items-center gap-1.5 text-xs font-medium text-sky-100">
                  <Facebook className="w-3.5 h-3.5" />
                  {fanpageUrl
                    ? lang === 'vi' ? 'Fanpage chính thức' : 'Official Fanpage'
                    : lang === 'vi' ? 'Cộng đồng ôn thi trực tuyến' : 'Online Study Community'}
                </p>
                <p className="font-display text-base font-bold leading-snug">
                  {fanpageTitle}
                </p>
              </div>
              {fanpagePluginSrc && (
                <div className="bg-slate-50 dark:bg-slate-900/60 border-b border-slate-200 dark:border-slate-700 overflow-hidden">
                  <iframe
                    src={fanpagePluginSrc}
                    title={fanpageTitle}
                    width="100%"
                    height="130"
                    className="w-full h-[130px] border-0 block"
                    loading="lazy"
                    allow="autoplay; clipboard-write; encrypted-media; picture-in-picture; web-share"
                  />
                </div>
              )}
              <div className="p-4 space-y-3 text-xs text-slate-600 dark:text-slate-300">
                <p className="leading-relaxed">{fanpageDesc}</p>
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                  <span>{lang === 'vi' ? 'Giáo dục' : 'Education'}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono">{settings.contactPhone}</span>
                </div>
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  {fanpageUrl && (
                    <a
                      href={fanpageUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex-1 min-w-[130px] inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-[#1877F2] hover:bg-[#166FE5] rounded-lg transition-colors"
                    >
                      <Facebook className="w-3.5 h-3.5" />
                      {lang === 'vi' ? 'Theo dõi Fanpage' : 'Visit Fanpage'}
                      <ExternalLink className="w-3 h-3 opacity-80" />
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={onOpenPricing}
                    className="flex-1 min-w-[120px] inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-[#0F4C81] hover:bg-[#0B3C66] rounded-lg transition-colors cursor-pointer"
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                    {lang === 'vi' ? 'Liên hệ kích hoạt' : 'Contact Support'}
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Column 3: THANH TOÁN QR CODE */}
          <div className="space-y-3">
            <h3 className="font-display text-sm font-bold tracking-wide text-[#0F4C81] dark:text-sky-400 pb-2 border-b-2 border-slate-300 dark:border-slate-700">
              {lang === 'vi' ? 'THANH TOÁN QR CODE' : 'BANK TRANSFER & QR'}
            </h3>
            <p className="text-xs text-center text-slate-600 dark:text-slate-300">
              {lang === 'vi' ? 'Nhấn vào ' : 'Click '}
              <button
                type="button"
                onClick={onOpenPricing}
                className="font-semibold italic text-[#0F4C81] dark:text-sky-400 hover:underline cursor-pointer"
              >
                {lang === 'vi' ? 'đây' : 'here'}
              </button>
              {lang === 'vi' ? ' để tham khảo học phí (1T · 3T · 1 Năm)' : ' to view plan pricing (1M · 3M · 1Y)'}
            </p>

            {/* Clean Bank Transfer / QR Card */}
            <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#172033] p-4 max-w-[260px] mx-auto text-center space-y-2.5 shadow-sm">
              <p className="text-xs font-bold text-amber-700 dark:text-amber-400 tracking-wide">
                {settings.bankName || 'Ngân hàng'} · VietQR
              </p>
              <div className="w-28 h-28 mx-auto p-2 bg-white rounded-lg border border-slate-200">
                <svg viewBox="0 0 100 100" className="w-full h-full text-slate-900" aria-label="Mã QR chuyển khoản">
                  <rect x="4" y="4" width="28" height="28" rx="2" fill="none" stroke="currentColor" strokeWidth="6" />
                  <rect x="12" y="12" width="12" height="12" fill="currentColor" />
                  <rect x="68" y="4" width="28" height="28" rx="2" fill="none" stroke="currentColor" strokeWidth="6" />
                  <rect x="76" y="12" width="12" height="12" fill="currentColor" />
                  <rect x="4" y="68" width="28" height="28" rx="2" fill="none" stroke="currentColor" strokeWidth="6" />
                  <rect x="12" y="76" width="12" height="12" fill="currentColor" />
                  <rect x="42" y="8" width="8" height="8" fill="currentColor" />
                  <rect x="54" y="16" width="8" height="8" fill="currentColor" />
                  <rect x="40" y="28" width="10" height="10" fill="currentColor" />
                  <rect x="8" y="44" width="10" height="10" fill="currentColor" />
                  <rect x="26" y="42" width="8" height="8" fill="currentColor" />
                  <rect x="44" y="44" width="12" height="12" fill="currentColor" />
                  <rect x="64" y="42" width="10" height="10" fill="currentColor" />
                  <rect x="82" y="46" width="10" height="8" fill="currentColor" />
                  <rect x="42" y="66" width="10" height="8" fill="currentColor" />
                  <rect x="60" y="64" width="8" height="12" fill="currentColor" />
                  <rect x="78" y="68" width="12" height="10" fill="currentColor" />
                  <rect x="46" y="82" width="14" height="10" fill="currentColor" />
                  <rect x="72" y="84" width="8" height="8" fill="currentColor" />
                  <rect x="84" y="84" width="8" height="8" fill="currentColor" />
                </svg>
              </div>
              <div className="space-y-0.5">
                <p className="text-[11px] font-semibold text-slate-900 dark:text-slate-100">
                  {settings.bankAccountOwner || 'CONG CHUC PRO EDU'}
                </p>
                <div className="inline-flex items-center gap-1.5">
                  <span className="font-mono text-xs font-bold text-[#0F4C81] dark:text-sky-400 tabular-nums">
                    {settings.bankAccountNumber || '0123456789'}
                  </span>
                  <button
                    type="button"
                    onClick={handleCopyAccount}
                    className="p-1 text-slate-400 hover:text-[#0F4C81] cursor-pointer"
                    title={lang === 'vi' ? 'Sao chép số tài khoản' : 'Copy account number'}
                  >
                    {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>
            </div>

            <p className="text-xs text-center text-slate-600 dark:text-slate-300 leading-relaxed">
              <strong>* {lang === 'vi' ? 'Nội dung thanh toán:' : 'Transfer memo:'}</strong>{' '}
              {userEmail ? (
                <span className="font-mono font-semibold text-[#0F4C81] dark:text-sky-400">
                  {userEmail}
                </span>
              ) : lang === 'vi' ? (
                'Địa chỉ email mà bạn đã đăng ký tài khoản.'
              ) : (
                'Your registered Google email address.'
              )}
              <br />
              <span className="italic text-slate-500 dark:text-slate-400">
                ({lang === 'vi' ? 'Hỗ trợ kích hoạt 24/7: Zalo' : 'Manual activation 24/7: Zalo'}{' '}
                {settings.contactZalo || settings.contactPhone})
              </span>
            </p>
          </div>
        </div>
      </div>

      {/* Bottom Copyright Strip */}
      <div className="bg-slate-200/80 dark:bg-slate-950 border-t border-slate-300/70 dark:border-slate-800 py-3.5 px-4 text-center text-xs text-slate-600 dark:text-slate-400">
        © {new Date().getFullYear()} {settings.brandName} ·{' '}
        {lang === 'vi'
          ? 'Đồng bộ thời gian thực trên Web & Thiết bị di động'
          : 'Real-time sync across Web & Mobile'}
      </div>
    </footer>
  );
};
