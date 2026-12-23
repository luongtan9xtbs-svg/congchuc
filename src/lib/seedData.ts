import type { Difficulty, PlatformSettings } from '../types';

export const DEFAULT_SETTINGS: Omit<PlatformSettings, 'updatedAt'> = {
  brandName: 'CôngChức Pro',
  contactPhone: '0901 234 567',
  contactZalo: '0901234567',
  contactEmail: 'luongtan9xtbs@gmail.com',
  bankName: 'Vietcombank',
  bankAccountNumber: '0123456789',
  bankAccountOwner: 'CONG CHUC PRO EDU',
  price1Month: 149000,
  price3Months: 349000,
  price1Year: 990000,
  defaultMaxViolations: 3,
  facebookPageName: '',
  facebookPageUrl: '',
  facebookPageDesc: '',
};

export interface SeedExamDef {
  id: string;
  title: string;
  titleEn: string;
  description: string;
  category: string;
  difficulty: Difficulty;
  durationMinutes: number;
  passingScore: number;
  mode: 'practice' | 'exam' | 'both';
  allowHintsInExam: boolean;
  requireFullscreen: boolean;
  maxViolations: number;
  isFreeSample: boolean;
  isPublished: boolean;
  questions: Array<{
    id: string;
    category: string;
    difficulty: Difficulty;
    stem: string;
    options: [string, string, string, string];
    correctIndex: number;
    hint: string;
    explanation: string;
    optionExplanations: [string, string, string, string];
  }>;
}

