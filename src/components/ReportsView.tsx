import React, { useMemo, useState } from 'react';
import { Download } from 'lucide-react';
import { useSms } from '../store/SmsContext';
import { exportTableToPdf, exportToCsv, exportToExcel, gradeForPercent } from '../utils/exports';
import { indigoBtnCls, primaryBtnCls, secondaryBtnCls } from './ui/Primitives';

type ReportType =
  | 'students'
  | 'admissions'
  | 'attendance'
  | 'fee_collection'
  | 'dues'
  | 'exam_results'
  | 'teachers'
  | 'class_summary';

const REPORT_OPTIONS: { id: ReportType; label: string }[] = [
  { id: 'students', label: 'Student List' },
  { id: 'admissions', label: 'Admission Report' },
  { id: 'attendance', label: 'Attendance Report' },
  { id: 'fee_collection', label: 'Fee Collection (Verified)' },
  { id: 'dues', label: 'Due Payment Report' },
  { id: 'exam_results', label: 'Examination Results' },
  { id: 'teachers', label: 'Teacher Report' },
  { id: 'class_summary', label: 'Class-wise Report' },
];

export function ReportsView() {
  const { db } = useSms();
  const [report, setReport] = useState<ReportType>('students');
  const sym = db.settings.currencySymbol;

  const { title, headers, rows } = useMemo(() => {
    switch (report) {
      case 'students':
        return {
          title: 'Student Directory Report',
          headers: ['ID', 'Name', 'Class', 'Section', 'Roll', 'Gender', 'Status', 'Guardian Phone'],
          rows: db.students.map((s) => [
            s.studentCode,
            `${s.firstName} ${s.lastName}`,
            db.classes.find((c) => c.id === s.classId)?.name || '',
            db.sections.find((x) => x.id === s.sectionId)?.name || '',
            s.rollNumber,
            s.gender,
            s.status,
            db.guardians.find((g) => g.id === s.guardianId)?.phone || '',
          ]),
        };
      case 'admissions':
        return {
          title: 'Admission Report',
          headers: ['Admission No', 'Date', 'Student', 'Class', 'Previous School', 'Scholarship %'],
          rows: [...db.students]
            .sort((a, b) => b.admissionDate.localeCompare(a.admissionDate))
            .map((s) => [
              s.admissionNumber,
              s.admissionDate,
              `${s.firstName} ${s.lastName}`,
              db.classes.find((c) => c.id === s.classId)?.name || '',
              s.previousSchool || '—',
              s.scholarshipPercent,
            ]),
        };
      case 'attendance':
        return {
          title: 'Overall Attendance Report',
          headers: ['Student ID', 'Student', 'Class', 'Present', 'Absent', 'Late', 'Leave', 'Attendance %'],
          rows: db.students.map((s) => {
            const recs = db.attendance.filter((a) => a.studentId === s.id);
            const p = recs.filter((a) => a.status === 'present').length;
            const ab = recs.filter((a) => a.status === 'absent').length;
            const lt = recs.filter((a) => a.status === 'late').length;
            const lv = recs.filter((a) => a.status === 'leave').length;
            const pct = recs.length > 0 ? Math.round(((p + lt) / recs.length) * 100) : 0;
            return [s.studentCode, `${s.firstName} ${s.lastName}`, db.classes.find((c) => c.id === s.classId)?.name || '', p, ab, lt, lv, `${pct}%`];
          }),
        };
      case 'fee_collection':
        return {
          title: 'Verified Fee Collection Report',
          headers: ['Receipt', 'Date', 'Student', 'Method', 'Transaction ID', 'Status', `Amount (${db.settings.currencyCode})`],
          rows: db.payments
            .filter((p) => p.verificationStatus === 'verified')
            .map((p) => {
              const s = db.students.find((x) => x.id === p.studentId);
              return [p.receiptNumber, p.paymentDate, s ? `${s.firstName} ${s.lastName}` : '', p.method, p.transactionId, 'Verified', p.amount];
            }),
        };
      case 'dues':
        return {
          title: 'Outstanding Due Payments Report',
          headers: ['Invoice', 'Student', 'Title', 'Due Date', 'Total', 'Verified Paid', 'Balance Due', 'Status'],
          rows: db.invoices
            .filter((i) => i.totalAmount - i.paidAmount > 0)
            .map((i) => {
              const s = db.students.find((x) => x.id === i.studentId);
              return [i.invoiceNumber, s ? `${s.firstName} ${s.lastName}` : '', i.title, i.dueDate, i.totalAmount, i.paidAmount, i.totalAmount - i.paidAmount, i.status];
            }),
        };
      case 'exam_results':
        return {
          title: 'Examination Marks & Grades Report',
          headers: ['Exam', 'Student', 'Subject', 'Written', 'MCQ', 'Practical', 'Total', 'Grade'],
          rows: db.marks.map((m) => {
            const ex = db.exams.find((e) => e.id === m.examId);
            const s = db.students.find((x) => x.id === m.studentId);
            const sub = db.subjects.find((x) => x.id === m.subjectId);
            const pct = sub && sub.fullMarks > 0 ? Math.round((m.total / sub.fullMarks) * 100) : m.total;
            return [ex?.name || '', s ? `${s.firstName} ${s.lastName}` : '', sub?.name || '', m.written, m.mcq, m.practical, m.total, gradeForPercent(pct, db.gradingRules).grade];
          }),
        };
      case 'teachers':
        return {
          title: 'Teacher Directory Report',
          headers: ['Code', 'Name', 'Designation', 'Department', 'Email', 'Phone', 'Status'],
          rows: db.teachers.map((t) => [
            t.employeeCode,
            t.name,
            t.designation,
            db.departments.find((d) => d.id === t.departmentId)?.name || '',
            t.email,
            t.phone,
            t.status,
          ]),
        };
      case 'class_summary':
        return {
          title: 'Class-wise Summary Report',
          headers: ['Class', 'Students', 'Active', 'Sections', 'Subjects', `Monthly Tuition (${sym})`],
          rows: db.classes.map((c) => {
            const stus = db.students.filter((s) => s.classId === c.id);
            return [
              c.name,
              stus.length,
              stus.filter((s) => s.status === 'active').length,
              db.sections.filter((s) => s.classId === c.id).length,
              db.subjects.filter((s) => s.classId === c.id).length,
              c.monthlyFee,
            ];
          }),
        };
    }
  }, [report, db, sym]);

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-[#141233]">Reports & Analytics</h2>
          <p className="text-sm text-[#5B5F7A] mt-0.5">Live institutional reports exportable to CSV, Excel (.xlsx), and PDF.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={() => exportToCsv(`${report}_report.csv`, headers, rows)} className={secondaryBtnCls}>
            <Download className="h-4 w-4" /> CSV
          </button>
          <button type="button" onClick={() => exportToExcel(`${report}_report.xlsx`, title, headers, rows)} className={indigoBtnCls}>
            <Download className="h-4 w-4" /> Excel
          </button>
          <button type="button" onClick={() => exportTableToPdf(`${report}_report.pdf`, title, `${rows.length} record(s)`, headers, rows, db.settings)} className={primaryBtnCls}>
            <Download className="h-4 w-4" /> PDF
          </button>
        </div>
      </div>

      <div className="flex flex-wrap gap-1.5 bg-white border border-[#E5E7F0] rounded-xl p-2">
        {REPORT_OPTIONS.map((opt) => (
          <button
            key={opt.id}
            type="button"
            onClick={() => setReport(opt.id)}
            className={`px-3 py-1.5 text-xs font-medium rounded-lg whitespace-nowrap cursor-pointer transition-colors ${
              report === opt.id ? 'bg-[#231F6B] text-white' : 'text-[#5B5F7A] hover:bg-[#F8F8FC]'
            }`}
          >
            {opt.label}
          </button>
        ))}
      </div>

      <div className="bg-white border border-[#E5E7F0] rounded-xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[#E5E7F0] flex items-center justify-between">
          <h3 className="text-sm font-semibold text-[#141233]">{title}</h3>
          <span className="text-xs text-[#5B5F7A] tabular-nums">{rows.length} rows</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-[#F8F8FC] text-left text-xs text-[#5B5F7A] border-b border-[#E5E7F0]">
                {headers.map((h) => (
                  <th key={h} className="px-4 py-3 whitespace-nowrap">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E7F0]">
              {rows.map((r, i) => (
                <tr key={i} className="hover:bg-[#F8F8FC]/60">
                  {r.map((cell, ci) => (
                    <td key={ci} className="px-4 py-2.5 text-xs text-[#141233] tabular-nums whitespace-nowrap">
                      {String(cell ?? '—')}
                    </td>
                  ))}
                </tr>
              ))}
              {rows.length === 0 && (
                <tr><td colSpan={headers.length} className="px-4 py-8 text-center text-xs text-[#5B5F7A]">No records available for this report.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
