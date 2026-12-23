import * as XLSX from 'xlsx';
import html2canvas from 'html2canvas-pro';
import { jsPDF } from 'jspdf';
import type { ExamAttempt, Question } from '../types';
import { formatDateTime, formatDuration } from './firebase';

export function exportAttemptToExcel(attempt: ExamAttempt, questions: Question[]): void {
  const qMap = new Map(questions.map((q) => [q.id, q]));

  const summaryRows = [
    { 'Chỉ số': 'Thí sinh', 'Giá trị': attempt.userName },
    { 'Chỉ số': 'Email', 'Giá trị': attempt.userEmail },
    { 'Chỉ số': 'Đề thi', 'Giá trị': attempt.examTitle },
    { 'Chỉ số': 'Chuyên đề', 'Giá trị': attempt.category },
    { 'Chỉ số': 'Chế độ', 'Giá trị': attempt.mode === 'exam' ? 'Thi thật (bấm giờ)' : 'Ôn luyện' },
    { 'Chỉ số': 'Điểm (thang 10)', 'Giá trị': attempt.score.toFixed(2) },
    { 'Chỉ số': 'Tỷ lệ đúng (%)', 'Giá trị': `${attempt.percentage.toFixed(1)}%` },
    { 'Chỉ số': 'Số câu đúng', 'Giá trị': `${attempt.correctCount}/${attempt.totalQuestions}` },
    { 'Chỉ số': 'Kết quả', 'Giá trị': attempt.passed ? 'ĐẠT' : 'CHƯA ĐẠT' },
    { 'Chỉ số': 'Thời gian làm', 'Giá trị': formatDuration(attempt.timeSpentSeconds) },
    { 'Chỉ số': 'Tự động nộp khi hết giờ', 'Giá trị': attempt.autoSubmitted ? 'Có' : 'Không' },
    { 'Chỉ số': 'Số lần vi phạm', 'Giá trị': attempt.violationCount },
    { 'Chỉ số': 'Ngày nộp bài', 'Giá trị': formatDateTime(attempt.submittedAt) },
  ];

  const detailRows = attempt.answers.map((ans, idx) => {
    const q = qMap.get(ans.questionId);
    const chosen = ans.selectedIndex >= 0 ? String.fromCharCode(65 + ans.selectedIndex) : 'Bỏ trống';
    const correct = String.fromCharCode(65 + ans.correctIndex);
    return {
      'STT': idx + 1,
      'Câu hỏi': q?.stem || ans.questionId,
      'Bạn chọn': chosen,
      'Đáp án đúng': correct,
      'Kết quả': ans.isCorrect ? 'Đúng' : 'Sai',
      'Gợi ý': q?.hint || '',
      'Giải thích': q?.explanation || '',
    };
  });

  const wb = XLSX.utils.book_new();
  const wsSummary = XLSX.utils.json_to_sheet(summaryRows);
  wsSummary['!cols'] = [{ wch: 28 }, { wch: 42 }];
  XLSX.utils.book_append_sheet(wb, wsSummary, 'TongQuan');

  const wsDetail = XLSX.utils.json_to_sheet(detailRows);
  wsDetail['!cols'] = [{ wch: 6 }, { wch: 50 }, { wch: 12 }, { wch: 12 }, { wch: 10 }, { wch: 36 }, { wch: 44 }];
  XLSX.utils.book_append_sheet(wb, wsDetail, 'ChiTiet');

  const safeTitle = attempt.examTitle.replace(/[^a-zA-Z0-9\u00C0-\u024F\u1E00-\u1EFF]+/g, '_').slice(0, 32);
  XLSX.writeFile(wb, `bao_cao_${safeTitle}_${Date.now()}.xlsx`);
}

export function exportAllAttemptsToExcel(attempts: ExamAttempt[]): void {
  const rows = attempts.map((a, idx) => ({
    'STT': idx + 1,
    'Họ tên thí sinh': a.userName,
    'Email': a.userEmail,
    'Đề thi': a.examTitle,
    'Chuyên đề': a.category,
    'Chế độ': a.mode === 'exam' ? 'Thi thật' : 'Ôn luyện',
    'Điểm (10)': Number(a.score.toFixed(2)),
    'Câu đúng': `${a.correctCount}/${a.totalQuestions}`,
    'Tỷ lệ (%)': `${a.percentage.toFixed(1)}%`,
    'Kết quả': a.passed ? 'ĐẠT' : 'CHƯA ĐẠT',
    'Thời gian': formatDuration(a.timeSpentSeconds),
    'Tự nộp hết giờ': a.autoSubmitted ? 'Có' : 'Không',
    'Vi phạm': a.violationCount,
    'Trạng thái': a.status === 'flagged' ? 'Cảnh báo vi phạm' : 'Hợp lệ',
    'Ngày nộp': formatDateTime(a.submittedAt),
  }));

  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.json_to_sheet(rows);
  ws['!cols'] = [
    { wch: 6 }, { wch: 24 }, { wch: 26 }, { wch: 34 }, { wch: 18 },
    { wch: 12 }, { wch: 10 }, { wch: 12 }, { wch: 10 }, { wch: 12 },
    { wch: 12 }, { wch: 14 }, { wch: 10 }, { wch: 18 }, { wch: 20 },
  ];
  XLSX.utils.book_append_sheet(wb, ws, 'BaoCaoDiemSo');
  XLSX.writeFile(wb, `thong_ke_ket_qua_thi_${new Date().toISOString().slice(0, 10)}.xlsx`);
}

export async function exportElementToPdf(element: HTMLElement, fileName: string): Promise<void> {
  const canvas = await html2canvas(element, {
    scale: 2,
    useCORS: true,
    backgroundColor: '#ffffff',
    logging: false,
  });

  const imgData = canvas.toDataURL('image/png');
  const pdf = new jsPDF('p', 'mm', 'a4');
  const pageWidth = pdf.internal.pageSize.getWidth();
  const pageHeight = pdf.internal.pageSize.getHeight();
  const margin = 10;
  const imgWidth = pageWidth - margin * 2;
  const imgHeight = (canvas.height * imgWidth) / canvas.width;

  let heightLeft = imgHeight;
  let position = margin;

  pdf.addImage(imgData, 'PNG', margin, position, imgWidth, imgHeight);
  heightLeft -= pageHeight - margin * 2;

  while (heightLeft > 0) {
    position = heightLeft - imgHeight + margin;
    pdf.addPage();
    pdf.addImage(imgData, 'PNG', margin, position, imgWidth, imgHeight);
    heightLeft -= pageHeight - margin * 2;
  }

  pdf.save(fileName.endsWith('.pdf') ? fileName : `${fileName}.pdf`);
}
