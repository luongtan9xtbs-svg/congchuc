import type { Exam } from '../types';

export interface PortalSubItem {
  id: string;
  label: string;
  labelEn: string;
  searchQuery: string;
  category: string;
}

export interface PortalSubGroup {
  id: string;
  title: string;
  titleEn: string;
  items: PortalSubItem[];
}

export interface PortalField {
  id: string;
  label: string;
  labelEn: string;
  shortDesc: string;
  shortDescEn: string;
  primaryCategory: string;
  groups: PortalSubGroup[];
}

function makeItem(
  id: string,
  label: string,
  category: string,
  searchQuery: string,
  labelEn?: string
): PortalSubItem {
  return {
    id,
    label,
    labelEn: labelEn || label,
    category,
    searchQuery,
  };
}

export const PORTAL_FIELDS: PortalField[] = [
  {
    id: 'hanh-chinh',
    label: 'Hành chính',
    labelEn: 'Civil Service',
    shortDesc: 'Kiến thức chung, tổ chức bộ máy, công chức, văn thư, kinh tế và tài chính công',
    shortDescEn: 'General law, state apparatus, civil service, clerical work, and public finance',
    primaryCategory: 'Kiến thức chung',
    groups: [
      {
        id: 'hc-1',
        title: 'Hành chính 1 — Bộ máy & Công chức',
        titleEn: 'Admin 1 — State & Civil Servants',
        items: [
          makeItem('hc1_1', 'Trắc nghiệm kiến thức xã hội, văn hóa, lịch sử', 'Kiến thức chung', 'văn hóa'),
          makeItem('hc1_2', 'Tài liệu bồi dưỡng công chức ngạch chuyên viên và tương đương (QĐ 3309)', 'Kiến thức chung', '3309'),
          makeItem('hc1_3', 'Hiến pháp 2013, sửa đổi năm 2025', 'Kiến thức chung', 'Hiến pháp'),
          makeItem('hc1_4', 'Luật Tổ chức Chính phủ 2025', 'Quản lý nhà nước', 'Chính phủ'),
          makeItem('hc1_5', 'Luật Cán bộ, công chức năm 2025', 'Kiến thức chung', 'Cán bộ'),
          makeItem('hc1_6', 'Luật Tổ chức Chính quyền địa phương số 72/2025', 'Quản lý nhà nước', '72/2025'),
          makeItem('hc1_7', 'Nghị định 170/2025 và 300/2026/NĐ-CP tuyển dụng, sử dụng và quản lý công chức', 'Kiến thức chung', '170/2025'),
          makeItem('hc1_8', 'Nghị định 171/2025/NĐ-CP về đào tạo, bồi dưỡng công chức', 'Kiến thức chung', '171/2025'),
          makeItem('hc1_9', 'Nghị định 172/2025 về xử lý kỷ luật cán bộ, công chức', 'Kiến thức chung', '172/2025'),
          makeItem('hc1_10', 'Nghị định 335/2025/NĐ-CP đánh giá, xếp loại công chức', 'Kiến thức chung', '335/2025'),
          makeItem('hc1_11', 'Luật Ban hành văn bản quy phạm pháp luật 2025', 'Quản lý nhà nước', 'văn bản quy phạm'),
          makeItem('hc1_12', 'Luật Phòng chống tham nhũng 2018, sửa đổi 2026', 'Kiến thức chung', 'tham nhũng'),
          makeItem('hc1_13', 'Nghị định 30/2020/NĐ-CP về công tác văn thư', 'Quản lý nhà nước', 'văn thư'),
          makeItem('hc1_14', 'Nghị định 150/2025 và Nghị định 350/2025 cơ quan chuyên môn thuộc UBND tỉnh, xã', 'Quản lý nhà nước', '150/2025'),
          makeItem('hc1_15', 'Nghị định 361/2025/NĐ-CP quy định vị trí việc làm công chức', 'Kiến thức chung', '361/2025'),
          makeItem('hc1_16', 'Nghị định 303/2025/NĐ-CP cơ cấu tổ chức của bộ, cơ quan ngang bộ', 'Quản lý nhà nước', '303/2025'),
          makeItem('hc1_17', 'Nghị quyết 76/NQ-CP cải cách hành chính 2021-2030', 'Quản lý nhà nước', '76/NQ-CP'),
        ],
      },
      {
        id: 'hc-2',
        title: 'Hành chính 2 — Dân chủ, Bảo mật & Cải cách',
        titleEn: 'Admin 2 — Democracy, Secrets & Reform',
        items: [
          makeItem('hc2_1', 'Luật Lưu trữ 2024', 'Quản lý nhà nước', 'Lưu trữ'),
          makeItem('hc2_2', 'Bộ luật Lao động 2026', 'Quản lý nhà nước', 'Lao động'),
          makeItem('hc2_3', 'Luật Thực hiện dân chủ ở cơ sở 2022, sửa đổi 2025', 'Quản lý nhà nước', 'dân chủ'),
          makeItem('hc2_4', 'Luật Tổ chức Quốc hội hợp nhất 2020', 'Quản lý nhà nước', 'Quốc hội'),
          makeItem('hc2_5', 'Luật Bảo vệ bí mật nhà nước 2025', 'Quản lý nhà nước', 'bí mật nhà nước'),
          makeItem('hc2_6', 'Nghị định 63/2026 thi hành Luật Bảo vệ bí mật Nhà nước', 'Quản lý nhà nước', '63/2026'),
          makeItem('hc2_7', 'Luật Tiết kiệm, chống lãng phí 2025, số 110/2025/QH15', 'Quản lý nhà nước', 'lãng phí'),
          makeItem('hc2_8', 'Luật Bảo hiểm xã hội sửa đổi 2026', 'Quản lý nhà nước', 'Bảo hiểm xã hội'),
          makeItem('hc2_9', 'Nghị định 135/2020/NĐ-CP tuổi nghỉ hưu', 'Quản lý nhà nước', 'nghỉ hưu'),
          makeItem('hc2_10', 'Nghị định số 73/2023 khuyến khích, bảo vệ cán bộ năng động, sáng tạo', 'Kiến thức chung', '73/2023'),
          makeItem('hc2_11', 'Nghị định 59/2019 và Nghị định số 134/2021 thi hành Luật PCTM', 'Kiến thức chung', 'PCTM'),
          makeItem('hc2_12', 'Nghị quyết số 57-NQ/TW về đột phá phát triển khoa học', 'Kiến thức chung', '57-NQ/TW'),
          makeItem('hc2_13', 'Nghị quyết 66-NQ/TW năm 2025 đổi mới công tác xây dựng và thi hành pháp luật', 'Quản lý nhà nước', '66-NQ/TW'),
          makeItem('hc2_14', 'Quyết định số 1847/QĐ-TTg Đề án Văn hóa công vụ', 'Kiến thức chung', '1847/QĐ-TTg'),
          makeItem('hc2_15', 'Quyết định số 749/QĐ-TTg Chuyển đổi số quốc gia đến năm 2030', 'Quản lý nhà nước', '749/QĐ-TTg'),
          makeItem('hc2_16', 'Thông tư 06/2022/TT-BNV và 02/2021/BNV công chức hành chính văn thư', 'Quản lý nhà nước', '06/2022'),
          makeItem('hc2_17', 'Nghị định 99/2016/NĐ-CP về con dấu', 'Quản lý nhà nước', 'con dấu'),
          makeItem('hc2_18', 'Quyết định 1356/QĐ-TTg 2025 về thủ tục hành chính', 'Quản lý nhà nước', '1356/QĐ-TTg'),
        ],
      },
      {
        id: 'hc-3',
        title: 'Hành chính 3 — Kinh tế, Tài chính & Đấu thầu',
        titleEn: 'Admin 3 — Economy, Finance & Bidding',
        items: [
          makeItem('hc3_1', 'Luật Ngân sách nhà nước 2025', 'Tài chính - Kế toán', 'Ngân sách'),
          makeItem('hc3_2', 'Luật Quy hoạch số 112/2025/QH15', 'Quản lý nhà nước', 'Quy hoạch'),
          makeItem('hc3_3', 'Nghị định số 70/2026 chi tiết Luật Quy hoạch', 'Quản lý nhà nước', '70/2026'),
          makeItem('hc3_4', 'Luật Việc làm số 74/2025/QH15', 'Quản lý nhà nước', 'Việc làm'),
          makeItem('hc3_5', 'Luật Thủy sản 2014, sửa đổi 2026', 'Quản lý nhà nước', 'Thủy sản'),
          makeItem('hc3_6', 'Luật Lâm nghiệp', 'Quản lý nhà nước', 'Lâm nghiệp'),
          makeItem('hc3_7', 'Luật Đấu thầu 2023, sửa đổi 2026', 'Tài chính - Kế toán', 'Đấu thầu'),
          makeItem('hc3_8', 'Luật Thủ đô 2026', 'Quản lý nhà nước', 'Thủ đô'),
          makeItem('hc3_9', 'Nghị định 338/2025 quy định chi tiết Luật Việc làm 2025', 'Quản lý nhà nước', '338/2025'),
          makeItem('hc3_10', 'Nghị định 168/2025/NĐ-CP đăng ký doanh nghiệp', 'Tài chính - Kế toán', '168/2025'),
          makeItem('hc3_11', 'Chiến lược phát triển KTXH 2021-2030', 'Kiến thức chung', 'KTXH'),
          makeItem('hc3_12', 'Luật Ngân hàng Nhà nước Việt Nam 2010 số 46/2010/QH12', 'Tài chính - Kế toán', 'Ngân hàng Nhà nước'),
          makeItem('hc3_13', 'Nghị định 156/2018/NĐ-CP sửa đổi thi hành Luật Lâm nghiệp', 'Quản lý nhà nước', '156/2018'),
          makeItem('hc3_14', 'Luật Các tổ chức tín dụng 2024', 'Tài chính - Kế toán', 'tín dụng'),
          makeItem('hc3_15', 'Thông tư ban hành văn bản quy phạm pháp luật NHNN', 'Tài chính - Kế toán', 'NHNN'),
          makeItem('hc3_16', 'Luật Khoa học, công nghệ và đổi mới sáng tạo 2025', 'Quản lý nhà nước', 'đổi mới sáng tạo'),
          makeItem('hc3_17', 'Luật Chứng khoán năm 2019', 'Tài chính - Kế toán', 'Chứng khoán'),
          makeItem('hc3_18', 'Quyết định số 1726/QĐ-TTg ngày 29/12/2023', 'Tài chính - Kế toán', '1726/QĐ-TTg'),
          makeItem('hc3_19', 'Quyết định 368/QĐ-TTg Chiến lược tài chính đến năm 2030', 'Tài chính - Kế toán', '368/QĐ-TTg'),
          makeItem('hc3_20', 'Luật Thống kê 2015', 'Tài chính - Kế toán', 'Thống kê'),
        ],
      },
    ],
  },
  {
    id: 'dang-doan',
    label: 'Đảng - Hội',
    labelEn: 'Party & Unions',
    shortDesc: 'Điều lệ Đảng, Quy định/Kết luận/Nghị quyết TW, MTTQ và các đoàn thể',
    shortDescEn: 'Party charter, Central Committee regulations, Fatherland Front, and unions',
    primaryCategory: 'Đảng - Đoàn thể',
    groups: [
      {
        id: 'dang-1',
        title: 'Đảng 1 — Cương lĩnh, Điều lệ & Nghị quyết',
        titleEn: 'Party 1 — Charter & Resolutions',
        items: [
          makeItem('d1_1', 'Cương lĩnh xây dựng đất nước 2011', 'Đảng - Đoàn thể', 'Cương lĩnh'),
          makeItem('d1_2', 'Điều lệ Đảng Cộng sản Việt Nam', 'Đảng - Đoàn thể', 'Điều lệ Đảng'),
          makeItem('d1_3', 'Quy định 208-QĐ/TW 2026 thi hành Điều lệ Đảng', 'Đảng - Đoàn thể', '208-QĐ/TW'),
          makeItem('d1_4', 'Quy định số 299-QĐ/TW ngày 09/6/2025', 'Đảng - Đoàn thể', '299-QĐ/TW'),
          makeItem('d1_5', 'Chỉ thị 07-CT/TW 2026 học tập phong cách Hồ Chí Minh', 'Đảng - Đoàn thể', '07-CT/TW'),
          makeItem('d1_6', 'Nghị quyết Đại hội XIV của Đảng 2026', 'Đảng - Đoàn thể', 'Đại hội XIV'),
          makeItem('d1_7', 'Kết luận 01-KL/TW ngày 18/5/2021', 'Đảng - Đoàn thể', '01-KL/TW'),
          makeItem('d1_8', 'Kết luận số 210-KL/TW, ngày 12/11/2025', 'Đảng - Đoàn thể', '210-KL/TW'),
          makeItem('d1_9', 'Kết luận số 58-KL/TW, ngày 26/6/2026', 'Đảng - Đoàn thể', '58-KL/TW'),
          makeItem('d1_10', 'Nghị quyết số 68-NQ/TW 2025 phát triển kinh tế tư nhân', 'Đảng - Đoàn thể', '68-NQ/TW'),
          makeItem('d1_11', 'Nghị quyết 18-NQ/TW 2017 đổi mới, sắp xếp tổ chức bộ máy', 'Đảng - Đoàn thể', '18-NQ/TW'),
          makeItem('d1_12', 'Nghị quyết 71-NQ/TW 2025 đột phá phát triển giáo dục', 'Đảng - Đoàn thể', '71-NQ/TW'),
          makeItem('d1_13', 'Nghị quyết số 19-NQ/TW 2017 nâng cao hiệu quả đơn vị sự nghiệp', 'Đảng - Đoàn thể', '19-NQ/TW'),
          makeItem('d1_14', 'Nghị quyết 11-NQ/TW 2017 hoàn thiện thể chế kinh tế', 'Đảng - Đoàn thể', '11-NQ/TW'),
          makeItem('d1_15', 'Nghị quyết 26-NQ/TW 2018 xây dựng đội ngũ cán bộ', 'Đảng - Đoàn thể', '26-NQ/TW'),
          makeItem('d1_16', 'Nghị quyết số 25-NQ/TW ngày 03/6/2013 về công tác dân vận', 'Đảng - Đoàn thể', 'dân vận'),
          makeItem('d1_17', 'Quy định 131-QĐ/TW ngày 27/10/2023 về kiểm soát quyền lực', 'Đảng - Đoàn thể', '131-QĐ/TW'),
          makeItem('d1_18', 'Nghị quyết 23-NQ/TW ngày 12/3/2003 phát huy sức mạnh đại đoàn kết', 'Đảng - Đoàn thể', '23-NQ/TW'),
          makeItem('d1_19', 'Nghị quyết 43-NQ/TW 2023 phát huy truyền thống đại đoàn kết', 'Đảng - Đoàn thể', '43-NQ/TW'),
        ],
      },
      {
        id: 'dang-2',
        title: 'Đảng 2 — Kỷ luật, Kiểm tra & Nêu gương',
        titleEn: 'Party 2 — Discipline & Inspection',
        items: [
          makeItem('d2_1', 'Hướng dẫn số 02-HD/TW ngày 07/8/2026 thi hành Điều lệ Đảng', 'Đảng - Đoàn thể', '02-HD/TW'),
          makeItem('d2_2', 'Quy định 69-QĐ/TW 2022 về kỷ luật tổ chức đảng, đảng viên', 'Đảng - Đoàn thể', '69-QĐ/TW'),
          makeItem('d2_3', 'Quy định 114-QĐ/TW 2023 kiểm soát quyền lực', 'Đảng - Đoàn thể', '114-QĐ/TW'),
          makeItem('d2_4', 'Quy định số 08-QĐi/TW 2018 về trách nhiệm nêu gương', 'Đảng - Đoàn thể', 'nêu gương'),
          makeItem('d2_5', 'Quy định số 144-QĐ/TW ngày 09/5/2024', 'Đảng - Đoàn thể', '144-QĐ/TW'),
          makeItem('d2_6', 'Nghị quyết số 52-NQ/TW tham gia Cách mạng công nghiệp lần thứ tư', 'Đảng - Đoàn thể', '52-NQ/TW'),
          makeItem('d2_7', 'Nghị quyết số 05-NQ/TU, ngày 12/02/2026 Lai Châu', 'Đảng - Đoàn thể', '05-NQ/TU'),
          makeItem('d2_8', 'Kết luận số 21-KL/TW ngày 25/10/2021', 'Đảng - Đoàn thể', '21-KL/TW'),
          makeItem('d2_9', 'Kết luận số 28-KL/TW ngày 21/2/2022', 'Đảng - Đoàn thể', '28-KL/TW'),
          makeItem('d2_10', 'Nghị quyết số 27-NQ/TW ngày 09/11/2022', 'Đảng - Đoàn thể', '27-NQ/TW'),
          makeItem('d2_11', 'Nghị quyết số 28-NQ/TW ngày 17/11/2022', 'Đảng - Đoàn thể', '28-NQ/TW'),
          makeItem('d2_12', 'Nghị quyết 29-NQ/TW 2022 công nghiệp hóa hiện đại hóa', 'Đảng - Đoàn thể', '29-NQ/TW'),
          makeItem('d2_13', 'Nghị quyết số 04/NQ-CP ngày 10/01/2022', 'Đảng - Đoàn thể', '04/NQ-CP'),
          makeItem('d2_14', 'Nghị quyết số 21-NQ/TW ngày 16/6/2022', 'Đảng - Đoàn thể', '21-NQ/TW'),
          makeItem('d2_15', 'Quyết định số 163/QĐ-TTg Đề án đào tạo, bồi dưỡng CB,CC,VC', 'Đảng - Đoàn thể', '163/QĐ-TTg'),
          makeItem('d2_16', 'Quy định 179-QĐ/TW năm 2019 về chế độ kiểm tra, giám sát Đảng', 'Đảng - Đoàn thể', '179-QĐ/TW'),
          makeItem('d2_17', 'Quyết định số 559/QĐ-TTg chế độ báo cáo trong cơ quan hành chính', 'Đảng - Đoàn thể', '559/QĐ-TTg'),
        ],
      },
      {
        id: 'dang-3',
        title: 'Đảng 3 — Thể thức văn bản & MTTQ',
        titleEn: 'Party 3 — Documents & Front',
        items: [
          makeItem('d3_1', 'Quy định số 329-QĐ/TW ngày 13/6/2025', 'Đảng - Đoàn thể', '329-QĐ/TW'),
          makeItem('d3_2', 'Quy định số 399-QĐ/TW, ngày 09/01/2026 thể thức văn bản của Đảng', 'Đảng - Đoàn thể', '399-QĐ/TW'),
          makeItem('d3_3', 'Hướng dẫn 05-HD/VPTW, ngày 27/5/2026 về thể thức văn bản', 'Đảng - Đoàn thể', '05-HD/VPTW'),
          makeItem('d3_4', 'Quyết định số 217-QĐ/TW giám sát và phản biện xã hội của MTTQ', 'Đảng - Đoàn thể', '217-QĐ/TW'),
          makeItem('d3_5', 'Quyết định 218-QĐ/TW ngày 12/12/2013 về Mặt trận Tổ quốc Việt Nam', 'Đảng - Đoàn thể', '218-QĐ/TW'),
          makeItem('d3_6', 'Chỉ thị số 18-CT/TW ngày 26/10/2022 Mặt trận Tổ quốc Việt Nam', 'Đảng - Đoàn thể', '18-CT/TW'),
          makeItem('d3_7', 'Kết luận số 48-KL/TW, ngày 30/1/2023', 'Đảng - Đoàn thể', '48-KL/TW'),
          makeItem('d3_8', 'Kết luận số 50-KL/TW ngày 28/2/2023', 'Đảng - Đoàn thể', '50-KL/TW'),
          makeItem('d3_9', 'Quy định số 19-QĐ/TW ngày 08/4/2026', 'Đảng - Đoàn thể', '19-QĐ/TW'),
          makeItem('d3_10', 'Kết luận số 231-KL/TW ngày 08/01/2026', 'Đảng - Đoàn thể', '231-KL/TW'),
          makeItem('d3_11', 'Quyết định số 23-QĐ/TW ngày 30/7/2021', 'Đảng - Đoàn thể', '23-QĐ/TW'),
          makeItem('d3_12', 'Chỉ thị số 30-CT/TW ngày 05/2/2024 công tác tuyên truyền miệng', 'Đảng - Đoàn thể', '30-CT/TW'),
          makeItem('d3_13', 'Kết luận số 236-KL/TW ngày 15/01/2026', 'Đảng - Đoàn thể', '236-KL/TW'),
          makeItem('d3_14', 'Nghị quyết số 15-NQ/TU, ngày 22/12/2023 Lai Châu', 'Đảng - Đoàn thể', '15-NQ/TU'),
          makeItem('d3_15', 'Quyết định 207/QĐ-MTTW-BTT 2025 thể thức văn bản', 'Đảng - Đoàn thể', '207/QĐ-MTTW'),
          makeItem('d3_16', 'Chỉ thị số 57-CT/TW ngày 31/12/2025 bảo đảm an ninh mạng', 'Đảng - Đoàn thể', '57-CT/TW'),
        ],
      },
      {
        id: 'dang-4',
        title: 'Đảng 4 — Tổ chức cán bộ & CĐS Đảng',
        titleEn: 'Party 4 — Personnel & Digital',
        items: [
          makeItem('d4_1', 'Quy định 113-QĐ/VPTW 2026 chi hoạt động tỉnh ủy, thành ủy', 'Đảng - Đoàn thể', '113-QĐ/VPTW'),
          makeItem('d4_2', 'Quy định 3869-QĐ/VPTW 2019 công khai dự toán và quyết toán ngân sách', 'Đảng - Đoàn thể', '3869-QĐ/VPTW'),
          makeItem('d4_3', 'Nghị quyết 24-NQ/TW 2026 phát huy tính tiên phong, gương mẫu', 'Đảng - Đoàn thể', '24-NQ/TW'),
          makeItem('d4_4', 'Kết luận 226-KL/TW 2025 chấn chỉnh lề lối làm việc', 'Đảng - Đoàn thể', '226-KL/TW'),
          makeItem('d4_5', 'Quy định 377-QĐ/TW 2025 về phân cấp quản lý cán bộ', 'Đảng - Đoàn thể', '377-QĐ/TW'),
          makeItem('d4_6', 'Kết luận 76-KL/TW 2026 về chính quyền địa phương 2 cấp', 'Đảng - Đoàn thể', '76-KL/TW'),
          makeItem('d4_7', 'Quy định 365-QĐ/TW 2025 về tiêu chuẩn chức danh cán bộ', 'Đảng - Đoàn thể', '365-QĐ/TW'),
          makeItem('d4_8', 'Kế hoạch số 115-KH/TU ngày 17/8/2026 Tỉnh ủy Lai Châu', 'Đảng - Đoàn thể', '115-KH/TU'),
          makeItem('d4_9', 'Kết luận số 65-KL/TW ngày 30/10/2019 Bộ Chính trị', 'Đảng - Đoàn thể', '65-KL/TW'),
          makeItem('d4_10', 'Quy định số 01-QĐ/TU ngày 06/10/2025 Tỉnh ủy Lai Châu', 'Đảng - Đoàn thể', '01-QĐ/TU'),
          makeItem('d4_11', 'Quy định số 368-QĐ/TW vị trí, nhóm chức danh lãnh đạo', 'Đảng - Đoàn thể', '368-QĐ/TW'),
          makeItem('d4_12', 'Nghị quyết 27-NQ/TW 2018 cải cách tiền lương cán bộ, công chức', 'Đảng - Đoàn thể', 'tiền lương'),
          makeItem('d4_13', 'Quyết định 204-QĐ/TW 2024 Đề án chuyển đổi số cơ quan Đảng', 'Đảng - Đoàn thể', '204-QĐ/TW'),
          makeItem('d4_14', 'Nghị quyết số 25-NQ/TW công tác tư tưởng trong bối cảnh mới', 'Đảng - Đoàn thể', 'tư tưởng'),
          makeItem('d4_15', 'Nghị quyết 03/NQ-CP 2025 thực hiện Nghị quyết 57-NQ/TW', 'Đảng - Đoàn thể', '03/NQ-CP'),
        ],
      },
      {
        id: 'hoi-1',
        title: 'Hội — MTTQ, Phụ nữ, Đoàn, Công đoàn',
        titleEn: 'Unions & Mass Organizations',
        items: [
          makeItem('h_1', 'Luật Mặt trận Tổ quốc Việt Nam 2015, sửa đổi 2025', 'Đảng - Đoàn thể', 'Mặt trận'),
          makeItem('h_2', 'Nghị quyết Đại hội MTTQ Việt Nam lần thứ XI, 2026-2031', 'Đảng - Đoàn thể', 'MTTQ'),
          makeItem('h_3', 'Điều lệ Mặt trận Tổ quốc Việt Nam khóa XI (2026-2031)', 'Đảng - Đoàn thể', 'Điều lệ Mặt trận'),
          makeItem('h_4', 'Nghị quyết Đại hội Phụ nữ toàn quốc XIV (2026-2031)', 'Đảng - Đoàn thể', 'Phụ nữ'),
          makeItem('h_5', 'Điều lệ Phụ nữ Việt Nam khóa XIV (2026-2031)', 'Đảng - Đoàn thể', 'Điều lệ Phụ nữ'),
          makeItem('h_6', 'Nghị quyết Đại hội toàn quốc Đoàn TNCS Hồ Chí Minh lần XIII (2026-2031)', 'Đảng - Đoàn thể', 'Đoàn TNCS'),
          makeItem('h_7', 'Nghị quyết Đại hội Hội Nông dân Việt Nam lần IX (2026-2031)', 'Đảng - Đoàn thể', 'Nông dân'),
          makeItem('h_8', 'Nghị quyết Đại hội CCB lần thứ VIII (2026-2031)', 'Đảng - Đoàn thể', 'CCB'),
          makeItem('h_9', 'Luật Thanh niên 2020, sửa đổi 2025', 'Đảng - Đoàn thể', 'Thanh niên'),
          makeItem('h_10', 'Thông tri số 03/TT-MTTW-BTT ngày 10/9/2026 MTTQ Việt Nam', 'Đảng - Đoàn thể', '03/TT-MTTW'),
          makeItem('h_11', 'Quy định số 301-QĐ/TW ngày 09/6/2025 MTTQ Việt Nam', 'Đảng - Đoàn thể', '301-QĐ/TW'),
          makeItem('h_12', 'Điều lệ Công đoàn Việt Nam (Khóa XII)', 'Đảng - Đoàn thể', 'Công đoàn'),
          makeItem('h_13', 'Nghị quyết Đại hội XIII Công đoàn', 'Đảng - Đoàn thể', 'Đại hội XIII Công đoàn'),
          makeItem('h_14', 'Hướng dẫn 93-HD/HNDTW thi hành Điều lệ Hội Nông dân', 'Đảng - Đoàn thể', '93-HD/HNDTW'),
          makeItem('h_15', 'Nghị quyết 09/NQ-BCH ngày 10/09/2026 Hội LHPN Việt Nam', 'Đảng - Đoàn thể', '09/NQ-BCH'),
          makeItem('h_16', 'Nghị quyết số 05-NQ/HNDTW ngày 05/8/2019', 'Đảng - Đoàn thể', '05-NQ/HNDTW'),
          makeItem('h_17', 'Nghị quyết số 04-NQ/HNDTW ngày 05/8/2019', 'Đảng - Đoàn thể', '04-NQ/HNDTW'),
          makeItem('h_18', 'Nghị quyết số 06-NQ/HNDTW ngày 05/8/2019', 'Đảng - Đoàn thể', '06-NQ/HNDTW'),
        ],
      },
    ],
  },
  {
    id: 'vien-chuc',
    label: 'Viên chức',
    labelEn: 'Public Employees',
    shortDesc: 'Luật Viên chức, Giáo dục, Nhà giáo, Mầm non, Thư viện và khối Y tế',
    shortDescEn: 'Public employee law, Education, Teachers, Preschool, Library, and Healthcare',
    primaryCategory: 'Luật Viên chức',
    groups: [
      {
        id: 'vc-1',
        title: 'Viên chức 1 — Luật chung & Điều lệ trường',
        titleEn: 'Public Emp 1 — Core Law & Schools',
        items: [
          makeItem('vc1_1', 'Luật Viên chức 129/2025/QH15', 'Luật Viên chức', 'Viên chức'),
          makeItem('vc1_2', 'Luật Nhà giáo 2025', 'Giáo dục', 'Nhà giáo'),
          makeItem('vc1_3', 'Luật Giáo dục 2019, sửa đổi 2025', 'Giáo dục', 'Luật Giáo dục'),
          makeItem('vc1_4', 'Luật Giáo dục đại học 2025, số 125/2025/QH15', 'Giáo dục', '125/2025'),
          makeItem('vc1_5', 'Nghị định 93/2026/NĐ-CP hướng dẫn thi hành Luật Nhà giáo', 'Giáo dục', '93/2026'),
          makeItem('vc1_6', 'Nghị định 259/2026 tuyển dụng, sử dụng và quản lý viên chức', 'Luật Viên chức', '259/2026'),
          makeItem('vc1_7', 'Nghị định 232/2026 vị trí việc làm viên chức', 'Luật Viên chức', '232/2026'),
          makeItem('vc1_8', 'Nghị định 233/2026/NĐ-CP đánh giá, xếp loại viên chức', 'Luật Viên chức', '233/2026'),
          makeItem('vc1_9', 'Nghị định 234/2026/NĐ-CP xử lý kỷ luật viên chức', 'Luật Viên chức', '234/2026'),
          makeItem('vc1_10', 'Nghị định 84/2020 quy định Luật Giáo dục', 'Giáo dục', '84/2020'),
          makeItem('vc1_11', 'Thông tư 15/2026/TT-BGDĐT về Điều lệ trường học các cấp', 'Giáo dục', '15/2026'),
          makeItem('vc1_12', 'Thông tư 03/2026 quy tắc ứng xử của nhà giáo', 'Giáo dục', '03/2026'),
          makeItem('vc1_13', 'Thông tư số 52/2020 Điều lệ Trường mầm non, sửa đổi 2026', 'Giáo dục', '52/2020'),
          makeItem('vc1_14', 'Thông tư 06/2019/TT-BGDĐT Quy tắc ứng xử', 'Giáo dục', '06/2019'),
          makeItem('vc1_15', 'Thông tư số 22/2021, 89/2026 đánh giá học sinh THCS và THPT', 'Giáo dục', '22/2021'),
          makeItem('vc1_16', 'Nghị định 60/2021 tự chủ tài chính đơn vị sự nghiệp công lập', 'Luật Viên chức', '60/2021'),
          makeItem('vc1_17', 'Nghị định 120/2020 thành lập, tổ chức đơn vị sự nghiệp công lập', 'Luật Viên chức', '120/2020'),
        ],
      },
      {
        id: 'vc-2',
        title: 'Viên chức 2 — Đánh giá & Chế độ giáo viên',
        titleEn: 'Public Emp 2 — Teacher Standards',
        items: [
          makeItem('vc2_1', 'Thông tư 31/2026/TT-BGDĐT nhà giáo trong cơ sở giáo dục công lập', 'Giáo dục', '31/2026'),
          makeItem('vc2_2', 'Thông tư 27/2020 và 89/2026 đánh giá học sinh tiểu học', 'Giáo dục', '27/2020'),
          makeItem('vc2_3', 'Thông tư 20/2023 hướng dẫn về vị trí việc làm', 'Giáo dục', '20/2023'),
          makeItem('vc2_4', 'Thông tư 28/2026, Thông tư 93/2026/TT-BGDĐT chuẩn nghề nghiệp giáo viên', 'Giáo dục', '28/2026'),
          makeItem('vc2_5', 'Thông tư số 29/2024 và 19/2026/TT-BGDĐT về dạy thêm, học thêm', 'Giáo dục', 'dạy thêm'),
          makeItem('vc2_6', 'Thông tư 05/2025/TT-BGDĐT chế độ làm việc đối với giáo viên', 'Giáo dục', '05/2025'),
          makeItem('vc2_7', 'Thông tư 32/2018 chương trình giáo dục phổ thông', 'Giáo dục', '32/2018'),
          makeItem('vc2_8', 'Nghị định 77/2021 phụ cấp thâm niên nhà giáo', 'Giáo dục', '77/2021'),
          makeItem('vc2_9', 'Thông tư 09/2021 dạy học trực tuyến', 'Giáo dục', '09/2021'),
          makeItem('vc2_10', 'Nghị định 406/2026 quản lý nhân sự đơn vị sự nghiệp công lập', 'Luật Viên chức', '406/2026'),
          makeItem('vc2_11', 'Thông tư 21/2022 tiêu chuẩn viên chức thiết bị, thí nghiệm', 'Giáo dục', '21/2022'),
          makeItem('vc2_12', 'VBHN 03/VBHN-BGDĐT danh mục thiết bị dạy học tối thiểu THCS', 'Giáo dục', 'VBHN 03'),
          makeItem('vc2_13', 'Nghị định 24/2021 quản lý cơ sở giáo dục', 'Giáo dục', '24/2021'),
          makeItem('vc2_14', 'Nghị định 04/2021 và 127/2021 xử phạt hành chính giáo dục', 'Giáo dục', '04/2021'),
          makeItem('vc2_15', 'Thông tư số 09/2025/TT-BGDĐT phân quyền, phân cấp mầm non', 'Giáo dục', '09/2025'),
          makeItem('vc2_16', 'Nghị định 105/2020/NĐ-CP phát triển giáo dục mầm non', 'Giáo dục', '105/2020'),
          makeItem('vc2_17', 'Nghị định 91/2026/NĐ-CP quy định chi tiết Luật Giáo dục đại học', 'Giáo dục', '91/2026'),
          makeItem('vc2_18', 'Thông tư 20/2020 chế độ làm việc của giảng viên đại học', 'Giáo dục', 'giảng viên'),
        ],
      },
      {
        id: 'vc-3',
        title: 'Viên chức 3 — ĐH, GDNN & Thư viện',
        titleEn: 'Public Emp 3 — Higher Ed & Library',
        items: [
          makeItem('vc3_1', 'Luật Giáo dục đại học 2025, số 125/2025/QH15', 'Giáo dục', '125/2025'),
          makeItem('vc3_2', 'Luật Giáo dục nghề nghiệp hợp nhất 2019', 'Giáo dục', 'nghề nghiệp'),
          makeItem('vc3_3', 'Thông tư 30/2026 chuẩn nghề nghiệp giáo viên phổ thông', 'Giáo dục', '30/2026'),
          makeItem('vc3_4', 'Nghị quyết 217/2025/QH15 miễn học phí', 'Giáo dục', 'học phí'),
          makeItem('vc3_5', 'Nghị quyết 218/2025 phổ cập giáo dục mầm non', 'Giáo dục', '218/2025'),
          makeItem('vc3_6', 'Kết luận số 91-KL/TW ngày 12/8/2024', 'Giáo dục', '91-KL/TW'),
          makeItem('vc3_7', 'Thông tư 13/2025/TT-BGDĐT phân quyền, phân cấp giáo dục', 'Giáo dục', '13/2025'),
          makeItem('vc3_8', 'Nghị quyết 29-NQ/TW 2013 đổi mới căn bản, toàn diện giáo dục', 'Giáo dục', '29-NQ/TW'),
          makeItem('vc3_9', 'Thông tư 02/2025 Khung năng lực số cho người học', 'Giáo dục', 'năng lực số'),
          makeItem('vc3_10', 'Nghị quyết 248/2025 chính sách đặc thù giáo dục và đào tạo', 'Giáo dục', '248/2025'),
          makeItem('vc3_11', 'Nghị định 277/2025/NĐ-CP hướng dẫn phổ cập giáo dục mầm non', 'Giáo dục', '277/2025'),
          makeItem('vc3_12', 'Thông tư 16/2022 tiêu chuẩn thư viện cơ sở giáo dục', 'Giáo dục', 'thư viện'),
          makeItem('vc3_13', 'VBHN 6947/VBHN-BVHTTDL tiêu chuẩn viên chức thư viện', 'Luật Viên chức', '6947'),
          makeItem('vc3_14', 'Thông tư 10/2023/TT-BVHTTDL về vị trí việc làm', 'Luật Viên chức', '10/2023'),
          makeItem('vc3_15', 'Thông tư 17/2009 Chương trình Giáo dục mầm non', 'Giáo dục', '17/2009'),
          makeItem('vc3_16', 'Thông tư 15/2025/TT-BGDĐT, 45/2026/TT-BGDĐT', 'Giáo dục', '45/2026'),
          makeItem('vc3_17', 'Thông tư 19/2023/TT-BGDĐT định mức người làm việc mầm non công lập', 'Giáo dục', '19/2023'),
          makeItem('vc3_18', 'Nghị quyết 37/2026/NQ-CP chính sách lãnh đạo giáo dục công lập', 'Giáo dục', '37/2026'),
          makeItem('vc3_19', 'Nghị định 299/2026/NĐ-CP tổ chức đơn vị sự nghiệp công lập', 'Luật Viên chức', '299/2026'),
        ],
      },
      {
        id: 'vc-yte',
        title: 'Y tế — Khám chữa bệnh & Ứng xử',
        titleEn: 'Healthcare Sector',
        items: [
          makeItem('yt_1', 'Sở Y tế Lâm Đồng', 'Y tế', 'Lâm Đồng'),
          makeItem('yt_2', 'Luật Viên chức 129/2025/QH15 (Y tế)', 'Y tế', '129/2025'),
          makeItem('yt_3', 'Luật Khám bệnh, chữa bệnh 2023, sửa đổi 2026', 'Y tế', 'Khám bệnh'),
          makeItem('yt_4', 'Bộ luật Lao động 2026 (Y tế)', 'Y tế', 'Lao động'),
          makeItem('yt_5', 'Nghị định 234/2026/NĐ-CP xử lý kỷ luật viên chức y tế', 'Y tế', '234/2026'),
          makeItem('yt_6', 'Thông tư 07/2014/TT-BYT quy tắc ứng xử tại cơ sở y tế', 'Y tế', '07/2014'),
          makeItem('yt_7', 'Quyết định 2088/BYT-QĐ quy định y đức', 'Y tế', '2088'),
          makeItem('yt_8', 'Thông tư 41/2025/TT-BYT tiêu chuẩn', 'Y tế', '41/2025'),
          makeItem('yt_9', 'Thông tư liên tịch 13/2016 về công tác y tế', 'Y tế', '13/2016'),
        ],
      },
    ],
  },
  {
    id: 'chuyen-nganh',
    label: 'Chuyên ngành',
    labelEn: 'Specialized',
    shortDesc: 'Thanh tra, Hải quan, Tòa án, Liên minh Hợp tác xã (V1/V2) và Viên chức V.Hưng',
    shortDescEn: 'Inspection, Customs, Courts, Cooperatives Union (R1/R2), and V.Hung',
    primaryCategory: 'Thanh tra - Hải quan - Tòa án',
    groups: [
      {
        id: 'cn-ttra',
        title: 'Thanh tra, Khiếu nại & Tố cáo',
        titleEn: 'Inspection & Complaints',
        items: [
          makeItem('tt_1', 'Đề thi thử hỗn hợp Thanh tra', 'Thanh tra - Hải quan - Tòa án', 'Thanh tra'),
          makeItem('tt_2', 'Cơ cấu tổ chức Thanh tra', 'Thanh tra - Hải quan - Tòa án', 'Cơ cấu tổ chức Thanh tra'),
          makeItem('tt_3', 'Luật Thanh tra 2025', 'Thanh tra - Hải quan - Tòa án', 'Luật Thanh tra'),
          makeItem('tt_4', 'Luật Tố cáo 2026', 'Thanh tra - Hải quan - Tòa án', 'Tố cáo'),
          makeItem('tt_5', 'Luật Phòng chống tham nhũng 2018, sửa đổi 2026', 'Thanh tra - Hải quan - Tòa án', 'tham nhũng'),
          makeItem('tt_6', 'Luật Khiếu nại sửa đổi 2026', 'Thanh tra - Hải quan - Tòa án', 'Khiếu nại'),
          makeItem('tt_7', 'Luật Tiếp công dân 2013, sửa đổi 2026', 'Thanh tra - Hải quan - Tòa án', 'Tiếp công dân'),
          makeItem('tt_8', 'Nghị định 216/2025 hướng dẫn Luật Thanh tra', 'Thanh tra - Hải quan - Tòa án', '216/2025'),
          makeItem('tt_9', 'Nghị định 164/2026/NĐ-CP kiểm soát tài sản, thu nhập', 'Thanh tra - Hải quan - Tòa án', '164/2026'),
          makeItem('tt_10', 'Nghị định 124/2020 và 155/2026 về khiếu nại', 'Thanh tra - Hải quan - Tòa án', '155/2026'),
          makeItem('tt_11', 'Nghị định 31/2019 và 156/2026 về tố cáo', 'Thanh tra - Hải quan - Tòa án', '156/2026'),
          makeItem('tt_12', 'Nghị định 141/2025/NĐ-CP lĩnh vực thanh tra', 'Thanh tra - Hải quan - Tòa án', '141/2025'),
          makeItem('tt_13', 'Nghị định 197/2026/NĐ-CP CSDL quốc gia tiếp công dân', 'Thanh tra - Hải quan - Tòa án', '197/2026'),
          makeItem('tt_14', 'Nghị định 154/2026/NĐ-CP quy định chi tiết Luật Tiếp công dân', 'Thanh tra - Hải quan - Tòa án', '154/2026'),
          makeItem('tt_15', 'Thông tư 05/2021/TT-TTCP về khiếu nại, tố cáo', 'Thanh tra - Hải quan - Tòa án', '05/2021'),
          makeItem('tt_16', 'Thông tư 07/2024/TT-TTCP về thanh tra, tiếp công dân', 'Thanh tra - Hải quan - Tòa án', '07/2024'),
          makeItem('tt_17', 'Nghị quyết 168/NQ-CP Chiến lược PCTN đến năm 2030', 'Thanh tra - Hải quan - Tòa án', '168/NQ-CP'),
          makeItem('tt_18', 'Quy định số 178-QĐ/TW ngày 27/6/2024 kiểm soát quyền lực', 'Thanh tra - Hải quan - Tòa án', '178-QĐ/TW'),
        ],
      },
      {
        id: 'cn-hq-ta',
        title: 'Hải quan & Tòa án',
        titleEn: 'Customs & Courts',
        items: [
          makeItem('hq_1', 'Cơ cấu tổ chức Cục Hải quan 2025', 'Thanh tra - Hải quan - Tòa án', 'Cục Hải quan'),
          makeItem('hq_2', 'Luật Hải quan 2026', 'Thanh tra - Hải quan - Tòa án', 'Hải quan'),
          makeItem('hq_3', 'Luật Thuế xuất khẩu, thuế nhập khẩu', 'Thanh tra - Hải quan - Tòa án', 'nhập khẩu'),
          makeItem('hq_4', 'Luật Quản lý ngoại thương', 'Thanh tra - Hải quan - Tòa án', 'ngoại thương'),
          makeItem('hq_5', 'VBHN 46/VBHN-BTC 2025 hướng dẫn Luật Hải quan', 'Thanh tra - Hải quan - Tòa án', 'VBHN 46'),
          makeItem('ta_1', 'Luật Tòa án nhân dân 2025', 'Thanh tra - Hải quan - Tòa án', 'Tòa án'),
          makeItem('ta_2', 'Luật Cán bộ, Công chức 2025 (Tòa án)', 'Thanh tra - Hải quan - Tòa án', 'Cán bộ'),
          makeItem('ta_3', 'Hiến pháp 2013, sửa đổi năm 2025 (Tòa án)', 'Thanh tra - Hải quan - Tòa án', 'Hiến pháp'),
        ],
      },
      {
        id: 'cn-htx',
        title: 'Liên minh HTX (V1 & V2)',
        titleEn: 'Cooperatives Union (R1 & R2)',
        items: [
          makeItem('htx1_1', 'V1 HTX — Thi thử Vòng 1', 'Thanh tra - Hải quan - Tòa án', 'HTX'),
          makeItem('htx1_2', 'V1 HTX — Hiến pháp 2013, sửa đổi 2025', 'Thanh tra - Hải quan - Tòa án', 'Hiến pháp'),
          makeItem('htx1_3', 'V1 HTX — Luật Cán bộ, Công chức 2025', 'Thanh tra - Hải quan - Tòa án', 'Cán bộ'),
          makeItem('htx1_4', 'V1 HTX — Luật Mặt trận Tổ quốc Việt Nam', 'Thanh tra - Hải quan - Tòa án', 'Mặt trận'),
          makeItem('htx1_5', 'V1 HTX — Luật Phòng chống tham nhũng', 'Thanh tra - Hải quan - Tòa án', 'tham nhũng'),
          makeItem('htx1_6', 'V1 HTX — Luật Tiếp công dân', 'Thanh tra - Hải quan - Tòa án', 'Tiếp công dân'),
          makeItem('htx1_7', 'V1 HTX — Luật Ban hành VBQPPL 2025', 'Thanh tra - Hải quan - Tòa án', 'văn bản quy phạm'),
          makeItem('htx1_8', 'V1 HTX — Nghị định 170/2025 và 300/2026', 'Thanh tra - Hải quan - Tòa án', '170/2025'),
          makeItem('htx2_1', 'V2 HTX — Thi thử Vòng 2', 'Thanh tra - Hải quan - Tòa án', 'Hợp tác xã'),
          makeItem('htx2_2', 'Luật Hợp tác xã 2023 số 17/2023/QH15', 'Thanh tra - Hải quan - Tòa án', '17/2023'),
          makeItem('htx2_3', 'Nghị quyết 20-NQ/TW 2022 kinh tế tập thể', 'Thanh tra - Hải quan - Tòa án', 'kinh tế tập thể'),
          makeItem('htx2_4', 'Nghị quyết 57-NQ/TW phát triển khoa học', 'Thanh tra - Hải quan - Tòa án', '57-NQ/TW'),
          makeItem('htx2_5', 'Nghị quyết 68-NQ/TW 2025 kinh tế tư nhân', 'Thanh tra - Hải quan - Tòa án', '68-NQ/TW'),
          makeItem('htx2_6', 'Nghị định 126/2024/NĐ-CP tổ chức, hoạt động hội', 'Thanh tra - Hải quan - Tòa án', '126/2024'),
          makeItem('htx2_7', 'Điều lệ Liên minh Hợp tác xã Việt Nam', 'Thanh tra - Hải quan - Tòa án', 'Liên minh'),
          makeItem('htx2_8', 'Quyết định 118-QĐ/TW 2023 hội quần chúng', 'Thanh tra - Hải quan - Tòa án', '118-QĐ/TW'),
          makeItem('htx2_9', 'Nghị định 113/2024/NĐ-CP quy định Luật Hợp tác xã', 'Thanh tra - Hải quan - Tòa án', '113/2024'),
          makeItem('htx2_10', 'Quyết định 1128/QĐ-TTg phát triển kinh tế tập thể', 'Thanh tra - Hải quan - Tòa án', '1128'),
          makeItem('htx2_11', 'Nghị quyết Đại hội Liên minh HTX Việt Nam 2026-2031', 'Thanh tra - Hải quan - Tòa án', 'HTX Việt Nam'),
        ],
      },
      {
        id: 'cn-vhung',
        title: 'Khối V.Hưng',
        titleEn: 'V.Hung Public Exams',
        items: [
          makeItem('vh_1', 'Thi thử V1 Kiến thức chung (V.Hưng)', 'Thanh tra - Hải quan - Tòa án', 'V.Hưng'),
          makeItem('vh_2', 'Luật Viên chức 129/2025/QH15', 'Luật Viên chức', '129/2025'),
          makeItem('vh_3', 'Luật Tổ chức Chính quyền địa phương số 72/2025', 'Quản lý nhà nước', '72/2025'),
          makeItem('vh_4', 'Nghị định 259/2026/NĐ-CP tuyển dụng viên chức', 'Luật Viên chức', '259/2026'),
          makeItem('vh_5', 'Nghị định 232/2026/NĐ-CP vị trí việc làm viên chức', 'Luật Viên chức', '232/2026'),
          makeItem('vh_6', 'Nghị định 233/2026/NĐ-CP đánh giá, xếp loại viên chức', 'Luật Viên chức', '233/2026'),
          makeItem('vh_7', 'Nghị định 234/2026/NĐ-CP xử lý kỷ luật viên chức', 'Luật Viên chức', '234/2026'),
          makeItem('vh_8', 'Quyết định 3536/QĐ-UBND ngày 30/6/2025', 'Thanh tra - Hải quan - Tòa án', '3536'),
        ],
      },
    ],
  },
  {
    id: 'dia-phuong',
    label: 'Địa phương',
    labelEn: 'Provinces',
    shortDesc: 'Bộ đề theo tỉnh/thành phố: Sơn La (Vòng 1 & Vòng 2), TP. Huế và Quảng Ninh',
    shortDescEn: 'Regional exam sets: Son La (Round 1 & 2), Hue City, and Quang Ninh',
    primaryCategory: 'Địa phương',
    groups: [
      {
        id: 'dp-v1sla',
        title: 'Sơn La — Vòng 1 (UBND & Đảng)',
        titleEn: 'Son La — Round 1',
        items: [
          makeItem('v1sl_1', 'Thi thử vòng 1 Sơn La (UBND)', 'Địa phương', 'Sơn La'),
          makeItem('v1sl_2', 'Thi thử vòng 1 Sơn La (Đảng)', 'Địa phương', 'Sơn La'),
          makeItem('v1sl_3', 'Luật Cán bộ Công chức 2025 (UBND+Đảng)', 'Địa phương', 'Cán bộ'),
          makeItem('v1sl_4', 'Hiến pháp 2013, sửa đổi năm 2025 (UBND+Đảng)', 'Địa phương', 'Hiến pháp'),
          makeItem('v1sl_5', 'Luật Chính quyền địa phương (UBND+Đảng)', 'Địa phương', 'địa phương'),
          makeItem('v1sl_6', 'Nghị định 170/2025 và 300/2026 (UBND+Đảng)', 'Địa phương', '170/2025'),
          makeItem('v1sl_7', 'Nghị quyết số 57-NQ/TW phát triển khoa học', 'Địa phương', '57-NQ/TW'),
          makeItem('v1sl_8', 'Nghị quyết Đại hội Đảng bộ Sơn La 2025-2030', 'Địa phương', 'Đảng bộ Sơn La'),
          makeItem('v1sl_9', 'Nghị quyết 24-NQ/TW 2026 tiên phong, gương mẫu (Đảng)', 'Địa phương', '24-NQ/TW'),
          makeItem('v1sl_10', 'Kết luận 226-KL/TW 2025 chấn chỉnh lề lối làm việc', 'Địa phương', '226-KL/TW'),
          makeItem('v1sl_11', 'Điều lệ Đảng Cộng sản Việt Nam (Đảng)', 'Địa phương', 'Điều lệ Đảng'),
          makeItem('v1sl_12', 'Luật Bảo vệ bí mật Nhà nước 2025 (Đảng)', 'Địa phương', 'bí mật'),
        ],
      },
      {
        id: 'dp-v2sla',
        title: 'Sơn La — Vòng 2 Chuyên ngành',
        titleEn: 'Son La — Round 2',
        items: [
          makeItem('v2sl_1', 'Vòng 2 Sơn La — Kiểm soát thủ tục hành chính', 'Địa phương', 'Kiểm soát'),
          makeItem('v2sl_2', 'Vòng 2 Sơn La — Văn phòng, tổng hợp', 'Địa phương', 'Văn phòng'),
          makeItem('v2sl_3', 'Vòng 2 Sơn La — Dân tộc, tôn giáo', 'Địa phương', 'Dân tộc'),
          makeItem('v2sl_4', 'Vòng 2 Sơn La — Giáo dục và đào tạo', 'Địa phương', 'Giáo dục'),
          makeItem('v2sl_5', 'Vòng 2 Sơn La — Nội vụ', 'Địa phương', 'Nội vụ'),
          makeItem('v2sl_6', 'Vòng 2 Sơn La — Tiếp công dân, khiếu nại, tố cáo', 'Địa phương', 'Tiếp công dân'),
          makeItem('v2sl_7', 'Vòng 2 Sơn La — Quản lý thị trường', 'Địa phương', 'thị trường'),
          makeItem('v2sl_8', 'Vòng 2 Sơn La — Kiểm lâm', 'Địa phương', 'Kiểm lâm'),
          makeItem('v2sl_9', 'Vòng 2 Sơn La — Công tác Tuyên giáo', 'Địa phương', 'Tuyên giáo'),
          makeItem('v2sl_10', 'Vòng 2 Sơn La — Văn phòng cấp ủy cấp xã', 'Địa phương', 'cấp ủy'),
          makeItem('v2sl_11', 'Vòng 2 Sơn La — Tổ chức Xây dựng Đảng', 'Địa phương', 'Xây dựng Đảng'),
          makeItem('v2sl_12', 'Vòng 2 Sơn La — Chuyên viên công tác Mặt trận', 'Địa phương', 'Mặt trận'),
        ],
      },
      {
        id: 'dp-hue',
        title: 'TP. Huế',
        titleEn: 'Hue City',
        items: [
          makeItem('hue_1', 'Luật Cán bộ, công chức 2025 - Huế 2026', 'Địa phương', 'Huế'),
          makeItem('hue_2', 'Luật Chính quyền địa phương 2025 - Huế 2026', 'Địa phương', 'Huế'),
          makeItem('hue_3', 'Luật Phòng chống tham nhũng - Huế 2026', 'Địa phương', 'Huế'),
          makeItem('hue_4', 'Nghị định 170/2025 và 300/2026/NĐ-CP', 'Địa phương', '170/2025'),
          makeItem('hue_5', 'Nghị quyết số 57-NQ/TW đột phá khoa học', 'Địa phương', '57-NQ/TW'),
          makeItem('hue_6', 'Nghị định 150/2025 và 350/2025 UBND', 'Địa phương', '150/2025'),
          makeItem('hue_7', 'Quyết định 1026/QĐ-UBND Huế 2026 cải cách hành chính', 'Địa phương', '1026'),
          makeItem('hue_8', 'Kế hoạch 18/KH-UBND Huế 2026 thực hiện NQ 57', 'Địa phương', '18/KH-UBND'),
          makeItem('hue_9', 'Luật Ban hành VBQPPL - Huế 2026', 'Địa phương', 'Huế'),
          makeItem('hue_10', 'Nghị định 361/2025/NĐ-CP vị trí việc làm', 'Địa phương', '361/2025'),
          makeItem('hue_11', 'Nghị quyết 03/NQ-CP 2025 thực hiện NQ 57-NQ/TW', 'Địa phương', '03/NQ-CP'),
        ],
      },
      {
        id: 'dp-qn',
        title: 'Quảng Ninh',
        titleEn: 'Quang Ninh',
        items: [
          makeItem('qn_1', 'Hiến pháp 2013, sửa đổi 2025 - QN', 'Địa phương', 'Quảng Ninh'),
          makeItem('qn_2', 'Luật Cán bộ Công chức 2025 - QN', 'Địa phương', 'Quảng Ninh'),
          makeItem('qn_3', 'Luật Tổ chức chính quyền địa phương 2025 - QN', 'Địa phương', 'Quảng Ninh'),
          makeItem('qn_4', 'Nghị quyết Đại hội Đảng bộ Quảng Ninh 2025-2030', 'Địa phương', 'Quảng Ninh'),
          makeItem('qn_5', 'Luật Phòng, chống tham nhũng - QN', 'Địa phương', 'Quảng Ninh'),
        ],
      },
    ],
  },
  {
    id: 'ngoai-ngu-tin-hoc',
    label: 'T.Anh - Tin',
    labelEn: 'English & IT',
    shortDesc: 'Đề Tiếng Anh công chức A1-B2, Destination B1/B2, Murphy, KET và Tin học văn phòng',
    shortDescEn: 'Civil service English A1-B2, Destination B1/B2, Murphy, KET, and Office IT',
    primaryCategory: 'Tiếng Anh hành chính',
    groups: [
      {
        id: 'nn-en',
        title: 'Tiếng Anh công chức, viên chức (A1–B2)',
        titleEn: 'Civil Service English (A1–B2)',
        items: [
          makeItem('en_1', 'Đề thi Tiếng Anh công chức, viên chức trình độ A1 (Bậc 1)', 'Tiếng Anh hành chính', 'A1'),
          makeItem('en_2', 'Đề thi Tiếng Anh công chức, viên chức trình độ A2 (Bậc 2)', 'Tiếng Anh hành chính', 'A2'),
          makeItem('en_3', 'Đề thi Tiếng Anh công chức, viên chức trình độ B1 (Bậc 3)', 'Tiếng Anh hành chính', 'B1'),
          makeItem('en_4', 'Đề thi Tiếng Anh công chức, viên chức trình độ B2 (Bậc 4)', 'Tiếng Anh hành chính', 'B2'),
          makeItem('en_5', 'Tiếng Anh: Giáo trình Destination B2 (Bậc 4)', 'Tiếng Anh hành chính', 'Destination B2'),
          makeItem('en_6', 'Tiếng Anh: Bài đọc điền từ Xuân Bá (Bậc 4)', 'Tiếng Anh hành chính', 'Xuân Bá'),
          makeItem('en_7', 'Bài đục lỗ Tiếng Anh bậc 2 (A2)', 'Tiếng Anh hành chính', 'đục lỗ'),
          makeItem('en_8', 'Giáo trình Key English Test 6 (Bậc 2)', 'Tiếng Anh hành chính', 'Test 6'),
          makeItem('en_9', 'Giáo trình Key English Test 7 (Bậc 2)', 'Tiếng Anh hành chính', 'Test 7'),
          makeItem('en_10', 'Giáo trình Cambridge Key English Test Extra (Bậc 2)', 'Tiếng Anh hành chính', 'Extra'),
          makeItem('en_11', 'Giáo trình English Grammar in Use - Raymond Murphy (Bậc 2)', 'Tiếng Anh hành chính', 'Murphy'),
          makeItem('en_12', 'Giáo trình Destination B1 Grammar and Vocabulary (Bậc 3)', 'Tiếng Anh hành chính', 'Destination B1'),
          makeItem('en_13', 'Tiếng Anh Mai Lan Hương lớp 12', 'Tiếng Anh hành chính', 'Mai Lan Hương'),
        ],
      },
      {
        id: 'nn-it',
        title: 'Tin học văn phòng & Chuyển đổi số',
        titleEn: 'Office IT & Digital Gov',
        items: [
          makeItem('it_1', 'Microsoft Word & Soạn thảo văn bản hành chính', 'Tin học văn phòng', 'Word'),
          makeItem('it_2', 'Microsoft Excel & Hàm nâng cao', 'Tin học văn phòng', 'Excel'),
          makeItem('it_3', 'An toàn thông tin & Chuyển đổi số', 'Tin học văn phòng', 'Chuyển đổi số'),
        ],
      },
    ],
  },
];