export const SEED_EXAMS: SeedExamDef[] = [
  {
    id: 'exam_ktc_free_sample',
    title: 'Đề thi thử Kiến thức chung Công chức (Miễn phí)',
    titleEn: 'Free Trial: General Civil Service Law',
    description: 'Đề mẫu bám sát Luật Cán bộ, Công chức, Hiến pháp 2013 và Nghị định 112/2020/NĐ-CP về xử lý kỷ luật.',
    category: 'Kiến thức chung',
    difficulty: 'medium',
    durationMinutes: 10,
    passingScore: 5,
    mode: 'both',
    allowHintsInExam: false,
    requireFullscreen: true,
    maxViolations: 3,
    isFreeSample: true,
    isPublished: true,
    questions: [
      {
        id: 'q_ktc_1',
        category: 'Kiến thức chung',
        difficulty: 'easy',
        stem: 'Theo Luật Cán bộ, Công chức, nguyên tắc nào sau đây được đặt lên hàng đầu trong thi hành công vụ?',
        options: [
          'Tuân thủ Hiến pháp và pháp luật',
          'Ưu tiên giải quyết nhanh bỏ qua thủ tục',
          'Chỉ chịu trách nhiệm trước cấp trực tiếp',
          'Thực hiện công vụ theo kinh nghiệm cá nhân',
        ],
        correctIndex: 0,
        hint: 'Xem lại Khoản 1 Điều 3 Luật Cán bộ, Công chức năm 2008.',
        explanation: 'Khoản 1 Điều 3 Luật Cán bộ, Công chức quy định nguyên tắc đầu tiên trong thi hành công vụ là tuân thủ Hiến pháp và pháp luật.',
        optionExplanations: [
          'Đúng — Đây là nguyên tắc nền tảng quy định tại Khoản 1 Điều 3 Luật Cán bộ, Công chức.',
          'Sai — Giải quyết nhanh nhưng phải đúng trình tự, thủ tục theo quy định pháp luật.',
          'Sai — Công chức chịu trách nhiệm trước pháp luật và cơ quan có thẩm quyền, không chỉ cấp trực tiếp.',
          'Sai — Thi hành công vụ phải căn cứ pháp luật, không thể chỉ dựa vào kinh nghiệm chủ quan.',
        ],
      },
      {
        id: 'q_ktc_2',
        category: 'Kiến thức chung',
        difficulty: 'medium',
        stem: 'Theo Hiến pháp năm 2013, cơ quan nào là cơ quan đại biểu cao nhất của Nhân dân, cơ quan quyền lực nhà nước cao nhất của nước CHXHCN Việt Nam?',
        options: [
          'Chính phủ',
          'Quốc hội',
          'Chủ tịch nước',
          'Tòa án nhân dân tối cao',
        ],
        correctIndex: 1,
        hint: 'Chú ý cụm từ "cơ quan đại biểu cao nhất của Nhân dân" tại Điều 69 Hiến pháp 2013.',
        explanation: 'Điều 69 Hiến pháp 2013 khẳng định: Quốc hội là cơ quan đại biểu cao nhất của Nhân dân, cơ quan quyền lực nhà nước cao nhất của nước Cộng hòa xã hội chủ nghĩa Việt Nam.',
        optionExplanations: [
          'Sai — Chính phủ là cơ quan hành chính nhà nước cao nhất, thực hiện quyền hành pháp.',
          'Đúng — Quốc hội thực hiện quyền lập hiến, lập pháp và là cơ quan quyền lực nhà nước cao nhất.',
          'Sai — Chủ tịch nước là người đứng đầu Nhà nước, thay mặt nước về đối nội và đối ngoại.',
          'Sai — Tòa án nhân dân là cơ quan xét xử, thực hiện quyền tư pháp.',
        ],
      },
      {
        id: 'q_ktc_3',
        category: 'Kiến thức chung',
        difficulty: 'medium',
        stem: 'Theo Luật Cán bộ, Công chức sửa đổi 2019, có bao nhiêu hình thức kỷ luật đối với công chức không giữ chức vụ lãnh đạo, quản lý?',
        options: [
          '03 hình thức',
          '04 hình thức',
          '05 hình thức',
          '06 hình thức',
        ],
        correctIndex: 1,
        hint: 'Loại trừ các hình thức dành riêng cho lãnh đạo như "Giáng chức" và "Cách chức".',
        explanation: 'Theo Nghị định 112/2020/NĐ-CP và Luật sửa đổi 2019, công chức không giữ chức vụ lãnh đạo, quản lý có 4 hình thức kỷ luật: Khiển trách, Cảnh cáo, Hạ bậc lương, Buộc thôi việc.',
        optionExplanations: [
          'Sai — Thiếu hình thức kỷ luật so với quy định (04 hình thức).',
          'Đúng — Gồm: Khiển trách, Cảnh cáo, Hạ bậc lương, Buộc thôi việc.',
          'Sai — 05 hình thức là áp dụng cho công chức giữ chức vụ lãnh đạo, quản lý (có Giáng chức, Cách chức, không có Hạ bậc lương).',
          'Sai — Luật cũ 2008 từng có 6 hình thức chung, nhưng đã được phân nhóm rõ từ Luật sửa đổi 2019.',
        ],
      },
      {
        id: 'q_ktc_4',
        category: 'Quản lý nhà nước',
        difficulty: 'hard',
        stem: 'Nhiệm kỳ của Quốc hội nước CHXHCN Việt Nam theo Hiến pháp năm 2013 là bao nhiêu năm?',
        options: [
          '04 năm',
          '05 năm',
          '06 năm',
          '03 năm',
        ],
        correctIndex: 1,
        hint: 'Nhiệm kỳ của Quốc hội trùng với chu kỳ bầu cử Quốc hội và Hội đồng nhân dân các cấp.',
        explanation: 'Điều 71 Hiến pháp 2013 quy định nhiệm kỳ của mỗi khóa Quốc hội là 5 năm.',
        optionExplanations: [
          'Sai — Không phải 4 năm; chu kỳ hiến định là 5 năm.',
          'Đúng — Khoản 1 Điều 71 Hiến pháp 2013 quy định rõ nhiệm kỳ mỗi khóa Quốc hội là 5 năm.',
          'Sai — Vượt quá thời hạn theo quy định Hiến pháp.',
          'Sai — Ngắn hơn thời hạn theo quy định Hiến pháp.',
        ],
      },
      {
        id: 'q_ktc_5',
        category: 'Quản lý nhà nước',
        difficulty: 'medium',
        stem: 'Theo Luật Tổ chức Chính phủ, người đứng đầu Chính phủ và hệ thống hành chính nhà nước là ai?',
        options: [
          'Chủ tịch Quốc hội',
          'Phó Thủ tướng thường trực',
          'Thủ tướng Chính phủ',
          'Bộ trưởng Bộ Nội vụ',
        ],
        correctIndex: 2,
        hint: 'Phân biệt chức năng giữa cơ quan lập pháp và người đứng đầu cơ quan hành pháp.',
        explanation: 'Thủ tướng Chính phủ là người đứng đầu Chính phủ, chịu trách nhiệm trước Quốc hội về hoạt động của Chính phủ và những nhiệm vụ được giao.',
        optionExplanations: [
          'Sai — Chủ tịch Quốc hội đứng đầu Quốc hội (cơ quan lập pháp).',
          'Sai — Phó Thủ tướng giúp việc cho Thủ tướng và phụ trách lĩnh vực được phân công.',
          'Đúng — Thủ tướng Chính phủ đứng đầu Chính phủ và hệ thống hành chính nhà nước.',
          'Sai — Bộ trưởng Bộ Nội vụ là thành viên Chính phủ phụ trách ngành nội vụ.',
        ],
      },
    ],
  },
  {
    id: 'exam_vc_nd115',
    title: 'Luật Viên chức & Nghị định 115/2020/NĐ-CP',
    titleEn: 'Public Employee Law & Decree 115/2020',
    description: 'Bộ câu hỏi chuyên sâu về tuyển dụng, hợp đồng làm việc, chế độ tập sự và đánh giá xếp loại viên chức.',
    category: 'Luật Viên chức',
    difficulty: 'medium',
    durationMinutes: 15,
    passingScore: 6,
    mode: 'both',
    allowHintsInExam: false,
    requireFullscreen: true,
    maxViolations: 3,
    isFreeSample: false,
    isPublished: true,
    questions: [
      {
        id: 'q_vc_1',
        category: 'Luật Viên chức',
        difficulty: 'easy',
        stem: 'Theo Luật Viên chức 2010 (sửa đổi, bổ sung 2019), hợp đồng làm việc xác định thời hạn có thời hạn từ:',
        options: [
          'Đủ 06 tháng đến 36 tháng',
          'Đủ 12 tháng đến 60 tháng',
          'Đủ 12 tháng đến 36 tháng',
          'Dưới 12 tháng',
        ],
        correctIndex: 1,
        hint: 'Luật sửa đổi năm 2019 đã nâng mức trần thời hạn hợp đồng lên 60 tháng.',
        explanation: 'Khoản 2 Điều 2 Luật sửa đổi Luật CBCC & VC 2019 quy định hợp đồng làm việc xác định thời hạn là hợp đồng từ đủ 12 tháng đến 60 tháng.',
        optionExplanations: [
          'Sai — Đây không phải khung thời hạn của hợp đồng viên chức theo luật mới.',
          'Đúng — Luật sửa đổi năm 2019 nâng trần từ 36 tháng lên 60 tháng.',
          'Sai — Khung 12 đến 36 tháng là quy định cũ của Luật Viên chức năm 2010.',
          'Sai — Hợp đồng dưới 12 tháng không thuộc loại hợp đồng làm việc xác định thời hạn.',
        ],
      },
      {
        id: 'q_vc_2',
        category: 'Luật Viên chức',
        difficulty: 'medium',
        stem: 'Theo Nghị định 115/2020/NĐ-CP, thời gian tập sự đối với viên chức tuyển dụng vào chức danh nghề nghiệp yêu cầu trình độ đại học (trừ bác sĩ) là:',
        options: [
          '06 tháng',
          '09 tháng',
          '12 tháng',
          '03 tháng',
        ],
        correctIndex: 2,
        hint: 'Phân biệt mức tập sự của trung cấp (6 tháng), cao đẳng/bác sĩ (9 tháng) và đại học (12 tháng).',
        explanation: 'Khoản 2 Điều 21 Nghị định 115/2020/NĐ-CP quy định 12 tháng đối với trường hợp tuyển dụng vào chức danh nghề nghiệp có yêu cầu tiêu chuẩn trình độ đào tạo đại học (riêng bác sĩ là 9 tháng).',
        optionExplanations: [
          'Sai — 06 tháng áp dụng cho trình độ trung cấp.',
          'Sai — 09 tháng áp dụng cho trình độ cao đẳng hoặc chức danh bác sĩ.',
          'Đúng — 12 tháng là thời gian tập sự đối với trình độ đại học (trừ bác sĩ).',
          'Sai — Không có mức tập sự 03 tháng trong Nghị định 115/2020/NĐ-CP.',
        ],
      },
      {
        id: 'q_vc_3',
        category: 'Luật Viên chức',
        difficulty: 'hard',
        stem: 'Viên chức không được hưởng bao nhiêu phần trăm lương khi đang trong thời gian tập sự?',
        options: [
          'Được hưởng 85% mức lương bậc 1',
          'Được hưởng 80% mức lương bậc 1',
          'Được hưởng 100% trong trường hợp có trình độ tiến sĩ phù hợp',
          'Được hưởng 75% mức lương bậc 1',
        ],
        correctIndex: 0,
        hint: 'Chú ý tỷ lệ chuẩn người tập sự được nhận theo Điều 23 Nghị định 115/2020/NĐ-CP.',
        explanation: 'Trong thời gian tập sự, người tập sự được hưởng 85% mức lương bậc 1 của chức danh nghề nghiệp tuyển dụng (các trường hợp thạc sĩ/tiến sĩ phù hợp chuyên môn có mức 85% bậc 2 hoặc bậc 3).',
        optionExplanations: [
          'Đúng — Quy định chung là hưởng 85% mức lương bậc 1 của chức danh nghề nghiệp tuyển dụng.',
          'Sai — 80% là tỷ lệ thử việc thường gặp ở Bộ luật Lao động, không phải mức tập sự viên chức.',
          'Sai — Trình độ tiến sĩ hưởng 85% mức lương bậc 3, không phải 100% khi không thuộc diện đặc biệt.',
          'Sai — Tỷ lệ 75% không đúng quy định của Nghị định 115/2020/NĐ-CP.',
        ],
      },
    ],
  },
  {
    id: 'exam_en_admin',
    title: 'Tiếng Anh hành chính (Bậc 2/3 - Khung 6 bậc)',
    titleEn: 'Administrative English (Level B1/B2)',
    description: 'Ôn tập ngữ pháp trọng tâm, từ vựng công sở và đọc hiểu thông báo hành chính.',
    category: 'Tiếng Anh hành chính',
    difficulty: 'medium',
    durationMinutes: 10,
    passingScore: 5,
    mode: 'both',
    allowHintsInExam: true,
    requireFullscreen: false,
    maxViolations: 3,
    isFreeSample: false,
    isPublished: true,
    questions: [
      {
        id: 'q_en_1',
        category: 'Tiếng Anh hành chính',
        difficulty: 'easy',
        stem: 'All civil servants must comply _____ the regulations issued by the Ministry.',
        options: ['to', 'with', 'for', 'at'],
        correctIndex: 1,
        hint: 'Cụm động từ cố định mang nghĩa "tuân thủ quy định".',
        explanation: '"Comply with" là collocation chuẩn mang nghĩa tuân thủ luật lệ, quy định.',
        optionExplanations: [
          'Sai — "to" đi với "adhere to" hoặc "listen to", không đi với "comply".',
          'Đúng — "comply with something" = tuân thủ điều gì đó.',
          'Sai — "for" không kết hợp với "comply".',
          'Sai — "at" không dùng sau động từ "comply".',
        ],
      },
      {
        id: 'q_en_2',
        category: 'Tiếng Anh hành chính',
        difficulty: 'medium',
        stem: 'The annual budget report _____ before the end of this month.',
        options: [
          'must submit',
          'must be submitted',
          'must submitting',
          'must have submit',
        ],
        correctIndex: 1,
        hint: 'Chủ ngữ "The annual budget report" là vật — cần dùng thể bị động với động từ khuyết thiếu.',
        explanation: 'Câu bị động với động từ khuyết thiếu có cấu trúc: modal verb + be + V3/ed ("must be submitted").',
        optionExplanations: [
          'Sai — Thể chủ động không hợp nghĩa vì báo cáo không thể tự nộp.',
          'Đúng — Cấu trúc bị động "must be + V3/ed" chính xác về ngữ pháp và ngữ nghĩa.',
          'Sai — Sai ngữ pháp sau động từ khuyết thiếu "must".',
          'Sai — Sai dạng động từ ("submitted" mới là quá khứ phân từ).',
        ],
      },
    ],
  },
  {
    id: 'exam_it_office',
    title: 'Tin học văn phòng & Chuyển đổi số cơ bản',
    titleEn: 'Office IT & Digital Transformation',
    description: 'Kiến thức về Word, Excel, an toàn thông tin mạng và dịch vụ công trực tuyến.',
    category: 'Tin học văn phòng',
    difficulty: 'easy',
    durationMinutes: 10,
    passingScore: 5,
    mode: 'both',
    allowHintsInExam: false,
    requireFullscreen: false,
    maxViolations: 3,
    isFreeSample: true,
    isPublished: true,
    questions: [
      {
        id: 'q_it_1',
        category: 'Tin học văn phòng',
        difficulty: 'easy',
        stem: 'Trong Microsoft Excel, hàm nào dùng để đếm số ô thỏa mãn MỘT điều kiện cho trước?',
        options: ['COUNT', 'COUNTA', 'COUNTIF', 'SUMIF'],
        correctIndex: 2,
        hint: 'Kết hợp giữa hàm đếm (COUNT) và điều kiện (IF).',
        explanation: 'Hàm COUNTIF(range, criteria) dùng để đếm số ô trong một vùng thỏa mãn đúng một điều kiện.',
        optionExplanations: [
          'Sai — COUNT chỉ đếm các ô chứa dữ liệu số.',
          'Sai — COUNTA đếm các ô không trống.',
          'Đúng — COUNTIF đếm số ô theo một điều kiện cụ thể.',
          'Sai — SUMIF tính tổng giá trị theo điều kiện, không phải đếm số ô.',
        ],
      },
      {
        id: 'q_it_2',
        category: 'Tin học văn phòng',
        difficulty: 'easy',
        stem: 'Phím tắt nào trong Windows giúp khóa nhanh màn hình máy tính khi rời khỏi bàn làm việc để bảo mật thông tin?',
        options: ['Windows + L', 'Windows + D', 'Windows + E', 'Alt + F4'],
        correctIndex: 0,
        hint: 'Chữ cái viết tắt của từ "Lock" trong tiếng Anh.',
        explanation: 'Tổ hợp phím Windows + L khóa ngay phiên làm việc hiện tại để bảo vệ dữ liệu công vụ.',
        optionExplanations: [
          'Đúng — Windows + L (Lock) khóa màn hình máy tính ngay lập tức.',
          'Sai — Windows + D thu nhỏ toàn bộ cửa sổ để hiện màn hình Desktop.',
          'Sai — Windows + E mở File Explorer.',
          'Sai — Alt + F4 dùng để đóng ứng dụng đang mở.',
        ],
      },
    ],
  },
];
