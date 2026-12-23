import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  Folder,
  Pin,
  Search,
  X,
} from 'lucide-react';
import newsCoverPolicy from '../assets/images/news_cover_policy_1797734476393.jpg';
import newsCoverRecruitment from '../assets/images/news_cover_recruitment_1797734477318.jpg';
import newsCoverGuide from '../assets/images/news_cover_guide_1797734477722.jpg';
import newsCoverAnnouncement from '../assets/images/news_cover_announcement_1797734478129.jpg';
import type { Exam, Language, NewsCategory, NewsItem } from '../types';
import { formatDateShort, toDate } from '../lib/firebase';

export const NEWS_CATEGORY_META: Record<NewsCategory, { vi: string; en: string }> = {
  announcement: { vi: 'Thông báo', en: 'Announcement' },
  recruitment: { vi: 'Tuyển dụng', en: 'Recruitment' },
  policy: { vi: 'Văn bản mới', en: 'New Policy' },
  guide: { vi: 'Kinh nghiệm thi', en: 'Exam Guide' },
};

const DEFAULT_COVERS: Record<NewsCategory, string> = {
  policy: newsCoverPolicy,
  recruitment: newsCoverRecruitment,
  guide: newsCoverGuide,
  announcement: newsCoverAnnouncement,
};

export function getDefaultNewsCover(category: NewsCategory): string {
  return DEFAULT_COVERS[category] || newsCoverAnnouncement;
}

