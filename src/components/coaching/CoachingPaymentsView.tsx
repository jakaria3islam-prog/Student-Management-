import React, { useMemo, useState } from 'react';
import { Check, Download, Plus, Search } from 'lucide-react';
import { useCoaching } from '../../store/CoachingContext';
import { translateMethod, useLanguage } from '../../i18n/LanguageContext';
import type { CoachingPayment, ComputedFeeSummary } from '../../types/coaching';
import { Modal, StatusText, indigoBtnCls, inputCls, labelCls, primaryBtnCls, secondaryBtnCls } from '../ui/Primitives';
import { CoachingPaymentModal, CoachingReceiptModal } from './CoachingPaymentModal';

export function CoachingPaymentsView({ mode = 'payments' }: { mode?: 'payments' | 'dues' }) {
  const {
    students,
    batches,
    feeSummaries,
    payments,
    settings,
    generateMonthlyFees,
    ensureFeeAndRecordPayment,
  } = useCoaching();
  const { lang, t } = useLanguage();
  const sym = settings.currencySymbol;
  const curMonth = new Date().toISOString().slice(0, 7);

  const [tab, setTab] = useState<'all' | 'paid' | 'unpaid' | 'partial' | 'dues'>(mode === 'dues' ? 'dues' : 'dues');
  const [monthFilter, setMonthFilter] = useState(curMonth);
  const [batchFilter, setBatchFilter] = useState('all');
  const [search, setSearch] = useState('');

  // Modals
  const [payingSummary, setPayingSummary] = useState<ComputedFeeSummary | null>(null);
  const [markFull, setMarkFull] = useState(false);
  const [receipt, setReceipt] = useState<CoachingPayment | null>(null);
  const [newPayOpen, setNewPayOpen] = useState(false);

  // Quick Record New Payment form
  const [npStudentId, setNpStudentId] = useState(students[0]?.id || '');
  const [npMonth, setNpMonth] = useState(curMonth);
  const [npAmount, setNpAmount] = useState(students[0]?.monthlyFee || 1000);
  const [npTrx, setNpTrx] = useState('');
  const [npDate, setNpDate] = useState(new Date().toISOString().slice(0, 10));
  const [npNotes, setNpNotes] = useState('');

  const allMonths = useMemo(() => {
    const set = new Set<string>([curMonth]);
    feeSummaries.forEach((f) => set.add(f.fee.monthKey));
    return Array.from(set).sort((a, b) => b.localeCompare(a));
  }, [feeSummaries, curMonth]);

  const filteredFees = useMemo(() => {
    const q = search.trim().toLowerCase();
    return feeSummaries
      .filter((s) => {
        if (monthFilter !== 'all' && s.fee.monthKey !== monthFilter) return false;
        const stu = students.find((x) => x.id === s.fee.studentId);
        if (!stu) return false;
        if (batchFilter !== 'all' && stu.batchId !== batchFilter) return false;
        if (tab === 'paid' && s.status !== 'paid') return false;
        if (tab === 'unpaid' && s.status !== 'unpaid') return false;
        if (tab === 'partial' && s.status !== 'partial') return false;
        if (tab === 'dues' && s.dueAmount <= 0) return false;
        if (q && !`${stu.name} ${stu.studentCode} ${stu.phone}`.toLowerCase().includes(q)) return false;
        return true;
      })
      .sort((a, b) => b.dueAmount - a.dueAmount);
  }, [feeSummaries, students, monthFilter, batchFilter, tab, search]);

  const filteredTxns = useMemo(() => {
    const q = search.trim().toLowerCase();
    return payments.filter((p) => {
      if (monthFilter !== 'all' && p.monthKey !== monthFilter) return false;
      const stu = students.find((x) => x.id === p.studentId);
      if (!stu) return false;
      if (batchFilter !== 'all' && stu.batchId !== batchFilter) return false;
      if (q && !`${stu.name} ${stu.studentCode} ${p.receiptNumber} ${p.transactionId || ''}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [payments, students, monthFilter, batchFilter, search]);

  const totalPendingShown = filteredFees.reduce((s, f) => s + f.dueAmount, 0);
  const targetMonth = monthFilter === 'all' ? curMonth : monthFilter;

  return (
    <div className="space-y-5">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-[#141233]">
            {mode === 'dues' ? t('pendingDueFees') : t('monthlyPaymentsTitle')}
          </h2>
          <p className="text-sm text-[#5B5F7A] mt-0.5">{t('paymentsSubtitle')}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => generateMonthlyFees(targetMonth)}
            className={secondaryBtnCls}
          >
            {lang === 'bn' ? `${targetMonth} ফি তৈরি করুন` : `Generate ${targetMonth} Fees`}
          </button>
          <button
            type="button"
            onClick={() => {
              const first = students[0];
              if (first) {
                setNpStudentId(first.id);
                setNpAmount(first.monthlyFee);
              }
              setNpMonth(targetMonth);
              setNpTrx('');
              setNpNotes('');
              setNewPayOpen(true);
            }}
            className={primaryBtnCls}
          >
            <Plus className="h-4 w-4" /> {t('recordNewPayment')}
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1 p-1 bg-white border border-[#E5E7F0] rounded-lg">
          {[
            { id: 'dues' as const, label: t('tabPendingDues') },
            { id: 'unpaid' as const, label: t('tabUnpaid') },
            { id: 'partial' as const, label: t('tabPartial') },
            { id: 'paid' as const, label: t('tabPaid') },
            { id: 'all' as const, label: t('tabAllTransactions') },
          ].map((tabItem) => (
            <button
              key={tabItem.id}
              type="button"
              onClick={() => setTab(tabItem.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap cursor-pointer ${
                tab === tabItem.id ? 'bg-[#231F6B] text-white' : 'text-[#5B5F7A]'
              }`}
            >
              {tabItem.label}
            </button>
          ))}
        </div>

        {tab !== 'all' && (
          <p className="text-xs text-[#5B5F7A]">
            {t('showingDueTotal')} <span className="font-bold text-[#F25C05] tabular-nums">{sym}{totalPendingShown.toLocaleString()}</span>
          </p>
        )}
      </div>

      {/* Filters */}
      <div className="bg-white border border-[#E5E7F0] rounded-xl p-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="relative">
          <Search className="h-4 w-4 text-[#8E93AE] absolute left-3 top-1/2 -translate-y-1/2" />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder={t('searchPaymentPlaceholder')} className={`${inputCls} pl-9`} />
        </div>
        <select value={monthFilter} onChange={(e) => setMonthFilter(e.target.value)} className={inputCls}>
          <option value="all">{t('allMonths')}</option>
          {allMonths.map((mk) => <option key={mk} value={mk}>{mk}</option>)}
        </select>
        <select value={batchFilter} onChange={(e) => setBatchFilter(e.target.value)} className={inputCls}>
          <option value="all">{t('allBatches')}</option>
          {batches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
        </select>
      </div>

      {/* Data Table */}
      <div className="bg-white border border-[#E5E7F0] rounded-xl overflow-hidden">
        {tab === 'all' ? (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-[#F8F8FC] text-left text-xs text-[#5B5F7A] border-b border-[#E5E7F0]">
                  <th className="px-5 py-3">{t('receipt')}</th>
                  <th className="px-4 py-3">{t('student')}</th>
                  <th className="px-4 py-3">{t('month')}</th>
                  <th className="px-4 py-3">{t('date')}</th>
                  <th className="px-4 py-3">{t('methodAndTrx')}</th>
                  <th className="px-4 py-3 text-right">{t('amount')}</th>
                  <th className="px-5 py-3 text-right">{t('receipt')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E7F0]">
                {filteredTxns.map((p) => {
                  const stu = students.find((s) => s.id === p.studentId);
                  return (
                    <tr key={p.id} className="hover:bg-[#F8F8FC]/60">
                      <td className="px-5 py-3 font-mono text-xs">{p.receiptNumber}</td>
                      <td className="px-4 py-3 font-medium text-[#141233] whitespace-nowrap">{stu?.name || '—'}</td>
                      <td className="px-4 py-3 text-xs text-[#5B5F7A]">{p.monthKey}</td>
                      <td className="px-4 py-3 text-xs tabular-nums text-[#5B5F7A]">{p.paymentDate}</td>
                      <td className="px-4 py-3 text-xs text-[#5B5F7A]">
                        {translateMethod(p.method, lang)}{p.transactionId ? <span className="font-mono"> · {p.transactionId}</span> : ''}
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums font-bold text-[#15803D]">{sym}{p.amount.toLocaleString()}</td>
                      <td className="px-5 py-3 text-right">
                        <button type="button" onClick={() => setReceipt(p)} className="inline-flex items-center gap-1 text-xs font-medium text-[#231F6B] hover:text-[#F25C05] cursor-pointer">
                          <Download className="h-3.5 w-3.5" /> {t('receipt')}
                        </button>
                      </td>
                    </tr>
                  );
                })}
                {filteredTxns.length === 0 && (
                  <tr><td colSpan={7} className="px-5 py-10 text-center text-xs text-[#5B5F7A]">{t('noPaymentMatches')}</td></tr>
                )}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-[#F8F8FC] text-left text-xs text-[#5B5F7A] border-b border-[#E5E7F0]">
                  <th className="px-5 py-3">{t('student')}</th>
                  <th className="px-4 py-3">{t('batch')}</th>
                  <th className="px-4 py-3">{t('month')}</th>
                  <th className="px-4 py-3 text-right">{t('fee')}</th>
                  <th className="px-4 py-3 text-right">{t('paid')}</th>
                  <th className="px-4 py-3 text-right">{t('due')}</th>
                  <th className="px-4 py-3">{t('status')}</th>
                  <th className="px-5 py-3 text-right">{t('actions')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E7F0]">
                {filteredFees.map((summary) => {
                  const stu = students.find((s) => s.id === summary.fee.studentId);
                  const batch = stu ? batches.find((b) => b.id === stu.batchId) : undefined;
                  return (
                    <tr key={summary.fee.id} className="hover:bg-[#F8F8FC]/60">
                      <td className="px-5 py-3">
                        <p className="font-medium text-[#141233] whitespace-nowrap">{stu?.name || '—'}</p>
                        <p className="text-xs font-mono text-[#5B5F7A]">{stu?.studentCode} · {stu?.phone}</p>
                      </td>
                      <td className="px-4 py-3 text-xs text-[#5B5F7A] whitespace-nowrap">{batch?.name || '—'}</td>
                      <td className="px-4 py-3 text-xs text-[#5B5F7A] whitespace-nowrap">{summary.fee.monthLabel}</td>
                      <td className="px-4 py-3 text-right tabular-nums">{sym}{summary.fee.feeAmount.toLocaleString()}</td>
                      <td className="px-4 py-3 text-right tabular-nums text-[#15803D]">{sym}{summary.paidAmount.toLocaleString()}</td>
                      <td className="px-4 py-3 text-right tabular-nums font-bold">{sym}{summary.dueAmount.toLocaleString()}</td>
                      <td className="px-4 py-3">
                        <StatusText
                          label={t(summary.status)}
                          tone={summary.status === 'paid' ? 'success' : summary.status === 'partial' ? 'warning' : 'danger'}
                        />
                      </td>
                      <td className="px-5 py-3">
                        <div className="flex items-center justify-end gap-1.5">
                          {summary.dueAmount > 0 && (
                            <>
                              <button
                                type="button"
                                onClick={() => {
                                  setMarkFull(false);
                                  setPayingSummary(summary);
                                }}
                                className={secondaryBtnCls}
                              >
                                {t('partialPayBtn')}
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setMarkFull(true);
                                  setPayingSummary(summary);
                                }}
                                className={indigoBtnCls}
                              >
                                <Check className="h-3.5 w-3.5" /> {t('markPaidBtn')}
                              </button>
                            </>
                          )}
                          {summary.payments[0] && (
                            <button
                              type="button"
                              onClick={() => setReceipt(summary.payments[0])}
                              className="p-1.5 rounded-lg text-[#5B5F7A] hover:text-[#231F6B] hover:bg-[#EFEFFA] cursor-pointer"
                              title={t('latestReceipt')}
                            >
                              <Download className="h-4 w-4" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
                {filteredFees.length === 0 && (
                  <tr><td colSpan={8} className="px-5 py-10 text-center text-xs text-[#5B5F7A]">{t('noFeeMatches')}</td></tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Quick Record Payment / Mark Paid Modal */}
      <CoachingPaymentModal
        open={Boolean(payingSummary)}
        onClose={() => setPayingSummary(null)}
        feeSummary={payingSummary}
        markFullDefault={markFull}
      />

      {/* Receipt Preview Modal */}
      <CoachingReceiptModal open={Boolean(receipt)} onClose={() => setReceipt(null)} payment={receipt} />

      {/* New Payment Modal (creates month fee if missing) */}
      <Modal open={newPayOpen} onClose={() => setNewPayOpen(false)} title={t('recordNewPayment')} maxWidth="max-w-md">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const res = ensureFeeAndRecordPayment({
              studentId: npStudentId,
              monthKey: npMonth,
              amount: Number(npAmount),
              method: 'Cash',
              transactionId: npTrx,
              paymentDate: npDate,
              notes: npNotes,
            });
            if (res.ok) {
              setNewPayOpen(false);
              if (res.payment) setReceipt(res.payment);
            }
          }}
          className="space-y-4"
        >
          <div>
            <label className={labelCls}>{t('student')} *</label>
            <select
              value={npStudentId}
              onChange={(e) => {
                setNpStudentId(e.target.value);
                const s = students.find((x) => x.id === e.target.value);
                if (s) setNpAmount(s.monthlyFee);
              }}
              className={inputCls}
            >
              {students.map((s) => <option key={s.id} value={s.id}>{s.name} ({s.studentCode}) — {sym}{s.monthlyFee}</option>)}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div><label className={labelCls}>{t('feeMonth')} *</label><input type="month" required value={npMonth} onChange={(e) => setNpMonth(e.target.value)} className={inputCls} /></div>
            <div><label className={labelCls}>{t('amount')} ({settings.currencyCode}) *</label><input type="number" min={1} required value={npAmount} onChange={(e) => setNpAmount(Number(e.target.value))} className={`${inputCls} tabular-nums font-semibold`} /></div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div><label className={labelCls}>{t('paymentDate')}</label><input type="date" required value={npDate} onChange={(e) => setNpDate(e.target.value)} className={inputCls} /></div>
            <div><label className={labelCls}>{t('trxIdOptional')}</label><input value={npTrx} onChange={(e) => setNpTrx(e.target.value)} placeholder="e.g. BKS-9811A" className={inputCls} /></div>
          </div>
          <div><label className={labelCls}>{t('notesOptional')}</label><input value={npNotes} onChange={(e) => setNpNotes(e.target.value)} className={inputCls} /></div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setNewPayOpen(false)} className={secondaryBtnCls}>{t('cancel')}</button>
            <button type="submit" className={primaryBtnCls}>{t('saveAndIssueReceipt')}</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
