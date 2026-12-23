import React, { useMemo, useState } from 'react';
import { Download } from 'lucide-react';
import { useCoaching } from '../../store/CoachingContext';
import { exportCoachingExcel, exportCoachingPdfTable } from '../../utils/coachingExports';
import { indigoBtnCls, inputCls, primaryBtnCls } from '../ui/Primitives';

type CoachingReportId =
  | 'students'
  | 'monthly_collection'
  | 'unpaid'
  | 'partial'
  | 'dues'
  | 'batch_collection'
  | 'student_history';

const OPTIONS: { id: CoachingReportId; label: string }[] = [
  { id: 'students', label: 'Student List' },
  { id: 'monthly_collection', label: 'Monthly Fee Collection' },
  { id: 'unpaid', label: 'Unpaid Students' },
  { id: 'partial', label: 'Partial Payments' },
  { id: 'dues', label: 'Outstanding Dues' },
  { id: 'batch_collection', label: 'Batch-wise Collection' },
  { id: 'student_history', label: 'Student Payment History' },
];

export function CoachingReportsView() {
  const { students, batches, feeSummaries, payments, settings } = useCoaching();
  const [report, setReport] = useState<CoachingReportId>('monthly_collection');
  const [selectedStudentId, setSelectedStudentId] = useState(students[0]?.id || '');
  const c = settings.currencyCode;

  const { title, headers, rows } = useMemo(() => {
    switch (report) {
      case 'students':
        return {
          title: 'Coaching Student List',
          headers: ['Student ID', 'Name', 'Phone', 'Class', 'Batch', 'Subject', `Monthly Fee (${c})`, 'Status'],
          rows: students.map((s) => [
            s.studentCode,
            s.name,
            s.phone,
            s.classGrade,
            batches.find((b) => b.id === s.batchId)?.name || '—',
            s.subject,
            s.monthlyFee,
            s.status,
          ]),
        };
      case 'monthly_collection':
        return {
          title: 'Monthly Fee Collection Report',
          headers: ['Receipt', 'Date', 'Month', 'Student', 'Batch', 'Method', 'TrxID', `Amount (${c})`],
          rows: payments.map((p) => {
            const stu = students.find((s) => s.id === p.studentId);
            return [
              p.receiptNumber,
              p.paymentDate,
              p.monthKey,
              stu?.name || '',
              batches.find((b) => b.id === stu?.batchId)?.name || '—',
              p.method,
              p.transactionId || '—',
              p.amount,
            ];
          }),
        };
      case 'unpaid':
        return {
          title: 'Unpaid Students Report',
          headers: ['Student ID', 'Name', 'Phone', 'Batch', 'Month', `Fee (${c})`, `Due (${c})`],
          rows: feeSummaries
            .filter((f) => f.status === 'unpaid')
            .map((f) => {
              const stu = students.find((s) => s.id === f.fee.studentId);
              return [
                stu?.studentCode || '',
                stu?.name || '',
                stu?.phone || '',
                batches.find((b) => b.id === stu?.batchId)?.name || '—',
                f.fee.monthLabel,
                f.fee.feeAmount,
                f.dueAmount,
              ];
            }),
        };
      case 'partial':
        return {
          title: 'Partial Payments Report',
          headers: ['Student ID', 'Name', 'Month', `Fee (${c})`, `Paid (${c})`, `Due (${c})`],
          rows: feeSummaries
            .filter((f) => f.status === 'partial')
            .map((f) => {
              const stu = students.find((s) => s.id === f.fee.studentId);
              return [stu?.studentCode || '', stu?.name || '', f.fee.monthLabel, f.fee.feeAmount, f.paidAmount, f.dueAmount];
            }),
        };
      case 'dues':
        return {
          title: 'All Outstanding Dues Report',
          headers: ['Student ID', 'Name', 'Phone', 'Month', 'Status', `Paid (${c})`, `Due (${c})`],
          rows: feeSummaries
            .filter((f) => f.dueAmount > 0)
            .map((f) => {
              const stu = students.find((s) => s.id === f.fee.studentId);
              return [stu?.studentCode || '', stu?.name || '', stu?.phone || '', f.fee.monthLabel, f.status, f.paidAmount, f.dueAmount];
            }),
        };
      case 'batch_collection':
        return {
          title: 'Batch-wise Collection Report',
          headers: ['Batch', 'Class', 'Students', `Expected Monthly (${c})`, `Collected (${c})`, `Outstanding (${c})`],
          rows: batches.map((b) => {
            const bStudents = students.filter((s) => s.batchId === b.id);
            const ids = new Set(bStudents.map((s) => s.id));
            const expected = bStudents.filter((s) => s.status === 'active').reduce((sum, s) => sum + s.monthlyFee, 0);
            const collected = payments.filter((p) => ids.has(p.studentId)).reduce((sum, p) => sum + p.amount, 0);
            const due = feeSummaries.filter((f) => ids.has(f.fee.studentId)).reduce((sum, f) => sum + f.dueAmount, 0);
            return [b.name, b.classGrade, bStudents.length, expected, collected, due];
          }),
        };
      case 'student_history': {
        const stu = students.find((s) => s.id === selectedStudentId) || students[0];
        return {
          title: `Payment History — ${stu?.name || 'Student'}`,
          headers: ['Receipt', 'Date', 'Month', 'Method', 'Transaction ID', `Amount (${c})`, 'Notes'],
          rows: stu
            ? payments
                .filter((p) => p.studentId === stu.id)
                .map((p) => [p.receiptNumber, p.paymentDate, p.monthKey, p.method, p.transactionId || '—', p.amount, p.notes || '—'])
            : [],
        };
      }
    }
  }, [report, students, batches, feeSummaries, payments, selectedStudentId, c]);

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-[#141233]">Coaching Reports</h2>
          <p className="text-sm text-[#5B5F7A] mt-0.5">Export any coaching report directly to Excel (.xlsx) or PDF.</p>
        </div>
        <div className="flex items-center gap-2">
          <button type="button" onClick={() => exportCoachingExcel(`coaching_${report}.xlsx`, title, headers, rows)} className={indigoBtnCls}>
            <Download className="h-4 w-4" /> Excel
          </button>
          <button type="button" onClick={() => exportCoachingPdfTable(`coaching_${report}.pdf`, title, `${rows.length} row(s)`, headers, rows, settings)} className={primaryBtnCls}>
            <Download className="h-4 w-4" /> PDF
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 bg-white border border-[#E5E7F0] rounded-xl p-2">
        <div className="flex flex-wrap gap-1.5">
          {OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setReport(opt.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg whitespace-nowrap cursor-pointer ${
                report === opt.id ? 'bg-[#231F6B] text-white' : 'text-[#5B5F7A] hover:bg-[#F8F8FC]'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        {report === 'student_history' && (
          <select value={selectedStudentId} onChange={(e) => setSelectedStudentId(e.target.value)} className={`${inputCls} w-56`}>
            {students.map((s) => <option key={s.id} value={s.id}>{s.name} ({s.studentCode})</option>)}
          </select>
        )}
      </div>

      <div className="bg-white border border-[#E5E7F0] rounded-xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[#E5E7F0] flex items-center justify-between">
          <h3 className="text-sm font-semibold text-[#141233]">{title}</h3>
          <span className="text-xs text-[#5B5F7A] tabular-nums">{rows.length} record(s)</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-[#F8F8FC] text-left text-xs text-[#5B5F7A] border-b border-[#E5E7F0]">
                {headers.map((h) => <th key={h} className="px-4 py-3 whitespace-nowrap">{h}</th>)}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E7F0]">
              {rows.map((r, i) => (
                <tr key={i} className="hover:bg-[#F8F8FC]/60">
                  {r.map((cell, ci) => (
                    <td key={ci} className="px-4 py-2.5 text-xs tabular-nums whitespace-nowrap text-[#141233]">
                      {String(cell ?? '—')}
                    </td>
                  ))}
                </tr>
              ))}
              {rows.length === 0 && (
                <tr><td colSpan={headers.length} className="px-4 py-8 text-center text-xs text-[#5B5F7A]">No records match this report.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
