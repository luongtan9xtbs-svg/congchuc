import React, { useState } from 'react';
import {
  Database,
  Pencil,
  Pin,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import type { Language, NewsCategory, NewsItem } from '../types';
import { formatDateShort } from '../lib/firebase';
import { NEWS_CATEGORY_META, getDefaultNewsCover, isSafeHttpsUrl } from './NewsSection';

interface NewsManagerTabProps {
  lang: Language;
  news: NewsItem[];
  onSaveNews: (
    data: Omit<NewsItem, 'id' | 'createdBy' | 'authorName' | 'createdAt' | 'updatedAt'>,
    existingId?: string
  ) => Promise<void>;
  onDeleteNews: (id: string) => Promise<void>;
  onSeedSampleNews: () => Promise<void>;
  onNotify: (msg: string) => void;
}

export const NewsManagerTab: React.FC<NewsManagerTabProps> = ({
  lang,
  news,
  onSaveNews,
  onDeleteNews,
  onSeedSampleNews,
  onNotify,
}) => {
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | undefined>(undefined);
  const [title, setTitle] = useState('');
  const [summary, setSummary] = useState('');
  const [content, setContent] = useState('');
  const [category, setCategory] = useState<NewsCategory>('announcement');
  const [isPinned, setIsPinned] = useState(false);
  const [isPublished, setIsPublished] = useState(true);
  const [coverImageUrl, setCoverImageUrl] = useState('');
  const [saving, setSaving] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const openCreate = () => {
    setEditingId(undefined);
    setTitle('');
    setSummary('');
    setContent('');
    setCategory('announcement');
    setIsPinned(false);
    setIsPublished(true);
    setCoverImageUrl('');
    setModalOpen(true);
  };

  const openEdit = (item: NewsItem) => {
    setEditingId(item.id);
    setTitle(item.title);
    setSummary(item.summary);
    setContent(item.content);
    setCategory(item.category);
    setIsPinned(item.isPinned);
    setIsPublished(item.isPublished);
    setCoverImageUrl(item.coverImageUrl || '');
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !content.trim()) return;
    setSaving(true);
    try {
      await onSaveNews(
        {
          title: title.trim().slice(0, 200),
          summary: summary.trim().slice(0, 500),
          content: content.trim().slice(0, 10000),
          category,
          isPinned,
          isPublished,
          coverImageUrl: isSafeHttpsUrl(coverImageUrl.trim()) ? coverImageUrl.trim().slice(0, 600) : '',
        },
        editingId
      );
      setModalOpen(false);
      onNotify(
        editingId
          ? lang === 'vi' ? 'Đã cập nhật bài viết tin tức!' : 'News article updated!'
          : lang === 'vi' ? 'Đã đăng bài viết tin tức mới!' : 'News article published!'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleSeed = async () => {
    setSeeding(true);
    try {
      await onSeedSampleNews();
      onNotify(lang === 'vi' ? 'Đã thêm các bài tin tức mẫu!' : 'Sample news added!');
    } finally {
      setSeeding(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-lg font-bold text-[#0F172A] dark:text-white">
            {lang === 'vi' ? 'Quản lý Tin tức & Thông báo' : 'Manage News & Notices'}
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {lang === 'vi'
              ? 'Bài viết đã xuất bản sẽ hiển thị ngay trên mục Tin tức ở trang chủ và khu vực học viên.'
              : 'Published items appear immediately in the News section.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {news.length === 0 && (
            <button
              type="button"
              disabled={seeding}
              onClick={handleSeed}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#111827] hover:bg-slate-50 dark:hover:bg-slate-800 rounded-lg cursor-pointer disabled:opacity-60"
            >
              <Database className="w-3.5 h-3.5" />
              {seeding
                ? lang === 'vi' ? 'Đang thêm...' : 'Loading...'
                : lang === 'vi' ? 'Thêm tin mẫu' : 'Seed sample news'}
            </button>
          )}
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-[#0F4C81] hover:bg-[#0B3C66] dark:bg-sky-600 dark:hover:bg-sky-500 rounded-lg cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            {lang === 'vi' ? 'Đăng bài mới' : 'New Article'}
          </button>
        </div>
      </div>

      <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 dark:bg-slate-900/70 text-xs text-slate-500 border-b border-slate-200 dark:border-slate-800">
              <tr>
                <th className="text-left px-4 py-3 font-semibold">{lang === 'vi' ? 'Tiêu đề' : 'Title'}</th>
                <th className="text-left px-4 py-3 font-semibold">{lang === 'vi' ? 'Chuyên mục' : 'Category'}</th>
                <th className="text-left px-4 py-3 font-semibold">{lang === 'vi' ? 'Trạng thái' : 'Status'}</th>
                <th className="text-left px-4 py-3 font-semibold">{lang === 'vi' ? 'Ngày đăng' : 'Date'}</th>
                <th className="text-right px-4 py-3 font-semibold">{lang === 'vi' ? 'Thao tác' : 'Actions'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {news.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-10 text-center text-slate-500">
                    {lang === 'vi'
                      ? 'Chưa có bài viết tin tức nào. Bấm "Đăng bài mới" hoặc "Thêm tin mẫu" để bắt đầu.'
                      : 'No news articles yet. Click "New Article" to create one.'}
                  </td>
                </tr>
              ) : (
                news.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    <td className="px-4 py-3 max-w-md">
                      <p className="font-semibold text-[#0F172A] dark:text-white flex items-center gap-1.5">
                        {item.isPinned && <Pin className="w-3.5 h-3.5 text-[#C86428] shrink-0" />}
                        <span className="truncate">{item.title}</span>
                      </p>
                      {item.summary && (
                        <p className="text-xs text-slate-500 truncate mt-0.5">{item.summary}</p>
                      )}
                    </td>
                    <td className="px-4 py-3 text-xs whitespace-nowrap">
                      {NEWS_CATEGORY_META[item.category]?.[lang]}
                    </td>
                    <td className="px-4 py-3 text-xs whitespace-nowrap">
                      <span
                        className={
                          item.isPublished
                            ? 'font-semibold text-emerald-700 dark:text-emerald-400'
                            : 'text-slate-500'
                        }
                      >
                        {item.isPublished
                          ? lang === 'vi' ? 'Đã xuất bản' : 'Published'
                          : lang === 'vi' ? 'Bản nháp' : 'Draft'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-xs font-mono tabular-nums whitespace-nowrap text-slate-500">
                      {formatDateShort(item.createdAt, lang)}
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      {confirmDeleteId === item.id ? (
                        <div className="inline-flex items-center gap-2 text-xs">
                          <button
                            type="button"
                            onClick={async () => {
                              await onDeleteNews(item.id);
                              setConfirmDeleteId(null);
                              onNotify(lang === 'vi' ? 'Đã xóa bài viết.' : 'Article deleted.');
                            }}
                            className="px-2 py-1 font-semibold text-white bg-red-600 hover:bg-red-700 rounded cursor-pointer"
                          >
                            {lang === 'vi' ? 'Xác nhận xóa' : 'Confirm'}
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="px-2 py-1 text-slate-600 dark:text-slate-300 border border-slate-300 dark:border-slate-700 rounded cursor-pointer"
                          >
                            {lang === 'vi' ? 'Hủy' : 'Cancel'}
                          </button>
                        </div>
                      ) : (
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => openEdit(item)}
                            className="p-1.5 text-slate-500 hover:text-[#0F4C81] dark:hover:text-sky-400 cursor-pointer"
                            title={lang === 'vi' ? 'Chỉnh sửa' : 'Edit'}
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(item.id)}
                            className="p-1.5 text-slate-500 hover:text-red-600 cursor-pointer"
                            title={lang === 'vi' ? 'Xóa' : 'Delete'}
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create / Edit News Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget && !saving) setModalOpen(false);
          }}
        >
          <form
            onSubmit={handleSubmit}
            className="w-full max-w-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xl p-6 space-y-4 max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-display text-lg font-bold">
                {editingId
                  ? lang === 'vi' ? 'Chỉnh sửa bài viết' : 'Edit Article'
                  : lang === 'vi' ? 'Đăng tin tức mới' : 'Publish News Article'}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <label className="block space-y-1 text-xs font-medium">
              <span>{lang === 'vi' ? 'Tiêu đề bài viết' : 'Title'}</span>
              <input
                required
                maxLength={200}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={lang === 'vi' ? 'Ví dụ: Thông báo tuyển dụng công chức tỉnh Sơn La năm 2026...' : 'Article title...'}
                className="w-full px-3 py-2 text-sm bg-white dark:bg-[#0B1120] border border-slate-300 dark:border-slate-700 rounded-lg"
              />
            </label>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="block space-y-1 text-xs font-medium">
                <span>{lang === 'vi' ? 'Chuyên mục' : 'Category'}</span>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as NewsCategory)}
                  className="w-full px-3 py-2 text-sm bg-white dark:bg-[#0B1120] border border-slate-300 dark:border-slate-700 rounded-lg"
                >
                  {(Object.keys(NEWS_CATEGORY_META) as NewsCategory[]).map((k) => (
                    <option key={k} value={k}>
                      {NEWS_CATEGORY_META[k][lang]}
                    </option>
                  ))}
                </select>
              </label>

              <div className="flex items-end gap-5 pb-2 text-xs">
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isPublished}
                    onChange={(e) => setIsPublished(e.target.checked)}
                    className="accent-emerald-700"
                  />
                  <span>{lang === 'vi' ? 'Xuất bản ngay' : 'Published'}</span>
                </label>
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isPinned}
                    onChange={(e) => setIsPinned(e.target.checked)}
                    className="accent-[#C86428]"
                  />
                  <span>{lang === 'vi' ? 'Ghim lên đầu' : 'Pin to top'}</span>
                </label>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-[1fr_140px] gap-3 items-start">
              <label className="block space-y-1 text-xs font-medium">
                <span>
                  {lang === 'vi' ? 'Ảnh bìa bài viết (tùy chọn, URL https://)' : 'Cover image URL (optional, https://)'}
                </span>
                <input
                  type="url"
                  maxLength={600}
                  value={coverImageUrl}
                  onChange={(e) => setCoverImageUrl(e.target.value)}
                  placeholder="https://..."
                  className="w-full px-3 py-2 text-sm bg-white dark:bg-[#0B1120] border border-slate-300 dark:border-slate-700 rounded-lg"
                />
                <span className="block text-[11px] font-normal text-slate-500">
                  {lang === 'vi'
                    ? 'Để trống để dùng ảnh minh họa mặc định theo chuyên mục.'
                    : 'Leave blank to use the default category illustration.'}
                </span>
              </label>
              <div className="aspect-[4/3] rounded-lg overflow-hidden border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800">
                <img
                  src={isSafeHttpsUrl(coverImageUrl.trim()) ? coverImageUrl.trim() : getDefaultNewsCover(category)}
                  alt=""
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                  onError={(e) => {
                    const fallback = getDefaultNewsCover(category);
                    if (e.currentTarget.src !== fallback) {
                      e.currentTarget.src = fallback;
                    }
                  }}
                />
              </div>
            </div>

            <label className="block space-y-1 text-xs font-medium">
              <span>{lang === 'vi' ? 'Tóm tắt ngắn' : 'Short Summary'}</span>
              <input
                maxLength={500}
                value={summary}
                onChange={(e) => setSummary(e.target.value)}
                placeholder={lang === 'vi' ? '1–2 câu giới thiệu hiển thị trên thẻ tin tức...' : 'Brief teaser shown on card...'}
                className="w-full px-3 py-2 text-sm bg-white dark:bg-[#0B1120] border border-slate-300 dark:border-slate-700 rounded-lg"
              />
            </label>

            <label className="block space-y-1 text-xs font-medium">
              <span>{lang === 'vi' ? 'Nội dung chi tiết' : 'Content'}</span>
              <textarea
                required
                rows={7}
                maxLength={10000}
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder={lang === 'vi' ? 'Nhập nội dung đầy đủ của thông báo, tin tuyển dụng hoặc hướng dẫn ôn thi...' : 'Full article body...'}
                className="w-full px-3 py-2 text-sm bg-white dark:bg-[#0B1120] border border-slate-300 dark:border-slate-700 rounded-lg leading-relaxed"
              />
            </label>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="px-4 py-2 text-sm font-medium border border-slate-300 dark:border-slate-700 rounded-lg cursor-pointer"
              >
                {lang === 'vi' ? 'Hủy' : 'Cancel'}
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-5 py-2 text-sm font-semibold text-white bg-[#0F4C81] hover:bg-[#0B3C66] dark:bg-sky-600 dark:hover:bg-sky-500 rounded-lg disabled:opacity-60 cursor-pointer"
              >
                {saving
                  ? lang === 'vi' ? 'Đang lưu...' : 'Saving...'
                  : editingId
                    ? lang === 'vi' ? 'Lưu thay đổi' : 'Save Changes'
                    : lang === 'vi' ? 'Đăng bài viết' : 'Publish'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
