import React, { useMemo, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { useCoaching } from '../../store/CoachingContext';
import { translateExpenseCategory, useLanguage } from '../../i18n/LanguageContext';
import type { CoachingExpenseCategory } from '../../types/coaching';
import { inputCls, labelCls, primaryBtnCls } from '../ui/Primitives';

const EXPENSE_CATEGORIES: CoachingExpenseCategory[] = [
  'Rent',
  'Utility Bills',
  'Teacher Honorarium',
  'Printing & Sheets',
  'Marketing',
  'Equipment',
  'Other',
];

export function CoachingFinanceView() {
  const { payments, expenses, settings, addExpense, deleteExpense } = useCoaching();
  const { lang, t } = useLanguage();
  const sym = settings.currencySymbol;
  const today = new Date().toISOString().slice(0, 10);
  const curMonth = today.slice(0, 7);

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<CoachingExpenseCategory>('Rent');
  const [amount, setAmount] = useState(0);
  const [date, setDate] = useState(today);
  const [notes, setNotes] = useState('');

  const summary = useMemo(() => {
    const totalIncome = payments.reduce((sum, p) => sum + p.amount, 0);
    const monthlyIncome = payments.filter((p) => p.paymentDate.startsWith(curMonth)).reduce((sum, p) => sum + p.amount, 0);
    const dailyCollection = payments.filter((p) => p.paymentDate === today).reduce((sum, p) => sum + p.amount, 0);
    const totalExpenses = expenses.reduce((sum, e) => sum + e.amount, 0);
    const monthlyExpenses = expenses.filter((e) => e.date.startsWith(curMonth)).reduce((sum, e) => sum + e.amount, 0);
    const netIncome = totalIncome - totalExpenses;
    return { totalIncome, monthlyIncome, dailyCollection, totalExpenses, monthlyExpenses, netIncome };
  }, [payments, expenses, curMonth, today]);

  const byCategory = useMemo(() => {
    const map = new Map<string, number>();
    expenses.forEach((e) => map.set(e.category, (map.get(e.category) || 0) + e.amount));
    return Array.from(map.entries()).sort((a, b) => b[1] - a[1]);
  }, [expenses]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const res = addExpense({ title: title.trim(), category, amount: Number(amount), date, notes: notes.trim() || undefined });
    if (res.ok) {
      setTitle('');
      setAmount(0);
      setNotes('');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-[#141233]">{t('incomeExpenses')}</h2>
        <p className="text-sm text-[#5B5F7A] mt-0.5">{t('financeSubtitle')}</p>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {[
          { label: t('totalIncome'), val: summary.totalIncome, cls: 'text-[#141233]' },
          { label: t('monthlyIncome'), val: summary.monthlyIncome, cls: 'text-[#231F6B]' },
          { label: t('dailyCollection'), val: summary.dailyCollection, cls: 'text-[#15803D]' },
          { label: t('totalExpenses'), val: summary.totalExpenses, cls: 'text-[#DC2626]' },
          { label: t('netIncome'), val: summary.netIncome, cls: summary.netIncome >= 0 ? 'text-[#15803D]' : 'text-[#DC2626]' },
        ].map((item) => (
          <div key={item.label} className="bg-white border border-[#E5E7F0] rounded-xl p-4">
            <p className="text-xs text-[#5B5F7A]">{item.label}</p>
            <p className={`text-xl font-bold tabular-nums mt-1 ${item.cls}`}>{sym}{item.val.toLocaleString()}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <div className="xl:col-span-2 space-y-5">
          <div className="bg-white border border-[#E5E7F0] rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-[#E5E7F0] flex items-center justify-between">
              <h3 className="text-sm font-semibold text-[#141233]">{t('expenseHistory')}</h3>
              <span className="text-xs text-[#5B5F7A] tabular-nums">{expenses.length} {t('recordsCount')}</span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-[#F8F8FC] text-left text-xs text-[#5B5F7A] border-b border-[#E5E7F0]">
                    <th className="px-5 py-3">{t('date')}</th>
                    <th className="px-4 py-3">{t('expenseTitle')}</th>
                    <th className="px-4 py-3">{t('category')}</th>
                    <th className="px-4 py-3 text-right">{t('amount')}</th>
                    <th className="px-5 py-3 text-right">{t('remove')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5E7F0]">
                  {[...expenses].sort((a, b) => b.date.localeCompare(a.date)).map((e) => (
                    <tr key={e.id}>
                      <td className="px-5 py-3 text-xs tabular-nums text-[#5B5F7A]">{e.date}</td>
                      <td className="px-4 py-3">
                        <p className="font-medium text-[#141233]">{e.title}</p>
                        {e.notes && <p className="text-xs text-[#5B5F7A]">{e.notes}</p>}
                      </td>
                      <td className="px-4 py-3 text-xs text-[#5B5F7A]">{translateExpenseCategory(e.category, lang)}</td>
                      <td className="px-4 py-3 text-right tabular-nums font-semibold text-[#DC2626]">{sym}{e.amount.toLocaleString()}</td>
                      <td className="px-5 py-3 text-right">
                        <button type="button" onClick={() => deleteExpense(e.id)} className="p-1.5 text-[#8E93AE] hover:text-[#DC2626] cursor-pointer" aria-label={t('deleteExpenseAria')}>
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                  {expenses.length === 0 && (
                    <tr><td colSpan={5} className="p-8 text-center text-xs text-[#5B5F7A]">{t('noExpensesYet')}</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          <div className="bg-white border border-[#E5E7F0] rounded-xl p-5">
            <h3 className="text-sm font-semibold text-[#141233] mb-3">{t('expensesByCategory')}</h3>
            <div className="divide-y divide-[#E5E7F0]">
              {byCategory.map(([cat, total]) => (
                <div key={cat} className="py-2.5 flex items-center justify-between text-sm">
                  <span className="text-[#5B5F7A]">{translateExpenseCategory(cat, lang)}</span>
                  <span className="font-semibold text-[#141233] tabular-nums">{sym}{total.toLocaleString()}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="bg-white border border-[#E5E7F0] rounded-xl p-5 space-y-4 self-start">
          <h3 className="text-sm font-semibold text-[#141233]">{t('recordNewExpense')}</h3>
          <div><label className={labelCls}>{t('expenseTitle')} *</label><input required value={title} onChange={(e) => setTitle(e.target.value)} placeholder={lang === 'bn' ? 'যেমন: মার্কার ও কাগজ ক্রয়' : 'e.g. Whiteboard Markers & Paper'} className={inputCls} /></div>
          <div>
            <label className={labelCls}>{t('category')}</label>
            <select value={category} onChange={(e) => setCategory(e.target.value as CoachingExpenseCategory)} className={inputCls}>
              {EXPENSE_CATEGORIES.map((c) => <option key={c} value={c}>{translateExpenseCategory(c, lang)}</option>)}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div><label className={labelCls}>{t('amount')} ({settings.currencyCode}) *</label><input type="number" min={1} required value={amount || ''} onChange={(e) => setAmount(Number(e.target.value))} className={`${inputCls} tabular-nums`} /></div>
            <div><label className={labelCls}>{t('date')}</label><input type="date" required value={date} onChange={(e) => setDate(e.target.value)} className={inputCls} /></div>
          </div>
          <div><label className={labelCls}>{t('notesOptional')}</label><input value={notes} onChange={(e) => setNotes(e.target.value)} className={inputCls} /></div>
          <button type="submit" className={`${primaryBtnCls} w-full`}><Plus className="h-4 w-4" /> {t('addExpense')}</button>
        </form>
      </div>
    </div>
  );
}
