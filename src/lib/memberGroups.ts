import type { Exam, UserProfile } from '../types';

export interface MemberGroup {
  id: string;
  name: string;
  description: string;
  color: string;
}

export const MEMBER_GROUP_COLORS = [
  { id: 'sky', label: 'Xanh dương', badgeClass: 'bg-sky-50 dark:bg-sky-950/50 text-sky-800 dark:text-sky-300 border-sky-200 dark:border-sky-800' },
  { id: 'emerald', label: 'Xanh lá', badgeClass: 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800' },
  { id: 'amber', label: 'Vàng cam', badgeClass: 'bg-amber-50 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-800' },
  { id: 'violet', label: 'Tím nhạt', badgeClass: 'bg-violet-50 dark:bg-violet-950/50 text-violet-800 dark:text-violet-300 border-violet-200 dark:border-violet-800' },
  { id: 'rose', label: 'Đỏ hồng', badgeClass: 'bg-rose-50 dark:bg-rose-950/50 text-rose-800 dark:text-rose-300 border-rose-200 dark:border-rose-800' },
  { id: 'slate', label: 'Xám trung tính', badgeClass: 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700' },
] as const;

export const DEFAULT_MEMBER_GROUPS: MemberGroup[] = [
  {
    id: 'grp_son_la',
    name: 'Nhóm Sơn La',
    description: 'Thành viên ôn thi khu vực tỉnh Sơn La',
    color: 'sky',
  },
  {
    id: 'grp_ha_noi',
    name: 'Nhóm Hà Nội',
    description: 'Thành viên ôn thi khu vực TP. Hà Nội',
    color: 'emerald',
  },
];

const SAFE_ID_REGEX = /^[a-zA-Z0-9_-]{1,64}$/;

export function makeMemberGroupId(name: string): string {
  const slug = name
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 32);
  const rand = Math.random().toString(36).slice(2, 6);
  return `grp_${slug || 'nhom'}_${rand}`;
}

export function sanitizeGroupIdList(ids: unknown, max = 30): string[] {
  if (!Array.isArray(ids)) return [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of ids) {
    if (typeof raw !== 'string') continue;
    const clean = raw.trim();
    if (!SAFE_ID_REGEX.test(clean) || seen.has(clean)) continue;
    seen.add(clean);
    out.push(clean);
    if (out.length >= max) break;
  }
  return out;
}

export function sanitizeMemberGroup(raw: Partial<MemberGroup>, idx: number): MemberGroup {
  const allowedColors = new Set<string>(MEMBER_GROUP_COLORS.map((c) => c.id));
  const rawId = typeof raw.id === 'string' ? raw.id.trim() : '';
  const id = SAFE_ID_REGEX.test(rawId) ? rawId : `grp_item_${idx + 1}`;
  const name = (typeof raw.name === 'string' ? raw.name : '').trim().slice(0, 80) || `Nhóm ${idx + 1}`;
  const description = (typeof raw.description === 'string' ? raw.description : '').trim().slice(0, 240);
  const color = typeof raw.color === 'string' && allowedColors.has(raw.color) ? raw.color : 'sky';
  return { id, name, description, color };
}

export function getMemberGroupBadgeClass(color?: string): string {
  return (
    MEMBER_GROUP_COLORS.find((c) => c.id === color)?.badgeClass ||
    MEMBER_GROUP_COLORS[0].badgeClass
  );
}

export function getGroupNames(ids: string[] | undefined, groups: MemberGroup[]): string[] {
  if (!ids || ids.length === 0) return [];
  const map = new Map(groups.map((g) => [g.id, g.name]));
  return ids.map((id) => map.get(id)).filter((n): n is string => Boolean(n));
}

/**
 * Returns true if the exam has no group restriction, or if the user is privileged (admin/instructor),
 * or if the user belongs to at least one of the allowed member groups configured on the exam.
 */
export function canMemberAccessExam(
  exam: Pick<Exam, 'allowedGroupIds'>,
  profile: Pick<UserProfile, 'groupIds'> | null | undefined,
  isPrivileged: boolean
): boolean {
  if (isPrivileged) return true;
  const allowed = exam.allowedGroupIds;
  if (!allowed || allowed.length === 0) return true;
  const userGroups = profile?.groupIds;
  if (!userGroups || userGroups.length === 0) return false;
  return allowed.some((gid) => userGroups.includes(gid));
}
