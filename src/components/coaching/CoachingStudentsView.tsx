import React, { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Download, Eye, Pencil, Plus, Search, Trash2, Upload } from 'lucide-react';
import { useAuth } from '../../store/AuthContext';
import { useCoaching } from '../../store/CoachingContext';
import { translateMethod, useLanguage } from '../../i18n/LanguageContext';
import type { CoachingPayment, CoachingStudent, ComputedFeeSummary } from '../../types/coaching';
import {
  Avatar,
  ConfirmDialog,
  EmptyState,
  Modal,
  StatusText,
  inputCls,
  labelCls,
  primaryBtnCls,
  secondaryBtnCls,
} from '../ui/Primitives';
import { CoachingPaymentModal, CoachingReceiptModal } from './CoachingPaymentModal';

const PAGE_SIZE = 8;

function StudentFormModal({
  open,
  onClose,
  editing,
}: {
  open: boolean;
  onClose: () => void;
  editing: CoachingStudent | null;
}) {
  const { batches, addStudent, updateStudent, settings } = useCoaching();
  const { lang, t } = useLanguage();
  const [name, setName] = useState(editing?.name || '');
  const [phone, setPhone] = useState(editing?.phone || '');
  const [guardianName, setGuardianName] = useState(editing?.guardianName || '');
  const [guardianPhone, setGuardianPhone] = useState(editing?.guardianPhone || '');
  const [address, setAddress] = useState(editing?.address || '');
  const [schoolName, setSchoolName] = useState(editing?.schoolName || '');
  const [classGrade, setClassGrade] = useState(editing?.classGrade || batches[0]?.classGrade || '');
  const [batchId, setBatchId] = useState(editing?.batchId || batches[0]?.id || '');
  const [subject, setSubject] = useState(editing?.subject || batches[0]?.subject || '');
  const [monthlyFee, setMonthlyFee] = useState(editing?.monthlyFee ?? batches[0]?.monthlyFee ?? 0);
  const [admissionDate, setAdmissionDate] = useState(editing?.admissionDate || new Date().toISOString().slice(0, 10));
  const [status, setStatus] = useState<CoachingStudent['status']>(editing?.status || 'active');
  const [photo, setPhoto] = useState<string | undefined>(editing?.photo);
  const [photoError, setPhotoError] = useState('');

  const handleBatchChange = (nextBatchId: string) => {
    setBatchId(nextBatchId);
    const b = batches.find((x) => x.id === nextBatchId);
    if (b && !editing) {
      if (b.classGrade) setClassGrade(b.classGrade);
      if (b.subject) setSubject(b.subject);
      if (b.monthlyFee > 0) setMonthlyFee(b.monthlyFee);
    }
  };

  const MAX_PHOTO_BYTES = 1 * 1024 * 1024; // 1 MB
  const ALLOWED_IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif']);

  const handlePhoto = (e: React.ChangeEvent<HTMLInputElement>) => {
    setPhotoError('');
    const file = e.target.files?.[0];
    if (!file) return;
    if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
      setPhotoError(t('photoTypeError'));
      e.target.value = '';
      return;
    }
    if (file.size > MAX_PHOTO_BYTES) {
      setPhotoError(t('photoSizeError'));
      e.target.value = '';
      return;
    }
    const reader = new FileReader();
    reader.onload = () => setPhoto(String(reader.result));
    reader.readAsDataURL(file);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      name: name.trim(),
      photo,
      phone: phone.trim(),
      guardianName: guardianName.trim(),
      guardianPhone: guardianPhone.trim(),
      address: address.trim(),
      schoolName: schoolName.trim(),
      classGrade: classGrade.trim(),
      batchId,
      subject: subject.trim(),
      monthlyFee: Number(monthlyFee) || 0,
      admissionDate,
      status,
    };
    const res = editing ? updateStudent(editing.id, payload) : addStudent(payload);
    if (res.ok) onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editing ? `${t('editStudentTitle')} — ${editing.name}` : t('addNewStudentTitle')}
      subtitle={editing ? `${t('studentIdLabel')}: ${editing.studentCode}` : t('autoStudentIdNote')}
      maxWidth="max-w-2xl"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="flex flex-wrap items-center gap-4 pb-3 border-b border-[#E5E7F0]">
          <Avatar src={photo} name={name || 'S'} size="xl" />
          <div className="space-y-1.5">
            <label className={`${secondaryBtnCls} cursor-pointer`}>
              <Upload className="h-4 w-4" /> {t('photoOptional')}
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                onChange={handlePhoto}
                className="hidden"
              />
            </label>
            <p className="text-[11px] text-[#5B5F7A]">{t('photoMaxHint')}</p>
            {photoError && <p className="text-xs text-[#DC2626] font-medium">{photoError}</p>}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div><label className={labelCls}>{t('studentName')} *</label><input required value={name} onChange={(e) => setName(e.target.value)} className={inputCls} /></div>
          <div><label className={labelCls}>{t('phone')} *</label><input required value={phone} onChange={(e) => setPhone(e.target.value)} className={inputCls} placeholder="017..." /></div>
          <div><label className={labelCls}>{t('guardianName')}</label><input value={guardianName} onChange={(e) => setGuardianName(e.target.value)} className={inputCls} /></div>
          <div><label className={labelCls}>{t('guardianPhone')} <span className="text-[#8E93AE] font-normal">({lang === 'bn' ? 'ঐচ্ছিক' : 'Optional'})</span></label><input value={guardianPhone} onChange={(e) => setGuardianPhone(e.target.value)} className={inputCls} /></div>
          <div>
            <label className={labelCls}>{t('batch')}</label>
            <select value={batchId} onChange={(e) => handleBatchChange(e.target.value)} className={inputCls}>
              <option value="">{t('noBatchAssigned')}</option>
              {batches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
            </select>
          </div>
          <div><label className={labelCls}>{t('classLabel')}</label><input value={classGrade} onChange={(e) => setClassGrade(e.target.value)} className={inputCls} /></div>
          <div><label className={labelCls}>{t('subject')}</label><input value={subject} onChange={(e) => setSubject(e.target.value)} className={inputCls} /></div>
          <div><label className={labelCls}>{t('monthlyFee')} ({settings.currencyCode}) *</label><input type="number" required min={0} value={monthlyFee} onChange={(e) => setMonthlyFee(Number(e.target.value))} className={`${inputCls} tabular-nums font-semibold`} /></div>
          <div><label className={labelCls}>{t('schoolOptional')}</label><input value={schoolName} onChange={(e) => setSchoolName(e.target.value)} className={inputCls} /></div>
          <div><label className={labelCls}>{t('admissionDate')}</label><input type="date" value={admissionDate} onChange={(e) => setAdmissionDate(e.target.value)} className={inputCls} /></div>
          <div className="sm:col-span-2"><label className={labelCls}>{t('address')} <span className="text-[#8E93AE] font-normal">({lang === 'bn' ? 'ঐচ্ছিক' : 'Optional'})</span></label><input value={address} onChange={(e) => setAddress(e.target.value)} className={inputCls} /></div>
          <div>
            <label className={labelCls}>{t('status')}</label>
            <select value={status} onChange={(e) => setStatus(e.target.value as CoachingStudent['status'])} className={inputCls}>
              <option value="active">{t('active')}</option>
              <option value="inactive">{t('inactive')}</option>
            </select>
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-3 border-t border-[#E5E7F0]">
          <button type="button" onClick={onClose} className={secondaryBtnCls}>{t('cancel')}</button>
          <button type="submit" className={primaryBtnCls}>{editing ? t('saveChanges') : t('addStudent')}</button>
        </div>
      </form>
    </Modal>
  );
}

