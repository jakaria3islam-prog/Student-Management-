import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import * as XLSX from 'xlsx';
import type {
  ExamMark,
  Examination,
  GradingRule,
  InstituteSettings,
  Invoice,
  Payment,
  SchoolClass,
  Section,
  Student,
  Subject,
} from '../types/sms';

export function exportToCsv(filename: string, headers: string[], rows: (string | number)[][]) {
  const escape = (val: string | number) => {
    const str = String(val ?? '');
    if (/[",\n]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };
  const csv = [headers.map(escape).join(','), ...rows.map((r) => r.map(escape).join(','))].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename.endsWith('.csv') ? filename : `${filename}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

export function exportToExcel(filename: string, sheetName: string, headers: string[], rows: (string | number)[][]) {
  const ws = XLSX.utils.aoa_to_sheet([headers, ...rows]);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, sheetName.slice(0, 31));
  XLSX.writeFile(wb, filename.endsWith('.xlsx') ? filename : `${filename}.xlsx`);
}

export function exportTableToPdf(
  filename: string,
  title: string,
  subtitle: string,
  headers: string[],
  rows: (string | number)[][],
  settings: InstituteSettings
) {
  const doc = new jsPDF({ orientation: headers.length > 6 ? 'landscape' : 'portrait' });
  doc.setFillColor(35, 31, 107);
  doc.rect(0, 0, doc.internal.pageSize.getWidth(), 24, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(14);
  doc.text(settings.name, 14, 11);
  doc.setFontSize(9);
  doc.text(`${title}  ·  ${subtitle}`, 14, 18);

  doc.setTextColor(20, 18, 51);
  autoTable(doc, {
    startY: 30,
    head: [headers],
    body: rows.map((r) => r.map((c) => String(c ?? ''))),
    styles: { fontSize: 8.5, cellPadding: 2.5 },
    headStyles: { fillColor: [35, 31, 107], textColor: 255 },
    alternateRowStyles: { fillColor: [248, 248, 252] },
  });

  doc.setFontSize(8);
  doc.setTextColor(120, 124, 148);
  doc.text(
    `Generated ${new Date().toLocaleString()} · ${settings.website}`,
    14,
    doc.internal.pageSize.getHeight() - 8
  );
  doc.save(filename.endsWith('.pdf') ? filename : `${filename}.pdf`);
}

export function downloadInvoicePdf(
  invoice: Invoice,
  student: Student,
  cls: SchoolClass | undefined,
  sec: Section | undefined,
  payments: Payment[],
  settings: InstituteSettings
) {
  const doc = new jsPDF();
  const w = doc.internal.pageSize.getWidth();
  doc.setFillColor(35, 31, 107);
  doc.rect(0, 0, w, 30, 'F');
  doc.setFillColor(242, 92, 5);
  doc.rect(0, 30, w, 2, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(16);
  doc.text(settings.name, 14, 14);
  doc.setFontSize(9);
  doc.text(settings.address, 14, 21);
  doc.setFontSize(14);
  doc.text('FEE INVOICE', w - 14, 16, { align: 'right' });
  doc.setFontSize(9);
  doc.text(invoice.invoiceNumber, w - 14, 23, { align: 'right' });

  doc.setTextColor(20, 18, 51);
  doc.setFontSize(10);
  doc.text('Billed To:', 14, 44);
  doc.setFontSize(11);
  doc.text(`${student.firstName} ${student.lastName}`, 14, 50);
  doc.setFontSize(9);
  doc.setTextColor(91, 95, 122);
  doc.text(`Student ID: ${student.studentCode} · Roll: ${student.rollNumber}`, 14, 56);
  doc.text(`Class: ${cls?.name || '—'} · ${sec?.name || '—'}`, 14, 62);

  doc.text(`Issue Date: ${invoice.issueDate}`, w - 14, 50, { align: 'right' });
  doc.text(`Due Date: ${invoice.dueDate}`, w - 14, 56, { align: 'right' });
  doc.text(`Status: ${invoice.status.toUpperCase()}`, w - 14, 62, { align: 'right' });

  const c = settings.currencyCode;
  autoTable(doc, {
    startY: 72,
    head: [['Description', 'Category', 'Period', `Subtotal (${c})`, `Discount (${c})`, `Total (${c})`]],
    body: [
      [
        invoice.title,
        invoice.category,
        invoice.monthLabel,
        invoice.subtotal.toLocaleString(),
        invoice.discount.toLocaleString(),
        invoice.totalAmount.toLocaleString(),
      ],
    ],
    headStyles: { fillColor: [35, 31, 107] },
  });

  const finalY = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 8;
  const due = Math.max(0, invoice.totalAmount - invoice.paidAmount);
  doc.setTextColor(20, 18, 51);
  doc.setFontSize(10);
  doc.text(`Verified Paid: ${c} ${invoice.paidAmount.toLocaleString()}`, w - 14, finalY + 4, { align: 'right' });
  doc.setTextColor(due > 0 ? 242 : 22, due > 0 ? 92 : 163, due > 0 ? 5 : 74);
  doc.setFontSize(12);
  doc.text(`Balance Due: ${c} ${due.toLocaleString()}`, w - 14, finalY + 12, { align: 'right' });

  if (payments.length > 0) {
    doc.setTextColor(20, 18, 51);
    doc.setFontSize(10);
    doc.text('Recorded Payments', 14, finalY + 24);
    autoTable(doc, {
      startY: finalY + 28,
      head: [['Receipt', 'Date', 'Method', 'Transaction ID', 'Verification', `Amount (${c})`]],
      body: payments.map((p) => [
        p.receiptNumber,
        p.paymentDate,
        p.method,
        p.transactionId,
        p.verificationStatus.replace('_', ' '),
        p.amount.toLocaleString(),
      ]),
      styles: { fontSize: 8.5 },
      headStyles: { fillColor: [91, 95, 122] },
    });
  }

  doc.save(`${invoice.invoiceNumber}.pdf`);
}

export function downloadReceiptPdf(
  payment: Payment,
  invoice: Invoice | undefined,
  student: Student,
  cls: SchoolClass | undefined,
  settings: InstituteSettings
) {
  const doc = new jsPDF({ format: 'a5', orientation: 'landscape' });
  const w = doc.internal.pageSize.getWidth();
  doc.setFillColor(35, 31, 107);
  doc.rect(0, 0, w, 24, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(13);
  doc.text(settings.name, 12, 11);
  doc.setFontSize(8.5);
  doc.text('OFFICIAL MONEY RECEIPT', 12, 18);
  doc.text(payment.receiptNumber, w - 12, 15, { align: 'right' });

  doc.setTextColor(20, 18, 51);
  doc.setFontSize(9.5);
  doc.text(`Student: ${student.firstName} ${student.lastName} (${student.studentCode})`, 12, 36);
  doc.text(`Class: ${cls?.name || '—'} · Roll ${student.rollNumber}`, 12, 43);
  doc.text(`Invoice: ${invoice?.invoiceNumber || '—'} — ${invoice?.title || 'Fee Payment'}`, 12, 50);
  doc.text(`Date: ${payment.paymentDate}`, w - 12, 36, { align: 'right' });
  doc.text(`Method: ${payment.method}`, w - 12, 43, { align: 'right' });
  doc.text(`TrxID: ${payment.transactionId || 'N/A'}`, w - 12, 50, { align: 'right' });

  doc.setFillColor(248, 248, 252);
  doc.rect(12, 58, w - 24, 20, 'F');
  doc.setFontSize(12);
  doc.setTextColor(35, 31, 107);
  doc.text(`Amount Received: ${settings.currencyCode} ${payment.amount.toLocaleString()}`, 18, 71);
  doc.setFontSize(9.5);
  doc.setTextColor(payment.verificationStatus === 'verified' ? 22 : 217, payment.verificationStatus === 'verified' ? 163 : 119, payment.verificationStatus === 'verified' ? 74 : 6);
  doc.text(`Verification: ${payment.verificationStatus.replace('_', ' ').toUpperCase()}`, w - 18, 71, { align: 'right' });

  doc.setTextColor(91, 95, 122);
  doc.setFontSize(8);
  doc.text('Authorized Signature', w - 18, 108, { align: 'right' });
  doc.line(w - 58, 102, w - 12, 102);
  doc.text(`Thank you for your payment · ${settings.phone}`, 12, 108);

  doc.save(`${payment.receiptNumber}.pdf`);
}

export function gradeForPercent(percent: number, rules: GradingRule[]): GradingRule {
  const sorted = [...rules].sort((a, b) => b.minPercent - a.minPercent);
  return sorted.find((r) => percent >= r.minPercent && percent <= r.maxPercent) || sorted[sorted.length - 1];
}

export function downloadMarksheetPdf(
  student: Student,
  exam: Examination,
  cls: SchoolClass | undefined,
  sec: Section | undefined,
  subjects: Subject[],
  marks: ExamMark[],
  rules: GradingRule[],
  rank: number | null,
  settings: InstituteSettings
) {
  const doc = new jsPDF();
  const w = doc.internal.pageSize.getWidth();
  doc.setFillColor(35, 31, 107);
  doc.rect(0, 0, w, 28, 'F');
  doc.setFillColor(242, 92, 5);
  doc.rect(0, 28, w, 2, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(15);
  doc.text(settings.name, w / 2, 12, { align: 'center' });
  doc.setFontSize(9.5);
  doc.text(`ACADEMIC TRANSCRIPT · ${exam.name}`, w / 2, 20, { align: 'center' });

  doc.setTextColor(20, 18, 51);
  doc.setFontSize(10);
  doc.text(`Student: ${student.firstName} ${student.lastName}`, 14, 42);
  doc.text(`Student ID: ${student.studentCode}`, 14, 49);
  doc.text(`Class: ${cls?.name || '—'} · ${sec?.name || '—'} · Roll ${student.rollNumber}`, 14, 56);
  doc.text(`Merit Position: ${rank ? `#${rank}` : '—'}`, w - 14, 42, { align: 'right' });
  doc.text(`Status: ${exam.isPublished ? 'Published' : 'Draft'}`, w - 14, 49, { align: 'right' });

  let totalObtained = 0;
  let totalFull = 0;
  let gpaSum = 0;
  let anyFail = false;
  const rows = subjects.map((sub) => {
    const m = marks.find((mk) => mk.subjectId === sub.id);
    const total = m?.total ?? 0;
    const pct = sub.fullMarks > 0 ? Math.round((total / sub.fullMarks) * 100) : 0;
    const g = gradeForPercent(pct, rules);
    totalObtained += total;
    totalFull += sub.fullMarks;
    gpaSum += g.gpa;
    if (g.gpa === 0) anyFail = true;
    return [sub.name, sub.code, m?.written ?? 0, m?.mcq ?? 0, m?.practical ?? 0, `${total}/${sub.fullMarks}`, g.grade, g.gpa.toFixed(2)];
  });

  const avgGpa = anyFail ? 0 : subjects.length > 0 ? gpaSum / subjects.length : 0;
  const overallPct = totalFull > 0 ? Math.round((totalObtained / totalFull) * 100) : 0;
  const overallGrade = anyFail ? 'F' : gradeForPercent(overallPct, rules).grade;

  autoTable(doc, {
    startY: 66,
    head: [['Subject', 'Code', 'Written', 'MCQ', 'Practical', 'Total', 'Grade', 'GPA']],
    body: rows,
    headStyles: { fillColor: [35, 31, 107] },
    styles: { fontSize: 9 },
  });

  const y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 12;
  doc.setFontSize(11);
  doc.text(`Total Marks: ${totalObtained} / ${totalFull} (${overallPct}%)`, 14, y);
  doc.text(`Overall Grade: ${overallGrade}   ·   GPA: ${avgGpa.toFixed(2)}`, w - 14, y, { align: 'right' });

  doc.setFontSize(8.5);
  doc.setTextColor(91, 95, 122);
  doc.text('Class Teacher Signature', 14, y + 32);
  doc.line(14, y + 27, 68, y + 27);
  doc.text(`Principal (${settings.principalName})`, w - 14, y + 32, { align: 'right' });
  doc.line(w - 78, y + 27, w - 14, y + 27);

  doc.save(`Marksheet_${student.studentCode}_${exam.name.replace(/\s+/g, '_')}.pdf`);
}

export function downloadStudentIdCardPdf(
  student: Student,
  cls: SchoolClass | undefined,
  sec: Section | undefined,
  settings: InstituteSettings
) {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: [54, 86] });
  doc.setFillColor(35, 31, 107);
  doc.rect(0, 0, 54, 21, 'F');
  doc.setFillColor(242, 92, 5);
  doc.rect(0, 21, 54, 1.5, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(8.5);
  doc.text(settings.name, 27, 9, { align: 'center' });
  doc.setFontSize(5.5);
  doc.text('STUDENT IDENTITY CARD', 27, 14, { align: 'center' });

  doc.setFillColor(239, 239, 250);
  doc.roundedRect(17, 26, 20, 22, 2, 2, 'F');
  doc.setTextColor(35, 31, 107);
  doc.setFontSize(9);
  doc.text(`${student.firstName[0]}${student.lastName[0]}`, 27, 39, { align: 'center' });

  doc.setFontSize(9);
  doc.setTextColor(20, 18, 51);
  doc.text(`${student.firstName} ${student.lastName}`, 27, 54, { align: 'center' });
  doc.setFontSize(6.5);
  doc.setTextColor(91, 95, 122);
  doc.text(`ID: ${student.studentCode}`, 27, 59, { align: 'center' });
  doc.text(`${cls?.name || '—'} · ${sec?.name || '—'} · Roll ${student.rollNumber}`, 27, 64, { align: 'center' });
  doc.text(`Blood Group: ${student.bloodGroup}`, 27, 69, { align: 'center' });
  doc.text(`Emergency: ${student.emergencyContact}`, 27, 74, { align: 'center' });

  doc.setFillColor(35, 31, 107);
  doc.rect(0, 80, 54, 6, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(5);
  doc.text(settings.phone, 27, 84, { align: 'center' });

  doc.save(`IDCard_${student.studentCode}.pdf`);
}

export function downloadCertificatePdf(
  student: Student,
  cls: SchoolClass | undefined,
  sec: Section | undefined,
  certType: string,
  customNote: string,
  settings: InstituteSettings
) {
  const doc = new jsPDF({ orientation: 'landscape', format: 'a4' });
  const w = doc.internal.pageSize.getWidth();
  const h = doc.internal.pageSize.getHeight();

  doc.setDrawColor(35, 31, 107);
  doc.setLineWidth(2.5);
  doc.rect(10, 10, w - 20, h - 20);
  doc.setDrawColor(242, 92, 5);
  doc.setLineWidth(0.7);
  doc.rect(14, 14, w - 28, h - 28);

  doc.setTextColor(35, 31, 107);
  doc.setFontSize(22);
  doc.text(settings.name.toUpperCase(), w / 2, 42, { align: 'center' });
  doc.setFontSize(11);
  doc.setTextColor(91, 95, 122);
  doc.text(settings.address, w / 2, 50, { align: 'center' });

  doc.setTextColor(242, 92, 5);
  doc.setFontSize(16);
  doc.text(certType.toUpperCase(), w / 2, 74, { align: 'center' });

  doc.setTextColor(20, 18, 51);
  doc.setFontSize(13);
  doc.text('This is to certify that', w / 2, 92, { align: 'center' });
  doc.setFontSize(24);
  doc.setTextColor(35, 31, 107);
  doc.text(`${student.firstName} ${student.lastName}`, w / 2, 108, { align: 'center' });

  doc.setFontSize(11.5);
  doc.setTextColor(55, 58, 82);
  const body =
    customNote ||
    `Student ID ${student.studentCode}, Admission No. ${student.admissionNumber}, is a bona fide student of ${cls?.name || ''} (${sec?.name || ''}), Roll No. ${student.rollNumber}, at ${settings.name}. They have maintained good conduct and academic standing.`;
  const lines = doc.splitTextToSize(body, w - 70);
  doc.text(lines, w / 2, 124, { align: 'center' });

  doc.setFontSize(10);
  doc.text(`Issued On: ${new Date().toLocaleDateString()}`, 34, h - 38);
  doc.line(34, h - 44, 90, h - 44);
  doc.text(`Principal · ${settings.principalName}`, w - 34, h - 38, { align: 'right' });
  doc.line(w - 110, h - 44, w - 34, h - 44);

  doc.save(`${certType.replace(/\s+/g, '_')}_${student.studentCode}.pdf`);
}
