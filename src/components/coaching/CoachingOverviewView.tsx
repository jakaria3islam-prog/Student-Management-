import React, { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ArrowRight } from 'lucide-react';
import { useCoaching } from '../../store/CoachingContext';
import { translateMethod, useLanguage } from '../../i18n/LanguageContext';
import type { ComputedFeeSummary } from '../../types/coaching';
import type { NavSection } from '../../types/sms';
import { Avatar, StatusText, indigoBtnCls, primaryBtnCls, secondaryBtnCls } from '../ui/Primitives';
import { CoachingPaymentModal } from './CoachingPaymentModal';

export function CoachingOverviewView({ onNavigate }: { onNavigate: (s: NavSection) => void }) {
  const { students, batches, feeSummaries, payments, settings, generateMonthlyFees } = useCoaching();
  const { lang, t } = useLanguage();
  const sym = settings.currencySymbol;
  const curMonth = new Date().toISOString().slice(0, 7);
  const [payingSummary, setPayingSummary] = useState<ComputedFeeSummary | null>(null);

  const stats = useMemo(() => {
    const totalStudents = students.length;
    const activeStudents = students.filter((s) => s.status === 'active').length;
    const newThisMonth = students.filter((s) => s.admissionDate.startsWith(curMonth)).length;
    const totalMonthlyFees = students
      .filter((s) => s.status === 'active')
      .reduce((sum, s) => sum + s.monthlyFee, 0);

    const collectedThisMonth = payments
      .filter((p) => p.paymentDate.startsWith(curMonth))
      .reduce((sum, p) => sum + p.amount, 0);

    const totalOutstandingDues = feeSummaries.reduce((sum, f) => sum + f.dueAmount, 0);

    const curMonthFees = feeSummaries.filter((f) => f.fee.monthKey === curMonth);
    const paidStudents = curMonthFees.filter((f) => f.status === 'paid').length;
    const unpaidStudents = curMonthFees.filter((f) => f.status !== 'paid').length;

    return {
      totalStudents,
      activeStudents,
      newThisMonth,
      totalMonthlyFees,
      collectedThisMonth,
      totalOutstandingDues,
      paidStudents,
      unpaidStudents,
    };
  }, [students, payments, feeSummaries, curMonth]);

  // Monthly collection chart (last 6 months with recorded data)
  const monthlyChartData = useMemo(() => {
    const byMonth = new Map<string, number>();
    for (let i = 5; i >= 0; i--) {
      const d = new Date();
      d.setDate(1);
      d.setMonth(d.getMonth() - i);
      const mk = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      byMonth.set(mk, 0);
    }
    payments.forEach((p) => {
      const mk = p.paymentDate.slice(0, 7);
      if (byMonth.has(mk)) byMonth.set(mk, (byMonth.get(mk) || 0) + p.amount);
    });
    return Array.from(byMonth.entries()).map(([mk, amount]) => {
      const [y, m] = mk.split('-').map(Number);
      const label = new Date(y, m - 1, 1).toLocaleDateString(lang === 'bn' ? 'bn-BD' : 'en-US', { month: 'short' });
      return { month: label, collected: amount };
    });
  }, [payments, lang]);

  const recentPayments = useMemo(
    () => [...payments].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 5),
    [payments]
  );

  const recentStudents = useMemo(
    () => [...students].sort((a, b) => b.admissionDate.localeCompare(a.admissionDate)).slice(0, 5),
    [students]
  );

  const pendingFees = useMemo(
    () => feeSummaries.filter((f) => f.dueAmount > 0).sort((a, b) => b.dueAmount - a.dueAmount).slice(0, 6),
    [feeSummaries]
  );

  const kpis = [
    {
      label: t('totalStudents'),
      value: stats.totalStudents.toLocaleString(),
      sub: lang === 'bn' ? `${batches.length} ${t('activeBatchesSub')}` : `${batches.length} ${t('activeBatchesSub')}`,
    },
    {
      label: t('activeStudents'),
      value: stats.activeStudents.toLocaleString(),
      sub: lang === 'bn' ? `এই মাসে নতুন ${stats.newThisMonth} জন` : `${stats.newThisMonth} new this month`,
    },
    { label: t('newThisMonth'), value: stats.newThisMonth.toLocaleString(), sub: t('currentMonthIntake') },
    { label: t('totalMonthlyFees'), value: `${sym}${stats.totalMonthlyFees.toLocaleString()}`, sub: t('expectedTuition') },
    { label: t('collectedThisMonth'), value: `${sym}${stats.collectedThisMonth.toLocaleString()}`, sub: t('paymentMethodsSub') },
    { label: t('outstandingDues'), value: `${sym}${stats.totalOutstandingDues.toLocaleString()}`, sub: t('unpaidPartialSub') },
    { label: t('paidStudents'), value: stats.paidStudents.toLocaleString(), sub: t('settledCurrentMonth') },
    { label: t('unpaidPartialStudents'), value: stats.unpaidStudents.toLocaleString(), sub: t('followUpRequired') },
  ];

  const statusLabel = (s: 'paid' | 'partial' | 'unpaid') => t(s);

  return (
    <div className="space-y-6">
      {/* Header + Quick Actions */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-[#141233] tracking-tight">{settings.centerName}</h2>
          <p className="text-sm text-[#5B5F7A] mt-0.5">{t('overviewSubtitle')}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button type="button" onClick={() => generateMonthlyFees(curMonth)} className={secondaryBtnCls}>
            {lang === 'bn' ? `${curMonth} ফি তৈরি করুন` : `Generate ${curMonth} Fees`}
          </button>
          <button type="button" onClick={() => onNavigate('coaching-dues')} className={indigoBtnCls}>
            {t('viewUnpaid')} ({stats.unpaidStudents})
          </button>
          <button type="button" onClick={() => onNavigate('coaching-students')} className={primaryBtnCls}>
            {t('addStudent')}
          </button>
        </div>
      </div>

      {/* 8 KPI Grid */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4" aria-label={t('coachingManagement')}>
        {kpis.map((k) => (
          <div
            key={k.label}
            className="bg-white border border-[#E5E7F0] rounded-xl p-4 hover:border-[#231F6B]/30 transition-colors"
          >
            <p className="text-xs font-medium text-[#5B5F7A]">{k.label}</p>
            <p className="text-2xl font-bold text-[#141233] tabular-nums mt-1.5 tracking-tight">{k.value}</p>
            <p className="text-[11px] text-[#5B5F7A] mt-1">{k.sub}</p>
          </div>
        ))}
      </section>

      {/* Chart + Pending Dues */}
      <section className="grid grid-cols-1 xl:grid-cols-3 gap-5">
        <div className="xl:col-span-2 bg-white border border-[#E5E7F0] rounded-xl p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-semibold text-[#141233]">{t('monthlyCollection')}</h3>
              <p className="text-xs text-[#5B5F7A]">{t('actualPaymentsReceived')} ({settings.currencyCode})</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('coaching-payments')}
              className="text-xs font-medium text-[#231F6B] hover:text-[#F25C05] inline-flex items-center gap-1 cursor-pointer"
            >
              {t('allPayments')} <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthlyChartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5E7F0" vertical={false} />
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#5B5F7A' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#5B5F7A' }} axisLine={false} tickLine={false} />
                <Tooltip
                  formatter={(v) => [`${sym}${Number(v ?? 0).toLocaleString()}`, t('collectedLabel')]}
                  contentStyle={{ borderRadius: 10, borderColor: '#E5E7F0', fontSize: 12 }}
                />
                <Bar dataKey="collected" fill="#231F6B" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white border border-[#E5E7F0] rounded-xl overflow-hidden flex flex-col">
          <div className="px-5 py-4 border-b border-[#E5E7F0] flex items-center justify-between">
            <h3 className="text-sm font-semibold text-[#141233]">{t('pendingPayments')}</h3>
            <button
              type="button"
              onClick={() => onNavigate('coaching-dues')}
              className="text-xs font-medium text-[#F25C05] hover:underline cursor-pointer"
            >
              {t('seeAll')}
            </button>
          </div>
          <div className="divide-y divide-[#E5E7F0] flex-1">
            {pendingFees.map((summary) => {
              const stu = students.find((s) => s.id === summary.fee.studentId);
              return (
                <div key={summary.fee.id} className="px-5 py-3 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-[#141233] truncate">{stu?.name || t('student')}</p>
                    <p className="text-xs text-[#5B5F7A]">
                      {summary.fee.monthLabel} · <StatusText label={statusLabel(summary.status)} tone={summary.status === 'partial' ? 'warning' : 'danger'} />
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-sm font-bold text-[#141233] tabular-nums">{sym}{summary.dueAmount.toLocaleString()}</span>
                    <button
                      type="button"
                      onClick={() => setPayingSummary(summary)}
                      className="px-2.5 py-1 text-xs font-medium rounded-md bg-[#F25C05] text-white hover:bg-[#D95104] cursor-pointer"
                    >
                      {t('pay')}
                    </button>
                  </div>
                </div>
              );
            })}
            {pendingFees.length === 0 && (
              <p className="p-8 text-center text-xs text-[#5B5F7A]">{t('allFeesSettled')}</p>
            )}
          </div>
        </div>
      </section>

      {/* Recent Payments + Recently Added Students */}
      <section className="grid grid-cols-1 xl:grid-cols-2 gap-5">
        <div className="bg-white border border-[#E5E7F0] rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-[#E5E7F0] flex items-center justify-between">
            <h3 className="text-sm font-semibold text-[#141233]">{t('recentPayments')}</h3>
            <button type="button" onClick={() => onNavigate('coaching-payments')} className="text-xs font-medium text-[#231F6B] hover:text-[#F25C05] cursor-pointer">
              {t('paymentsLedger')}
            </button>
          </div>
          <div className="divide-y divide-[#E5E7F0]">
            {recentPayments.map((p) => {
              const stu = students.find((s) => s.id === p.studentId);
              return (
                <div key={p.id} className="px-5 py-3 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-[#141233] truncate">{stu?.name || t('student')}</p>
                    <p className="text-xs text-[#5B5F7A] font-mono">{p.receiptNumber} · {translateMethod(p.method, lang)} · {p.paymentDate}</p>
                  </div>
                  <span className="text-sm font-bold text-[#15803D] tabular-nums shrink-0">{sym}{p.amount.toLocaleString()}</span>
                </div>
              );
            })}
          </div>
        </div>

        <div className="bg-white border border-[#E5E7F0] rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-[#E5E7F0] flex items-center justify-between">
            <h3 className="text-sm font-semibold text-[#141233]">{t('recentlyAddedStudents')}</h3>
            <button type="button" onClick={() => onNavigate('coaching-students')} className="text-xs font-medium text-[#231F6B] hover:text-[#F25C05] cursor-pointer">
              {t('allStudents')}
            </button>
          </div>
          <div className="divide-y divide-[#E5E7F0]">
            {recentStudents.map((s) => {
              const batch = batches.find((b) => b.id === s.batchId);
              return (
                <div key={s.id} className="px-5 py-3 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <Avatar src={s.photo} name={s.name} size="sm" />
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-[#141233] truncate">{s.name}</p>
                      <p className="text-xs text-[#5B5F7A] truncate">{batch?.name || t('unassigned')} · {s.classGrade}</p>
                    </div>
                  </div>
                  <span className="text-xs font-medium text-[#231F6B] tabular-nums shrink-0">{sym}{s.monthlyFee.toLocaleString()}{t('perMonth')}</span>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <CoachingPaymentModal
        open={Boolean(payingSummary)}
        onClose={() => setPayingSummary(null)}
        feeSummary={payingSummary}
      />
    </div>
  );
}