function StudentProfileModal({
  studentId,
  onClose,
}: {
  studentId: string | null;
  onClose: () => void;
}) {
  const { students, batches, settings, getStudentFeeSummaries, getStudentPayments } = useCoaching();
  const { lang, t } = useLanguage();
  const [paying, setPaying] = useState<ComputedFeeSummary | null>(null);
  const [receipt, setReceipt] = useState<CoachingPayment | null>(null);

  const student = students.find((s) => s.id === studentId);
  if (!student) return null;

  const batch = batches.find((b) => b.id === student.batchId);
  const fees = getStudentFeeSummaries(student.id);
  const txns = getStudentPayments(student.id);
  const sym = settings.currencySymbol;
  const totalDue = fees.reduce((sum, f) => sum + f.dueAmount, 0);
  const totalPaid = txns.reduce((sum, p) => sum + p.amount, 0);

  return (
    <>
      <Modal
        open={Boolean(studentId)}
        onClose={onClose}
        title={student.name}
        subtitle={`${student.studentCode} · ${batch?.name || t('unassigned')} · ${student.classGrade}`}
        maxWidth="max-w-3xl"
      >
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[#E5E7F0]">
            <div className="flex items-center gap-4">
              <Avatar src={student.photo} name={student.name} size="xl" />
              <div>
                <h3 className="text-lg font-bold text-[#141233]">{student.name}</h3>
                <p className="text-xs text-[#5B5F7A]">{student.subject} · {sym}{student.monthlyFee.toLocaleString()}{t('perMonth')}</p>
                <div className="mt-1">
                  <StatusText label={student.status === 'active' ? t('active') : t('inactive')} tone={student.status === 'active' ? 'success' : 'muted'} />
                </div>
              </div>
            </div>
            <div className="flex gap-6 text-right">
              <div><p className="text-xs text-[#5B5F7A]">{t('totalPaid')}</p><p className="text-lg font-bold text-[#15803D] tabular-nums">{sym}{totalPaid.toLocaleString()}</p></div>
              <div><p className="text-xs text-[#5B5F7A]">{t('totalDue')}</p><p className="text-lg font-bold text-[#F25C05] tabular-nums">{sym}{totalDue.toLocaleString()}</p></div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div><span className="text-[#5B5F7A]">{t('phone')}:</span> <span className="font-medium text-[#141233] tabular-nums">{student.phone}</span></div>
            <div><span className="text-[#5B5F7A]">{t('guardianName')}:</span> <span className="font-medium text-[#141233]">{student.guardianName || '—'} ({student.guardianPhone || '—'})</span></div>
            <div><span className="text-[#5B5F7A]">{t('schoolOptional')}:</span> <span className="font-medium text-[#141233]">{student.schoolName || '—'}</span></div>
            <div><span className="text-[#5B5F7A]">{t('admissionDate')}:</span> <span className="font-medium text-[#141233] tabular-nums">{student.admissionDate}</span></div>
            <div className="sm:col-span-2"><span className="text-[#5B5F7A]">{t('address')}:</span> <span className="font-medium text-[#141233]">{student.address || '—'}</span></div>
          </div>

          <div>
            <h4 className="text-sm font-semibold text-[#141233] mb-2">{t('monthlyFeeStatus')}</h4>
            <div className="border border-[#E5E7F0] rounded-lg overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="bg-[#F8F8FC] text-left text-[#5B5F7A] border-b border-[#E5E7F0]">
                    <th className="px-4 py-2.5">{t('month')}</th>
                    <th className="px-3 py-2.5 text-right">{t('fee')}</th>
                    <th className="px-3 py-2.5 text-right">{t('paid')}</th>
                    <th className="px-3 py-2.5 text-right">{t('due')}</th>
                    <th className="px-3 py-2.5">{t('status')}</th>
                    <th className="px-4 py-2.5 text-right">{t('actions')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5E7F0]">
                  {fees.map((f) => (
                    <tr key={f.fee.id}>
                      <td className="px-4 py-2.5 font-medium">{f.fee.monthLabel}</td>
                      <td className="px-3 py-2.5 text-right tabular-nums">{sym}{f.fee.feeAmount.toLocaleString()}</td>
                      <td className="px-3 py-2.5 text-right tabular-nums text-[#15803D]">{sym}{f.paidAmount.toLocaleString()}</td>
                      <td className="px-3 py-2.5 text-right tabular-nums font-semibold">{sym}{f.dueAmount.toLocaleString()}</td>
                      <td className="px-3 py-2.5">
                        <StatusText label={t(f.status)} tone={f.status === 'paid' ? 'success' : f.status === 'partial' ? 'warning' : 'danger'} />
                      </td>
                      <td className="px-4 py-2.5 text-right">
                        {f.dueAmount > 0 && (
                          <button type="button" onClick={() => setPaying(f)} className="text-xs font-semibold text-[#F25C05] hover:underline cursor-pointer">
                            {t('recordPayment')}
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                  {fees.length === 0 && <tr><td colSpan={6} className="p-5 text-center text-[#5B5F7A]">{t('noMonthlyFeesYet')}</td></tr>}
                </tbody>
              </table>
            </div>
          </div>

          <div>
            <h4 className="text-sm font-semibold text-[#141233] mb-2">{t('transactionHistory')}</h4>
            <div className="border border-[#E5E7F0] rounded-lg overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="bg-[#F8F8FC] text-left text-[#5B5F7A] border-b border-[#E5E7F0]">
                    <th className="px-4 py-2.5">{t('receipt')}</th>
                    <th className="px-3 py-2.5">{t('date')}</th>
                    <th className="px-3 py-2.5">{t('month')}</th>
                    <th className="px-3 py-2.5">{t('method')}</th>
                    <th className="px-3 py-2.5 text-right">{t('amount')}</th>
                    <th className="px-4 py-2.5 text-right">{t('receipt')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5E7F0]">
                  {txns.map((p) => (
                    <tr key={p.id}>
                      <td className="px-4 py-2 font-mono">{p.receiptNumber}</td>
                      <td className="px-3 py-2 tabular-nums">{p.paymentDate}</td>
                      <td className="px-3 py-2">{p.monthKey}</td>
                      <td className="px-3 py-2">{translateMethod(p.method, lang)}{p.transactionId ? ` · ${p.transactionId}` : ''}</td>
                      <td className="px-3 py-2 text-right tabular-nums font-semibold text-[#15803D]">{sym}{p.amount.toLocaleString()}</td>
                      <td className="px-4 py-2 text-right">
                        <button type="button" onClick={() => setReceipt(p)} className="inline-flex items-center gap-1 text-[#231F6B] hover:text-[#F25C05] cursor-pointer">
                          <Download className="h-3.5 w-3.5" /> {t('view')}
                        </button>
                      </td>
                    </tr>
                  ))}
                  {txns.length === 0 && <tr><td colSpan={6} className="p-5 text-center text-[#5B5F7A]">{t('noPaymentsRecordedYet')}</td></tr>}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </Modal>

      <CoachingPaymentModal open={Boolean(paying)} onClose={() => setPaying(null)} feeSummary={paying} />
      <CoachingReceiptModal open={Boolean(receipt)} onClose={() => setReceipt(null)} payment={receipt} />
    </>
  );
}

export function CoachingStudentsView() {
  const { subscription } = useAuth();
  const { students, batches, settings, deleteStudent, getStudentFeeSummaries } = useCoaching();
  const { lang, t } = useLanguage();
  const maxStudents = subscription?.maxStudents ?? 50;
  const limitReached = maxStudents !== null && students.length >= maxStudents;
  const [search, setSearch] = useState('');
  const [classFilter, setClassFilter] = useState('all');
  const [batchFilter, setBatchFilter] = useState('all');
  const [page, setPage] = useState(1);

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<CoachingStudent | null>(null);
  const [viewingId, setViewingId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<CoachingStudent | null>(null);

  const classes = useMemo(() => Array.from(new Set(students.map((s) => s.classGrade))), [students]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return students.filter((s) => {
      if (classFilter !== 'all' && s.classGrade !== classFilter) return false;
      if (batchFilter !== 'all' && s.batchId !== batchFilter) return false;
      if (!q) return true;
      return `${s.name} ${s.studentCode} ${s.phone} ${s.guardianPhone}`.toLowerCase().includes(q);
    });
  }, [students, search, classFilter, batchFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageRows = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);
  const sym = settings.currencySymbol;

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-[#141233]">{t('coachingStudents')}</h2>
          <p className="text-sm text-[#5B5F7A] mt-0.5 tabular-nums">
            {filtered.length} {t('studentsFound')}
            {' • '}
            <span className={limitReached ? 'text-[#DC2626] font-semibold' : 'text-[#231F6B] font-medium'}>
              {maxStudents === null
                ? lang === 'bn'
                  ? 'আনলিমিটেড প্ল্যান'
                  : 'Unlimited plan'
                : lang === 'bn'
                  ? `সীমা: ${students.length}/${maxStudents} জন`
                  : `Limit: ${students.length}/${maxStudents}`}
            </span>
          </p>
        </div>
        <button
          type="button"
          disabled={limitReached}
          onClick={() => {
            setEditing(null);
            setFormOpen(true);
          }}
          className={`${primaryBtnCls} disabled:opacity-50 disabled:cursor-not-allowed`}
        >
          <Plus className="h-4 w-4" /> {t('addStudent')}
        </button>
      </div>

      {limitReached && (
        <div className="rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-xs text-[#991B1B]">
          {lang === 'bn'
            ? `আপনার বর্তমান প্ল্যানের সর্বোচ্চ ${maxStudents} জন শিক্ষার্থীর সীমা পূর্ণ হয়েছে। আরও শিক্ষার্থী যুক্ত করতে সাবস্ক্রিপশন সেকশন থেকে প্ল্যান আপগ্রেড করুন।`
            : `You have reached your current plan limit of ${maxStudents} students. Upgrade from the Subscription section to add more.`}
        </div>
      )}

      {/* Search & Filters */}
      <div className="bg-white border border-[#E5E7F0] rounded-xl p-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="relative">
          <Search className="h-4 w-4 text-[#8E93AE] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            placeholder={t('searchStudentPlaceholder')}
            className={`${inputCls} pl-9`}
          />
        </div>
        <select value={classFilter} onChange={(e) => { setClassFilter(e.target.value); setPage(1); }} className={inputCls}>
          <option value="all">{t('allClasses')}</option>
          {classes.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
        <select value={batchFilter} onChange={(e) => { setBatchFilter(e.target.value); setPage(1); }} className={inputCls}>
          <option value="all">{t('allBatches')}</option>
          {batches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
        </select>
      </div>

      {/* Table */}
      <div className="bg-white border border-[#E5E7F0] rounded-xl overflow-hidden">
        {pageRows.length === 0 ? (
          <EmptyState
            title={t('noStudentsFound')}
            description={t('noStudentsDesc')}
            actionLabel={limitReached ? undefined : t('addStudent')}
            onAction={limitReached ? undefined : () => { setEditing(null); setFormOpen(true); }}
          />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-[#F8F8FC] text-left text-xs font-medium text-[#5B5F7A] border-b border-[#E5E7F0]">
                    <th className="px-5 py-3">{t('student')}</th>
                    <th className="px-4 py-3">{t('idAndPhone')}</th>
                    <th className="px-4 py-3">{t('batch')}</th>
                    <th className="px-4 py-3 text-right">{t('monthlyFee')}</th>
                    <th className="px-4 py-3 text-right">{t('totalDue')}</th>
                    <th className="px-4 py-3">{t('status')}</th>
                    <th className="px-5 py-3 text-right">{t('actions')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5E7F0]">
                  {pageRows.map((s) => {
                    const batch = batches.find((b) => b.id === s.batchId);
                    const due = getStudentFeeSummaries(s.id).reduce((sum, f) => sum + f.dueAmount, 0);
                    return (
                      <tr key={s.id} className="hover:bg-[#F8F8FC]/60">
                        <td className="px-5 py-3">
                          <div className="flex items-center gap-3">
                            <Avatar src={s.photo} name={s.name} size="sm" />
                            <div>
                              <p className="font-medium text-[#141233] whitespace-nowrap">{s.name}</p>
                              <p className="text-xs text-[#5B5F7A]">{s.classGrade} · {s.subject}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3 text-xs whitespace-nowrap">
                          <p className="font-mono text-[#231F6B]">{s.studentCode}</p>
                          <p className="text-[#5B5F7A] tabular-nums">{s.phone}</p>
                        </td>
                        <td className="px-4 py-3 text-xs text-[#5B5F7A] whitespace-nowrap">{batch?.name || t('unassigned')}</td>
                        <td className="px-4 py-3 text-right tabular-nums font-medium">{sym}{s.monthlyFee.toLocaleString()}</td>
                        <td className="px-4 py-3 text-right tabular-nums font-semibold">
                          <span className={due > 0 ? 'text-[#F25C05]' : 'text-[#15803D]'}>{sym}{due.toLocaleString()}</span>
                        </td>
                        <td className="px-4 py-3">
                          <StatusText label={s.status === 'active' ? t('active') : t('inactive')} tone={s.status === 'active' ? 'success' : 'muted'} />
                        </td>
                        <td className="px-5 py-3">
                          <div className="flex items-center justify-end gap-1">
                            <button type="button" onClick={() => setViewingId(s.id)} className="p-1.5 rounded-lg text-[#5B5F7A] hover:text-[#231F6B] hover:bg-[#EFEFFA] cursor-pointer" aria-label={t('viewProfileAria')}><Eye className="h-4 w-4" /></button>
                            <button type="button" onClick={() => { setEditing(s); setFormOpen(true); }} className="p-1.5 rounded-lg text-[#5B5F7A] hover:text-[#231F6B] hover:bg-[#EFEFFA] cursor-pointer" aria-label={t('editStudentAria')}><Pencil className="h-4 w-4" /></button>
                            <button type="button" onClick={() => setDeleting(s)} className="p-1.5 rounded-lg text-[#5B5F7A] hover:text-[#DC2626] hover:bg-[#FEF2F2] cursor-pointer" aria-label={t('deleteStudentAria')}><Trash2 className="h-4 w-4" /></button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {totalPages > 1 && (
              <div className="px-5 py-3 border-t border-[#E5E7F0] flex items-center justify-between text-xs text-[#5B5F7A]">
                <span className="tabular-nums">{t('pageOf')} {safePage} {t('of')} {totalPages}</span>
                <div className="flex items-center gap-1.5">
                  <button type="button" disabled={safePage <= 1} onClick={() => setPage((p) => p - 1)} className="p-1.5 rounded border border-[#E5E7F0] disabled:opacity-40 cursor-pointer"><ChevronLeft className="h-3.5 w-3.5" /></button>
                  <button type="button" disabled={safePage >= totalPages} onClick={() => setPage((p) => p + 1)} className="p-1.5 rounded border border-[#E5E7F0] disabled:opacity-40 cursor-pointer"><ChevronRight className="h-3.5 w-3.5" /></button>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {formOpen && (
        <StudentFormModal open={formOpen} editing={editing} onClose={() => { setFormOpen(false); setEditing(null); }} />
      )}
      <StudentProfileModal studentId={viewingId} onClose={() => setViewingId(null)} />
      <ConfirmDialog
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        onConfirm={() => deleting && deleteStudent(deleting.id)}
        title={t('deleteStudentTitle')}
        description={
          lang === 'bn'
            ? `${deleting?.name} (${deleting?.studentCode}) এবং তার সাথে যুক্ত সব মাসিক ফি ও পেমেন্ট লেনদেন মুছে ফেলবেন?`
            : `Delete ${deleting?.name} (${deleting?.studentCode}) and all linked monthly fee and payment transaction records?`
        }
      />
    </div>
  );
}