export function countFieldTopics(field: PortalField): number {
  return field.groups.reduce((sum, g) => sum + g.items.length, 0);
}

export function getPortalTotals(fields?: PortalField[]): {
  fieldCount: number;
  groupCount: number;
  topicCount: number;
} {
  const active = fields || PORTAL_FIELDS;
  const fieldCount = active.length;
  const groupCount = active.reduce((sum, f) => sum + f.groups.length, 0);
  const topicCount = active.reduce((sum, f) => sum + countFieldTopics(f), 0);
  return { fieldCount, groupCount, topicCount };
}

export function getMenuCategories(fields: PortalField[] = PORTAL_FIELDS, base: string[] = []): string[] {
  const set = new Set<string>(base.filter(Boolean));
  for (const field of fields) {
    if (field.primaryCategory?.trim()) set.add(field.primaryCategory.trim());
    for (const group of field.groups) {
      for (const item of group.items) {
        if (item.category?.trim()) set.add(item.category.trim());
      }
    }
  }
  return Array.from(set);
}

function examMatchesText(exam: Exam, query: string): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  return (
    exam.title.toLowerCase().includes(q) ||
    (exam.titleEn || '').toLowerCase().includes(q) ||
    exam.category.toLowerCase().includes(q) ||
    (exam.description || '').toLowerCase().includes(q)
  );
}

