import React, { useMemo, useState } from 'react';
import { Check, Download, Plus, X } from 'lucide-react';
import { useSms } from '../store/SmsContext';
import type { FeeCategory, Invoice, PaymentMethod } from '../types/sms';
import { downloadInvoicePdf, downloadReceiptPdf } from '../utils/exports';
import { Modal, StatusText, indigoBtnCls, inputCls, labelCls, primaryBtnCls, secondaryBtnCls } from './ui/Primitives';

const CATEGORIES: FeeCategory[] = [
  'Admission Fee',
  'Monthly Tuition Fee',
  'Examination Fee',
  'Registration Fee',
  'Other Fees',
];

const METHODS: PaymentMethod[] = ['Cash', 'bKash', 'Nagad', 'Bank Transfer', 'Other'];

export function FeesView() {
  const {
    db,
    can,
    addFeeStructure,
    generateClassInvoices,
    createStudentInvoice,
    submitPayment,
    verifyPayment,
  } = useSms();
  const sym = db.settings.currencySymbol;
  const [tab, setTab] = useState<'invoices' | 'verification' | 'structures'>('invoices');
  const [statusFilter, setStatusFilter] = useState('all');

  // Modals
  const [payModalInv, setPayModalInv] = useState<Invoice | null>(null);
  const [payAmount, setPayAmount] = useState(0);
  const [payMethod, setPayMethod] = useState<PaymentMethod>('bKash');
  const [payTrx, setPayTrx] = useState('');
  const [payNotes, setPayNotes] = useState('');
  const [verifyNow, setVerifyNow] = useState(false);

  const [invModalOpen, setInvModalOpen] = useState(false);
  const [invStuId, setInvStuId] = useState(db.students[0]?.id || '');
  const [invCategory, setInvCategory] = useState<FeeCategory>('Monthly Tuition Fee');
  const [invTitle, setInvTitle] = useState('Monthly Tuition Fee');
  const [invMonth, setInvMonth] = useState('January 2027');
  const [invDue, setInvDue] = useState('2027-01-10');
  const [invSubtotal, setInvSubtotal] = useState(4200);
  const [invDiscount, setInvDiscount] = useState(0);

  // Fee structure form
  const [fsTitle, setFsTitle] = useState('');
  const [fsCat, setFsCat] = useState<FeeCategory>('Monthly Tuition Fee');
  const [fsClass, setFsClass] = useState(db.classes[0]?.id || '');
  const [fsAmount, setFsAmount] = useState(4000);
  const [genMonth, setGenMonth] = useState('January 2027');
  const [genDue, setGenDue] = useState('2027-01-10');

  const pendingPayments = useMemo(
    () => db.payments.filter((p) => p.verificationStatus === 'pending_verification'),
    [db.payments]
  );

  const totalVerified = useMemo(
    () => db.payments.filter((p) => p.verificationStatus === 'verified').reduce((s, p) => s + p.amount, 0),
    [db.payments]
  );

  const totalOutstanding = useMemo(
    () => db.invoices.reduce((s, i) => s + Math.max(0, i.totalAmount - i.paidAmount), 0),
    [db.invoices]
  );

  const filteredInvoices = db.invoices.filter((i) => statusFilter === 'all' || i.status === statusFilter);

  const openPaymentModal = (inv: Invoice) => {
    setPayModalInv(inv);
    setPayAmount(Math.max(0, inv.totalAmount - inv.paidAmount));
    setPayMethod('bKash');
    setPayTrx('');
    setPayNotes('');
    setVerifyNow(false);
  };

  const handleRecordPayment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!payModalInv || payAmount <= 0) return;
    submitPayment({
      invoiceId: payModalInv.id,
      amount: Number(payAmount),
      method: payMethod,
      transactionId: payTrx,
      paymentDate: new Date().toISOString().slice(0, 10),
      notes: payNotes,
      verifyImmediately: verifyNow && can('fees:verify'),
    });
    setPayModalInv(null);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-[#141233]">Fees & Payment Management</h2>
          <p className="text-sm text-[#5B5F7A] mt-0.5">
            Submitted transaction IDs remain Pending Verification until reviewed by an accountant.
          </p>
        </div>
        {can('fees:manage') && (
          <button type="button" onClick={() => setInvModalOpen(true)} className={primaryBtnCls}>
            <Plus className="h-4 w-4" /> Create Invoice
          </button>
        )}
      </div>

      {/* Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white border border-[#E5E7F0] rounded-xl p-4">
          <p className="text-xs text-[#5B5F7A]">Verified Collected</p>
          <p className="text-2xl font-bold text-[#15803D] tabular-nums mt-1">{sym}{totalVerified.toLocaleString()}</p>
        </div>
        <div className="bg-white border border-[#E5E7F0] rounded-xl p-4">
          <p className="text-xs text-[#5B5F7A]">Outstanding Dues</p>
          <p className="text-2xl font-bold text-[#141233] tabular-nums mt-1">{sym}{totalOutstanding.toLocaleString()}</p>
        </div>
        <div className="bg-white border border-[#E5E7F0] rounded-xl p-4">
          <p className="text-xs text-[#5B5F7A]">Pending Verification</p>
          <p className="text-2xl font-bold text-[#F25C05] tabular-nums mt-1">{pendingPayments.length}</p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 bg-white border border-[#E5E7F0] rounded-lg">
          {[
            { id: 'invoices' as const, label: 'Invoices' },
            { id: 'verification' as const, label: `Payments & Verification (${pendingPayments.length})` },
            { id: 'structures' as const, label: 'Fee Structures' },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap cursor-pointer ${
                tab === t.id ? 'bg-[#231F6B] text-white' : 'text-[#5B5F7A]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {tab === 'invoices' && (
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className={`${inputCls} w-40`}>
            <option value="all">All Status</option>
            <option value="paid">Paid</option>
            <option value="partial">Partial</option>
            <option value="unpaid">Unpaid</option>
            <option value="overdue">Overdue</option>
          </select>
        )}
      </div>

      {tab === 'invoices' && (
        <div className="bg-white border border-[#E5E7F0] rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-[#F8F8FC] text-left text-xs text-[#5B5F7A] border-b border-[#E5E7F0]">
                  <th className="px-5 py-3">Invoice</th>
                  <th className="px-4 py-3">Student</th>
                  <th className="px-4 py-3">Fee Item</th>
                  <th className="px-4 py-3">Due Date</th>
                  <th className="px-4 py-3 text-right">Total</th>
                  <th className="px-4 py-3 text-right">Verified Paid</th>
                  <th className="px-4 py-3 text-right">Due</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E7F0]">
                {filteredInvoices.map((inv) => {
                  const stu = db.students.find((s) => s.id === inv.studentId);
                  const cls = db.classes.find((c) => c.id === inv.classId);
                  const sec = db.sections.find((s) => s.id === stu?.sectionId);
                  const due = Math.max(0, inv.totalAmount - inv.paidAmount);
                  const invPayments = db.payments.filter((p) => p.invoiceId === inv.id);
                  return (
                    <tr key={inv.id} className="hover:bg-[#F8F8FC]/60">
                      <td className="px-5 py-3 font-mono text-xs whitespace-nowrap">{inv.invoiceNumber}</td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <p className="font-medium text-[#141233]">{stu ? `${stu.firstName} ${stu.lastName}` : '—'}</p>
                        <p className="text-xs text-[#5B5F7A]">{cls?.name || ''}</p>
                      </td>
                      <td className="px-4 py-3 text-xs text-[#5B5F7A]">{inv.title}</td>
                      <td className="px-4 py-3 tabular-nums text-xs text-[#5B5F7A] whitespace-nowrap">{inv.dueDate}</td>
                      <td className="px-4 py-3 text-right tabular-nums">{sym}{inv.totalAmount.toLocaleString()}</td>
                      <td className="px-4 py-3 text-right tabular-nums text-[#15803D]">{sym}{inv.paidAmount.toLocaleString()}</td>
                      <td className="px-4 py-3 text-right tabular-nums font-semibold">{sym}{due.toLocaleString()}</td>
                      <td className="px-4 py-3">
                        <StatusText
                          label={inv.status.toUpperCase()}
                          tone={inv.status === 'paid' ? 'success' : inv.status === 'partial' ? 'warning' : 'danger'}
                        />
                      </td>
                      <td className="px-5 py-3">
                        <div className="flex items-center justify-end gap-1.5">
                          {due > 0 && can('fees:manage') && (
                            <button
                              type="button"
                              onClick={() => openPaymentModal(inv)}
                              className="px-2.5 py-1 text-xs font-medium rounded-md bg-[#231F6B] text-white hover:bg-[#191650] whitespace-nowrap cursor-pointer"
                            >
                              Record Pay
                            </button>
                          )}
                          {stu && (
                            <button
                              type="button"
                              onClick={() => downloadInvoicePdf(inv, stu, cls, sec, invPayments, db.settings)}
                              className="p-1.5 rounded-md text-[#5B5F7A] hover:text-[#231F6B] hover:bg-[#EFEFFA] cursor-pointer"
                              title="Download PDF Invoice"
                              aria-label="Download PDF Invoice"
                            >
                              <Download className="h-4 w-4" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'verification' && (
        <div className="bg-white border border-[#E5E7F0] rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-[#F8F8FC] text-left text-xs text-[#5B5F7A] border-b border-[#E5E7F0]">
                  <th className="px-5 py-3">Receipt</th>
                  <th className="px-4 py-3">Student</th>
                  <th className="px-4 py-3">Method & TrxID</th>
                  <th className="px-4 py-3">Submitted By</th>
                  <th className="px-4 py-3 text-right">Amount</th>
                  <th className="px-4 py-3">Verification</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E7F0]">
                {db.payments.map((p) => {
                  const stu = db.students.find((s) => s.id === p.studentId);
                  const inv = db.invoices.find((i) => i.id === p.invoiceId);
                  const cls = db.classes.find((c) => c.id === stu?.classId);
                  return (
                    <tr key={p.id}>
                      <td className="px-5 py-3 font-mono text-xs">{p.receiptNumber}</td>
                      <td className="px-4 py-3">
                        <p className="font-medium text-[#141233]">{stu ? `${stu.firstName} ${stu.lastName}` : '—'}</p>
                        <p className="text-xs text-[#5B5F7A] font-mono">{inv?.invoiceNumber}</p>
                      </td>
                      <td className="px-4 py-3 text-xs">
                        <p className="font-medium text-[#141233]">{p.method}</p>
                        <p className="font-mono text-[#5B5F7A]">{p.transactionId}</p>
                      </td>
                      <td className="px-4 py-3 text-xs text-[#5B5F7A] capitalize">{p.submittedByRole.replace('_', ' ')}</td>
                      <td className="px-4 py-3 text-right tabular-nums font-semibold">{sym}{p.amount.toLocaleString()}</td>
                      <td className="px-4 py-3">
                        <StatusText
                          label={p.verificationStatus.replace('_', ' ').toUpperCase()}
                          tone={p.verificationStatus === 'verified' ? 'success' : p.verificationStatus === 'rejected' ? 'danger' : 'warning'}
                        />
                      </td>
                      <td className="px-5 py-3">
                        <div className="flex items-center justify-end gap-1.5">
                          {p.verificationStatus === 'pending_verification' && can('fees:verify') && (
                            <>
                              <button
                                type="button"
                                onClick={() => verifyPayment(p.id, 'verified')}
                                className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-md bg-[#16A34A] text-white hover:bg-[#15803D] cursor-pointer"
                              >
                                <Check className="h-3.5 w-3.5" /> Verify
                              </button>
                              <button
                                type="button"
                                onClick={() => verifyPayment(p.id, 'rejected')}
                                className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-md border border-[#FECACA] text-[#DC2626] hover:bg-[#FEF2F2] cursor-pointer"
                              >
                                <X className="h-3.5 w-3.5" /> Reject
                              </button>
                            </>
                          )}
                          {stu && (
                            <button
                              type="button"
                              onClick={() => downloadReceiptPdf(p, inv, stu, cls, db.settings)}
                              className="p-1.5 rounded-md text-[#5B5F7A] hover:text-[#231F6B] hover:bg-[#EFEFFA] cursor-pointer"
                              title="Download Receipt PDF"
                              aria-label="Download Receipt PDF"
                            >
                              <Download className="h-4 w-4" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'structures' && (
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
          <div className="xl:col-span-2 bg-white border border-[#E5E7F0] rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-[#E5E7F0] flex flex-wrap items-center justify-between gap-3">
              <h3 className="text-sm font-semibold text-[#141233]">Fee Structures</h3>
              <div className="flex items-center gap-2 text-xs">
                <input value={genMonth} onChange={(e) => setGenMonth(e.target.value)} className="px-2.5 py-1.5 rounded-lg border border-[#E5E7F0] w-32" />
                <input type="date" value={genDue} onChange={(e) => setGenDue(e.target.value)} className="px-2.5 py-1.5 rounded-lg border border-[#E5E7F0]" />
              </div>
            </div>
            <div className="divide-y divide-[#E5E7F0]">
              {db.feeStructures.map((fs) => {
                const cls = db.classes.find((c) => c.id === fs.classId);
                return (
                  <div key={fs.id} className="px-5 py-4 flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="font-semibold text-sm text-[#141233]">{fs.title}</p>
                      <p className="text-xs text-[#5B5F7A]">{fs.category} · {cls?.name || '—'} · <span className="tabular-nums">{sym}{fs.amount.toLocaleString()}</span></p>
                    </div>
                    {can('fees:manage') && (
                      <button
                        type="button"
                        onClick={() => generateClassInvoices(fs.id, genMonth, genDue)}
                        className={indigoBtnCls}
                      >
                        Generate Class Invoices
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {can('fees:manage') && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!fsTitle.trim()) return;
                addFeeStructure({
                  title: fsTitle.trim(),
                  category: fsCat,
                  classId: fsClass,
                  sessionId: db.sessions.find((s) => s.isCurrent)?.id || 'ses-2026',
                  amount: Number(fsAmount),
                  dueDayOfMonth: 10,
                  isRecurring: fsCat === 'Monthly Tuition Fee',
                });
                setFsTitle('');
              }}
              className="bg-white border border-[#E5E7F0] rounded-xl p-5 space-y-3 self-start"
            >
              <h3 className="text-sm font-semibold text-[#141233]">New Fee Structure</h3>
              <div><label className={labelCls}>Title</label><input required value={fsTitle} onChange={(e) => setFsTitle(e.target.value)} placeholder="e.g. Lab Maintenance Fee" className={inputCls} /></div>
              <div><label className={labelCls}>Category</label><select value={fsCat} onChange={(e) => setFsCat(e.target.value as FeeCategory)} className={inputCls}>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select></div>
              <div><label className={labelCls}>Class</label><select value={fsClass} onChange={(e) => setFsClass(e.target.value)} className={inputCls}>{db.classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></div>
              <div><label className={labelCls}>Amount ({db.settings.currencyCode})</label><input type="number" min={0} value={fsAmount} onChange={(e) => setFsAmount(Number(e.target.value))} className={`${inputCls} tabular-nums`} /></div>
              <button type="submit" className={`${primaryBtnCls} w-full`}>Save Fee Structure</button>
            </form>
          )}
        </div>
      )}

      {/* Record Payment Modal */}
      <Modal
        open={Boolean(payModalInv)}
        onClose={() => setPayModalInv(null)}
        title={`Record Payment — ${payModalInv?.invoiceNumber || ''}`}
        subtitle={payModalInv?.title}
        maxWidth="max-w-md"
      >
        <form onSubmit={handleRecordPayment} className="space-y-4">
          <div>
            <label className={labelCls}>Amount ({db.settings.currencyCode})</label>
            <input type="number" min={1} required value={payAmount} onChange={(e) => setPayAmount(Number(e.target.value))} className={`${inputCls} tabular-nums`} />
          </div>
          <div>
            <label className={labelCls}>Payment Method</label>
            <select value={payMethod} onChange={(e) => setPayMethod(e.target.value as PaymentMethod)} className={inputCls}>
              {METHODS.map((m) => <option key={m}>{m}</option>)}
            </select>
          </div>
          <div>
            <label className={labelCls}>Transaction ID / Reference</label>
            <input value={payTrx} onChange={(e) => setPayTrx(e.target.value)} placeholder="e.g. BKS-8GH3K91" className={inputCls} />
          </div>
          <div>
            <label className={labelCls}>Notes</label>
            <input value={payNotes} onChange={(e) => setPayNotes(e.target.value)} className={inputCls} />
          </div>
          {can('fees:verify') && (
            <label className="flex items-center gap-2 text-xs text-[#141233] cursor-pointer">
              <input type="checkbox" checked={verifyNow} onChange={(e) => setVerifyNow(e.target.checked)} />
              Mark verified immediately (desk/cash verified payment)
            </label>
          )}
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setPayModalInv(null)} className={secondaryBtnCls}>Cancel</button>
            <button type="submit" className={primaryBtnCls}>Submit Payment</button>
          </div>
        </form>
      </Modal>

      {/* Create Single Invoice Modal */}
      <Modal open={invModalOpen} onClose={() => setInvModalOpen(false)} title="Create Student Invoice" maxWidth="max-w-md">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            createStudentInvoice({
              studentId: invStuId,
              category: invCategory,
              title: invTitle,
              monthLabel: invMonth,
              dueDate: invDue,
              subtotal: Number(invSubtotal),
              discount: Number(invDiscount),
            });
            setInvModalOpen(false);
          }}
          className="space-y-4"
        >
          <div><label className={labelCls}>Student</label><select value={invStuId} onChange={(e) => setInvStuId(e.target.value)} className={inputCls}>{db.students.map((s) => <option key={s.id} value={s.id}>{s.firstName} {s.lastName} ({s.studentCode})</option>)}</select></div>
          <div><label className={labelCls}>Category</label><select value={invCategory} onChange={(e) => setInvCategory(e.target.value as FeeCategory)} className={inputCls}>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select></div>
          <div><label className={labelCls}>Title</label><input required value={invTitle} onChange={(e) => setInvTitle(e.target.value)} className={inputCls} /></div>
          <div className="grid grid-cols-2 gap-3">
            <div><label className={labelCls}>Period</label><input value={invMonth} onChange={(e) => setInvMonth(e.target.value)} className={inputCls} /></div>
            <div><label className={labelCls}>Due Date</label><input type="date" value={invDue} onChange={(e) => setInvDue(e.target.value)} className={inputCls} /></div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div><label className={labelCls}>Subtotal</label><input type="number" min={0} value={invSubtotal} onChange={(e) => setInvSubtotal(Number(e.target.value))} className={`${inputCls} tabular-nums`} /></div>
            <div><label className={labelCls}>Discount</label><input type="number" min={0} value={invDiscount} onChange={(e) => setInvDiscount(Number(e.target.value))} className={`${inputCls} tabular-nums`} /></div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setInvModalOpen(false)} className={secondaryBtnCls}>Cancel</button>
            <button type="submit" className={primaryBtnCls}>Create Invoice</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
