import React, { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Image as ImageIcon,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import type { Exam, Language } from '../types';
import { SUBJECT_CATEGORIES } from '../types';
import { getMenuCategories, type PortalField } from '../lib/portalMenu';
import {
  getPackExams,
  getPackTopics,
  isValidStudyPackImageUrl,
  resolveStudyPackImage,
  sanitizeStudyPack,
  STUDY_PACK_IMAGE_PRESETS,
  type StudyPack,
  type StudyPackImageKey,
} from '../lib/studyPacks';

interface StudyPacksManagerTabProps {
  lang: Language;
  packs: StudyPack[];
  exams: Exam[];
  menuFields: PortalField[];
  onSavePacks: (packs: StudyPack[]) => Promise<void>;
  onResetPacks: () => Promise<void>;
  onNotify: (msg: string) => void;
}

function makePackId(title: string): string {
  const slug = title
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 32);
  const rand = Math.random().toString(36).slice(2, 6);
  return `pack_${slug || 'custom'}_${rand}`;
}

export const StudyPacksManagerTab: React.FC<StudyPacksManagerTabProps> = ({
  lang,
  packs,
  exams,
  menuFields,
  onSavePacks,
  onResetPacks,
  onNotify,
}) => {
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  // Form state
  const [title, setTitle] = useState('');
  const [titleEn, setTitleEn] = useState('');
  const [regionOrGroup, setRegionOrGroup] = useState('');
  const [regionOrGroupEn, setRegionOrGroupEn] = useState('');
  const [description, setDescription] = useState('');
  const [descriptionEn, setDescriptionEn] = useState('');
  const [imageKey, setImageKey] = useState<StudyPackImageKey>('ha_noi');
  const [imageUrl, setImageUrl] = useState('');
  const [primaryCategory, setPrimaryCategory] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [categories, setCategories] = useState<string[]>([]);
  const [keywordsText, setKeywordsText] = useState('');
  const [groupIds, setGroupIds] = useState<string[]>([]);
  const [examIds, setExamIds] = useState<string[]>([]);
  const [examSearch, setExamSearch] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  const availableCategories = useMemo(
    () => getMenuCategories(menuFields, SUBJECT_CATEGORIES),
    [menuFields]
  );

  const filteredExams = useMemo(() => {
    const q = examSearch.trim().toLowerCase();
    if (!q) return exams;
    return exams.filter((ex) =>
      `${ex.title} ${ex.category}`.toLowerCase().includes(q)
    );
  }, [examSearch, exams]);

  const openCreate = () => {
    setEditingId(null);
    setTitle('');
    setTitleEn('');
    setRegionOrGroup('');
    setRegionOrGroupEn('');
    setDescription('');
    setDescriptionEn('');
    setImageKey('son_la');
    setImageUrl('');
    setPrimaryCategory('');
    setSearchQuery('');
    setCategories([]);
    setKeywordsText('');
    setGroupIds([]);
    setExamIds([]);
    setExamSearch('');
    setFormError(null);
    setModalOpen(true);
  };

  const openEdit = (pack: StudyPack) => {
    setEditingId(pack.id);
    setTitle(pack.title);
    setTitleEn(pack.titleEn === pack.title ? '' : pack.titleEn);
    setRegionOrGroup(pack.regionOrGroup);
    setRegionOrGroupEn(pack.regionOrGroupEn === pack.regionOrGroup ? '' : pack.regionOrGroupEn);
    setDescription(pack.description);
    setDescriptionEn(pack.descriptionEn === pack.description ? '' : pack.descriptionEn);
    setImageKey(pack.imageKey || 'ha_noi');
    setImageUrl(pack.imageUrl || '');
    setPrimaryCategory(pack.primaryCategory || '');
    setSearchQuery(pack.searchQuery || '');
    setCategories(pack.categories || []);
    setKeywordsText((pack.keywords || []).join(', '));
    setGroupIds(pack.groupIds || []);
    setExamIds(pack.examIds || []);
    setExamSearch('');
    setFormError(null);
    setModalOpen(true);
  };

  const toggleInList = (list: string[], value: string, setter: (next: string[]) => void) => {
    setter(list.includes(value) ? list.filter((x) => x !== value) : [...list, value]);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = title.trim();
    if (!cleanTitle) {
      setFormError(lang === 'vi' ? 'Vui lòng nhập tên gói ôn thi.' : 'Please enter a package title.');
      return;
    }
    const cleanUrl = imageUrl.trim();
    if (cleanUrl && !isValidStudyPackImageUrl(cleanUrl)) {
      setFormError(
        lang === 'vi'
          ? 'Link ảnh bìa phải bắt đầu bằng https:// hoặc để trống để dùng ảnh mẫu.'
          : 'Custom cover URL must start with https:// or be left empty.'
      );
      return;
    }
    if (!editingId && packs.length >= 30) {
      setFormError(lang === 'vi' ? 'Tối đa 30 gói ôn thi.' : 'Maximum 30 study packs allowed.');
      return;
    }

    const keywords = keywordsText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    const built = sanitizeStudyPack({
      id: editingId || makePackId(cleanTitle),
      title: cleanTitle,
      titleEn: titleEn.trim() || cleanTitle,
      regionOrGroup: regionOrGroup.trim() || (lang === 'vi' ? 'Chuyên đề ôn thi' : 'Exam Prep'),
      regionOrGroupEn: regionOrGroupEn.trim() || regionOrGroup.trim() || 'Exam Prep',
      description: description.trim(),
      descriptionEn: descriptionEn.trim() || description.trim(),
      imageKey,
      imageUrl: cleanUrl,
      imageAlt: cleanTitle,
      primaryCategory: primaryCategory.trim() || categories[0] || '',
      searchQuery: searchQuery.trim(),
      categories,
      keywords,
      groupIds,
      examIds,
    });

    const nextPacks = editingId
      ? packs.map((p) => (p.id === editingId ? built : p))
      : [...packs, built];

    setBusy(true);
    setFormError(null);
    try {
      await onSavePacks(nextPacks);
      setModalOpen(false);
      onNotify(
        editingId
          ? lang === 'vi'
            ? 'Đã cập nhật gói tài liệu ôn thi!'
            : 'Study pack updated!'
          : lang === 'vi'
            ? 'Đã thêm gói tài liệu ôn thi mới!'
            : 'Study pack added!'
      );
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async (id: string) => {
    setBusy(true);
    try {
      await onSavePacks(packs.filter((p) => p.id !== id));
      setConfirmDeleteId(null);
      onNotify(lang === 'vi' ? 'Đã xóa gói tài liệu ôn thi.' : 'Study pack deleted.');
    } finally {
      setBusy(false);
    }
  };

  const handleMove = async (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= packs.length) return;
    const next = [...packs];
    [next[index], next[target]] = [next[target], next[index]];
    setBusy(true);
    try {
      await onSavePacks(next);
      onNotify(lang === 'vi' ? 'Đã cập nhật thứ tự hiển thị.' : 'Display order updated.');
    } finally {
      setBusy(false);
    }
  };

  const handleReset = async () => {
    setBusy(true);
    try {
      await onResetPacks();
      setConfirmReset(false);
      onNotify(
        lang === 'vi'
          ? 'Đã khôi phục 6 gói tài liệu mặc định!'
          : 'Restored 6 default study packs!'
      );
    } finally {
      setBusy(false);
    }
  };

  const previewSrc = isValidStudyPackImageUrl(imageUrl.trim())
    ? imageUrl.trim()
    : resolveStudyPackImage({ imageKey, imageUrl: '' });

  return (
    <div className="space-y-5">
      {/* Header Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-lg font-bold text-[#0F172A] dark:text-white">
            {lang === 'vi'
              ? 'Quản lý Gói tài liệu ôn thi theo kỳ thi & địa phương'
              : 'Manage Study Packs'}
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {lang === 'vi'
              ? `Đang hiển thị ${packs.length}/30 gói trên trang chính. Thay đổi sẽ cập nhật ngay cho mọi thí sinh.`
              : `Showing ${packs.length}/30 packs on the landing page. Changes apply immediately.`}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {confirmReset ? (
            <div className="flex items-center gap-1.5 bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 rounded-lg px-2.5 py-1.5 text-xs">
              <span className="text-amber-800 dark:text-amber-200 font-medium">
                {lang === 'vi' ? 'Khôi phục 6 gói gốc?' : 'Restore 6 defaults?'}
              </span>
              <button
                type="button"
                disabled={busy}
                onClick={() => void handleReset()}
                className="px-2 py-1 rounded bg-amber-600 text-white font-semibold hover:bg-amber-700 cursor-pointer disabled:opacity-50"
              >
                {lang === 'vi' ? 'Đồng ý' : 'Yes'}
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="px-2 py-1 rounded text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-800 cursor-pointer"
              >
                {lang === 'vi' ? 'Hủy' : 'Cancel'}
              </button>
            </div>
          ) : (
            <button
              type="button"
              disabled={busy}
              onClick={() => setConfirmReset(true)}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#111827] text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer disabled:opacity-50"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              {lang === 'vi' ? 'Khôi phục mặc định' : 'Reset defaults'}
            </button>
          )}

          <button
            type="button"
            disabled={busy || packs.length >= 30}
            onClick={openCreate}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-semibold rounded-lg bg-[#0F4C81] hover:bg-[#0B3C66] text-white cursor-pointer disabled:opacity-50"
          >
            <Plus className="w-4 h-4" />
            {lang === 'vi' ? 'Thêm gói mới' : 'New Pack'}
          </button>
        </div>
      </div>

      {/* Pack Cards Grid */}
      {packs.length === 0 ? (
        <div className="bg-white dark:bg-[#111827] border border-dashed border-slate-300 dark:border-slate-700 rounded-xl p-10 text-center space-y-3">
          <p className="text-sm text-slate-500 dark:text-slate-400">
            {lang === 'vi'
              ? 'Chưa có gói tài liệu nào. Mục gói tài liệu trên trang chính hiện đang ẩn.'
              : 'No study packs configured yet. The landing page section is currently hidden.'}
          </p>
          <div className="flex flex-wrap justify-center gap-2">
            <button
              type="button"
              onClick={openCreate}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-[#0F4C81] text-white hover:bg-[#0B3C66] cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              {lang === 'vi' ? 'Tạo gói đầu tiên' : 'Create first pack'}
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => void handleReset()}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              {lang === 'vi' ? 'Tải 6 gói mặc định' : 'Load 6 defaults'}
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {packs.map((pack, idx) => {
            const topicCount = getPackTopics(pack, menuFields).length;
            const examCount = getPackExams(pack, exams).length;
            const isDeleting = confirmDeleteId === pack.id;

            return (
              <div
                key={pack.id}
                className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden flex flex-col"
              >
                <div className="relative aspect-[16/9] bg-slate-100 dark:bg-slate-800 overflow-hidden">
                  <img
                    src={resolveStudyPackImage(pack)}
                    alt={pack.imageAlt}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                  <span className="absolute top-2 left-2 px-2 py-0.5 rounded bg-slate-950/70 text-white text-[11px] font-semibold tabular-nums">
                    #{idx + 1}
                  </span>
                </div>

                <div className="p-4 flex-1 flex flex-col gap-2.5">
                  <div className="space-y-0.5">
                    <p className="text-[11px] font-medium text-[#0F4C81] dark:text-[#38BDF8] truncate">
                      {lang === 'en' ? pack.regionOrGroupEn : pack.regionOrGroup}
                    </p>
                    <h3 className="font-display text-sm sm:text-base font-bold text-[#0F172A] dark:text-white line-clamp-1">
                      {lang === 'en' ? pack.titleEn : pack.title}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 leading-relaxed">
                      {lang === 'en' ? pack.descriptionEn : pack.description}
                    </p>
                  </div>

                  <div className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums space-y-0.5">
                    <p>
                      <strong className="text-slate-700 dark:text-slate-200">{topicCount}</strong>{' '}
                      {lang === 'vi' ? 'chuyên đề menu' : 'menu topics'} ·{' '}
                      <strong className="text-slate-700 dark:text-slate-200">{examCount}</strong>{' '}
                      {lang === 'vi' ? 'đề thi khớp' : 'matched exams'}
                    </p>
                    {(pack.examIds?.length || 0) > 0 && (
                      <p className="text-emerald-700 dark:text-emerald-400">
                        {lang === 'vi'
                          ? `Gắn trực tiếp ${pack.examIds!.length} đề thi`
                          : `${pack.examIds!.length} pinned exams`}
                      </p>
                    )}
                  </div>

                  <div className="pt-2.5 mt-auto border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        disabled={busy || idx === 0}
                        onClick={() => void handleMove(idx, -1)}
                        title={lang === 'vi' ? 'Di chuyển lên' : 'Move up'}
                        className="p-1.5 rounded-md border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-30 cursor-pointer"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={busy || idx === packs.length - 1}
                        onClick={() => void handleMove(idx, 1)}
                        title={lang === 'vi' ? 'Di chuyển xuống' : 'Move down'}
                        className="p-1.5 rounded-md border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-30 cursor-pointer"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    {isDeleting ? (
                      <div className="flex items-center gap-1.5 text-xs">
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => void handleDelete(pack.id)}
                          className="px-2.5 py-1 rounded-md bg-red-600 text-white font-semibold hover:bg-red-700 cursor-pointer disabled:opacity-50"
                        >
                          {lang === 'vi' ? 'Xác nhận xóa' : 'Confirm'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="px-2 py-1 rounded-md text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                        >
                          {lang === 'vi' ? 'Hủy' : 'Cancel'}
                        </button>
                      </div>
                    ) : (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEdit(pack)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold rounded-md border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                        >
                          <Pencil className="w-3 h-3" />
                          {lang === 'vi' ? 'Sửa' : 'Edit'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(pack.id)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold rounded-md border border-red-200 dark:border-red-900/60 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 cursor-pointer"
                        >
                          <Trash2 className="w-3 h-3" />
                          {lang === 'vi' ? 'Xóa' : 'Delete'}
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Create / Edit Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          onClick={(e) => {
            if (e.target === e.currentTarget) setModalOpen(false);
          }}
        >
          <form
            onSubmit={handleSubmit}
            className="w-full max-w-3xl max-h-[90vh] bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl shadow-2xl flex flex-col overflow-hidden"
          >
            <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between shrink-0">
              <h3 className="font-display text-base sm:text-lg font-bold text-[#0F172A] dark:text-white">
                {editingId
                  ? lang === 'vi'
                    ? 'Chỉnh sửa gói tài liệu ôn thi'
                    : 'Edit Study Pack'
                  : lang === 'vi'
                    ? 'Tạo gói tài liệu ôn thi mới'
                    : 'Create Study Pack'}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-5 text-xs">
              {formError && (
                <div className="p-3 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-red-700 dark:text-red-300 font-medium">
                  {formError}
                </div>
              )}

              {/* Basic Info */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="space-y-1 font-medium">
                  <span>{lang === 'vi' ? 'Tên gói ôn thi *' : 'Package Title *'}</span>
                  <input
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="VD: Thi Công chức Quảng Ninh"
                    className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-[#0B1220] border border-slate-200 dark:border-slate-700 rounded-lg"
                  />
                </label>
                <label className="space-y-1 font-medium">
                  <span>{lang === 'vi' ? 'Tên tiếng Anh (tùy chọn)' : 'English Title (optional)'}</span>
                  <input
                    value={titleEn}
                    onChange={(e) => setTitleEn(e.target.value)}
                    placeholder="e.g. Quang Ninh Civil Service Pack"
                    className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-[#0B1220] border border-slate-200 dark:border-slate-700 rounded-lg"
                  />
                </label>
                <label className="space-y-1 font-medium">
                  <span>{lang === 'vi' ? 'Nhóm / Địa phương *' : 'Region / Group Label *'}</span>
                  <input
                    value={regionOrGroup}
                    onChange={(e) => setRegionOrGroup(e.target.value)}
                    placeholder="VD: Địa phương · Vòng 1 & Vòng 2"
                    className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-[#0B1220] border border-slate-200 dark:border-slate-700 rounded-lg"
                  />
                </label>
                <label className="space-y-1 font-medium">
                  <span>{lang === 'vi' ? 'Nhóm / Địa phương (EN, tùy chọn)' : 'Region / Group (EN, optional)'}</span>
                  <input
                    value={regionOrGroupEn}
                    onChange={(e) => setRegionOrGroupEn(e.target.value)}
                    placeholder="e.g. Regional · Round 1 & 2"
                    className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-[#0B1220] border border-slate-200 dark:border-slate-700 rounded-lg"
                  />
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="space-y-1 font-medium">
                  <span>{lang === 'vi' ? 'Mô tả ngắn' : 'Description'}</span>
                  <textarea
                    rows={3}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Tổng hợp văn bản pháp luật và đề thi trọng tâm của gói..."
                    className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-[#0B1220] border border-slate-200 dark:border-slate-700 rounded-lg"
                  />
                </label>
                <label className="space-y-1 font-medium">
                  <span>{lang === 'vi' ? 'Mô tả tiếng Anh (tùy chọn)' : 'English Description (optional)'}</span>
                  <textarea
                    rows={3}
                    value={descriptionEn}
                    onChange={(e) => setDescriptionEn(e.target.value)}
                    placeholder="Optional English summary..."
                    className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-[#0B1220] border border-slate-200 dark:border-slate-700 rounded-lg"
                  />
                </label>
              </div>

              {/* Cover Image Selection */}
              <div className="space-y-2.5">
                <p className="font-semibold text-slate-800 dark:text-slate-100 flex items-center gap-1.5">
                  <ImageIcon className="w-3.5 h-3.5 text-[#0F4C81] dark:text-[#38BDF8]" />
                  {lang === 'vi' ? 'Ảnh bìa gói tài liệu' : 'Cover Image'}
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  {STUDY_PACK_IMAGE_PRESETS.map((preset) => {
                    const selected = !imageUrl.trim() && imageKey === preset.key;
                    return (
                      <button
                        key={preset.key}
                        type="button"
                        onClick={() => {
                          setImageKey(preset.key);
                          setImageUrl('');
                        }}
                        className={`rounded-lg overflow-hidden border text-left transition-all cursor-pointer ${
                          selected
                            ? 'border-[#0F4C81] ring-2 ring-[#0F4C81]/30 dark:border-[#38BDF8]'
                            : 'border-slate-200 dark:border-slate-700 hover:border-slate-400'
                        }`}
                      >
                        <div className="aspect-[16/9] bg-slate-100 dark:bg-slate-800 overflow-hidden">
                          <img src={preset.src} alt={preset.labelVi} className="w-full h-full object-cover" />
                        </div>
                        <p className="px-2 py-1 text-[11px] font-medium truncate text-slate-700 dark:text-slate-200">
                          {lang === 'en' ? preset.labelEn : preset.labelVi}
                        </p>
                      </button>
                    );
                  })}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-center pt-1">
                  <label className="sm:col-span-2 space-y-1 font-medium">
                    <span>
                      {lang === 'vi'
                        ? 'Hoặc dán link ảnh tùy chỉnh (https://...)'
                        : 'Or custom cover image URL (https://...)'}
                    </span>
                    <input
                      value={imageUrl}
                      onChange={(e) => setImageUrl(e.target.value)}
                      placeholder="https://example.com/cover.jpg"
                      className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-[#0B1220] border border-slate-200 dark:border-slate-700 rounded-lg"
                    />
                  </label>
                  <div className="aspect-[16/9] rounded-lg overflow-hidden border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800">
                    <img
                      src={previewSrc}
                      alt="Preview"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  </div>
                </div>
              </div>

              {/* Filter & Keyword Matching */}
              <div className="space-y-3 pt-2 border-t border-slate-100 dark:border-slate-800">
                <p className="font-semibold text-slate-800 dark:text-slate-100">
                  {lang === 'vi'
                    ? 'Tự động lọc đề thi & liên kết danh mục'
                    : 'Auto-match Exams & Category Filter'}
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <label className="space-y-1 font-medium">
                    <span>{lang === 'vi' ? 'Danh mục mở khi bấm lọc' : 'Primary Filter Category'}</span>
                    <select
                      value={primaryCategory}
                      onChange={(e) => setPrimaryCategory(e.target.value)}
                      className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-[#0B1220] border border-slate-200 dark:border-slate-700 rounded-lg"
                    >
                      <option value="">{lang === 'vi' ? '— Tự động theo danh mục đã chọn —' : '— Auto from selected —'}</option>
                      {availableCategories.map((cat) => (
                        <option key={cat} value={cat}>{cat}</option>
                      ))}
                    </select>
                  </label>
                  <label className="space-y-1 font-medium">
                    <span>{lang === 'vi' ? 'Từ khóa lọc nhanh (tùy chọn)' : 'Filter Search Query (optional)'}</span>
                    <input
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="VD: Sơn La"
                      className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-[#0B1220] border border-slate-200 dark:border-slate-700 rounded-lg"
                    />
                  </label>
                </div>

                <label className="block space-y-1 font-medium">
                  <span>
                    {lang === 'vi'
                      ? 'Từ khóa nhận diện đề thi (phân tách bằng dấu phẩy)'
                      : 'Matching keywords (comma-separated)'}
                  </span>
                  <input
                    value={keywordsText}
                    onChange={(e) => setKeywordsText(e.target.value)}
                    placeholder="VD: sơn la, tây bắc, v1sla, v2sla"
                    className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-[#0B1220] border border-slate-200 dark:border-slate-700 rounded-lg"
                  />
                </label>

                <div className="space-y-1.5">
                  <span className="font-medium block">
                    {lang === 'vi'
                      ? `Tự động gom các đề thuộc danh mục (${categories.length} đã chọn)`
                      : `Auto-include exams by category (${categories.length} selected)`}
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {availableCategories.map((cat) => {
                      const active = categories.includes(cat);
                      return (
                        <button
                          key={cat}
                          type="button"
                          onClick={() => toggleInList(categories, cat, setCategories)}
                          className={`px-2.5 py-1 rounded-md border text-[11px] font-medium cursor-pointer transition-colors ${
                            active
                              ? 'bg-[#0F4C81] text-white border-[#0F4C81] dark:bg-[#1D6FA5] dark:border-[#1D6FA5]'
                              : 'bg-slate-50 dark:bg-[#0B1220] text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-slate-400'
                          }`}
                        >
                          {cat}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Pin Specific Exams */}
              <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-semibold text-slate-800 dark:text-slate-100">
                    {lang === 'vi'
                      ? `Gắn trực tiếp đề thi cụ thể (${examIds.length} đã chọn)`
                      : `Pin specific exams (${examIds.length} selected)`}
                  </p>
                  <div className="relative w-full sm:w-56">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                    <input
                      value={examSearch}
                      onChange={(e) => setExamSearch(e.target.value)}
                      placeholder={lang === 'vi' ? 'Tìm đề thi...' : 'Search exams...'}
                      className="w-full pl-8 pr-2.5 py-1.5 text-xs bg-slate-50 dark:bg-[#0B1220] border border-slate-200 dark:border-slate-700 rounded-md"
                    />
                  </div>
                </div>
                <div className="max-h-40 overflow-y-auto border border-slate-200 dark:border-slate-700 rounded-lg divide-y divide-slate-100 dark:divide-slate-800">
                  {filteredExams.length === 0 ? (
                    <p className="p-3 text-slate-400 text-center">
                      {lang === 'vi' ? 'Không có đề thi phù hợp.' : 'No exams found.'}
                    </p>
                  ) : (
                    filteredExams.map((ex) => (
                      <label
                        key={ex.id}
                        className="flex items-center gap-2.5 px-3 py-2 hover:bg-slate-50 dark:hover:bg-slate-800/60 cursor-pointer"
                      >
                        <input
                          type="checkbox"
                          checked={examIds.includes(ex.id)}
                          onChange={() => toggleInList(examIds, ex.id, setExamIds)}
                          className="rounded border-slate-300"
                        />
                        <span className="flex-1 min-w-0 truncate text-slate-700 dark:text-slate-200 font-medium">
                          {ex.title}
                        </span>
                        <span className="text-[11px] text-slate-400 shrink-0">{ex.category}</span>
                        <span
                          className={`text-[10px] font-semibold shrink-0 ${
                            ex.isFreeSample ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-600 dark:text-amber-400'
                          }`}
                        >
                          {ex.isFreeSample ? (lang === 'vi' ? 'Miễn phí' : 'Free') : (lang === 'vi' ? 'Trả phí' : 'Paid')}
                        </span>
                      </label>
                    ))
                  )}
                </div>
              </div>

              {/* Select Menu Groups (Legal Topics) */}
              <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                <p className="font-semibold text-slate-800 dark:text-slate-100">
                  {lang === 'vi'
                    ? `Chọn nhóm chuyên đề menu đi kèm (${groupIds.length} nhóm đã chọn)`
                    : `Included menu topic groups (${groupIds.length} selected)`}
                </p>
                <div className="max-h-48 overflow-y-auto border border-slate-200 dark:border-slate-700 rounded-lg p-3 space-y-3 bg-slate-50/60 dark:bg-[#0B1220]">
                  {menuFields.map((field) => (
                    <div key={field.id} className="space-y-1.5">
                      <p className="text-[11px] font-bold text-[#0F4C81] dark:text-[#38BDF8]">
                        {lang === 'en' ? field.labelEn : field.label}
                      </p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                        {field.groups.map((g) => (
                          <label
                            key={g.id}
                            className="flex items-center gap-2 px-2 py-1.5 rounded bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 cursor-pointer hover:border-[#0F4C81]/60"
                          >
                            <input
                              type="checkbox"
                              checked={groupIds.includes(g.id)}
                              onChange={() => toggleInList(groupIds, g.id, setGroupIds)}
                              className="rounded border-slate-300"
                            />
                            <span className="truncate text-slate-700 dark:text-slate-200">
                              {lang === 'en' ? g.titleEn : g.title}
                            </span>
                            <span className="ml-auto text-[10px] text-slate-400 tabular-nums shrink-0">
                              {g.items.length}
                            </span>
                          </label>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="px-5 py-3.5 border-t border-slate-200 dark:border-slate-800 flex items-center justify-end gap-2 shrink-0 bg-slate-50 dark:bg-[#0B1220]">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="px-4 py-2 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-white dark:hover:bg-slate-800 cursor-pointer"
              >
                {lang === 'vi' ? 'Hủy' : 'Cancel'}
              </button>
              <button
                type="submit"
                disabled={busy}
                className="px-5 py-2 text-xs font-semibold rounded-lg bg-[#0F4C81] hover:bg-[#0B3C66] text-white cursor-pointer disabled:opacity-50"
              >
                {busy
                  ? lang === 'vi'
                    ? 'Đang lưu...'
                    : 'Saving...'
                  : editingId
                    ? lang === 'vi'
                      ? 'Lưu thay đổi'
                      : 'Save Changes'
                    : lang === 'vi'
                      ? 'Tạo gói tài liệu'
                      : 'Create Pack'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
