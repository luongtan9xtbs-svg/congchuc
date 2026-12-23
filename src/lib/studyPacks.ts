import packSonLaImg from '../assets/images/pack_son_la_1797695711248.jpg';
import packYTeLamDongImg from '../assets/images/pack_y_te_lam_dong_1797695710132.jpg';
import packHaNoiImg from '../assets/images/pack_ha_noi_1797695711025.jpg';
import packGiaoDucImg from '../assets/images/pack_giao_duc_1797695710369.jpg';
import packChuyenNganhImg from '../assets/images/pack_chuyen_nganh_1797695757317.jpg';
import packTiengAnhImg from '../assets/images/pack_tieng_anh_1797695710494.jpg';
import type { Exam } from '../types';
import { toDate } from './firebase';
import { PORTAL_FIELDS, type PortalSubItem } from './portalMenu';

export const STUDY_PACK_IMAGES = {
  son_la: packSonLaImg,
  y_te_lam_dong: packYTeLamDongImg,
  ha_noi: packHaNoiImg,
  giao_duc: packGiaoDucImg,
  chuyen_nganh: packChuyenNganhImg,
  tieng_anh: packTiengAnhImg,
} as const;

export type StudyPackImageKey = keyof typeof STUDY_PACK_IMAGES;

export const STUDY_PACK_IMAGE_PRESETS: Array<{
  key: StudyPackImageKey;
  labelVi: string;
  labelEn: string;
  src: string;
}> = [
  { key: 'son_la', labelVi: 'Địa phương / Miền núi', labelEn: 'Regional / Province', src: packSonLaImg },
  { key: 'y_te_lam_dong', labelVi: 'Y tế / Bệnh viện', labelEn: 'Healthcare', src: packYTeLamDongImg },
  { key: 'ha_noi', labelVi: 'Hành chính / Thủ đô', labelEn: 'Administration', src: packHaNoiImg },
  { key: 'giao_duc', labelVi: 'Giáo dục / Trường học', labelEn: 'Education', src: packGiaoDucImg },
  { key: 'chuyen_nganh', labelVi: 'Thanh tra / Tư pháp', labelEn: 'Legal & Oversight', src: packChuyenNganhImg },
  { key: 'tieng_anh', labelVi: 'Ngoại ngữ / Tin học', labelEn: 'Language & IT', src: packTiengAnhImg },
];

export interface StudyPack {
  id: string;
  title: string;
  titleEn: string;
  regionOrGroup: string;
  regionOrGroupEn: string;
  description: string;
  descriptionEn: string;
  imageKey: StudyPackImageKey;
  imageUrl?: string;
  imageAlt: string;
  primaryCategory: string;
  searchQuery: string;
  categories: string[];
  keywords: string[];
  groupIds: string[];
  examIds?: string[];
}

