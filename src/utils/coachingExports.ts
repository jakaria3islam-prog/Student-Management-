import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import * as XLSX from 'xlsx';
import type {
  CoachingBatch,
  CoachingPayment,
  CoachingSettings,
  CoachingStudent,
  ComputedFeeSummary,
} from '../types/coaching';

export function exportCoachingExcel(
  filename: string,
  sheetName: string,
  headers: string[],
  rows: (string | number)[][]
) {
  const ws = XLSX.utils.aoa_to_sheet([headers, ...rows]);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, sheetName.slice(0, 31));
  XLSX.writeFile(wb, filename.endsWith('.xlsx') ? filename : `${filename}.xlsx`);
}

export function exportCoachingPdfTable(
  filename: string,
  title: string,
  subtitle: string,
  headers: string[],
  rows: (string | number)[][],
  settings: CoachingSettings
) {
  const doc = new jsPDF({ orientation: headers.length > 6 ? 'landscape' : 'portrait' });
  const w = doc.internal.pageSize.getWidth();
  doc.setFillColor(35, 31, 107);
  doc.rect(0, 0, w, 24, 'F');
  doc.setFillColor(242, 92, 5);
  doc.rect(0, 24, w, 1.5, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(13);
  doc.text(settings.centerName, 14, 11);
  doc.setFontSize(8.5);
  doc.text(`${title}  ·  ${subtitle}`, 14, 18);

  autoTable(doc, {
    startY: 31,
    head: [headers],
    body: rows.map((r) => r.map((c) => String(c ?? ''))),
    styles: { fontSize: 8.5, cellPadding: 2.5 },
    headStyles: { fillColor: [35, 31, 107], textColor: 255 },
    alternateRowStyles: { fillColor: [248, 248, 252] },
  });

  doc.setFontSize(8);
  doc.setTextColor(120, 124, 148);
  doc.text(`Generated ${new Date().toLocaleString()} · ${settings.phone}`, 14, doc.internal.pageSize.getHeight() - 8);
  doc.save(filename.endsWith('.pdf') ? filename : `${filename}.pdf`);
}

export function downloadCoachingReceiptPdf(
  payment: CoachingPayment,
  feeSummary: ComputedFeeSummary | undefined,
  student: CoachingStudent,
  batch: CoachingBatch | undefined,
  settings: CoachingSettings
) {
  const doc = new jsPDF({ format: 'a5', orientation: 'landscape' });
  const w = doc.internal.pageSize.getWidth();
  const c = settings.currencyCode;

  doc.setFillColor(35, 31, 107);
  doc.rect(0, 0, w, 26, 'F');
  doc.setFillColor(242, 92, 5);
  doc.rect(0, 26, w, 1.5, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(13.5);
  doc.text(settings.centerName, 12, 11);
  doc.setFontSize(8);
  doc.text('TUITION FEE PAYMENT RECEIPT', 12, 19);
  doc.setFontSize(10);
  doc.text(payment.receiptNumber, w - 12, 13, { align: 'right' });
  doc.setFontSize(8);
  doc.text(`Date: ${payment.paymentDate}`, w - 12, 19, { align: 'right' });

  doc.setTextColor(20, 18, 51);
  doc.setFontSize(9.5);
  doc.text(`Student Name: ${student.name}`, 12, 38);
  doc.text(`Student ID: ${student.studentCode}`, 12, 45);
  doc.text(`Batch: ${batch?.name || '—'} · ${student.classGrade}`, 12, 52);

  doc.text(`Payment Month: ${feeSummary?.fee.monthLabel || payment.monthKey}`, w - 12, 38, { align: 'right' });
  doc.text(`Method: ${payment.method}`, w - 12, 45, { align: 'right' });
  doc.text(`Transaction ID: ${payment.transactionId || 'N/A'}`, w - 12, 52, { align: 'right' });

  const remainingDue = feeSummary ? feeSummary.dueAmount : 0;
  doc.setFillColor(248, 248, 252);
  doc.rect(12, 60, w - 24, 24, 'F');
  doc.setDrawColor(229, 231, 240);
  doc.rect(12, 60, w - 24, 24);

  doc.setFontSize(12);
  doc.setTextColor(21, 128, 61);
  doc.text(`Paid Amount: ${c} ${payment.amount.toLocaleString()}`, 18, 70);

  doc.setFontSize(10);
  doc.setTextColor(remainingDue > 0 ? 242 : 21, remainingDue > 0 ? 92 : 128, remainingDue > 0 ? 5 : 61);
  doc.text(`Remaining Due: ${c} ${remainingDue.toLocaleString()}`, w - 18, 70, { align: 'right' });

  doc.setFontSize(8.5);
  doc.setTextColor(91, 95, 122);
  const statusTxt = remainingDue === 0 ? 'PAID IN FULL' : 'PARTIAL PAYMENT';
  doc.text(`Monthly Fee Status: ${statusTxt}`, 18, 78);
  if (feeSummary) {
    doc.text(`Total Monthly Fee: ${c} ${feeSummary.fee.feeAmount.toLocaleString()}`, w - 18, 78, { align: 'right' });
  }

  if (payment.notes) {
    doc.setFontSize(8);
    doc.setTextColor(91, 95, 122);
    doc.text(`Notes: ${payment.notes}`, 12, 95);
  }

  doc.setDrawColor(165, 172, 198);
  doc.line(w - 60, 114, w - 12, 114);
  doc.setFontSize(8);
  doc.text('Authorized Signature', w - 36, 120, { align: 'center' });
  doc.text(`${settings.address} · ${settings.phone}`, 12, 120);

  doc.save(`${payment.receiptNumber}.pdf`);
}
