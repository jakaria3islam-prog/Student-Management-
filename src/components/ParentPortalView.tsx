import React, { useMemo, useState } from 'react';
import { Download } from 'lucide-react';
import { useSms } from '../store/SmsContext';
import type { Invoice, PaymentMethod } from '../types/sms';
import { downloadMarksheetPdf, downloadReceiptPdf, gradeForPercent } from '../utils/exports';
import { Avatar, Modal, StatusText, inputCls, labelCls, primaryBtnCls, secondaryBtnCls } from './ui/Primitives';

export function ParentPortalView() {
  const { db, currentUser, getLinkedChildrenIds, submitPayment } = useSms();
  const sym = db.settings.currencySymbol;

  const children = useMemo(() => {
    const linked = getLinkedChildrenIds();
    if (linked.length > 0) return db.students.filter((s) => linked.includes(s.id));
    // Admin preview shows first two students from same family to inspect portal UX
    return db.students.slice(0, 2);
  }, [db.students, getLinkedChildrenIds]);

  const [selectedId, setSelectedId] = useState(children[0]?.id || '');
  const activeChild = children.find((c) => c.id === selectedId) || children[0];
  const [payingInv, setPayingInv] = useState<Invoice | null>(null);
  const [payAmount, setPayAmount] = useState(0);
  const [payMethod, setPayMethod] = useState<PaymentMethod>('bKash');
  const [trxId, setTrxId] = useState('');

  if (!activeChild) {
    return (
      <div className="bg-white border border-[#E5E7F0] rounded-xl p-10 text-center text-sm text-[#5B5F7A]">
        No students are linked to this account yet.
      </div>
    );
  }

  const cls = db.classes.find((c) => c.id === activeChild.classId);
  const sec = db.sections.find((s) => s.id === activeChild.sectionId);
  const attendance = db.attendance.filter((a) => a.studentId === activeChild.id).sort((a, b) => b.date.localeCompare(a.date));
  const attPct =
    attendance.length > 0
      ? Math.round((attendance.filter((a) => a.status === 'present' || a.status === 'late').length / attendance.length) * 100)
      : 0;
  const invoices = db.invoices.filter((i) => i.studentId === activeChild.id);
  const payments = db.payments.filter((p) => p.studentId === activeChild.id);
  const outstanding = invoices.reduce((sum, i) => sum + Math.max(0, i.totalAmount - i.paidAmount), 0);
  const publishedExams = db.exams.filter((e) => e.isPublished && e.classIds.includes(activeChild.classId));
  const classSubjects = db.subjects.filter((s) => s.classId === activeChild.classId);
  const relevantNotices = db.notices.filter(
    (n) =>
      n.audience === 'all' ||
      (n.audience === 'class' && n.targetClassId === activeChild.classId) ||
      (n.audience === 'student' && n.targetStudentId === activeChild.id)
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-[#141233]">
            {currentUser.role === 'student' ? 'Student Portal' : 'Parent / Guardian Portal'}
          </h2>
          <p className="text-sm text-[#5B5F7A] mt-0.5">
            Access strictly scoped to linked student record(s). Online payments await accountant verification.
          </p>
        </div>
        {children.length > 1 && (
          <div className="flex items-center gap-1 p-1 bg-white border border-[#E5E7F0] rounded-lg">
            {children.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setSelectedId(c.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                  activeChild.id === c.id ? 'bg-[#231F6B] text-white' : 'text-[#5B5F7A]'
                }`}
              >
                {c.firstName} {c.lastName}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Child summary */}
      <div className="bg-white border border-[#E5E7F0] rounded-xl p-5 flex flex-wrap items-center justify-between gap-6">
        <div className="flex items-center gap-4">
          <Avatar src={activeChild.photo} name={`${activeChild.firstName} ${activeChild.lastName}`} size="xl" />
          <div>
            <h3 className="text-lg font-bold text-[#141233]">{activeChild.firstName} {activeChild.lastName}</h3>
            <p className="text-xs text-[#5B5F7A] mt-0.5">
              ID: <span className="font-mono">{activeChild.studentCode}</span> · {cls?.name} · {sec?.name} · Roll {activeChild.rollNumber}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-8 text-sm">
          <div>
            <p className="text-xs text-[#5B5F7A]">Attendance</p>
            <p className="text-xl font-bold text-[#231F6B] tabular-nums">{attPct}%</p>
          </div>
          <div>
            <p className="text-xs text-[#5B5F7A]">Outstanding Due</p>
            <p className="text-xl font-bold text-[#F25C05] tabular-nums">{sym}{outstanding.toLocaleString()}</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
        {/* Fees & Dues */}
        <div className="bg-white border border-[#E5E7F0] rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-[#E5E7F0]">
            <h3 className="text-sm font-semibold text-[#141233]">Fee Invoices & Dues</h3>
          </div>
          <div className="divide-y divide-[#E5E7F0]">
            {invoices.map((inv) => {
              const due = Math.max(0, inv.totalAmount - inv.paidAmount);
              return (
                <div key={inv.id} className="px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-medium text-[#141233]">{inv.title}</p>
                    <p className="text-xs text-[#5B5F7A] font-mono">
                      {inv.invoiceNumber} · Due {inv.dueDate}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="text-right">
                      <p className="text-sm font-semibold tabular-nums">{sym}{due.toLocaleString()} due</p>
                      <StatusText label={inv.status.toUpperCase()} tone={inv.status === 'paid' ? 'success' : inv.status === 'partial' ? 'warning' : 'danger'} />
                    </div>
                    {due > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          setPayingInv(inv);
                          setPayAmount(due);
                          setTrxId('');
                        }}
                        className={primaryBtnCls}
                      >
                        Submit TrxID
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
            {invoices.length === 0 && <p className="p-6 text-center text-xs text-[#5B5F7A]">No invoices issued.</p>}
          </div>
        </div>

        {/* Receipts */}
        <div className="bg-white border border-[#E5E7F0] rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-[#E5E7F0]">
            <h3 className="text-sm font-semibold text-[#141233]">Payment History & Receipts</h3>
          </div>
          <div className="divide-y divide-[#E5E7F0]">
            {payments.map((p) => {
              const inv = db.invoices.find((i) => i.id === p.invoiceId);
              return (
                <div key={p.id} className="px-5 py-3.5 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-medium text-[#141233] font-mono">{p.receiptNumber}</p>
                    <p className="text-xs text-[#5B5F7A]">{p.method} · {p.transactionId} · {p.paymentDate}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="text-right">
                      <p className="text-sm font-semibold tabular-nums">{sym}{p.amount.toLocaleString()}</p>
                      <StatusText
                        label={p.verificationStatus.replace('_', ' ')}
                        tone={p.verificationStatus === 'verified' ? 'success' : p.verificationStatus === 'rejected' ? 'danger' : 'warning'}
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => downloadReceiptPdf(p, inv, activeChild, cls, db.settings)}
                      className="p-1.5 rounded-lg text-[#5B5F7A] hover:text-[#231F6B] hover:bg-[#EFEFFA] cursor-pointer"
                      aria-label="Download receipt"
                    >
                      <Download className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              );
            })}
            {payments.length === 0 && <p className="p-6 text-center text-xs text-[#5B5F7A]">No payment receipts yet.</p>}
          </div>
        </div>

        {/* Published Results */}
        <div className="bg-white border border-[#E5E7F0] rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-[#E5E7F0]">
            <h3 className="text-sm font-semibold text-[#141233]">Published Examination Results</h3>
          </div>
          <div className="divide-y divide-[#E5E7F0]">
            {publishedExams.map((ex) => {
              const exMarks = db.marks.filter((m) => m.examId === ex.id && m.studentId === activeChild.id);
              const total = exMarks.reduce((s, m) => s + m.total, 0);
              const full = classSubjects.reduce((s, sub) => s + sub.fullMarks, 0);
              const pct = full > 0 ? Math.round((total / full) * 100) : 0;
              const g = gradeForPercent(pct, db.gradingRules);
              return (
                <div key={ex.id} className="px-5 py-4 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-[#141233]">{ex.name}</p>
                    <p className="text-xs text-[#5B5F7A] tabular-nums">
                      Score: {total}/{full} ({pct}%) · Grade {g.grade} · GPA {g.gpa.toFixed(2)}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => downloadMarksheetPdf(activeChild, ex, cls, sec, classSubjects, exMarks, db.gradingRules, null, db.settings)}
                    className={secondaryBtnCls}
                  >
                    <Download className="h-3.5 w-3.5" /> Marksheet
                  </button>
                </div>
              );
            })}
            {publishedExams.length === 0 && <p className="p-6 text-center text-xs text-[#5B5F7A]">No published results available.</p>}
          </div>
        </div>

        {/* Notices */}
        <div className="bg-white border border-[#E5E7F0] rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-[#E5E7F0]">
            <h3 className="text-sm font-semibold text-[#141233]">Notices & Announcements</h3>
          </div>
          <div className="divide-y divide-[#E5E7F0]">
            {relevantNotices.slice(0, 4).map((n) => (
              <div key={n.id} className="px-5 py-3.5">
                <p className="text-sm font-semibold text-[#141233]">{n.title}</p>
                <p className="text-xs text-[#5B5F7A] mt-1 line-clamp-2">{n.body}</p>
                <p className="text-[11px] text-[#8E93AE] mt-1">{n.publishDate} · {n.createdByName}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Submit Payment with TrxID Modal */}
      <Modal
        open={Boolean(payingInv)}
        onClose={() => setPayingInv(null)}
        title={`Submit Payment Reference — ${payingInv?.invoiceNumber || ''}`}
        subtitle="Payments submitted here stay Pending Verification until verified by the accounts office."
        maxWidth="max-w-md"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!payingInv || !trxId.trim()) return;
            submitPayment({
              invoiceId: payingInv.id,
              amount: Number(payAmount),
              method: payMethod,
              transactionId: trxId.trim(),
              paymentDate: new Date().toISOString().slice(0, 10),
              verifyImmediately: false,
            });
            setPayingInv(null);
          }}
          className="space-y-4"
        >
          <div><label className={labelCls}>Amount Paid ({db.settings.currencyCode})</label><input type="number" min={1} required value={payAmount} onChange={(e) => setPayAmount(Number(e.target.value))} className={`${inputCls} tabular-nums`} /></div>
          <div>
            <label className={labelCls}>Payment Method</label>
            <select value={payMethod} onChange={(e) => setPayMethod(e.target.value as PaymentMethod)} className={inputCls}>
              <option>bKash</option>
              <option>Nagad</option>
              <option>Bank Transfer</option>
              <option>Other</option>
            </select>
          </div>
          <div><label className={labelCls}>Transaction ID *</label><input required value={trxId} onChange={(e) => setTrxId(e.target.value)} placeholder="Enter bKash / Nagad / Bank TrxID" className={inputCls} /></div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setPayingInv(null)} className={secondaryBtnCls}>Cancel</button>
            <button type="submit" className={primaryBtnCls}>Submit for Verification</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
