import type { PlatformSettings } from '../types';

export interface PricingPlan {
  id: string;
  name: string;
  nameEn: string;
  badge: string;
  badgeEn: string;
  price: number;
  durationLabel: string;
  durationLabelEn: string;
  description: string;
  descriptionEn: string;
  benefits: string[];
  benefitsEn?: string[];
  featured: boolean;
}

export const DEFAULT_CANDIDATE_BENEFITS_VI: string[] = [
  'Mở khóa toàn bộ đề thi trả phí & bộ đề chuyên ngành mới nhất',
  'Xem giải thích chi tiết từng đáp án A/B/C/D theo văn bản pháp luật',
  'Phòng thi mô phỏng bấm giờ, tự nộp bài và lưu lịch sử điểm',
  'Xuất báo cáo kết quả Excel/PDF, ôn luyện trên cả máy tính và điện thoại',
];

export const DEFAULT_CANDIDATE_BENEFITS_EN: string[] = [
  'Unlock all paid exams and latest specialized question banks',
  'Detailed explanations for every A/B/C/D option with legal references',
  'Timed exam simulator with auto-submit and full attempt history',
  'Export Excel/PDF score reports across desktop and mobile',
];

export function buildDefaultPricingPlans(
  settings: Pick<PlatformSettings, 'price1Month' | 'price3Months' | 'price1Year'>
): PricingPlan[] {
  return [
    {
      id: 'plan_1_month',
      name: 'Gói 1 tháng',
      nameEn: '1-Month Plan',
      badge: 'Ngắn hạn',
      badgeEn: 'Short Term',
      price: Number(settings.price1Month) || 149000,
      durationLabel: '30 ngày',
      durationLabelEn: '30 days',
      description: 'Phù hợp giai đoạn nước rút trước kỳ thi.',
      descriptionEn: 'Ideal for final sprint review before exam day.',
      benefits: [
        'Mở khóa đề thi trả phí trong 30 ngày',
        'Giải thích chi tiết đáp án A/B/C/D',
        'Luyện đề bấm giờ & lưu lịch sử thi',
      ],
      benefitsEn: [
        'Unlock all paid exams for 30 days',
        'Detailed A/B/C/D explanations',
        'Timed practice & attempt history',
      ],
      featured: false,
    },
    {
      id: 'plan_3_months',
      name: 'Gói 3 tháng',
      nameEn: '3-Month Plan',
      badge: 'Phổ biến',
      badgeEn: 'Popular',
      price: Number(settings.price3Months) || 349000,
      durationLabel: '90 ngày',
      durationLabelEn: '90 days',
      description: 'Đủ thời gian ôn chắc kiến thức chung & chuyên ngành.',
      descriptionEn: 'Enough time for general law and specialized drills.',
      benefits: [
        'Mở khóa toàn bộ đề thi trong 90 ngày',
        'Cập nhật đề mới theo địa phương & ngành',
        'Xuất báo cáo điểm Excel/PDF không giới hạn',
      ],
      benefitsEn: [
        'Unlock all exams for 90 days',
        'New province & sector exams included',
        'Unlimited Excel/PDF score exports',
      ],
      featured: true,
    },
    {
      id: 'plan_1_year',
      name: 'Gói 1 năm',
      nameEn: '1-Year Plan',
      badge: 'Tiết kiệm nhất',
      badgeEn: 'Best Value',
      price: Number(settings.price1Year) || 990000,
      durationLabel: '365 ngày',
      durationLabelEn: '365 days',
      description: 'Ôn tập dài hạn, phù hợp cả nâng ngạch & chuyển ngạch.',
      descriptionEn: 'Long-term mastery for recruitment and promotion exams.',
      benefits: [
        'Toàn quyền truy cập ngân hàng đề cả năm',
        'Cập nhật văn bản luật & chuyên đề mới nhất',
        'Ưu tiên hỗ trợ giải đáp qua Zalo/Hotline',
      ],
      benefitsEn: [
        'Full access to all exam banks all year',
        'Latest legal updates & study packs',
        'Priority support via Zalo/Hotline',
      ],
      featured: false,
    },
  ];
}

export function sanitizePricingPlan(raw: Partial<PricingPlan>, index = 0): PricingPlan {
  const safeId =
    (raw.id || `plan_${index + 1}`)
      .toString()
      .replace(/[^a-zA-Z0-9_-]/g, '_')
      .slice(0, 80) || `plan_${index + 1}`;
  const name = (raw.name || `Gói ${index + 1}`).toString().trim().slice(0, 80);
  const nameEn = (raw.nameEn || name).toString().trim().slice(0, 80);
  const badge = (raw.badge || '').toString().trim().slice(0, 40);
  const badgeEn = (raw.badgeEn || badge).toString().trim().slice(0, 40);
  const rawPrice = Number(raw.price);
  const price = Number.isFinite(rawPrice) && rawPrice >= 0 ? Math.round(rawPrice) : 0;
  const durationLabel = (raw.durationLabel || '30 ngày').toString().trim().slice(0, 40);
  const durationLabelEn = (raw.durationLabelEn || durationLabel).toString().trim().slice(0, 40);
  const description = (raw.description || '').toString().trim().slice(0, 220);
  const descriptionEn = (raw.descriptionEn || description).toString().trim().slice(0, 220);
  const benefits = Array.isArray(raw.benefits)
    ? raw.benefits
        .map((item) => (typeof item === 'string' ? item.trim().slice(0, 140) : ''))
        .filter(Boolean)
        .slice(0, 8)
    : [];
  const benefitsEn = Array.isArray(raw.benefitsEn)
    ? raw.benefitsEn
        .map((item) => (typeof item === 'string' ? item.trim().slice(0, 140) : ''))
        .filter(Boolean)
        .slice(0, 8)
    : [];
  const featured = Boolean(raw.featured);

  return {
    id: safeId,
    name,
    nameEn,
    badge,
    badgeEn,
    price,
    durationLabel,
    durationLabelEn,
    description,
    descriptionEn,
    benefits,
    benefitsEn: benefitsEn.length > 0 ? benefitsEn : undefined,
    featured,
  };
}

export function sanitizeBenefits(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .map((item) => (typeof item === 'string' ? item.trim().slice(0, 180) : ''))
    .filter(Boolean)
    .slice(0, 12);
}
