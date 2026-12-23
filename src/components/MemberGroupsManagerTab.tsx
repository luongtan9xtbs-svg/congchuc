import React, { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  BookOpen,
  Check,
  Pencil,
  Plus,
  RotateCcw,
  Save,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import type { Exam, Language, UserProfile } from '../types';
import {
  getMemberGroupBadgeClass,
  makeMemberGroupId,
  MEMBER_GROUP_COLORS,
  type MemberGroup,
} from '../lib/memberGroups';

interface MemberGroupsManagerTabProps {
  lang: Language;
  groups: MemberGroup[];
  users: UserProfile[];
  exams: Exam[];
  onSaveGroups: (groups: MemberGroup[]) => Promise<void>;
  onResetGroups: () => Promise<void>;
  onNotify: (msg: string) => void;
}

export const MemberGroupsManagerTab: React.FC<MemberGroupsManagerTabProps> = ({
  lang,
  groups,
  users,
  exams,
  onSaveGroups,
  onResetGroups,
  onNotify,
}) => {
  const [draft, setDraft] = useState<MemberGroup[]>(() => groups.map((g) => ({ ...g })));
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // Sync draft when prop changes externally and not dirty
  const groupsKey = useMemo(() => JSON.stringify(groups), [groups]);
  React.useEffect(() => {
    if (!dirty) {
      setDraft(groups.map((g) => ({ ...g })));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [groupsKey]);

  // Add new group state
  const [newName, setNewName] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newColor, setNewColor] = useState<string>('sky');

  // Edit group state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editDesc, setEditDesc] = useState('');
  const [editColor, setEditColor] = useState<string>('sky');

  const counts = useMemo(() => {
    const memberMap = new Map<string, number>();
    const examMap = new Map<string, number>();
    for (const u of users) {
      for (const gid of u.groupIds || []) {
        memberMap.set(gid, (memberMap.get(gid) || 0) + 1);
      }
    }
    for (const ex of exams) {
      for (const gid of ex.allowedGroupIds || []) {
        examMap.set(gid, (examMap.get(gid) || 0) + 1);
      }
    }
    return { memberMap, examMap };
  }, [users, exams]);

  const handleAddGroup = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = newName.trim();
    if (!cleanName) return;
    if (draft.length >= 50) {
      onNotify(lang === 'vi' ? 'Tối đa 50 nhóm thành viên.' : 'Maximum 50 member groups.');
      return;
    }
    const created: MemberGroup = {
      id: makeMemberGroupId(cleanName),
      name: cleanName.slice(0, 80),
      description: newDesc.trim().slice(0, 240),
      color: newColor,
    };
    setDraft((prev) => [...prev, created]);
    setNewName('');
    setNewDesc('');
    setNewColor('sky');
    setDirty(true);
  };

  const startEdit = (g: MemberGroup) => {
    setEditingId(g.id);
    setEditName(g.name);
    setEditDesc(g.description);
    setEditColor(g.color || 'sky');
    setConfirmDeleteId(null);
  };

  const applyEdit = () => {
    if (!editingId) return;
    const cleanName = editName.trim();
    if (!cleanName) return;
    setDraft((prev) =>
      prev.map((g) =>
        g.id === editingId
          ? {
              ...g,
              name: cleanName.slice(0, 80),
              description: editDesc.trim().slice(0, 240),
              color: editColor,
            }
          : g
      )
    );
    setEditingId(null);
    setDirty(true);
  };

  const moveGroup = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= draft.length) return;
    setDraft((prev) => {
      const next = [...prev];
      const [item] = next.splice(idx, 1);
      next.splice(target, 0, item);
      return next;
    });
    setDirty(true);
  };

  const deleteGroup = (id: string) => {
    setDraft((prev) => prev.filter((g) => g.id !== id));
    setConfirmDeleteId(null);
    if (editingId === id) setEditingId(null);
    setDirty(true);
  };

  const handleSaveAll = async () => {
    setSaving(true);
    try {
      await onSaveGroups(draft);
      setDirty(false);
      onNotify(
        lang === 'vi'
          ? 'Đã lưu danh sách nhóm thành viên!'
          : 'Member groups saved!'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleReset = async () => {
    setResetting(true);
    try {
      await onResetGroups();
      setDirty(false);
      setConfirmReset(false);
      onNotify(
        lang === 'vi'
          ? 'Đã khôi phục nhóm thành viên mặc định!'
          : 'Restored default member groups!'
      );
    } finally {
      setResetting(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Header & Save Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-4">
        <div className="space-y-0.5">
          <h2 className="font-display text-base font-bold text-[#0F172A] dark:text-white flex items-center gap-2">
            <Users className="w-4 h-4 text-[#0F4C81] dark:text-sky-400" />
            {lang === 'vi' ? 'Quản lý nhóm thành viên' : 'Member Groups'}
            <span className="text-xs font-normal text-slate-500 tabular-nums">({draft.length}/50)</span>
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {lang === 'vi'
              ? 'Tự tạo nhóm theo địa phương/lớp học (VD: Sơn La, Hà Nội). Sau đó gán nhóm cho học viên và cấu hình ngay trong đề thi.'
              : 'Create custom cohorts/regions, assign members in Users tab, and restrict exams by group.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {confirmReset ? (
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-xs">
              <span className="text-amber-800 dark:text-amber-300">
                {lang === 'vi' ? 'Khôi phục mặc định?' : 'Reset defaults?'}
              </span>
              <button
                type="button"
                disabled={resetting}
                onClick={() => void handleReset()}
                className="px-2 py-0.5 rounded bg-amber-600 text-white font-semibold cursor-pointer disabled:opacity-50"
              >
                {lang === 'vi' ? 'Xác nhận' : 'Confirm'}
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="px-1.5 py-0.5 text-slate-500 cursor-pointer"
              >
                {lang === 'vi' ? 'Hủy' : 'Cancel'}
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B1120] hover:bg-slate-50 dark:hover:bg-slate-800 rounded-lg cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              {lang === 'vi' ? 'Mặc định' : 'Defaults'}
            </button>
          )}

          <button
            type="button"
            disabled={saving || !dirty}
            onClick={() => void handleSaveAll()}
            className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer disabled:opacity-50 ${
              dirty
                ? 'bg-[#0F4C81] hover:bg-[#0C3D68] dark:bg-sky-600 dark:hover:bg-sky-500 text-white'
                : 'bg-slate-200 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
            }`}
          >
            <Save className="w-3.5 h-3.5" />
            {saving
              ? lang === 'vi' ? 'Đang lưu...' : 'Saving...'
              : dirty
                ? lang === 'vi' ? 'Lưu thay đổi' : 'Save changes'
                : lang === 'vi' ? 'Đã lưu' : 'Saved'}
          </button>
        </div>
      </div>

      {/* Add New Group Form */}
      <form
        onSubmit={handleAddGroup}
        className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-3"
      >
        <h3 className="text-xs font-semibold text-slate-700 dark:text-slate-200">
          {lang === 'vi' ? 'Thêm nhóm thành viên mới' : 'Add new member group'}
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
          <label className="md:col-span-4 space-y-1 text-xs">
            <span className="text-slate-600 dark:text-slate-400">
              {lang === 'vi' ? 'Tên nhóm *' : 'Group name *'}
            </span>
            <input
              required
              maxLength={80}
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder={lang === 'vi' ? 'VD: Nhóm Sơn La, Lớp A1...' : 'e.g. Son La Cohort...'}
              className="w-full px-3 py-2 text-sm bg-white dark:bg-[#0B1120] border border-slate-300 dark:border-slate-700 rounded-lg"
            />
          </label>
          <label className="md:col-span-4 space-y-1 text-xs">
            <span className="text-slate-600 dark:text-slate-400">
              {lang === 'vi' ? 'Mô tả ngắn' : 'Description'}
            </span>
            <input
              maxLength={240}
              value={newDesc}
              onChange={(e) => setNewDesc(e.target.value)}
              placeholder={lang === 'vi' ? 'Ghi chú phạm vi hoặc đối tượng...' : 'Optional short note...'}
              className="w-full px-3 py-2 text-sm bg-white dark:bg-[#0B1120] border border-slate-300 dark:border-slate-700 rounded-lg"
            />
          </label>
          <label className="md:col-span-2 space-y-1 text-xs">
            <span className="text-slate-600 dark:text-slate-400">
              {lang === 'vi' ? 'Màu nhãn' : 'Badge color'}
            </span>
            <select
              value={newColor}
              onChange={(e) => setNewColor(e.target.value)}
              className="w-full px-2.5 py-2 text-sm bg-white dark:bg-[#0B1120] border border-slate-300 dark:border-slate-700 rounded-lg"
            >
              {MEMBER_GROUP_COLORS.map((c) => (
                <option key={c.id} value={c.id}>{c.label}</option>
              ))}
            </select>
          </label>
          <div className="md:col-span-2">
            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 text-sm font-semibold text-white bg-[#0F4C81] hover:bg-[#0C3D68] dark:bg-sky-600 dark:hover:bg-sky-500 rounded-lg cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              {lang === 'vi' ? 'Thêm nhóm' : 'Add'}
            </button>
          </div>
        </div>
      </form>

      {/* Group List */}
      <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden divide-y divide-slate-200 dark:divide-slate-800">
        {draft.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">
            {lang === 'vi'
              ? 'Chưa có nhóm thành viên nào. Hãy tạo nhóm đầu tiên ở khung phía trên.'
              : 'No member groups yet. Create your first group above.'}
          </div>
        ) : (
          draft.map((g, idx) => {
            const mCount = counts.memberMap.get(g.id) || 0;
            const eCount = counts.examMap.get(g.id) || 0;
            const isEditing = editingId === g.id;
            const badgeClass = getMemberGroupBadgeClass(g.color);

            return (
              <div key={g.id} className="p-4 flex flex-col gap-3">
                {isEditing ? (
                  <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5 items-center">
                    <input
                      maxLength={80}
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                      className="md:col-span-4 px-3 py-1.5 text-sm bg-white dark:bg-[#0B1120] border border-[#0F4C81] dark:border-sky-500 rounded-lg"
                    />
                    <input
                      maxLength={240}
                      value={editDesc}
                      onChange={(e) => setEditDesc(e.target.value)}
                      placeholder={lang === 'vi' ? 'Mô tả ngắn...' : 'Description...'}
                      className="md:col-span-4 px-3 py-1.5 text-sm bg-white dark:bg-[#0B1120] border border-slate-300 dark:border-slate-700 rounded-lg"
                    />
                    <select
                      value={editColor}
                      onChange={(e) => setEditColor(e.target.value)}
                      className="md:col-span-2 px-2.5 py-1.5 text-sm bg-white dark:bg-[#0B1120] border border-slate-300 dark:border-slate-700 rounded-lg"
                    >
                      {MEMBER_GROUP_COLORS.map((c) => (
                        <option key={c.id} value={c.id}>{c.label}</option>
                      ))}
                    </select>
                    <div className="md:col-span-2 flex items-center justify-end gap-1.5">
                      <button
                        type="button"
                        onClick={applyEdit}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg cursor-pointer"
                      >
                        <Check className="w-3.5 h-3.5" />
                        {lang === 'vi' ? 'Xong' : 'Done'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingId(null)}
                        className="p-1.5 text-slate-400 hover:text-slate-600 cursor-pointer"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className={`inline-flex items-center px-2.5 py-0.5 text-xs font-semibold rounded border ${badgeClass}`}>
                          {g.name}
                        </span>
                        <span className="inline-flex items-center gap-1 text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                          <Users className="w-3 h-3" /> {mCount} {lang === 'vi' ? 'thành viên' : 'members'}
                        </span>
                        <span className="inline-flex items-center gap-1 text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                          <BookOpen className="w-3 h-3" /> {eCount} {lang === 'vi' ? 'đề thi' : 'exams'}
                        </span>
                      </div>
                      {g.description && (
                        <p className="text-xs text-slate-500 dark:text-slate-400">{g.description}</p>
                      )}
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => moveGroup(idx, -1)}
                        disabled={idx === 0}
                        title={lang === 'vi' ? 'Đưa lên' : 'Move up'}
                        className="p-1.5 text-slate-400 hover:text-[#0F4C81] disabled:opacity-30 cursor-pointer"
                      >
                        <ArrowUp className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => moveGroup(idx, 1)}
                        disabled={idx === draft.length - 1}
                        title={lang === 'vi' ? 'Đưa xuống' : 'Move down'}
                        className="p-1.5 text-slate-400 hover:text-[#0F4C81] disabled:opacity-30 cursor-pointer"
                      >
                        <ArrowDown className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => startEdit(g)}
                        title={lang === 'vi' ? 'Sửa nhóm' : 'Edit group'}
                        className="p-1.5 text-slate-400 hover:text-[#0F4C81] cursor-pointer"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>

                      {confirmDeleteId === g.id ? (
                        <div className="inline-flex items-center gap-1 pl-1">
                          <button
                            type="button"
                            onClick={() => deleteGroup(g.id)}
                            className="px-2 py-1 text-[11px] font-semibold text-white bg-red-600 hover:bg-red-700 rounded cursor-pointer"
                          >
                            {lang === 'vi' ? 'Xóa' : 'Delete'}
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="px-1.5 py-1 text-[11px] text-slate-500 cursor-pointer"
                          >
                            {lang === 'vi' ? 'Hủy' : 'No'}
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(g.id)}
                          title={lang === 'vi' ? 'Xóa nhóm' : 'Delete group'}
                          className="p-1.5 text-slate-400 hover:text-red-600 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {dirty && (
        <p className="text-xs text-amber-700 dark:text-amber-400">
          {lang === 'vi'
            ? 'Bạn có thay đổi chưa lưu. Nhấn nút "Lưu thay đổi" ở góc trên để áp dụng lên hệ thống.'
            : 'You have unsaved changes. Click "Save changes" above to persist them.'}
        </p>
      )}
    </div>
  );
};
