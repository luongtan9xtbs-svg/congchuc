import React, { useEffect, useRef, useState } from 'react';
import {
  ChevronDown,
  ChevronRight,
  Home,
  LayoutGrid,
  Menu,
  Moon,
  Search,
  Sun,
  X,
} from 'lucide-react';
import type { Exam, Language } from '../types';
import {
  countFieldExams,
  countFieldTopics,
  countGroupExams,
  countTopicExams,
  getPortalTotals,
  PORTAL_FIELDS,
  type PortalField,
  type PortalSubGroup,
  type PortalSubItem,
} from '../lib/portalMenu';

interface PortalMenuBarProps {
  lang: Language;
  isDark: boolean;
  onToggleTheme: () => void;
  onSelectHome: () => void;
  onSelectPricing: () => void;
  onSelectNews?: () => void;
  newsCount?: number;
  onSelectMember: () => void;
  onSelectCategory: (category: string, searchQuery?: string, label?: string, topicId?: string) => void;
  rightActionLabel: string;
  onRightAction: () => void;
  activeMenuLabel?: string | null;
  exams?: Exam[];
  fields?: PortalField[];
}

function formatVietnameseClock(date: Date, lang: Language): string {
  const daysVi = ['Chủ nhật', 'Thứ hai', 'Thứ ba', 'Thứ tư', 'Thứ năm', 'Thứ sáu', 'Thứ bảy'];
  const pad = (n: number) => String(n).padStart(2, '0');
  if (lang === 'en') {
    return date.toLocaleString('en-US', {
      weekday: 'short',
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  }
  return `${daysVi[date.getDay()]}, ${pad(date.getDate())}/${pad(date.getMonth() + 1)}/${date.getFullYear()} · ${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function normalizeSearch(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/\s+/g, ' ')
    .trim();
}

const SHORT_GROUP_LABELS: Record<string, { vi: string; en: string }> = {
  'hc-1': { vi: 'Hành chính 1', en: 'Admin 1' },
  'hc-2': { vi: 'Hành chính 2', en: 'Admin 2' },
  'hc-3': { vi: 'Hành chính 3', en: 'Admin 3' },
  'dang-1': { vi: 'Đảng 1', en: 'Party 1' },
  'dang-2': { vi: 'Đảng 2', en: 'Party 2' },
  'dang-3': { vi: 'Đảng 3', en: 'Party 3' },
  'dang-4': { vi: 'Đảng 4', en: 'Party 4' },
  'hoi-1': { vi: 'Hội - MTTQ', en: 'Unions' },
  'vc-1': { vi: 'Viên chức 1', en: 'Public Emp 1' },
  'vc-2': { vi: 'Viên chức 2', en: 'Public Emp 2' },
  'vc-3': { vi: 'Viên chức 3', en: 'Public Emp 3' },
  'vc-yte': { vi: 'Y tế', en: 'Healthcare' },
  'cn-ttra': { vi: 'Thanh tra', en: 'Inspection' },
  'cn-hq-ta': { vi: 'Hải quan - Tòa án', en: 'Customs & Courts' },
  'cn-htx': { vi: 'Liên minh HTX', en: 'Cooperatives' },
  'cn-vhung': { vi: 'V.Hưng', en: 'V.Hung' },
  'dp-v1sla': { vi: 'V1 Sơn La', en: 'Son La R1' },
  'dp-v2sla': { vi: 'V2 Sơn La', en: 'Son La R2' },
  'dp-hue': { vi: 'TP. Huế', en: 'Hue City' },
  'dp-qn': { vi: 'Quảng Ninh', en: 'Quang Ninh' },
  'nn-en': { vi: 'Tiếng Anh', en: 'English' },
  'nn-it': { vi: 'Tin học', en: 'Office IT' },
};

function getShortGroupLabel(group: PortalSubGroup, lang: Language): string {
  const mapped = SHORT_GROUP_LABELS[group.id];
  if (mapped) return mapped[lang];
  const raw = lang === 'en' ? group.titleEn : group.title;
  return raw.split(/[—–]/)[0].trim() || raw;
}

export const PortalMenuBar: React.FC<PortalMenuBarProps> = ({
  lang,
  isDark,
  onToggleTheme,
  onSelectHome,
  onSelectPricing,
  onSelectNews,
  newsCount,
  onSelectCategory,
  rightActionLabel,
  onRightAction,
  activeMenuLabel,
  exams = [],
  fields,
}) => {
  const activeFields = fields && fields.length > 0 ? fields : PORTAL_FIELDS;
  const flatGroups = activeFields.flatMap((field) =>
    field.groups.map((group) => ({ field, group }))
  );
  // 'all' opens the full overview mega menu; otherwise holds group.id (or field.id from overview click)
  const [openKey, setOpenKey] = useState<string | null>(null);
  const [menuSearch, setMenuSearch] = useState('');
  const [mobileOpen, setMobileOpen] = useState(false);
  const [expandedMobileGroup, setExpandedMobileGroup] = useState<string | null>(
    flatGroups[0]?.group.id || null
  );
  const [now, setNow] = useState(() => new Date());
  const containerRef = useRef<HTMLDivElement>(null);
  const closeTimerRef = useRef<number | null>(null);

  const cancelCloseTimer = () => {
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  };

  const scheduleCloseMenu = () => {
    cancelCloseTimer();
    closeTimerRef.current = window.setTimeout(() => {
      setOpenKey((prev) => (prev === 'all' ? 'all' : null));
    }, 140);
  };

  useEffect(() => () => cancelCloseTimer(), []);

  const totals = getPortalTotals(activeFields);
  const totalExamCount = exams.length;
  const freeExamCount = exams.filter((e) => e.isFreeSample).length;
  const paidExamCount = totalExamCount - freeExamCount;

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 30000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpenKey(null);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpenKey(null);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, []);

  const activeGroupEntry = flatGroups.find((entry) => entry.group.id === openKey);
  const activeField: PortalField | undefined = activeFields.find((f) => f.id === openKey);
  const normalizedQuery = normalizeSearch(menuSearch);

  const matchesTopic = (item: PortalSubItem): boolean => {
    if (!normalizedQuery) return true;
    const text = normalizeSearch(`${item.label} ${item.labelEn} ${item.searchQuery} ${item.category}`);
    return text.includes(normalizedQuery);
  };

  const closeMenu = () => {
    setOpenKey(null);
    setMenuSearch('');
  };

  const handleSubClick = (sub: PortalSubItem) => {
    closeMenu();
    setMobileOpen(false);
    onSelectCategory(sub.category, sub.searchQuery, lang === 'en' ? sub.labelEn : sub.label, sub.id);
  };

  const matchingAllTopics =
    openKey === 'all' && normalizedQuery
      ? activeFields.flatMap((field) =>
          field.groups.flatMap((group) =>
            group.items
              .filter(matchesTopic)
              .map((item) => ({ field, group, item }))
          )
        )
      : [];

  return (
    <div ref={containerRef} className="w-full relative z-40">
      {/* Multi-Row Separate Category Menu Bar (Clear Civic Blue) */}
      <nav
        className="relative bg-[#0F4C81] dark:bg-[#0D3B66] text-white border-b border-[#0B3C66] dark:border-sky-900/80 shadow-xs"
        aria-label="Menu các mục thi trắc nghiệm"
      >
        {/* Desktop Top Utility Bar */}
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
          <div className="hidden lg:flex items-center justify-between gap-2 h-11">
            <div className="flex items-center gap-1 min-w-0">
              <button
                type="button"
                onClick={() => {
                  closeMenu();
                  onSelectHome();
                }}
                className="h-8.5 px-2.5 inline-flex items-center gap-1.5 text-xs font-semibold text-white/95 hover:text-white rounded-md hover:bg-white/15 transition-colors cursor-pointer shrink-0"
                title="Trang chủ"
              >
                <Home className="w-4 h-4" />
                <span>Trang chủ</span>
              </button>

              <button
                type="button"
                onClick={() => setOpenKey((prev) => (prev === 'all' ? null : 'all'))}
                className={`h-8.5 px-2.5 inline-flex items-center gap-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  openKey === 'all'
                    ? 'bg-white text-[#0F4C81]'
                    : 'bg-white/10 border border-white/25 text-white hover:bg-white/20'
                }`}
              >
                <LayoutGrid className="w-3.5 h-3.5 shrink-0" />
                <span>Tất cả danh mục</span>
                <span className={`font-mono text-[11px] tabular-nums ${openKey === 'all' ? 'text-[#0F4C81]/75' : 'text-sky-100'}`}>
                  ({totalExamCount})
                </span>
                <ChevronDown className={`w-3 h-3 transition-transform ${openKey === 'all' ? 'rotate-180' : ''}`} />
              </button>

              {onSelectNews && (
                <button
                  type="button"
                  onClick={() => {
                    closeMenu();
                    onSelectNews();
                  }}
                  className="h-8.5 px-2.5 inline-flex items-center gap-1 text-xs font-semibold text-white/95 hover:text-white hover:bg-white/15 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span>Tin tức</span>
                  {typeof newsCount === 'number' && newsCount > 0 && (
                    <span className="font-mono text-[11px] tabular-nums text-sky-100">
                      ({newsCount})
                    </span>
                  )}
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  closeMenu();
                  onSelectPricing();
                }}
                className="h-8.5 px-2.5 inline-flex items-center text-xs font-semibold text-amber-300 hover:text-amber-200 hover:bg-white/10 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Gói cước
              </button>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setOpenKey('all')}
                className="h-8 px-2.5 inline-flex items-center gap-1.5 text-xs text-sky-50 bg-white/10 border border-white/25 hover:bg-white/20 rounded-md transition-colors whitespace-nowrap cursor-pointer"
              >
                <Search className="w-3.5 h-3.5" />
                <span>Tìm {totals.topicCount} chuyên đề</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  closeMenu();
                  onRightAction();
                }}
                className="px-3 py-1.5 text-xs font-bold bg-white hover:bg-sky-50 text-[#0F4C81] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer shadow-xs"
              >
                {rightActionLabel}
              </button>
            </div>
          </div>

          {/* Mobile Compact Header */}
          <div className="lg:hidden flex items-center justify-between gap-2 h-12">
            <div className="flex items-center gap-2 min-w-0">
              <button
                type="button"
                onClick={() => setMobileOpen((o) => !o)}
                className="p-2 -ml-2 rounded-md text-white hover:bg-white/15 cursor-pointer shrink-0"
                aria-label="Mở menu danh mục"
              >
                {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
              </button>
              <button
                type="button"
                onClick={onSelectHome}
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-white whitespace-nowrap truncate cursor-pointer"
              >
                <Home className="w-4 h-4 shrink-0 text-sky-200" />
                <span>{totalExamCount} đề thi · {totals.groupCount} mục</span>
              </button>
            </div>
            <button
              type="button"
              onClick={onRightAction}
              className="px-3 py-1.5 text-xs font-bold bg-white hover:bg-sky-50 text-[#0F4C81] rounded-md whitespace-nowrap shrink-0 cursor-pointer"
            >
              {rightActionLabel}
            </button>
          </div>
        </div>

        {/* Desktop Separate Group Rows (Readable Medium-Blue Strip) */}
        <div
          className="hidden lg:block bg-[#155A94] dark:bg-[#0B2E52] border-t border-white/15"
          onMouseLeave={scheduleCloseMenu}
          onMouseEnter={cancelCloseTimer}
        >
          <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-1.5">
            <div className="flex flex-wrap items-center gap-1">
              {flatGroups.map(({ group }) => {
                const isOpen = openKey === group.id;
                const gCount = countGroupExams(exams, group);
                const shortLabel = getShortGroupLabel(group, lang);
                return (
                  <button
                    key={group.id}
                    type="button"
                    onClick={() => {
                      cancelCloseTimer();
                      setMenuSearch('');
                      setOpenKey((prev) => (prev === group.id ? null : group.id));
                    }}
                    onMouseEnter={() => {
                      cancelCloseTimer();
                      if (openKey !== group.id) {
                        setMenuSearch('');
                        setOpenKey(group.id);
                      }
                    }}
                    title={group.title}
                    className={`h-8 px-2.5 inline-flex items-center gap-1 text-[12px] font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      isOpen
                        ? 'bg-white text-[#0F4C81] font-semibold shadow-xs'
                        : 'text-white/95 hover:bg-white/15 hover:text-white'
                    }`}
                  >
                    <span>{shortLabel}</span>
                    {gCount > 0 && (
                      <span
                        className={`font-mono text-[10.5px] tabular-nums ${
                          isOpen ? 'text-[#0F4C81]/75' : 'text-sky-200'
                        }`}
                      >
                        ({gCount})
                      </span>
                    )}
                    <ChevronDown className={`w-3 h-3 opacity-80 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Desktop Dropdown Panel: Compact for Single Group, Wide for All/Field */}
        {openKey && activeGroupEntry && (() => {
          const { field, group } = activeGroupEntry;
          const gExams = countGroupExams(exams, group);
          const visibleItems = group.items.filter(matchesTopic);
          const showFilter = group.items.length > 8;
          const colClass =
            visibleItems.length >= 12
              ? 'grid-cols-3'
              : visibleItems.length >= 5
                ? 'grid-cols-2'
                : 'grid-cols-1';
          const maxWidthClass =
            visibleItems.length >= 12
              ? 'max-w-4xl'
              : visibleItems.length >= 5
                ? 'max-w-2xl'
                : 'max-w-md';

          return (
            <div
              className="hidden lg:block absolute left-0 right-0 top-full z-50 pointer-events-none"
              onMouseEnter={cancelCloseTimer}
              onMouseLeave={scheduleCloseMenu}
            >
              <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 pt-1">
                <div
                  className={`${maxWidthClass} pointer-events-auto bg-white dark:bg-[#172033] text-slate-800 dark:text-slate-100 border border-slate-200 dark:border-slate-700 rounded-xl shadow-xl overflow-hidden`}
                >
                  {/* Compact Single-Line Header */}
                  <div className="flex items-center justify-between gap-3 px-4 py-2.5 bg-slate-50/80 dark:bg-slate-900/50 border-b border-slate-200/80 dark:border-slate-700/80">
                    <div className="flex items-baseline gap-2 min-w-0">
                      <h3 className="font-display text-sm font-bold text-[#0F4C81] dark:text-sky-300 truncate">
                        {lang === 'en' ? group.titleEn : group.title}
                      </h3>
                      <span className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums whitespace-nowrap shrink-0">
                        {group.items.length} {lang === 'vi' ? 'mục' : 'topics'} · {gExams} {lang === 'vi' ? 'đề' : 'exams'}
                      </span>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {showFilter && (
                        <div className="relative w-44">
                          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2 top-1/2 -translate-y-1/2 pointer-events-none" />
                          <input
                            type="text"
                            value={menuSearch}
                            onChange={(e) => setMenuSearch(e.target.value)}
                            placeholder={lang === 'vi' ? 'Lọc nhanh...' : 'Filter...'}
                            className="w-full pl-7 pr-6 py-1 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-md focus:outline-none focus:border-[#0F4C81]"
                          />
                          {menuSearch && (
                            <button
                              type="button"
                              onClick={() => setMenuSearch('')}
                              className="absolute right-1.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                            >
                              <X className="w-3 h-3" />
                            </button>
                          )}
                        </div>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          closeMenu();
                          onSelectCategory(
                            field.primaryCategory,
                            '',
                            lang === 'en' ? group.titleEn : group.title
                          );
                        }}
                        className="text-xs font-semibold text-[#0F4C81] dark:text-sky-400 hover:underline whitespace-nowrap cursor-pointer"
                      >
                        {lang === 'vi' ? 'Xem tất cả →' : 'View all →'}
                      </button>
                    </div>
                  </div>

                  {/* Clean, Borderless Topic List */}
                  <div className="p-2 max-h-[60vh] overflow-y-auto">
                    {visibleItems.length === 0 ? (
                      <p className="text-xs text-slate-500 dark:text-slate-400 py-4 text-center">
                        {lang === 'vi'
                          ? `Không có mục nào khớp "${menuSearch}".`
                          : `No topics match "${menuSearch}".`}
                      </p>
                    ) : (
                      <div className={`grid ${colClass} gap-x-2 gap-y-0.5`}>
                        {visibleItems.map((sub) => {
                          const tCount = countTopicExams(exams, sub);
                          return (
                            <button
                              key={sub.id}
                              type="button"
                              title={lang === 'en' ? sub.labelEn : sub.label}
                              onClick={() => handleSubClick(sub)}
                              className="group w-full text-left px-2.5 py-1.5 rounded-md hover:bg-[#EFF6FF] dark:hover:bg-slate-800 transition-colors flex items-center justify-between gap-2 cursor-pointer"
                            >
                              <span className="text-[12.5px] text-slate-700 dark:text-slate-200 group-hover:text-[#0F4C81] dark:group-hover:text-sky-300 leading-snug truncate">
                                {lang === 'en' ? sub.labelEn : sub.label}
                              </span>
                              <span
                                className={`font-mono text-[11px] tabular-nums shrink-0 ${
                                  tCount > 0
                                    ? 'text-emerald-700 dark:text-emerald-400 font-semibold'
                                    : 'text-slate-400 dark:text-slate-500'
                                }`}
                              >
                                ({tCount})
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          );
        })()}

        {/* Desktop Spacious Multi-Column Mega-Menu Panel (All Categories or Single Field) */}
        {openKey && !activeGroupEntry && (
          <div className="hidden lg:block absolute left-0 right-0 top-full bg-white dark:bg-[#172033] text-slate-800 dark:text-slate-100 border-b border-slate-200 dark:border-slate-700 shadow-2xl z-50">
            <div className="max-w-7xl mx-auto px-6 lg:px-8 py-4 max-h-[70vh] overflow-y-auto space-y-4">
              {/* Instant Topic Search Bar */}
              <div className="flex items-center gap-3">
                <div className="relative flex-1 max-w-xl">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={menuSearch}
                    onChange={(e) => setMenuSearch(e.target.value)}
                    placeholder={
                      openKey === 'all'
                        ? lang === 'vi'
                          ? `Tìm nhanh trong ${totals.topicCount} chuyên đề (vd: 170, Sơn La, Y tế, B2, Thanh tra, Huế...)`
                          : `Search across ${totals.topicCount} topics...`
                        : lang === 'vi'
                          ? `Lọc nhanh chuyên đề trong ${activeField?.label || ''}...`
                          : `Filter topics in ${activeField?.labelEn || ''}...`
                    }
                    className="w-full pl-9 pr-9 py-2 text-sm bg-slate-100 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0F4C81]/20 focus:border-[#0F4C81]"
                  />
                  {menuSearch && (
                    <button
                      type="button"
                      onClick={() => setMenuSearch('')}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
                      aria-label={lang === 'vi' ? 'Xóa tìm kiếm' : 'Clear search'}
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>
                <button
                  type="button"
                  onClick={closeMenu}
                  className="ml-auto p-1.5 text-slate-400 hover:text-slate-800 dark:hover:text-white rounded-md cursor-pointer"
                  aria-label={lang === 'vi' ? 'Đóng menu' : 'Close menu'}
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Case A: Full Map of All Fields (or instant search results across all fields) */}
              {openKey === 'all' && (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-200 dark:border-slate-700">
                    <div>
                      <h3 className="font-display text-base font-bold text-[#0F4C81] dark:text-slate-100 tabular-nums">
                        {lang === 'vi'
                          ? `Toàn bộ hệ thống: ${totalExamCount} đề thi (${freeExamCount} miễn phí · ${paidExamCount} trả phí)`
                          : `Complete Directory: ${totalExamCount} exams (${freeExamCount} free · ${paidExamCount} paid)`}
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                        {lang === 'vi'
                          ? `Phân loại theo ${totals.fieldCount} lĩnh vực · ${totals.groupCount} nhóm · ${totals.topicCount} chuyên đề. Khách làm đề miễn phí không cần đăng nhập.`
                          : `${totals.fieldCount} fields · ${totals.groupCount} groups · ${totals.topicCount} topics. Free exams open without login.`}
                      </p>
                    </div>
                  </div>

                  {normalizedQuery ? (
                    matchingAllTopics.length === 0 ? (
                      <p className="text-sm text-slate-500 dark:text-slate-400 py-6 text-center">
                        {lang === 'vi'
                          ? `Không tìm thấy chuyên đề phù hợp với "${menuSearch}".`
                          : `No topics match "${menuSearch}".`}
                      </p>
                    ) : (
                      <div className="space-y-2">
                        <p className="text-xs font-medium text-slate-500 dark:text-slate-400 tabular-nums">
                          {lang === 'vi'
                            ? `Tìm thấy ${matchingAllTopics.length} chuyên đề khớp "${menuSearch}"`
                            : `Found ${matchingAllTopics.length} matching topics`}
                        </p>
                        <div className="grid grid-cols-2 xl:grid-cols-3 gap-2 max-h-[48vh] overflow-y-auto pr-1">
                          {matchingAllTopics.map(({ field, group, item }) => {
                            const tCount = countTopicExams(exams, item);
                            return (
                              <button
                                key={`${field.id}-${group.id}-${item.id}`}
                                type="button"
                                onClick={() => handleSubClick(item)}
                                className="text-left px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 hover:border-[#0F4C81] dark:hover:border-sky-400 hover:bg-[#EFF6FF] dark:hover:bg-slate-800 transition-colors cursor-pointer space-y-0.5"
                              >
                                <p className="text-[12.5px] font-medium text-slate-900 dark:text-slate-100 leading-snug">
                                  {lang === 'en' ? item.labelEn : item.label}
                                </p>
                                <p className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center justify-between gap-2 tabular-nums">
                                  <span className="truncate">
                                    {lang === 'en' ? field.labelEn : field.label} · {lang === 'en' ? group.titleEn : group.title}
                                  </span>
                                  <span className={tCount > 0 ? 'font-mono font-semibold text-emerald-700 dark:text-emerald-400 shrink-0' : 'font-mono shrink-0'}>
                                    {tCount} {lang === 'vi' ? 'đề' : ''}
                                  </span>
                                </p>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )
                  ) : (
                    <div className="grid grid-cols-2 lg:grid-cols-3 gap-5">
                      {activeFields.map((field) => {
                        const topicCount = countFieldTopics(field);
                        const fStats = countFieldExams(exams, field);
                        return (
                          <div key={field.id} className="space-y-2.5 p-3.5 rounded-lg border border-slate-200 dark:border-slate-700/80 bg-slate-50 dark:bg-slate-800/50">
                            <div className="pb-2 border-b border-slate-200 dark:border-slate-700">
                              <button
                                type="button"
                                onClick={() => setOpenKey(field.id)}
                                className="text-left group cursor-pointer w-full"
                              >
                                <p className="font-display text-sm font-bold text-[#0F4C81] dark:text-sky-300 group-hover:underline">
                                  {lang === 'en' ? field.labelEn : field.label}
                                </p>
                                <p className="text-[11px] font-semibold text-slate-700 dark:text-slate-200 mt-0.5 tabular-nums">
                                  {fStats.total} {lang === 'vi' ? 'đề' : 'exams'}
                                  {fStats.total > 0 && (
                                    <span className="font-normal text-slate-500 dark:text-slate-400">
                                      {' '}({fStats.free} {lang === 'vi' ? 'miễn phí' : 'free'} · {fStats.paid} {lang === 'vi' ? 'trả phí' : 'paid'})
                                    </span>
                                  )}
                                </p>
                                <p className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                                  {field.groups.length} {lang === 'vi' ? 'nhóm' : 'groups'} · {topicCount}{' '}
                                  {lang === 'vi' ? 'chuyên đề' : 'topics'}
                                </p>
                              </button>
                            </div>

                            <ul className="space-y-1 max-h-40 overflow-y-auto pr-1">
                              {field.groups.map((g) => {
                                const gExams = countGroupExams(exams, g);
                                return (
                                  <li key={g.id}>
                                    <button
                                      type="button"
                                      onClick={() => setOpenKey(g.id)}
                                      className="w-full text-left text-xs text-slate-700 dark:text-slate-300 hover:text-[#0F4C81] dark:hover:text-sky-300 flex items-center justify-between gap-2 py-0.5 cursor-pointer"
                                    >
                                      <span className="truncate">{lang === 'en' ? g.titleEn : g.title}</span>
                                      <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400 tabular-nums shrink-0">
                                        {g.items.length} {lang === 'vi' ? 'mục' : ''} · {gExams} {lang === 'vi' ? 'đề' : ''}
                                      </span>
                                    </button>
                                  </li>
                                );
                              })}
                            </ul>

                            <button
                              type="button"
                              onClick={() => {
                                closeMenu();
                                onSelectCategory(field.primaryCategory, '', lang === 'en' ? field.labelEn : field.label);
                              }}
                              className="text-xs font-semibold text-[#0F4C81] dark:text-sky-400 hover:underline cursor-pointer"
                            >
                              {lang === 'vi' ? 'Xem danh sách đề →' : 'View exams →'}
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {/* Case B handled above in compact anchored panel */}

              {/* Case C: Single Field Spacious Multi-Column Panel */}
              {activeField && (() => {
                const activeStats = countFieldExams(exams, activeField);
                const visibleGroups = activeField.groups
                  .map((group) => ({
                    group,
                    items: group.items.filter(matchesTopic),
                  }))
                  .filter((entry) => entry.items.length > 0);
                return (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-start justify-between gap-4 pb-3 border-b border-slate-200 dark:border-slate-700">
                    <div className="space-y-1">
                      <h3 className="font-display text-lg font-bold text-[#0F4C81] dark:text-sky-300">
                        {lang === 'en' ? activeField.labelEn : activeField.label}
                      </h3>
                      <p className="text-xs text-slate-600 dark:text-slate-400 tabular-nums">
                        <strong className="text-slate-900 dark:text-slate-100">
                          {activeStats.total} {lang === 'vi' ? 'đề thi' : 'exams'}
                        </strong>{' '}
                        ({activeStats.free} {lang === 'vi' ? 'miễn phí' : 'free'} · {activeStats.paid}{' '}
                        {lang === 'vi' ? 'trả phí' : 'paid'}) · {activeField.groups.length}{' '}
                        {lang === 'vi' ? 'nhóm' : 'groups'} · {countFieldTopics(activeField)}{' '}
                        {lang === 'vi' ? 'chuyên đề' : 'topics'} —{' '}
                        {lang === 'en' ? activeField.shortDescEn : activeField.shortDesc}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        closeMenu();
                        onSelectCategory(
                          activeField.primaryCategory,
                          '',
                          lang === 'en' ? activeField.labelEn : activeField.label
                        );
                      }}
                      className="px-3.5 py-1.5 text-xs font-semibold text-white bg-[#0F4C81] hover:bg-[#0B3C66] dark:bg-sky-600 dark:hover:bg-sky-500 rounded-md cursor-pointer whitespace-nowrap shrink-0"
                    >
                      {lang === 'vi'
                        ? `Xem ${activeStats.total} đề lĩnh vực này →`
                        : `Browse ${activeStats.total} exams →`}
                    </button>
                  </div>

                  {visibleGroups.length === 0 ? (
                    <p className="text-sm text-slate-500 dark:text-slate-400 py-6 text-center">
                      {lang === 'vi'
                        ? `Không có chuyên đề nào khớp "${menuSearch}" trong lĩnh vực này.`
                        : `No topics match "${menuSearch}" in this field.`}
                    </p>
                  ) : (
                    <div
                      className={`grid gap-5 ${
                        activeField.groups.length >= 3
                          ? 'grid-cols-2 xl:grid-cols-3'
                          : 'grid-cols-2'
                      }`}
                    >
                      {visibleGroups.map(({ group, items }) => {
                        const gExams = countGroupExams(exams, group);
                        return (
                        <div key={group.id} className="space-y-2">
                          <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-slate-200 dark:border-slate-700">
                            <h4 className="font-display text-xs font-bold uppercase tracking-wide text-slate-900 dark:text-slate-100 truncate">
                              {lang === 'en' ? group.titleEn : group.title}
                            </h4>
                            <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400 tabular-nums shrink-0">
                              {items.length} · {gExams} {lang === 'vi' ? 'đề' : ''}
                            </span>
                          </div>
                          <ul className="space-y-0.5 max-h-72 overflow-y-auto pr-1">
                            {items.map((sub) => {
                              const tCount = countTopicExams(exams, sub);
                              return (
                                <li key={sub.id}>
                                  <button
                                    type="button"
                                    onClick={() => handleSubClick(sub)}
                                    className="w-full text-left px-2 py-1.5 rounded-md text-[12.5px] text-slate-700 dark:text-slate-300 hover:bg-[#EFF6FF] dark:hover:bg-slate-800 hover:text-[#0F4C81] dark:hover:text-sky-300 transition-colors flex items-center justify-between gap-2 cursor-pointer"
                                  >
                                    <span className="leading-snug">
                                      {lang === 'en' ? sub.labelEn : sub.label}
                                    </span>
                                    <span className="inline-flex items-center gap-1 shrink-0">
                                      <span
                                        className={`font-mono text-[11px] tabular-nums ${
                                          tCount > 0
                                            ? 'text-emerald-700 dark:text-emerald-400 font-semibold'
                                            : 'text-slate-400 dark:text-slate-500'
                                        }`}
                                      >
                                        {tCount} {lang === 'vi' ? 'đề' : ''}
                                      </span>
                                      <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
                                    </span>
                                  </button>
                                </li>
                              );
                            })}
                          </ul>
                        </div>
                        );
                      })}
                    </div>
                  )}
                </div>
                );
              })()}
            </div>
          </div>
        )}

        {/* Mobile Structured Accordion Drawer */}
        {mobileOpen && (
          <div className="lg:hidden bg-white dark:bg-[#172033] text-slate-800 dark:text-slate-100 border-t border-slate-200 dark:border-slate-700 max-h-[78vh] overflow-y-auto divide-y divide-slate-200 dark:divide-slate-700 shadow-xl">
            <div className="p-3 bg-slate-100 dark:bg-slate-900 space-y-2">
              <p className="text-xs text-slate-600 dark:text-slate-400 tabular-nums">
                {lang === 'vi'
                  ? `Hiện có ${totalExamCount} đề thi (${freeExamCount} miễn phí · ${paidExamCount} trả phí) · ${totals.topicCount} chuyên đề`
                  : `${totalExamCount} exams (${freeExamCount} free · ${paidExamCount} paid) · ${totals.topicCount} topics`}
              </p>
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={menuSearch}
                  onChange={(e) => setMenuSearch(e.target.value)}
                  placeholder={lang === 'vi' ? 'Tìm nhanh chuyên đề (vd: 170, Y tế, Sơn La...)' : 'Search topics...'}
                  className="w-full pl-8 pr-8 py-1.5 text-xs bg-white dark:bg-[#172033] border border-slate-300 dark:border-slate-700 rounded-md"
                />
                {menuSearch && (
                  <button
                    type="button"
                    onClick={() => setMenuSearch('')}
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>

            {flatGroups.map(({ field, group }) => {
              const items = group.items.filter(matchesTopic);
              if (normalizedQuery && items.length === 0) return null;
              const expanded = normalizedQuery ? true : expandedMobileGroup === group.id;
              const gExams = countGroupExams(exams, group);
              return (
                <div key={group.id}>
                  <button
                    type="button"
                    onClick={() => setExpandedMobileGroup(expandedMobileGroup === group.id ? null : group.id)}
                    className="w-full px-4 py-3 flex items-center justify-between text-left cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/50"
                  >
                    <div className="min-w-0 pr-2">
                      <p className="text-sm font-bold text-[#0F4C81] dark:text-sky-300 truncate">
                        {getShortGroupLabel(group, lang)}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums truncate">
                        {lang === 'en' ? field.labelEn : field.label} · {gExams} {lang === 'vi' ? 'đề' : 'exams'} ·{' '}
                        {group.items.length} {lang === 'vi' ? 'chuyên đề' : 'topics'}
                      </p>
                    </div>
                    <ChevronDown
                      className={`w-4 h-4 text-slate-400 shrink-0 transition-transform ${expanded ? 'rotate-180' : ''}`}
                    />
                  </button>
                  {expanded && (
                    <div className="px-4 pb-3 space-y-1 bg-slate-50/70 dark:bg-slate-900/50">
                      <div className="space-y-1 pl-2 border-l border-slate-300 dark:border-slate-700 pt-1">
                        {items.map((sub) => {
                          const tCount = countTopicExams(exams, sub);
                          return (
                            <button
                              key={sub.id}
                              type="button"
                              onClick={() => handleSubClick(sub)}
                              className="w-full text-left py-1.5 text-xs text-slate-700 dark:text-slate-300 hover:text-[#0F4C81] dark:hover:text-sky-300 flex items-center justify-between gap-2 cursor-pointer"
                            >
                              <span>{lang === 'en' ? sub.labelEn : sub.label}</span>
                              <span className="font-mono text-[11px] text-slate-400 tabular-nums shrink-0">
                                {tCount} {lang === 'vi' ? 'đề' : ''}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
            {onSelectNews && (
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  onSelectNews();
                }}
                className="w-full px-4 py-3.5 text-left text-sm font-bold text-[#0F4C81] dark:text-sky-300 cursor-pointer"
              >
                {lang === 'vi' ? 'Tin tức & Thông báo' : 'News & Updates'}
                {typeof newsCount === 'number' && newsCount > 0 ? ` (${newsCount})` : ''}
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                onSelectPricing();
              }}
              className="w-full px-4 py-3.5 text-left text-sm font-bold text-amber-700 dark:text-amber-400 cursor-pointer"
            >
              {lang === 'vi' ? 'Bảng giá gói cước (1T · 3T · 1 Năm)' : 'Plans & Pricing (1M · 3M · 1Y)'}
            </button>
          </div>
        )}
      </nav>

      {/* Clean Info & Preferences Sub-bar */}
      <div className="bg-white dark:bg-[#0B1220] border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 min-h-9 py-1.5 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-xs text-slate-600 dark:text-slate-400">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 min-w-0">
            <span className="font-mono tabular-nums whitespace-nowrap">
              {formatVietnameseClock(now, lang)}
            </span>
            <span aria-hidden="true" className="hidden sm:inline text-slate-300 dark:text-slate-600">·</span>
            <span className="hidden sm:inline tabular-nums">
              {lang === 'vi'
                ? `${totalExamCount} đề thi (${freeExamCount} miễn phí · ${paidExamCount} trả phí) · ${totals.fieldCount} lĩnh vực · ${totals.topicCount} chuyên đề`
                : `${totalExamCount} exams (${freeExamCount} free · ${paidExamCount} paid) · ${totals.fieldCount} fields · ${totals.topicCount} topics`}
            </span>
            {activeMenuLabel && (
              <>
                <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">·</span>
                <span className="font-semibold text-[#0F4C81] dark:text-sky-300 truncate max-w-[260px]">
                  {activeMenuLabel}
                </span>
              </>
            )}
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={onToggleTheme}
              className="inline-flex items-center gap-1 hover:text-[#0F4C81] dark:hover:text-sky-300 transition-colors whitespace-nowrap cursor-pointer"
            >
              {isDark ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
              <span>{isDark ? 'Sáng' : 'Tối'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