export function isValidStudyPackImageUrl(value?: string): boolean {
  if (!value) return false;
  try {
    const parsed = new URL(value.trim());
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function resolveStudyPackImage(pack: Pick<StudyPack, 'imageKey' | 'imageUrl'>): string {
  if (isValidStudyPackImageUrl(pack.imageUrl)) {
    return pack.imageUrl!.trim();
  }
  return STUDY_PACK_IMAGES[pack.imageKey] || packSonLaImg;
}

export function getStudyPackFallbackImage(pack: Pick<StudyPack, 'imageKey'>): string {
  return STUDY_PACK_IMAGES[pack.imageKey] || packSonLaImg;
}

export function sanitizeStudyPack(raw: Partial<StudyPack>, index = 0): StudyPack {
  const validKeys = Object.keys(STUDY_PACK_IMAGES) as StudyPackImageKey[];
  const safeId = (raw.id || `pack_${index + 1}`)
    .toString()
    .replace(/[^a-zA-Z0-9_-]/g, '_')
    .slice(0, 80) || `pack_${index + 1}`;
  const title = (raw.title || '').toString().trim().slice(0, 160);
  const titleEn = (raw.titleEn || title).toString().trim().slice(0, 160);
  const regionOrGroup = (raw.regionOrGroup || '').toString().trim().slice(0, 120);
  const regionOrGroupEn = (raw.regionOrGroupEn || regionOrGroup).toString().trim().slice(0, 120);
  const description = (raw.description || '').toString().trim().slice(0, 500);
  const descriptionEn = (raw.descriptionEn || description).toString().trim().slice(0, 500);
  const imageKey: StudyPackImageKey =
    raw.imageKey && validKeys.includes(raw.imageKey) ? raw.imageKey : 'ha_noi';
  const rawUrl = (raw.imageUrl || '').toString().trim().slice(0, 600);
  const imageUrl = isValidStudyPackImageUrl(rawUrl) ? rawUrl : '';
  const imageAlt = (raw.imageAlt || title || 'Gói tài liệu ôn thi').toString().trim().slice(0, 200);
  const categories = Array.isArray(raw.categories)
    ? Array.from(new Set(raw.categories.map((c) => c.toString().trim().slice(0, 80)).filter(Boolean))).slice(0, 15)
    : [];
  const primaryCategory = (raw.primaryCategory || categories[0] || '').toString().trim().slice(0, 80);
  const searchQuery = (raw.searchQuery || '').toString().trim().slice(0, 80);
  const keywords = Array.isArray(raw.keywords)
    ? Array.from(new Set(raw.keywords.map((k) => k.toString().trim().slice(0, 60)).filter(Boolean))).slice(0, 30)
    : [];
  const groupIds = Array.isArray(raw.groupIds)
    ? Array.from(new Set(raw.groupIds.map((g) => g.toString().trim().slice(0, 80)).filter(Boolean))).slice(0, 30)
    : [];
  const examIds = Array.isArray(raw.examIds)
    ? Array.from(new Set(raw.examIds.map((id) => id.toString().trim().slice(0, 128)).filter(Boolean))).slice(0, 100)
    : [];

  return {
    id: safeId,
    title,
    titleEn,
    regionOrGroup,
    regionOrGroupEn,
    description,
    descriptionEn,
    imageKey,
    imageUrl,
    imageAlt,
    primaryCategory,
    searchQuery,
    categories,
    keywords,
    groupIds,
    examIds,
  };
}

export const STUDY_PACKS: StudyPack[] = [
  {
    id: 'pack_son_la',
    title: 'Thi Công chức Sơn La',
    titleEn: 'Son La Civil Service Exam Pack',
    regionOrGroup: 'Địa phương · Vòng 1 & Vòng 2',
    regionOrGroupEn: 'Regional · Round 1 & Round 2',
    description:
      'Trọn bộ tài liệu, câu hỏi trắc nghiệm Luật Cán bộ, công chức và chuyên đề đặc thù tỉnh Sơn La.',
    descriptionEn:
      'Focused Round 1 & Round 2 exam prep materials and provincial legal topics for Son La.',
    imageKey: 'son_la',
    imageUrl: '',
    imageAlt: 'Gói tài liệu ôn thi công chức tỉnh Sơn La',
    primaryCategory: 'Địa phương',
    searchQuery: 'Sơn La',
    categories: ['Địa phương'],
    keywords: ['sơn la', 'son la', 'v1sla', 'v2sla', 'tây bắc'],
    groupIds: ['dp-v1sla', 'dp-v2sla'],
    examIds: [],
  },
  {
    id: 'pack_y_te_lam_dong',
    title: 'Thi Công chức Y tế Lâm Đồng',
    titleEn: 'Lam Dong Healthcare Exam Pack',
    regionOrGroup: 'Ngành Y tế · Địa phương',
    regionOrGroupEn: 'Healthcare · Regional',
    description:
      'Tổng hợp văn bản pháp luật y tế, Luật Khám chữa bệnh, Bảo hiểm y tế và kiến thức chung viên chức.',
    descriptionEn:
      'Healthcare laws, medical examination rules, health insurance, and general public employee prep.',
    imageKey: 'y_te_lam_dong',
    imageUrl: '',
    imageAlt: 'Gói tài liệu ôn thi công chức y tế tỉnh Lâm Đồng',
    primaryCategory: 'Y tế',
    searchQuery: 'Y tế',
    categories: ['Y tế'],
    keywords: ['y tế', 'lâm đồng', 'khám chữa bệnh', 'bệnh viện', 'bảo hiểm y tế', 'viên chức y tế'],
    groupIds: ['vc-yte', 'vc-1'],
    examIds: [],
  },
  {
    id: 'pack_ha_noi',
    title: 'Thi Công chức Hà Nội',
    titleEn: 'Hanoi Civil Service Exam Pack',
    regionOrGroup: 'Thủ đô · Hành chính tổng hợp',
    regionOrGroupEn: 'Capital · General Administration',
    description:
      'Hệ thống kiến thức chung, Luật Thủ đô 2026, Luật Tổ chức chính quyền địa phương và văn thư lưu trữ.',
    descriptionEn:
      'Capital Law 2026, general civil service regulations, local government law, and clerical standards.',
    imageKey: 'ha_noi',
    imageUrl: '',
    imageAlt: 'Gói tài liệu ôn thi công chức thành phố Hà Nội',
    primaryCategory: 'Kiến thức chung',
    searchQuery: '',
    categories: ['Kiến thức chung', 'Quản lý nhà nước'],
    keywords: ['hà nội', 'thủ đô', 'hiến pháp', 'công chức', 'chính phủ', 'văn thư', 'kiến thức chung'],
    groupIds: ['hc-1', 'hc-2', 'hc-3'],
    examIds: [],
  },
  {
    id: 'pack_giao_duc',
    title: 'Thi Viên chức Giáo dục',
    titleEn: 'Public Education Exam Pack',
    regionOrGroup: 'Giáo dục · Luật Viên chức',
    regionOrGroupEn: 'Education · Public Employee Law',
    description:
      'Bộ đề Luật Viên chức, Nghị định 115/2020/NĐ-CP, tiêu chuẩn nghề nghiệp và đánh giá xếp loại giáo viên.',
    descriptionEn:
      'Public Employee Law, Decree 115/2020, professional teacher standards, and school governance.',
    imageKey: 'giao_duc',
    imageUrl: '',
    imageAlt: 'Gói tài liệu ôn thi viên chức ngành giáo dục',
    primaryCategory: 'Luật Viên chức',
    searchQuery: '',
    categories: ['Luật Viên chức', 'Giáo dục'],
    keywords: ['viên chức', 'giáo dục', '115/2020', 'giáo viên', 'đại học', 'trường'],
    groupIds: ['vc-1', 'vc-2'],
    examIds: [],
  },
  {
    id: 'pack_chuyen_nganh',
    title: 'Thi Thanh tra - Hải quan - Tòa án',
    titleEn: 'Inspectorate, Customs & Courts Pack',
    regionOrGroup: 'Chuyên ngành tư pháp & kiểm tra',
    regionOrGroupEn: 'Specialized Legal & Oversight',
    description:
      'Chuyên đề Luật Thanh tra 2025, Khiếu nại, Tố cáo, Phòng chống tham nhũng, Hải quan và Tòa án nhân dân.',
    descriptionEn:
      'Inspectorate Law 2025, complaints & denunciations, anti-corruption, customs, and court systems.',
    imageKey: 'chuyen_nganh',
    imageUrl: '',
    imageAlt: 'Gói tài liệu ôn thi ngành Thanh tra, Hải quan và Tòa án',
    primaryCategory: 'Thanh tra - Hải quan - Tòa án',
    searchQuery: '',
    categories: ['Thanh tra - Hải quan - Tòa án'],
    keywords: ['thanh tra', 'hải quan', 'tòa án', 'khiếu nại', 'tố cáo', 'tham nhũng'],
    groupIds: ['cn-ttra', 'cn-hq-ta'],
    examIds: [],
  },
  {
    id: 'pack_tieng_anh',
    title: 'Thi Tiếng Anh B1/B2 & Tin học',
    titleEn: 'Administrative English & IT Pack',
    regionOrGroup: 'Ngoại ngữ · Tin học văn phòng',
    regionOrGroupEn: 'Language · Office IT',
    description:
      'Tổng hợp đề Tiếng Anh công chức bậc A1-B2, ngữ pháp Destination và câu hỏi Tin học chuyển đổi số.',
    descriptionEn:
      'Civil service English levels A1-B2, Destination grammar drills, and office IT digital skills.',
    imageKey: 'tieng_anh',
    imageUrl: '',
    imageAlt: 'Gói tài liệu ôn thi Tiếng Anh công chức và Tin học văn phòng',
    primaryCategory: 'Tiếng Anh hành chính',
    searchQuery: '',
    categories: ['Tiếng Anh hành chính', 'Tin học văn phòng'],
    keywords: ['tiếng anh', 'english', 'b1', 'b2', 'a2', 'tin học', 'excel', 'word'],
    groupIds: ['nn-en', 'nn-it'],
    examIds: [],
  },
];

export function getPackTopics(pack: StudyPack, fields: typeof PORTAL_FIELDS = PORTAL_FIELDS): PortalSubItem[] {
  const seen = new Set<string>();
  const list: PortalSubItem[] = [];
  const groupIds = pack.groupIds || [];
  for (const field of fields) {
    for (const group of field.groups) {
      if (!groupIds.includes(group.id)) continue;
      for (const item of group.items) {
        if (!seen.has(item.id)) {
          seen.add(item.id);
          list.push(item);
        }
      }
    }
  }
  return list;
}

export function getPackExams(pack: StudyPack, exams: Exam[]): Exam[] {
  const explicitIds = new Set(pack.examIds || []);
  const categories = pack.categories || [];
  const keywords = (pack.keywords || []).map((kw) => kw.toLowerCase()).filter(Boolean);
  return exams
    .filter((ex) => {
      if (explicitIds.has(ex.id)) return true;
      if (categories.includes(ex.category)) return true;
      if (keywords.length > 0) {
        const text = `${ex.title} ${ex.titleEn || ''} ${ex.description || ''} ${ex.category}`.toLowerCase();
        return keywords.some((kw) => text.includes(kw));
      }
      return false;
    })
    .sort((a, b) => {
      const bt = toDate(b.createdAt)?.getTime() || toDate(b.updatedAt)?.getTime() || 0;
      const at = toDate(a.createdAt)?.getTime() || toDate(a.updatedAt)?.getTime() || 0;
      if (bt !== at) return bt - at;
      return a.title.localeCompare(b.title, 'vi');
    });
}