export function examMatchesTopic(exam: Exam, item: PortalSubItem): boolean {
  if (exam.menuTopicId) {
    return exam.menuTopicId === item.id;
  }
  const catMatch = exam.category === item.category;
  const kwMatch = !item.searchQuery || examMatchesText(exam, item.searchQuery);
  return catMatch && kwMatch;
}

export function findMenuTopicInfo(
  topicId: string | undefined,
  fields: PortalField[]
): { field: PortalField; group: PortalSubGroup; item: PortalSubItem } | null {
  if (!topicId) return null;
  for (const field of fields) {
    for (const group of field.groups) {
      for (const item of group.items) {
        if (item.id === topicId) {
          return { field, group, item };
        }
      }
    }
  }
  return null;
}

export function examBelongsToField(exam: Exam, field: PortalField): boolean {
  if (exam.menuTopicId) {
    return field.groups.some((g) => g.items.some((item) => item.id === exam.menuTopicId));
  }
  if (field.id === 'hanh-chinh') {
    return (
      exam.category === 'Kiến thức chung' ||
      exam.category === 'Quản lý nhà nước' ||
      exam.category === 'Tài chính - Kế toán'
    );
  }
  if (field.id === 'dang-doan') {
    return (
      exam.category === 'Đảng - Đoàn thể' ||
      ['đảng', 'mặt trận', 'phụ nữ', 'nông dân', 'công đoàn', '72-nq/tw'].some((kw) =>
        examMatchesText(exam, kw)
      )
    );
  }
  if (field.id === 'vien-chuc') {
    return (
      exam.category === 'Luật Viên chức' ||
      exam.category === 'Giáo dục' ||
      exam.category === 'Y tế'
    );
  }
  if (field.id === 'chuyen-nganh') {
    return (
      exam.category === 'Thanh tra - Hải quan - Tòa án' ||
      ['thanh tra', 'hải quan', 'tòa án', 'hợp tác xã', 'v.hưng'].some((kw) =>
        examMatchesText(exam, kw)
      )
    );
  }
  if (field.id === 'dia-phuong') {
    return (
      exam.category === 'Địa phương' ||
      ['sơn la', 'huế', 'quảng ninh', 'lâm đồng', 'cà mau', 'lai châu'].some((kw) =>
        examMatchesText(exam, kw)
      )
    );
  }
  if (field.id === 'ngoai-ngu-tin-hoc') {
    return (
      exam.category === 'Tiếng Anh hành chính' || exam.category === 'Tin học văn phòng'
    );
  }
  if (exam.category === field.primaryCategory) return true;
  return field.groups.some((g) => g.items.some((item) => item.category === exam.category));
}

export function countFieldExams(
  exams: Exam[],
  field: PortalField
): { total: number; free: number; paid: number } {
  let total = 0;
  let free = 0;
  let paid = 0;
  for (const ex of exams) {
    if (!examBelongsToField(ex, field)) continue;
    total += 1;
    if (ex.isFreeSample) free += 1;
    else paid += 1;
  }
  return { total, free, paid };
}

export function countTopicExams(exams: Exam[], item: PortalSubItem): number {
  let count = 0;
  for (const ex of exams) {
    if (examMatchesTopic(ex, item)) count += 1;
  }
  return count;
}

export function countGroupExams(exams: Exam[], group: PortalSubGroup): number {
  const matchedIds = new Set<string>();
  for (const item of group.items) {
    for (const ex of exams) {
      if (examMatchesTopic(ex, item)) {
        matchedIds.add(ex.id);
      }
    }
  }
  return matchedIds.size;
}
