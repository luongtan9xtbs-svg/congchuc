import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Check,
  Edit3,
  FolderPlus,
  Layers,
  Plus,
  RotateCcw,
  Save,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import type { Language } from '../types';
import { SUBJECT_CATEGORIES } from '../types';
import {
  countFieldTopics,
  getMenuCategories,
  getPortalTotals,
  type PortalField,
  type PortalSubGroup,
  type PortalSubItem,
} from '../lib/portalMenu';

interface MenuManagerTabProps {
  lang: Language;
  menuFields: PortalField[];
  onSaveMenuFields: (fields: PortalField[]) => Promise<void>;
  onResetMenuFields: () => Promise<void>;
  onNotify: (msg: string) => void;
}

function makeId(prefix: string): string {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
}

function moveItem<T>(list: T[], index: number, direction: -1 | 1): T[] {
  const next = index + direction;
  if (next < 0 || next >= list.length) return list;
  const copy = [...list];
  const [moved] = copy.splice(index, 1);
  copy.splice(next, 0, moved);
  return copy;
}

export const MenuManagerTab: React.FC<MenuManagerTabProps> = ({
  lang,
  menuFields,
  onSaveMenuFields,
  onResetMenuFields,
  onNotify,
}) => {
  const [draft, setDraft] = useState<PortalField[]>(() => structuredClone(menuFields));
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [resetConfirm, setResetConfirm] = useState(false);

  const [selectedFieldId, setSelectedFieldId] = useState<string>(menuFields[0]?.id || '');
  const [selectedGroupId, setSelectedGroupId] = useState<string>(
    menuFields[0]?.groups[0]?.id || ''
  );
  const [topicFilter, setTopicFilter] = useState('');

  // Field modal
  const [fieldModal, setFieldModal] = useState<{ mode: 'create' | 'edit'; fieldId?: string } | null>(null);
  const [fieldLabel, setFieldLabel] = useState('');
  const [fieldLabelEn, setFieldLabelEn] = useState('');
  const [fieldDesc, setFieldDesc] = useState('');
  const [fieldDescEn, setFieldDescEn] = useState('');
  const [fieldCategory, setFieldCategory] = useState(SUBJECT_CATEGORIES[0]);

  // Group modal
  const [groupModal, setGroupModal] = useState<{ mode: 'create' | 'edit'; groupId?: string } | null>(null);
  const [groupTitle, setGroupTitle] = useState('');
  const [groupTitleEn, setGroupTitleEn] = useState('');

  // Topic modal
  const [topicModal, setTopicModal] = useState<{
    mode: 'create' | 'edit';
    groupId: string;
    topicId?: string;
  } | null>(null);
  const [topicLabel, setTopicLabel] = useState('');
  const [topicLabelEn, setTopicLabelEn] = useState('');
  const [topicCategory, setTopicCategory] = useState(SUBJECT_CATEGORIES[0]);
  const [topicQuery, setTopicQuery] = useState('');

  // Inline delete confirm key: 'field:id' | 'group:id' | 'topic:groupId:id'
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);

  // Sync draft when remote updates arrive and user has no unsaved edits
  useEffect(() => {
    if (!dirty) {
      setDraft(structuredClone(menuFields));
      if (!menuFields.some((f) => f.id === selectedFieldId)) {
        setSelectedFieldId(menuFields[0]?.id || '');
        setSelectedGroupId(menuFields[0]?.groups[0]?.id || '');
      }
    }
  }, [dirty, menuFields, selectedFieldId]);

  const activeField = draft.find((f) => f.id === selectedFieldId) || draft[0] || null;
  const activeGroup =
    activeField?.groups.find((g) => g.id === selectedGroupId) || activeField?.groups[0] || null;

  const totals = useMemo(() => getPortalTotals(draft), [draft]);
  const allCategories = useMemo(
    () => getMenuCategories(draft, SUBJECT_CATEGORIES),
    [draft]
  );

  const filteredTopics = useMemo(() => {
    if (!activeGroup) return [];
    const q = topicFilter.trim().toLowerCase();
    if (!q) return activeGroup.items;
    return activeGroup.items.filter(
      (item) =>
        item.label.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.searchQuery.toLowerCase().includes(q)
    );
  }, [activeGroup, topicFilter]);

  const updateDraft = (updater: (prev: PortalField[]) => PortalField[]) => {
    setDraft((prev) => updater(prev));
    setDirty(true);
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await onSaveMenuFields(draft);
      setDirty(false);
      onNotify(
        lang === 'vi'
          ? 'Đã lưu toàn bộ menu và chủ đề lên hệ thống!'
          : 'Menu and topics saved to Firestore!'
      );
    } catch (err) {
      console.error('Save menu error:', err);
      onNotify(
        lang === 'vi'
          ? 'Lưu menu thất bại. Vui lòng kiểm tra quyền quản trị và thử lại.'
          : 'Failed to save menu. Please verify admin permissions.'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleReset = async () => {
    setSaving(true);
    try {
      await onResetMenuFields();
      setDirty(false);
      setResetConfirm(false);
      onNotify(
        lang === 'vi'
          ? 'Đã khôi phục menu mặc định (6 lĩnh vực, 312 chuyên đề).'
          : 'Default menu restored.'
      );
    } catch (err) {
      console.error('Reset menu error:', err);
      onNotify(
        lang === 'vi'
          ? 'Không thể khôi phục mặc định lúc này.'
          : 'Could not reset menu right now.'
      );
    } finally {
      setSaving(false);
    }
  };

  // --- Field CRUD ---
  const openCreateField = () => {
    setFieldLabel('');
    setFieldLabelEn('');
    setFieldDesc('');
    setFieldDescEn('');
    setFieldCategory(SUBJECT_CATEGORIES[0]);
    setFieldModal({ mode: 'create' });
  };

  const openEditField = (f: PortalField) => {
    setFieldLabel(f.label);
    setFieldLabelEn(f.labelEn);
    setFieldDesc(f.shortDesc);
    setFieldDescEn(f.shortDescEn);
    setFieldCategory(f.primaryCategory);
    setFieldModal({ mode: 'edit', fieldId: f.id });
  };

  const submitFieldModal = (e: React.FormEvent) => {
    e.preventDefault();
    const label = fieldLabel.trim();
    if (!label) return;
    if (fieldModal?.mode === 'create') {
      const id = makeId('field');
      const newField: PortalField = {
        id,
        label,
        labelEn: fieldLabelEn.trim() || label,
        shortDesc: fieldDesc.trim() || label,
        shortDescEn: fieldDescEn.trim() || fieldDesc.trim() || label,
        primaryCategory: fieldCategory.trim() || label,
        groups: [],
      };
      updateDraft((prev) => [...prev, newField]);
      setSelectedFieldId(id);
      setSelectedGroupId('');
    } else if (fieldModal?.mode === 'edit' && fieldModal.fieldId) {
      updateDraft((prev) =>
        prev.map((f) =>
          f.id === fieldModal.fieldId
            ? {
                ...f,
                label,
                labelEn: fieldLabelEn.trim() || label,
                shortDesc: fieldDesc.trim() || label,
                shortDescEn: fieldDescEn.trim() || fieldDesc.trim() || label,
                primaryCategory: fieldCategory.trim() || f.primaryCategory,
              }
            : f
        )
      );
    }
    setFieldModal(null);
  };

  const deleteField = (fieldId: string) => {
    updateDraft((prev) => prev.filter((f) => f.id !== fieldId));
    setDeleteConfirm(null);
    if (selectedFieldId === fieldId) {
      const remaining = draft.filter((f) => f.id !== fieldId);
      setSelectedFieldId(remaining[0]?.id || '');
      setSelectedGroupId(remaining[0]?.groups[0]?.id || '');
    }
  };

  // --- Group CRUD ---
  const openCreateGroup = () => {
    if (!activeField) return;
    setGroupTitle('');
    setGroupTitleEn('');
    setGroupModal({ mode: 'create' });
  };

  const openEditGroup = (g: PortalSubGroup) => {
    setGroupTitle(g.title);
    setGroupTitleEn(g.titleEn);
    setGroupModal({ mode: 'edit', groupId: g.id });
  };

  const submitGroupModal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeField) return;
    const title = groupTitle.trim();
    if (!title) return;
    if (groupModal?.mode === 'create') {
      const id = makeId('grp');
      const newGroup: PortalSubGroup = {
        id,
        title,
        titleEn: groupTitleEn.trim() || title,
        items: [],
      };
      updateDraft((prev) =>
        prev.map((f) =>
          f.id === activeField.id ? { ...f, groups: [...f.groups, newGroup] } : f
        )
      );
      setSelectedGroupId(id);
    } else if (groupModal?.mode === 'edit' && groupModal.groupId) {
      updateDraft((prev) =>
        prev.map((f) =>
          f.id === activeField.id
            ? {
                ...f,
                groups: f.groups.map((g) =>
                  g.id === groupModal.groupId
                    ? { ...g, title, titleEn: groupTitleEn.trim() || title }
                    : g
                ),
              }
            : f
        )
      );
    }
    setGroupModal(null);
  };

  const deleteGroup = (groupId: string) => {
    if (!activeField) return;
    updateDraft((prev) =>
      prev.map((f) =>
        f.id === activeField.id
          ? { ...f, groups: f.groups.filter((g) => g.id !== groupId) }
          : f
      )
    );
    setDeleteConfirm(null);
    if (selectedGroupId === groupId) {
      const remaining = activeField.groups.filter((g) => g.id !== groupId);
      setSelectedGroupId(remaining[0]?.id || '');
    }
  };

  // --- Topic CRUD ---
  const openCreateTopic = (groupId: string) => {
    setTopicLabel('');
    setTopicLabelEn('');
    setTopicCategory(activeField?.primaryCategory || SUBJECT_CATEGORIES[0]);
    setTopicQuery('');
    setTopicModal({ mode: 'create', groupId });
  };

  const openEditTopic = (groupId: string, item: PortalSubItem) => {
    setTopicLabel(item.label);
    setTopicLabelEn(item.labelEn);
    setTopicCategory(item.category);
    setTopicQuery(item.searchQuery);
    setTopicModal({ mode: 'edit', groupId, topicId: item.id });
  };

  const submitTopicModal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeField || !topicModal) return;
    const label = topicLabel.trim();
    if (!label) return;
    const category = topicCategory.trim() || activeField.primaryCategory;
    const searchQuery = topicQuery.trim();
    if (topicModal.mode === 'create') {
      const newTopic: PortalSubItem = {
        id: makeId('tp'),
        label,
        labelEn: topicLabelEn.trim() || label,
        category,
        searchQuery,
      };
      updateDraft((prev) =>
        prev.map((f) =>
          f.id === activeField.id
            ? {
                ...f,
                groups: f.groups.map((g) =>
                  g.id === topicModal.groupId
                    ? { ...g, items: [...g.items, newTopic] }
                    : g
                ),
              }
            : f
        )
      );
    } else if (topicModal.mode === 'edit' && topicModal.topicId) {
      updateDraft((prev) =>
        prev.map((f) =>
          f.id === activeField.id
            ? {
                ...f,
                groups: f.groups.map((g) =>
                  g.id === topicModal.groupId
                    ? {
                        ...g,
                        items: g.items.map((item) =>
                          item.id === topicModal.topicId
                            ? {
                                ...item,
                                label,
                                labelEn: topicLabelEn.trim() || label,
                                category,
                                searchQuery,
                              }
                            : item
                        ),
                      }
                    : g
                ),
              }
            : f
        )
      );
    }
    setTopicModal(null);
  };

  const deleteTopic = (groupId: string, topicId: string) => {
    if (!activeField) return;
    updateDraft((prev) =>
      prev.map((f) =>
        f.id === activeField.id
          ? {
              ...f,
              groups: f.groups.map((g) =>
                g.id === groupId
                  ? { ...g, items: g.items.filter((i) => i.id !== topicId) }
                  : g
              ),
            }
          : f
      )
    );
    setDeleteConfirm(null);
  };

  return (
    <div className="space-y-5">
      {/* Top Save & Status Bar */}
      <div className="bg-white dark:bg-[#172033] border border-slate-200 dark:border-slate-700/80 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-0.5">
          <h2 className="font-display text-base font-bold text-[#0F4C81] dark:text-slate-100 flex items-center gap-2">
            <Layers className="w-4 h-4 text-[#C86428]" />
            <span>{lang === 'vi' ? 'Quản lý Menu, Nhóm & Chủ đề' : 'Menu, Groups & Topics Manager'}</span>
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {totals.fieldCount} {lang === 'vi' ? 'lĩnh vực' : 'fields'} · {totals.groupCount}{' '}
            {lang === 'vi' ? 'nhóm menu con' : 'groups'} · {totals.topicCount}{' '}
            {lang === 'vi' ? 'chủ đề' : 'topics'}
            {dirty && (
              <span className="ml-2 font-semibold text-[#C86428] dark:text-[#E89B6C]">
                · {lang === 'vi' ? 'Có thay đổi chưa lưu' : 'Unsaved changes'}
              </span>
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {resetConfirm ? (
            <div className="inline-flex items-center gap-2 bg-[#FBF3EC] dark:bg-[#2E1E14] border border-[#ECCFB5] dark:border-[#5C3A24] px-3 py-1.5 rounded-lg text-xs">
              <span className="text-[#9A4316] dark:text-[#F0B892]">
                {lang === 'vi' ? 'Khôi phục mặc định?' : 'Restore default menu?'}
              </span>
              <button
                type="button"
                disabled={saving}
                onClick={handleReset}
                className="font-bold text-red-700 dark:text-red-400 hover:underline cursor-pointer"
              >
                {lang === 'vi' ? 'Đồng ý' : 'Confirm'}
              </button>
              <button
                type="button"
                onClick={() => setResetConfirm(false)}
                className="text-slate-500 hover:text-slate-800 cursor-pointer"
              >
                {lang === 'vi' ? 'Hủy' : 'Cancel'}
              </button>
            </div>
          ) : (
            <button
              type="button"
              disabled={saving}
              onClick={() => setResetConfirm(true)}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              {lang === 'vi' ? 'Khôi phục mặc định' : 'Restore default'}
            </button>
          )}

          <button
            type="button"
            disabled={saving || !dirty}
            onClick={handleSave}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-[#0F4C81] hover:bg-[#0B3C66] dark:bg-sky-600 dark:hover:bg-sky-500 disabled:opacity-50 rounded-lg cursor-pointer whitespace-nowrap"
          >
            {saving ? <Check className="w-3.5 h-3.5" /> : <Save className="w-3.5 h-3.5" />}
            {saving
              ? lang === 'vi' ? 'Đang lưu...' : 'Saving...'
              : lang === 'vi' ? 'Lưu menu lên hệ thống' : 'Save Menu Changes'}
          </button>
        </div>
      </div>

      {/* 3-Column Editor: Fields -> Sub-groups -> Topics */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Column 1: Top-level Menu Fields */}
        <div className="lg:col-span-4 bg-white dark:bg-[#172033] border border-slate-200 dark:border-slate-700/80 rounded-xl overflow-hidden">
          <div className="px-4 py-3 bg-slate-50 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-700/80 flex items-center justify-between gap-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#0F4C81] dark:text-slate-100">
              {lang === 'vi' ? '1. Menu lĩnh vực' : '1. Fields'}
            </h3>
            <button
              type="button"
              onClick={openCreateField}
              className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-white bg-[#0F4C81] hover:bg-[#0B3C66] dark:bg-sky-600 dark:hover:bg-sky-500 rounded-md cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              {lang === 'vi' ? 'Thêm menu' : 'Add'}
            </button>
          </div>

          <div className="divide-y divide-slate-200 dark:divide-slate-800 max-h-[540px] overflow-y-auto">
            {draft.length === 0 ? (
              <p className="p-4 text-xs text-slate-500 dark:text-slate-400">
                {lang === 'vi' ? 'Chưa có menu nào. Bấm "Thêm menu" để tạo.' : 'No menu fields yet.'}
              </p>
            ) : (
              draft.map((f, idx) => {
                const isSelected = activeField?.id === f.id;
                const confirmKey = `field:${f.id}`;
                return (
                  <div
                    key={f.id}
                    className={`p-3 transition-colors ${
                      isSelected
                        ? 'bg-[#EFF6FF] dark:bg-slate-800'
                        : 'hover:bg-slate-50 dark:hover:bg-slate-800/50'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedFieldId(f.id);
                          setSelectedGroupId(f.groups[0]?.id || '');
                        }}
                        className="flex-1 text-left min-w-0 cursor-pointer space-y-0.5"
                      >
                        <p className="text-sm font-bold text-[#0F4C81] dark:text-slate-100 truncate">
                          {f.label}
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums truncate">
                          {f.groups.length} {lang === 'vi' ? 'nhóm' : 'groups'} · {countFieldTopics(f)}{' '}
                          {lang === 'vi' ? 'chủ đề' : 'topics'} · {f.primaryCategory}
                        </p>
                      </button>

                      <div className="flex items-center gap-0.5 shrink-0">
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => updateDraft((prev) => moveItem(prev, idx, -1))}
                          className="p-1 text-slate-500 hover:text-[#0F4C81] dark:hover:text-sky-400 disabled:opacity-30 cursor-pointer"
                          title={lang === 'vi' ? 'Di chuyển lên' : 'Move up'}
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === draft.length - 1}
                          onClick={() => updateDraft((prev) => moveItem(prev, idx, 1))}
                          className="p-1 text-slate-500 hover:text-[#0F4C81] dark:hover:text-sky-400 disabled:opacity-30 cursor-pointer"
                          title={lang === 'vi' ? 'Di chuyển xuống' : 'Move down'}
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditField(f)}
                          className="p-1 text-[#0F4C81] dark:text-sky-400 hover:text-[#0B3C66] dark:hover:text-sky-300 cursor-pointer"
                          title={lang === 'vi' ? 'Chỉnh sửa' : 'Edit'}
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setDeleteConfirm(deleteConfirm === confirmKey ? null : confirmKey)
                          }
                          className="p-1 text-red-600/80 hover:text-red-700 cursor-pointer"
                          title={lang === 'vi' ? 'Xóa' : 'Delete'}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    {deleteConfirm === confirmKey && (
                      <div className="mt-2 pt-2 border-t border-slate-200 dark:border-slate-700 flex items-center justify-between gap-2 text-xs">
                        <span className="text-red-700 dark:text-red-400">
                          {lang === 'vi' ? 'Xóa menu này và toàn bộ chủ đề con?' : 'Delete field?'}
                        </span>
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => deleteField(f.id)}
                            className="font-bold text-red-700 dark:text-red-400 cursor-pointer"
                          >
                            {lang === 'vi' ? 'Xóa' : 'Yes'}
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteConfirm(null)}
                            className="text-slate-500 dark:text-slate-400 cursor-pointer"
                          >
                            {lang === 'vi' ? 'Hủy' : 'No'}
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Column 2 & 3: Groups & Topics inside Active Field */}
        <div className="lg:col-span-8 space-y-5 min-w-0">
          {/* Groups List */}
          <div className="bg-white dark:bg-[#172033] border border-slate-200 dark:border-slate-700/80 rounded-xl overflow-hidden">
            <div className="px-4 py-3 bg-slate-50 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-700/80 flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#0F4C81] dark:text-slate-100">
                {lang === 'vi'
                  ? `2. Nhóm menu con trong "${activeField?.label || '—'}"`
                  : `2. Sub-groups in "${activeField?.labelEn || '—'}"`}
              </h3>
              <button
                type="button"
                disabled={!activeField}
                onClick={openCreateGroup}
                className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-white bg-[#1E3A5F] hover:bg-[#152B47] dark:bg-sky-600 dark:hover:bg-sky-500 disabled:opacity-40 rounded-md cursor-pointer"
              >
                <FolderPlus className="w-3.5 h-3.5" />
                {lang === 'vi' ? 'Thêm nhóm' : 'Add Group'}
              </button>
            </div>

            {!activeField || activeField.groups.length === 0 ? (
              <p className="p-4 text-xs text-slate-500 dark:text-slate-400">
                {lang === 'vi'
                  ? 'Menu này chưa có nhóm menu con. Bấm "Thêm nhóm" để bắt đầu.'
                  : 'No sub-groups in this field yet.'}
              </p>
            ) : (
              <div className="divide-y divide-slate-200 dark:divide-slate-800 max-h-56 overflow-y-auto">
                {activeField.groups.map((g, idx) => {
                  const isSelected = activeGroup?.id === g.id;
                  const confirmKey = `group:${g.id}`;
                  return (
                    <div
                      key={g.id}
                      className={`px-4 py-2.5 transition-colors ${
                        isSelected
                          ? 'bg-[#EFF6FF] dark:bg-slate-800'
                          : 'hover:bg-slate-50 dark:hover:bg-slate-800/50'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => setSelectedGroupId(g.id)}
                          className="flex-1 text-left min-w-0 cursor-pointer flex items-center justify-between gap-3"
                        >
                          <span className="text-[13px] font-semibold text-slate-800 dark:text-slate-100 truncate">
                            {g.title}
                          </span>
                          <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400 tabular-nums shrink-0">
                            {g.items.length} {lang === 'vi' ? 'chủ đề' : 'topics'}
                          </span>
                        </button>

                        <div className="flex items-center gap-0.5 shrink-0">
                          <button
                            type="button"
                            disabled={idx === 0}
                            onClick={() =>
                              updateDraft((prev) =>
                                prev.map((f) =>
                                  f.id === activeField.id
                                    ? { ...f, groups: moveItem(f.groups, idx, -1) }
                                    : f
                                )
                              )
                            }
                            className="p-1 text-slate-500 hover:text-[#0F4C81] dark:hover:text-sky-400 disabled:opacity-30 cursor-pointer"
                          >
                            <ArrowUp className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={idx === activeField.groups.length - 1}
                            onClick={() =>
                              updateDraft((prev) =>
                                prev.map((f) =>
                                  f.id === activeField.id
                                    ? { ...f, groups: moveItem(f.groups, idx, 1) }
                                    : f
                                )
                              )
                            }
                            className="p-1 text-slate-500 hover:text-[#0F4C81] dark:hover:text-sky-400 disabled:opacity-30 cursor-pointer"
                          >
                            <ArrowDown className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => openEditGroup(g)}
                            className="p-1 text-[#0F4C81] dark:text-sky-400 hover:text-[#0B3C66] dark:hover:text-sky-300 cursor-pointer"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setDeleteConfirm(deleteConfirm === confirmKey ? null : confirmKey)
                            }
                            className="p-1 text-red-600/80 hover:text-red-700 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      {deleteConfirm === confirmKey && (
                        <div className="mt-2 pt-2 border-t border-slate-200 dark:border-slate-700 flex items-center justify-between gap-2 text-xs">
                          <span className="text-red-700 dark:text-red-400">
                            {lang === 'vi' ? 'Xóa nhóm và toàn bộ chủ đề bên trong?' : 'Delete group?'}
                          </span>
                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              type="button"
                              onClick={() => deleteGroup(g.id)}
                              className="font-bold text-red-700 dark:text-red-400 cursor-pointer"
                            >
                              {lang === 'vi' ? 'Xóa' : 'Yes'}
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeleteConfirm(null)}
                              className="text-slate-500 dark:text-slate-400 cursor-pointer"
                            >
                              {lang === 'vi' ? 'Hủy' : 'No'}
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Topics List */}
          <div className="bg-white dark:bg-[#172033] border border-slate-200 dark:border-slate-700/80 rounded-xl overflow-hidden">
            <div className="px-4 py-3 bg-slate-50 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-700/80 flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#0F4C81] dark:text-slate-100 truncate">
                {lang === 'vi'
                  ? `3. Chủ đề trong "${activeGroup?.title || '—'}"`
                  : `3. Topics in "${activeGroup?.titleEn || '—'}"`}
              </h3>
              <button
                type="button"
                disabled={!activeGroup}
                onClick={() => activeGroup && openCreateTopic(activeGroup.id)}
                className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-white bg-[#C86428] hover:bg-[#AE541E] disabled:opacity-40 rounded-md cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                {lang === 'vi' ? 'Thêm chủ đề' : 'Add Topic'}
              </button>
            </div>

            {activeGroup && activeGroup.items.length > 0 && (
              <div className="p-3 border-b border-slate-200 dark:border-slate-800">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={topicFilter}
                    onChange={(e) => setTopicFilter(e.target.value)}
                    placeholder={
                      lang === 'vi' ? 'Lọc nhanh chủ đề trong nhóm...' : 'Filter topics...'
                    }
                    className="w-full pl-8 pr-8 py-1.5 text-xs bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-md"
                  />
                  {topicFilter && (
                    <button
                      type="button"
                      onClick={() => setTopicFilter('')}
                      className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            )}

            {!activeGroup || filteredTopics.length === 0 ? (
              <p className="p-5 text-xs text-slate-500 dark:text-slate-400">
                {activeGroup
                  ? lang === 'vi'
                    ? 'Không có chủ đề phù hợp.'
                    : 'No matching topics.'
                  : lang === 'vi'
                    ? 'Hãy chọn hoặc tạo một nhóm menu con trước.'
                    : 'Select or create a sub-group first.'}
              </p>
            ) : (
              <div className="divide-y divide-slate-200 dark:divide-slate-800 max-h-96 overflow-y-auto">
                {filteredTopics.map((item) => {
                  const realIndex = activeGroup.items.findIndex((i) => i.id === item.id);
                  const confirmKey = `topic:${activeGroup.id}:${item.id}`;
                  return (
                    <div key={item.id} className="px-4 py-2.5 hover:bg-slate-50 dark:hover:bg-slate-800/50">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0 flex-1 space-y-0.5">
                          <p className="text-[13px] font-medium text-slate-800 dark:text-slate-100 leading-snug">
                            {item.label}
                          </p>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400">
                            {lang === 'vi' ? 'Danh mục:' : 'Category:'} {item.category}
                            {item.searchQuery ? ` · ${lang === 'vi' ? 'Từ khóa:' : 'Query:'} "${item.searchQuery}"` : ''}
                          </p>
                        </div>

                        <div className="flex items-center gap-0.5 shrink-0">
                          {!topicFilter && (
                            <>
                              <button
                                type="button"
                                disabled={realIndex <= 0}
                                onClick={() =>
                                  updateDraft((prev) =>
                                    prev.map((f) =>
                                      f.id === activeField?.id
                                        ? {
                                            ...f,
                                            groups: f.groups.map((g) =>
                                              g.id === activeGroup.id
                                                ? { ...g, items: moveItem(g.items, realIndex, -1) }
                                                : g
                                            ),
                                          }
                                        : f
                                    )
                                  )
                                }
                                className="p-1 text-slate-500 hover:text-[#0F4C81] dark:hover:text-sky-400 disabled:opacity-30 cursor-pointer"
                              >
                                <ArrowUp className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                disabled={realIndex >= activeGroup.items.length - 1}
                                onClick={() =>
                                  updateDraft((prev) =>
                                    prev.map((f) =>
                                      f.id === activeField?.id
                                        ? {
                                            ...f,
                                            groups: f.groups.map((g) =>
                                              g.id === activeGroup.id
                                                ? { ...g, items: moveItem(g.items, realIndex, 1) }
                                                : g
                                            ),
                                          }
                                        : f
                                    )
                                  )
                                }
                                className="p-1 text-slate-500 hover:text-[#0F4C81] dark:hover:text-sky-400 disabled:opacity-30 cursor-pointer"
                              >
                                <ArrowDown className="w-3.5 h-3.5" />
                              </button>
                            </>
                          )}
                          <button
                            type="button"
                            onClick={() => openEditTopic(activeGroup.id, item)}
                            className="p-1 text-[#0F4C81] dark:text-sky-400 hover:text-[#0B3C66] dark:hover:text-sky-300 cursor-pointer"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setDeleteConfirm(deleteConfirm === confirmKey ? null : confirmKey)
                            }
                            className="p-1 text-red-600/80 hover:text-red-700 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      {deleteConfirm === confirmKey && (
                        <div className="mt-2 pt-2 border-t border-slate-200 dark:border-slate-700 flex items-center justify-between gap-2 text-xs">
                          <span className="text-red-700 dark:text-red-400">
                            {lang === 'vi' ? 'Xóa chủ đề này?' : 'Delete this topic?'}
                          </span>
                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              type="button"
                              onClick={() => deleteTopic(activeGroup.id, item.id)}
                              className="font-bold text-red-700 dark:text-red-400 cursor-pointer"
                            >
                              {lang === 'vi' ? 'Xóa' : 'Yes'}
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeleteConfirm(null)}
                              className="text-slate-500 dark:text-slate-400 cursor-pointer"
                            >
                              {lang === 'vi' ? 'Hủy' : 'No'}
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Modal: Create/Edit Field */}
      {fieldModal && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/50 flex items-center justify-center p-4"
          onClick={() => setFieldModal(null)}
        >
          <form
            onSubmit={submitFieldModal}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-white dark:bg-[#172033] border border-slate-200 dark:border-slate-700 rounded-xl p-5 space-y-4 shadow-xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-bold text-[#0F4C81] dark:text-slate-100">
                {fieldModal.mode === 'create'
                  ? lang === 'vi' ? 'Thêm menu lĩnh vực mới' : 'Add Menu Field'
                  : lang === 'vi' ? 'Chỉnh sửa menu lĩnh vực' : 'Edit Menu Field'}
              </h3>
              <button type="button" onClick={() => setFieldModal(null)} className="cursor-pointer text-slate-400 hover:text-slate-700 dark:hover:text-slate-200">
                <X className="w-4 h-4" />
              </button>
            </div>
            <label className="block space-y-1 text-xs font-medium">
              <span>{lang === 'vi' ? 'Tên hiển thị trên menu (VI) *' : 'Display Label (VI) *'}</span>
              <input
                required
                value={fieldLabel}
                onChange={(e) => setFieldLabel(e.target.value)}
                placeholder={lang === 'vi' ? 'VD: Thuế - Kho bạc' : 'e.g. Tax & Treasury'}
                className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg"
              />
            </label>
            <label className="block space-y-1 text-xs font-medium">
              <span>{lang === 'vi' ? 'Tên tiếng Anh (tùy chọn)' : 'English Label'}</span>
              <input
                value={fieldLabelEn}
                onChange={(e) => setFieldLabelEn(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg"
              />
            </label>
            <label className="block space-y-1 text-xs font-medium">
              <span>{lang === 'vi' ? 'Danh mục đề thi liên kết *' : 'Primary Exam Category *'}</span>
              <input
                required
                list="menu-cat-options"
                value={fieldCategory}
                onChange={(e) => setFieldCategory(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg"
              />
              <datalist id="menu-cat-options">
                {allCategories.map((c) => (
                  <option key={c} value={c} />
                ))}
              </datalist>
            </label>
            <label className="block space-y-1 text-xs font-medium">
              <span>{lang === 'vi' ? 'Mô tả ngắn' : 'Short Description'}</span>
              <input
                value={fieldDesc}
                onChange={(e) => setFieldDesc(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg"
              />
            </label>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setFieldModal(null)}
                className="px-4 py-2 text-xs font-medium border border-slate-300 dark:border-slate-700 rounded-lg cursor-pointer"
              >
                {lang === 'vi' ? 'Hủy' : 'Cancel'}
              </button>
              <button
                type="submit"
                className="px-4 py-2 text-xs font-bold text-white bg-[#0F4C81] hover:bg-[#0B3C66] dark:bg-sky-600 dark:hover:bg-sky-500 rounded-lg cursor-pointer"
              >
                {lang === 'vi' ? 'Xác nhận' : 'Save'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal: Create/Edit Group */}
      {groupModal && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/50 flex items-center justify-center p-4"
          onClick={() => setGroupModal(null)}
        >
          <form
            onSubmit={submitGroupModal}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-white dark:bg-[#172033] border border-slate-200 dark:border-slate-700 rounded-xl p-5 space-y-4 shadow-xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-bold text-[#0F4C81] dark:text-slate-100">
                {groupModal.mode === 'create'
                  ? lang === 'vi' ? 'Thêm nhóm menu con' : 'Add Sub-group'
                  : lang === 'vi' ? 'Chỉnh sửa nhóm menu con' : 'Edit Sub-group'}
              </h3>
              <button type="button" onClick={() => setGroupModal(null)} className="cursor-pointer text-slate-400 hover:text-slate-700 dark:hover:text-slate-200">
                <X className="w-4 h-4" />
              </button>
            </div>
            <label className="block space-y-1 text-xs font-medium">
              <span>{lang === 'vi' ? 'Tên nhóm (VI) *' : 'Group Title (VI) *'}</span>
              <input
                required
                value={groupTitle}
                onChange={(e) => setGroupTitle(e.target.value)}
                placeholder={lang === 'vi' ? 'VD: Lâm Đồng — Y tế & Nội vụ' : 'e.g. Lam Dong — Healthcare'}
                className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg"
              />
            </label>
            <label className="block space-y-1 text-xs font-medium">
              <span>{lang === 'vi' ? 'Tên tiếng Anh (tùy chọn)' : 'English Title'}</span>
              <input
                value={groupTitleEn}
                onChange={(e) => setGroupTitleEn(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg"
              />
            </label>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setGroupModal(null)}
                className="px-4 py-2 text-xs font-medium border border-slate-300 dark:border-slate-700 rounded-lg cursor-pointer"
              >
                {lang === 'vi' ? 'Hủy' : 'Cancel'}
              </button>
              <button
                type="submit"
                className="px-4 py-2 text-xs font-bold text-white bg-[#1E3A5F] hover:bg-[#152B47] dark:bg-sky-600 dark:hover:bg-sky-500 rounded-lg cursor-pointer"
              >
                {lang === 'vi' ? 'Xác nhận' : 'Save'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal: Create/Edit Topic */}
      {topicModal && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/50 flex items-center justify-center p-4"
          onClick={() => setTopicModal(null)}
        >
          <form
            onSubmit={submitTopicModal}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-white dark:bg-[#172033] border border-slate-200 dark:border-slate-700 rounded-xl p-5 space-y-4 shadow-xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-bold text-[#0F4C81] dark:text-slate-100">
                {topicModal.mode === 'create'
                  ? lang === 'vi' ? 'Thêm chủ đề / văn bản mới' : 'Add Topic'
                  : lang === 'vi' ? 'Chỉnh sửa chủ đề / văn bản' : 'Edit Topic'}
              </h3>
              <button type="button" onClick={() => setTopicModal(null)} className="cursor-pointer text-slate-400 hover:text-slate-700 dark:hover:text-slate-200">
                <X className="w-4 h-4" />
              </button>
            </div>
            <label className="block space-y-1 text-xs font-medium">
              <span>{lang === 'vi' ? 'Tên chủ đề / văn bản *' : 'Topic Title *'}</span>
              <input
                required
                value={topicLabel}
                onChange={(e) => setTopicLabel(e.target.value)}
                placeholder={lang === 'vi' ? 'VD: Nghị định 170/2025/NĐ-CP...' : 'e.g. Decree 170/2025...'}
                className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg"
              />
            </label>
            <label className="block space-y-1 text-xs font-medium">
              <span>{lang === 'vi' ? 'Danh mục đề thi *' : 'Exam Category *'}</span>
              <input
                required
                list="menu-cat-options-topic"
                value={topicCategory}
                onChange={(e) => setTopicCategory(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg"
              />
              <datalist id="menu-cat-options-topic">
                {allCategories.map((c) => (
                  <option key={c} value={c} />
                ))}
              </datalist>
            </label>
            <label className="block space-y-1 text-xs font-medium">
              <span>{lang === 'vi' ? 'Từ khóa lọc đề tự động (tùy chọn)' : 'Search Keyword (optional)'}</span>
              <input
                value={topicQuery}
                onChange={(e) => setTopicQuery(e.target.value)}
                placeholder={lang === 'vi' ? 'VD: 170/2025' : 'e.g. 170/2025'}
                className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg"
              />
            </label>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setTopicModal(null)}
                className="px-4 py-2 text-xs font-medium border border-slate-300 dark:border-slate-700 rounded-lg cursor-pointer"
              >
                {lang === 'vi' ? 'Hủy' : 'Cancel'}
              </button>
              <button
                type="submit"
                className="px-4 py-2 text-xs font-bold text-white bg-[#C86428] hover:bg-[#AE541E] rounded-lg cursor-pointer"
              >
                {lang === 'vi' ? 'Xác nhận' : 'Save'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
