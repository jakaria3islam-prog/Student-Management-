import React, { useEffect, useState } from 'react';
import { Download, Printer } from 'lucide-react';
import { useCoaching } from '../../store/CoachingContext';
import { translateMethod, useLanguage } from '../../i18n/LanguageContext';
import type { CoachingPayment, ComputedFeeSummary } from '../../types/coaching';
import { downloadCoachingReceiptPdf } from '../../utils/coachingExports';
import { Modal, StatusText, indigoBtnCls, inputCls, labelCls, primaryBtnCls, secondaryBtnCls } from '../ui/Primitives';

export function CoachingPaymentModal({
  open,
  onClose,
  feeSummary,
  initialAmount,
  markFullDefault = false,
}: {
  open: boolean;
  onClose: () => void;
  feeSummary: ComputedFeeSummary | null;
  initialAmount?: number;
  markFullDefault?: boolean;
}) {
  const { students, batches, settings, recordPayment } = useCoaching();
  const { lang, t } = useLanguage();
  const sym = settings.currencySymbol;

  const [amount, setAmount] = useState(0);
  const [transactionId, setTransactionId] = useState('');
  const [paymentDate, setPaymentDate] = useState(new Date().toISOString().slice(0, 10));
  const [notes, setNotes] = useState('');
  const [createdPayment, setCreatedPayment] = useState<CoachingPayment | null>(null);

  useEffect(() => {
    if (open && feeSummary) {
      setAmount(markFullDefault ? feeSummary.dueAmount : initialAmount ?? feeSummary.dueAmount);
      setTransactionId('');
      setPaymentDate(new Date().toISOString().slice(0, 10));
      setNotes('');
      setCreatedPayment(null);
    }
  }, [open, feeSummary, initialAmount, markFullDefault]);

  if (!feeSummary) return null;
  const student = students.find((s) => s.id === feeSummary.fee.studentId);
  const batch = student ? batches.find((b) => b.id === student.batchId) : undefined;
  const projectedDue = Math.max(0, feeSummary.dueAmount - (Number(amount) || 0));

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const res = recordPayment({
      monthlyFeeId: feeSummary.fee.id,
      amount: Number(amount),
      method: 'Cash',
      transactionId,
      paymentDate,
      notes,
    });
    if (res.ok && res.payment) {
      setCreatedPayment(res.payment);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={createdPayment ? `${t('receiptIssued')} — ${createdPayment.receiptNumber}` : markFullDefault ? t('markPaidBtn') : t('recordPayment')}
      subtitle={student ? `${student.name} (${student.studentCode}) · ${feeSummary.fee.monthLabel}` : feeSummary.fee.monthLabel}
      maxWidth="max-w-lg"
    >
      {createdPayment && student ? (
        <div className="space-y-5">
          <div className="p-5 rounded-xl bg-[#F8F8FC] border border-[#E5E7F0] space-y-3">
            <div className="flex items-start justify-between border-b border-[#E5E7F0] pb-3">
              <div>
                <p className="font-bold text-[#231F6B]">{settings.centerName}</p>
                <p className="text-xs text-[#5B5F7A]">{settings.address}</p>
              </div>
              <div className="text-right text-xs">
                <p className="font-mono font-semibold text-[#141233]">{createdPayment.receiptNumber}</p>
                <p className="text-[#5B5F7A] tabular-nums">{createdPayment.paymentDate}</p>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div><p className="text-[#5B5F7A]">{t('student')}</p><p className="font-semibold text-[#141233]">{student.name}</p></div>
              <div><p className="text-[#5B5F7A]">{t('studentIdLabel')}</p><p className="font-mono text-[#141233]">{student.studentCode}</p></div>
              <div><p className="text-[#5B5F7A]">{t('month')}</p><p className="font-medium text-[#141233]">{feeSummary.fee.monthLabel}</p></div>
              <div><p className="text-[#5B5F7A]">{t('method')}</p><p className="font-medium text-[#141233]">{translateMethod(createdPayment.method, lang)}{createdPayment.transactionId ? ` · ${createdPayment.transactionId}` : ''}</p></div>
            </div>
            <div className="pt-3 border-t border-[#E5E7F0] flex items-center justify-between">
              <div>
                <p className="text-xs text-[#5B5F7A]">{t('paidNow')}</p>
                <p className="text-xl font-bold text-[#15803D] tabular-nums">{sym}{createdPayment.amount.toLocaleString()}</p>
              </div>
              <div className="text-right">
                <p className="text-xs text-[#5B5F7A]">{t('remainingDue')}</p>
                <p className="text-lg font-bold text-[#F25C05] tabular-nums">
                  {sym}{Math.max(0, feeSummary.dueAmount - createdPayment.amount).toLocaleString()}
                </p>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2">
            <button type="button" onClick={() => window.print()} className={secondaryBtnCls}>
              <Printer className="h-4 w-4" /> {t('print')}
            </button>
            <button
              type="button"
              onClick={() =>
                downloadCoachingReceiptPdf(
                  createdPayment,
                  {
                    ...feeSummary,
                    paidAmount: feeSummary.paidAmount + createdPayment.amount,
                    dueAmount: Math.max(0, feeSummary.dueAmount - createdPayment.amount),
                    status: feeSummary.dueAmount - createdPayment.amount <= 0 ? 'paid' : 'partial',
                  },
                  student,
                  batch,
                  settings
                )
              }
              className={indigoBtnCls}
            >
              <Download className="h-4 w-4" /> {t('downloadPdf')}
            </button>
            <button type="button" onClick={onClose} className={primaryBtnCls}>{t('done')}</button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-3 gap-3 p-3.5 rounded-lg bg-[#F8F8FC] border border-[#E5E7F0] text-center">
            <div>
              <p className="text-[11px] text-[#5B5F7A]">{t('monthlyFee')}</p>
              <p className="text-sm font-bold text-[#141233] tabular-nums">{sym}{feeSummary.fee.feeAmount.toLocaleString()}</p>
            </div>
            <div>
              <p className="text-[11px] text-[#5B5F7A]">{t('alreadyPaid')}</p>
              <p className="text-sm font-bold text-[#15803D] tabular-nums">{sym}{feeSummary.paidAmount.toLocaleString()}</p>
            </div>
            <div>
              <p className="text-[11px] text-[#5B5F7A]">{t('currentDue')}</p>
              <p className="text-sm font-bold text-[#F25C05] tabular-nums">{sym}{feeSummary.dueAmount.toLocaleString()}</p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className={labelCls}>{t('amountPaying')} ({settings.currencyCode}) *</label>
              <input
                type="number"
                required
                min={1}
                max={feeSummary.dueAmount}
                value={amount}
                onChange={(e) => setAmount(Number(e.target.value))}
                className={`${inputCls} tabular-nums font-semibold`}
              />
              <p className="text-[11px] text-[#5B5F7A] mt-1">
                {t('afterPayment')}{' '}
                <StatusText
                  label={
                    projectedDue === 0
                      ? t('paidInFull')
                      : `${t('partial')} (${sym}${projectedDue.toLocaleString()} ${t('due')})`
                  }
                  tone={projectedDue === 0 ? 'success' : 'warning'}
                />
              </p>
            </div>
            <div>
              <label className={labelCls}>{t('paymentDate')} *</label>
              <input type="date" required value={paymentDate} onChange={(e) => setPaymentDate(e.target.value)} className={inputCls} />
            </div>
            <div className="sm:col-span-2">
              <label className={labelCls}>{t('trxIdOptional')}</label>
              <input value={transactionId} onChange={(e) => setTransactionId(e.target.value)} placeholder="e.g. BKS-9823K1" className={inputCls} />
            </div>
          </div>

          <div>
            <label className={labelCls}>{t('notesOptional')}</label>
            <input value={notes} onChange={(e) => setNotes(e.target.value)} placeholder={lang === 'bn' ? 'যেমন: প্রথম কিস্তি...' : 'e.g. First installment, receipt handed over...'} className={inputCls} />
          </div>

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#E5E7F0]">
            <button type="button" onClick={onClose} className={secondaryBtnCls}>{t('cancel')}</button>
            <button type="submit" className={primaryBtnCls}>
              {projectedDue === 0 ? t('confirmMarkPaid') : t('recordPartialBtn')}
            </button>
          </div>
        </form>
      )}
    </Modal>
  );
}

export function CoachingReceiptModal({
  open,
  onClose,
  payment,
}: {
  open: boolean;
  onClose: () => void;
  payment: CoachingPayment | null;
}) {
  const { students, batches, settings, getFeeSummary } = useCoaching();
  const { lang, t } = useLanguage();
  if (!payment) return null;
  const student = students.find((s) => s.id === payment.studentId);
  if (!student) return null;
  const batch = batches.find((b) => b.id === student.batchId);
  const feeSummary = getFeeSummary(payment.monthlyFeeId);
  const sym = settings.currencySymbol;

  return (
    <Modal open={open} onClose={onClose} title={`${t('receipt')} — ${payment.receiptNumber}`} maxWidth="max-w-md">
      <div className="space-y-4">
        <div className="p-5 rounded-xl bg-[#F8F8FC] border border-[#E5E7F0] space-y-3">
          <div className="flex items-start justify-between pb-3 border-b border-[#E5E7F0]">
            <div>
              <p className="font-bold text-[#231F6B]">{settings.centerName}</p>
              <p className="text-xs text-[#5B5F7A]">{settings.phone}</p>
            </div>
            <div className="text-right text-xs">
              <p className="font-mono font-semibold">{payment.receiptNumber}</p>
              <p className="text-[#5B5F7A] tabular-nums">{payment.paymentDate}</p>
            </div>
          </div>
          <div className="space-y-1.5 text-xs">
            <div className="flex justify-between"><span className="text-[#5B5F7A]">{t('student')}</span><span className="font-semibold text-[#141233]">{student.name} ({student.studentCode})</span></div>
            <div className="flex justify-between"><span className="text-[#5B5F7A]">{t('batch')}</span><span className="text-[#141233]">{batch?.name || '—'}</span></div>
            <div className="flex justify-between"><span className="text-[#5B5F7A]">{t('feeMonth')}</span><span className="text-[#141233]">{feeSummary?.fee.monthLabel || payment.monthKey}</span></div>
            <div className="flex justify-between"><span className="text-[#5B5F7A]">{t('method')}</span><span className="text-[#141233]">{translateMethod(payment.method, lang)}</span></div>
            <div className="flex justify-between"><span className="text-[#5B5F7A]">TrxID</span><span className="font-mono text-[#141233]">{payment.transactionId || 'N/A'}</span></div>
          </div>
          <div className="pt-3 border-t border-[#E5E7F0] flex justify-between items-center">
            <div>
              <p className="text-[11px] text-[#5B5F7A]">{t('paid')}</p>
              <p className="text-lg font-bold text-[#15803D] tabular-nums">{sym}{payment.amount.toLocaleString()}</p>
            </div>
            <div className="text-right">
              <p className="text-[11px] text-[#5B5F7A]">{t('remainingDue')}</p>
              <p className="text-base font-bold text-[#F25C05] tabular-nums">
                {sym}{(feeSummary?.dueAmount ?? 0).toLocaleString()}
              </p>
            </div>
          </div>
          {payment.notes && <p className="text-[11px] text-[#5B5F7A] pt-2 border-t border-[#E5E7F0]">{t('noteLabel')}: {payment.notes}</p>}
        </div>

        <div className="flex justify-end gap-2">
          <button type="button" onClick={() => window.print()} className={secondaryBtnCls}>
            <Printer className="h-4 w-4" /> {t('print')}
          </button>
          <button
            type="button"
            onClick={() => downloadCoachingReceiptPdf(payment, feeSummary, student, batch, settings)}
            className={primaryBtnCls}
          >
            <Download className="h-4 w-4" /> {t('downloadPdf')}
          </button>
        </div>
      </div>
    </Modal>
  );
}