export function isSafeHttpsUrl(value?: string): boolean {
  if (!value) return false;
  try {
    const parsed = new URL(value.trim());
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

function getExamFallbackCategory(exam: Exam): NewsCategory {
  const text = `${exam.category} ${exam.title}`.toLowerCase();
  if (text.includes('tuyển') || text.includes('sơn la') || text.includes('hà nội') || text.includes('huế') || text.includes('quảng ninh')) {
    return 'recruitment';
  }
  if (text.includes('tiếng anh') || text.includes('tin học') || text.includes('kinh nghiệm') || text.includes('mẹo')) {
    return 'guide';
  }
  return 'policy';
}

interface NewsCoverProps {
  src: string;
  fallback: string;
  alt: string;
  className?: string;
}

const NewsCoverImage: React.FC<NewsCoverProps> = ({ src, fallback, alt, className = '' }) => {
  const [imgSrc, setImgSrc] = useState(src || fallback);
  const [failedAll, setFailedAll] = useState(false);

  React.useEffect(() => {
    setImgSrc(src || fallback);
    setFailedAll(false);
  }, [src, fallback]);

  if (failedAll) {
    return (
      <div className="w-full h-full bg-gradient-to-br from-slate-100 via-sky-50 to-sky-100 dark:from-slate-800 dark:to-slate-900 flex items-center justify-center p-4 text-center">
        <span className="font-display text-sm font-semibold text-[#0F4C81] dark:text-sky-300 line-clamp-2">
          {alt}
        </span>
      </div>
    );
  }

  return (
    <img
      src={imgSrc}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => {
        if (imgSrc !== fallback) {
          setImgSrc(fallback);
        } else {
          setFailedAll(true);
        }
      }}
      className={`w-full h-full object-cover ${className}`}
    />
  );
};

interface NewsSectionProps {
  lang: Language;
  news: NewsItem[];
  exams: Exam[];
  onStartExam?: (exam: Exam) => void;
  defaultShowAll?: boolean;
  initialCount?: number;
}

export const NewsSection: React.FC<NewsSectionProps> = ({
  lang,
  news,
  exams,
  onStartExam,
  defaultShowAll = false,
  initialCount = 4,
}) => {
  const [showAll, setShowAll] = useState(defaultShowAll);
  const [categoryFilter, setCategoryFilter] = useState<'all' | NewsCategory>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeArticle, setActiveArticle] = useState<NewsItem | null>(null);

  const publishedNews = useMemo(() => {
    return news
      .filter((n) => n.isPublished)
      .sort((a, b) => {
        if (a.isPinned !== b.isPinned) return a.isPinned ? -1 : 1;
        return (toDate(b.createdAt)?.getTime() || 0) - (toDate(a.createdAt)?.getTime() || 0);
      });
  }, [news]);

  const filteredNews = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return publishedNews.filter((n) => {
      if (categoryFilter !== 'all' && n.category !== categoryFilter) return false;
      if (!q) return true;
      return `${n.title} ${n.summary} ${n.content}`.toLowerCase().includes(q);
    });
  }, [categoryFilter, publishedNews, searchQuery]);

  const visibleNews = useMemo(() => {
    return showAll ? filteredNews : filteredNews.slice(0, initialCount);
  }, [filteredNews, initialCount, showAll]);

  const sortedExamsFallback = useMemo(() => {
    return [...exams].sort((a, b) => {
      const bt = toDate(b.updatedAt)?.getTime() || toDate(b.createdAt)?.getTime() || 0;
      const at = toDate(a.updatedAt)?.getTime() || toDate(a.createdAt)?.getTime() || 0;
      return bt - at;
    });
  }, [exams]);

  const visibleFallbackExams = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = sortedExamsFallback.filter((ex) => {
      if (categoryFilter !== 'all' && getExamFallbackCategory(ex) !== categoryFilter) return false;
      if (!q) return true;
      return `${ex.title} ${ex.titleEn || ''} ${ex.category} ${ex.description || ''}`.toLowerCase().includes(q);
    });
    return showAll ? list : list.slice(0, initialCount);
  }, [categoryFilter, initialCount, searchQuery, showAll, sortedExamsFallback]);

  const totalItems = publishedNews.length > 0 ? publishedNews.length : sortedExamsFallback.length;
  const hasMoreToShow = totalItems > initialCount;

  const handleToggleShowAll = (next: boolean) => {
    setShowAll(next);
    if (!next) {
      setCategoryFilter('all');
      setSearchQuery('');
      document.getElementById('news')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <section
      id="news"
      className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-10 space-y-4 scroll-mt-16"
    >
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-3 border-b border-slate-200 dark:border-slate-700/80 pb-3">
        <div className="space-y-0.5">
          <p className="text-[11px] font-semibold text-amber-700 dark:text-amber-400">
            {lang === 'vi' ? 'Tin tức & Kinh nghiệm ôn thi' : 'News & Exam Guides'}
          </p>
          <h2 className="font-display text-lg sm:text-xl font-bold tracking-tight text-[#0F4C81] dark:text-slate-100" style={{ textWrap: 'balance' }}>
            {showAll
              ? lang === 'vi'
                ? 'Tất cả tin tức & bài viết'
                : 'All news & articles'
              : lang === 'vi'
                ? 'Tin tức nổi bật mới nhất'
                : 'Latest featured news'}
          </h2>
        </div>

        {!defaultShowAll && hasMoreToShow && (
          <button
            type="button"
            onClick={() => handleToggleShowAll(!showAll)}
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#0F4C81] dark:text-sky-400 hover:underline transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {showAll ? (
              <>
                <ArrowLeft className="w-3.5 h-3.5" />
                {lang === 'vi' ? 'Thu gọn' : 'Show less'}
              </>
            ) : (
              <>
                {lang === 'vi' ? `Xem tất cả (${totalItems})` : `View all (${totalItems})`}
                <ArrowRight className="w-3.5 h-3.5" />
              </>
            )}
          </button>
        )}
      </div>

      {/* Filters & search bar shown when viewing all articles */}
      {showAll && totalItems > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-200/80 dark:bg-slate-800 rounded-lg text-xs">
            {([
              { id: 'all', label: lang === 'vi' ? `Tất cả (${totalItems})` : `All (${totalItems})` },
              { id: 'recruitment', label: NEWS_CATEGORY_META.recruitment[lang] },
              { id: 'policy', label: NEWS_CATEGORY_META.policy[lang] },
              { id: 'guide', label: NEWS_CATEGORY_META.guide[lang] },
              { id: 'announcement', label: NEWS_CATEGORY_META.announcement[lang] },
            ] as const).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setCategoryFilter(tab.id)}
                className={`px-3 py-1.5 rounded-md font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  categoryFilter === tab.id
                    ? 'bg-white dark:bg-[#172033] text-[#0F4C81] dark:text-sky-300 shadow-sm font-semibold'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={lang === 'vi' ? 'Tìm bài viết...' : 'Search articles...'}
              className="w-full pl-9 pr-3 py-1.5 text-sm bg-white dark:bg-[#172033] border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-[#0F4C81] dark:focus:border-sky-400"
            />
          </div>
        </div>
      )}

      {/* Published News Cards */}
      {publishedNews.length > 0 ? (
        visibleNews.length === 0 ? (
          <div className="bg-white dark:bg-[#172033] border border-slate-200 dark:border-slate-700/80 rounded-xl p-10 text-center space-y-2">
            <p className="text-sm text-slate-600 dark:text-slate-400">
              {lang === 'vi'
                ? 'Không tìm thấy bài viết nào phù hợp.'
                : 'No articles match your filter.'}
            </p>
            {(categoryFilter !== 'all' || searchQuery) && (
              <button
                type="button"
                onClick={() => {
                  setCategoryFilter('all');
                  setSearchQuery('');
                }}
                className="text-xs font-semibold text-[#0F4C81] dark:text-sky-400 hover:underline cursor-pointer"
              >
                {lang === 'vi' ? 'Xóa bộ lọc' : 'Clear filters'}
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {visibleNews.map((item) => {
              const catLabel = NEWS_CATEGORY_META[item.category]?.[lang] || NEWS_CATEGORY_META.announcement[lang];
              const dateLabel = formatDateShort(item.createdAt, lang);
              const fallbackCover = getDefaultNewsCover(item.category);
              const coverSrc = isSafeHttpsUrl(item.coverImageUrl) ? item.coverImageUrl!.trim() : fallbackCover;
              return (
                <article
                  key={item.id}
                  onClick={() => setActiveArticle(item)}
                  className="bg-white dark:bg-[#172033] border border-slate-200 dark:border-slate-700/80 hover:border-[#0F4C81]/60 dark:hover:border-sky-400 rounded-xl overflow-hidden flex flex-col transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md cursor-pointer group"
                >
                  <div className="aspect-[16/10] w-full overflow-hidden bg-slate-100 dark:bg-slate-800 border-b border-slate-100 dark:border-slate-800">
                    <NewsCoverImage
                      src={coverSrc}
                      fallback={fallbackCover}
                      alt={item.title}
                      className="transition-transform duration-300 group-hover:scale-[1.03]"
                    />
                  </div>

                  <div className="p-3.5 flex flex-col flex-1 gap-2">
                    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px] text-slate-500 dark:text-slate-400">
                      <span className="inline-flex items-center gap-1 tabular-nums">
                        <Calendar className="w-3 h-3 shrink-0" />
                        {dateLabel}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Folder className="w-3 h-3 shrink-0" />
                        {catLabel}
                      </span>
                      {item.isPinned && (
                        <span className="inline-flex items-center gap-0.5 text-amber-700 dark:text-amber-400 font-medium">
                          <Pin className="w-2.5 h-2.5 shrink-0" />
                          {lang === 'vi' ? 'Ghim' : 'Pinned'}
                        </span>
                      )}
                    </div>

                    <h3 className="font-display text-sm sm:text-[15px] font-bold text-slate-900 dark:text-slate-100 group-hover:text-[#0F4C81] dark:group-hover:text-sky-300 leading-snug line-clamp-2 transition-colors">
                      {item.title}
                    </h3>

                    <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed line-clamp-2 flex-1">
                      {item.summary || item.content}
                    </p>

                    <div className="pt-1 mt-auto">
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#0F4C81] dark:text-sky-400 group-hover:gap-1.5 transition-all">
                        {lang === 'vi' ? 'Đọc tiếp' : 'Read more'}
                        <ArrowRight className="w-3.5 h-3.5" />
                      </span>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )
      ) : visibleFallbackExams.length > 0 ? (
        /* Editorial 4-column fallback using latest exam updates when no news articles exist yet */
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {visibleFallbackExams.map((ex) => {
            const catKey = getExamFallbackCategory(ex);
            const fallbackCover = getDefaultNewsCover(catKey);
            const dateLabel = formatDateShort(ex.updatedAt || ex.createdAt, lang);
            const titleText = lang === 'en' && ex.titleEn ? ex.titleEn : ex.title;
            return (
              <article
                key={ex.id}
                onClick={() => onStartExam?.(ex)}
                className={`bg-white dark:bg-[#172033] border border-slate-200 dark:border-slate-700/80 hover:border-[#0F4C81]/60 dark:hover:border-sky-400 rounded-xl overflow-hidden flex flex-col transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md group ${
                  onStartExam ? 'cursor-pointer' : ''
                }`}
              >
                <div className="aspect-[16/10] w-full overflow-hidden bg-slate-100 dark:bg-slate-800 border-b border-slate-100 dark:border-slate-800">
                  <NewsCoverImage
                    src={fallbackCover}
                    fallback={fallbackCover}
                    alt={titleText}
                    className="transition-transform duration-300 group-hover:scale-[1.03]"
                  />
                </div>
                <div className="p-3.5 flex flex-col flex-1 gap-2">
                  <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px] text-slate-500 dark:text-slate-400">
                    <span className="inline-flex items-center gap-1 tabular-nums">
                      <Calendar className="w-3 h-3 shrink-0" />
                      {dateLabel}
                    </span>
                    <span className="inline-flex items-center gap-1 truncate">
                      <Folder className="w-3 h-3 shrink-0" />
                      {ex.category}
                    </span>
                  </div>
                  <h3 className="font-display text-sm sm:text-[15px] font-bold text-slate-900 dark:text-slate-100 group-hover:text-[#0F4C81] dark:group-hover:text-sky-300 leading-snug line-clamp-2 transition-colors">
                    {titleText}
                  </h3>
                  <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed line-clamp-2 flex-1 tabular-nums">
                    {ex.description ||
                      (lang === 'vi'
                        ? `Bộ đề gồm ${ex.questionCount} câu hỏi trắc nghiệm (${ex.durationMinutes} phút), có giải thích chi tiết từng đáp án${ex.isFreeSample ? ' — mở miễn phí.' : '.'}`
                        : `Includes ${ex.questionCount} multiple-choice questions (${ex.durationMinutes} min) with detailed explanations.`)}
                  </p>
                  <div className="pt-1 mt-auto">
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#0F4C81] dark:text-sky-400 group-hover:gap-1.5 transition-all">
                      {lang === 'vi' ? 'Xem & làm đề' : 'Open exam'}
                      <ArrowRight className="w-3.5 h-3.5" />
                    </span>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="bg-white dark:bg-[#172033] border border-slate-200 dark:border-slate-700/80 rounded-xl p-8 text-center text-xs text-slate-500 dark:text-slate-400">
          {lang === 'vi' ? 'Chưa có tin tức mới.' : 'No news items published yet.'}
        </div>
      )}

      {/* Bottom View All / Collapse CTA */}
      {!defaultShowAll && hasMoreToShow && (
        <div className="flex justify-center pt-1">
          <button
            type="button"
            onClick={() => handleToggleShowAll(!showAll)}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg border border-[#0F4C81] dark:border-sky-400 text-[#0F4C81] dark:text-sky-300 hover:bg-[#0F4C81] hover:text-white dark:hover:bg-sky-600 dark:hover:text-white transition-colors whitespace-nowrap cursor-pointer"
          >
            {showAll ? (
              <>
                <ArrowLeft className="w-3.5 h-3.5" />
                {lang === 'vi' ? `Thu gọn còn ${initialCount} tin mới nhất` : `Show latest ${initialCount}`}
              </>
            ) : (
              <>
                {lang === 'vi' ? `Xem tất cả tin tức (${totalItems})` : `View all news (${totalItems})`}
                <ArrowRight className="w-3.5 h-3.5" />
              </>
            )}
          </button>
        </div>
      )}

      {/* Article Reader Modal */}
      {activeArticle && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/65 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          onClick={(e) => {
            if (e.target === e.currentTarget) setActiveArticle(null);
          }}
        >
          <div className="w-full max-w-2xl max-h-[88vh] flex flex-col bg-white dark:bg-[#172033] border border-slate-200 dark:border-slate-700 rounded-2xl shadow-2xl overflow-hidden">
            <div className="relative aspect-[16/7] w-full shrink-0 bg-slate-100 dark:bg-slate-800 overflow-hidden">
              <NewsCoverImage
                src={
                  isSafeHttpsUrl(activeArticle.coverImageUrl)
                    ? activeArticle.coverImageUrl!.trim()
                    : getDefaultNewsCover(activeArticle.category)
                }
                fallback={getDefaultNewsCover(activeArticle.category)}
                alt={activeArticle.title}
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#0F2942]/92 via-[#0F2942]/45 to-transparent" />
              <button
                type="button"
                onClick={() => setActiveArticle(null)}
                aria-label={lang === 'vi' ? 'Đóng' : 'Close'}
                className="absolute top-3 right-3 p-2 rounded-lg bg-slate-950/65 text-white hover:bg-slate-950 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
              <div className="absolute bottom-0 inset-x-0 px-6 pb-4 pt-8 text-white space-y-1.5">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-200">
                  <span className="inline-flex items-center gap-1 tabular-nums">
                    <Calendar className="w-3.5 h-3.5" />
                    {formatDateShort(activeArticle.createdAt, lang)}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1">
                    <Folder className="w-3.5 h-3.5" />
                    {NEWS_CATEGORY_META[activeArticle.category]?.[lang]}
                  </span>
                </div>
                <h3 className="font-display text-lg sm:text-xl font-bold leading-snug">
                  {activeArticle.title}
                </h3>
              </div>
            </div>

            <div className="p-6 overflow-y-auto space-y-4 text-sm sm:text-[15px] text-slate-700 dark:text-slate-200 leading-relaxed">
              {activeArticle.summary && (
                <p className="p-4 rounded-xl bg-slate-100 dark:bg-slate-800/80 text-[#0F4C81] dark:text-sky-200 font-medium">
                  {activeArticle.summary}
                </p>
              )}
              <div className="whitespace-pre-line">{activeArticle.content}</div>
              <div className="pt-4 border-t border-slate-200 dark:border-slate-700 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500 dark:text-slate-400">
                <span>
                  {lang === 'vi' ? 'Người đăng:' : 'Posted by:'}{' '}
                  <strong className="text-slate-900 dark:text-slate-100">{activeArticle.authorName}</strong>
                </span>
                <button
                  type="button"
                  onClick={() => setActiveArticle(null)}
                  className="px-4 py-1.5 rounded-lg border border-slate-300 dark:border-slate-600 text-slate-800 dark:text-slate-100 font-semibold hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                  {lang === 'vi' ? 'Đóng bài viết' : 'Close'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
