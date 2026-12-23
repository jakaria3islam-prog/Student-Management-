import React, { useState } from 'react';
import { Pencil, Plus, Trash2, UserMinus, UserPlus } from 'lucide-react';
import { useCoaching } from '../../store/CoachingContext';
import { useLanguage } from '../../i18n/LanguageContext';
import type { CoachingBatch } from '../../types/coaching';
import { Avatar, ConfirmDialog, Modal, inputCls, labelCls, primaryBtnCls, secondaryBtnCls } from '../ui/Primitives';

export function CoachingBatchesView() {
  const { batches, students, settings, addBatch, updateBatch, deleteBatch, assignStudentToBatch } = useCoaching();
  const { lang, t } = useLanguage();
  const sym = settings.currencySymbol;

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<CoachingBatch | null>(null);
  const [deleting, setDeleting] = useState<CoachingBatch | null>(null);
  const [managingBatch, setManagingBatch] = useState<CoachingBatch | null>(null);
  const [addStudentId, setAddStudentId] = useState('');

  const [name, setName] = useState('');
  const [classGrade, setClassGrade] = useState('');
  const [subject, setSubject] = useState('');
  const [teacherName, setTeacherName] = useState('');
  const [schedule, setSchedule] = useState('');

  const openAdd = () => {
    setEditing(null);
    setName('');
    setClassGrade('');
    setSubject('');
    setTeacherName('');
    setSchedule('');
    setFormOpen(true);
  };

  const openEdit = (b: CoachingBatch) => {
    setEditing(b);
    setName(b.name);
    setClassGrade(b.classGrade);
    setSubject(b.subject);
    setTeacherName(b.teacherName || '');
    setSchedule(b.schedule || '');
    setFormOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      name: name.trim(),
      classGrade: classGrade.trim(),
      subject: subject.trim(),
      teacherName: teacherName.trim() || undefined,
      schedule: schedule.trim() || undefined,
      monthlyFee: editing ? editing.monthlyFee : 0,
    };
    const res = editing ? updateBatch(editing.id, payload) : addBatch(payload);
    if (res.ok) setFormOpen(false);
  };

  const batchStudents = managingBatch ? students.filter((s) => s.batchId === managingBatch.id) : [];
  const otherStudents = managingBatch ? students.filter((s) => s.batchId !== managingBatch.id) : [];

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-[#141233]">{t('batchManagement')}</h2>
          <p className="text-sm text-[#5B5F7A] mt-0.5 tabular-nums">{batches.length} {t('batchesCount')}</p>
        </div>
        <button type="button" onClick={openAdd} className={primaryBtnCls}>
          <Plus className="h-4 w-4" /> {t('createBatch')}
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {batches.map((b) => {
          const enrolled = students.filter((s) => s.batchId === b.id);
          return (
            <div key={b.id} className="bg-white border border-[#E5E7F0] rounded-xl p-5 flex flex-col gap-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="font-semibold text-[#141233]">{b.name}</h3>
                  <p className="text-xs text-[#5B5F7A] mt-0.5">{b.classGrade} · {b.subject}</p>
                </div>
                {b.monthlyFee > 0 && (
                  <span className="text-sm font-bold text-[#231F6B] tabular-nums">{sym}{b.monthlyFee.toLocaleString()}{t('perMonth')}</span>
                )}
              </div>

              <div className="text-xs text-[#5B5F7A] space-y-1 border-t border-[#E5E7F0] pt-3">
                <p><span className="text-[#141233] font-medium">{t('teacher')}:</span> {b.teacherName || '—'}</p>
                <p><span className="text-[#141233] font-medium">{t('schedule')}:</span> {b.schedule || '—'}</p>
                <p><span className="text-[#141233] font-medium">{t('navStudents')}:</span> <span className="tabular-nums">{enrolled.length}</span> {t('enrolledStudents')}</p>
              </div>

              <div className="flex items-center justify-between gap-2 pt-3 border-t border-[#E5E7F0] mt-auto">
                <button type="button" onClick={() => { setManagingBatch(b); setAddStudentId(''); }} className="text-xs font-semibold text-[#231F6B] hover:text-[#F25C05] cursor-pointer">
                  {t('manageStudents')} ({enrolled.length})
                </button>
                <div className="flex items-center gap-1">
                  <button type="button" onClick={() => openEdit(b)} className="p-1.5 rounded-lg text-[#5B5F7A] hover:text-[#231F6B] hover:bg-[#EFEFFA] cursor-pointer" aria-label={t('editBatchAria')}><Pencil className="h-3.5 w-3.5" /></button>
                  <button type="button" onClick={() => setDeleting(b)} className="p-1.5 rounded-lg text-[#5B5F7A] hover:text-[#DC2626] hover:bg-[#FEF2F2] cursor-pointer" aria-label={t('deleteBatchAria')}><Trash2 className="h-3.5 w-3.5" /></button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Add/Edit Batch Modal */}
      <Modal open={formOpen} onClose={() => setFormOpen(false)} title={editing ? t('editBatch') : t('createBatch')} maxWidth="max-w-md">
        <form onSubmit={handleSave} className="space-y-4">
          <div><label className={labelCls}>{t('batchName')} *</label><input required value={name} onChange={(e) => setName(e.target.value)} placeholder={lang === 'bn' ? 'যেমন: HSC পদার্থবিজ্ঞান বিকাল' : 'e.g. HSC Physics Evening'} className={inputCls} /></div>
          <div className="grid grid-cols-2 gap-3">
            <div><label className={labelCls}>{t('classLabel')}</label><input required value={classGrade} onChange={(e) => setClassGrade(e.target.value)} className={inputCls} /></div>
            <div><label className={labelCls}>{t('subject')}</label><input required value={subject} onChange={(e) => setSubject(e.target.value)} className={inputCls} /></div>
          </div>
          <div><label className={labelCls}>{t('assignedTeacher')}</label><input value={teacherName} onChange={(e) => setTeacherName(e.target.value)} className={inputCls} /></div>
          <div><label className={labelCls}>{t('schedule')}</label><input value={schedule} onChange={(e) => setSchedule(e.target.value)} placeholder={lang === 'bn' ? 'রবি, মঙ্গল, বৃহস্পতি · বিকাল ৫টা' : 'Sun, Tue, Thu · 5:00 PM'} className={inputCls} /></div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setFormOpen(false)} className={secondaryBtnCls}>{t('cancel')}</button>
            <button type="submit" className={primaryBtnCls}>{editing ? t('saveChanges') : t('createBatch')}</button>
          </div>
        </form>
      </Modal>

      {/* Manage Batch Students Modal */}
      <Modal
        open={Boolean(managingBatch)}
        onClose={() => setManagingBatch(null)}
        title={lang === 'bn' ? `${managingBatch?.name || ''} — শিক্ষার্থী` : `Students in ${managingBatch?.name || ''}`}
        subtitle={`${batchStudents.length} ${t('enrolledStudents')}`}
        maxWidth="max-w-lg"
      >
        <div className="space-y-4">
          {otherStudents.length > 0 && (
            <div className="flex gap-2">
              <select value={addStudentId} onChange={(e) => setAddStudentId(e.target.value)} className={inputCls}>
                <option value="">{t('selectStudentToAdd')}</option>
                {otherStudents.map((s) => <option key={s.id} value={s.id}>{s.name} ({s.studentCode})</option>)}
              </select>
              <button
                type="button"
                disabled={!addStudentId || !managingBatch}
                onClick={() => {
                  if (managingBatch && addStudentId) {
                    assignStudentToBatch(addStudentId, managingBatch.id);
                    setAddStudentId('');
                  }
                }}
                className={primaryBtnCls}
              >
                <UserPlus className="h-4 w-4" /> {t('add')}
              </button>
            </div>
          )}

          <div className="divide-y divide-[#E5E7F0] border border-[#E5E7F0] rounded-lg max-h-80 overflow-y-auto">
            {batchStudents.map((s) => (
              <div key={s.id} className="px-4 py-3 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <Avatar src={s.photo} name={s.name} size="sm" />
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-[#141233] truncate">{s.name}</p>
                    <p className="text-xs font-mono text-[#5B5F7A]">{s.studentCode}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => assignStudentToBatch(s.id, '')}
                  className="inline-flex items-center gap-1 text-xs font-medium text-[#DC2626] hover:underline cursor-pointer"
                >
                  <UserMinus className="h-3.5 w-3.5" /> {t('remove')}
                </button>
              </div>
            ))}
            {batchStudents.length === 0 && (
              <p className="p-6 text-center text-xs text-[#5B5F7A]">{t('noStudentsInBatch')}</p>
            )}
          </div>
        </div>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        onConfirm={() => deleting && deleteBatch(deleting.id)}
        title={t('deleteBatchTitle')}
        description={
          lang === 'bn'
            ? `"${deleting?.name}" ব্যাচটি মুছে ফেলবেন? এই ব্যাচের শিক্ষার্থীরা মুছে যাবে না, শুধু ব্যাচ থেকে সরে যাবে।`
            : `Delete "${deleting?.name}"? Students in this batch will become unassigned but will not be deleted.`
        }
      />
    </div>
  );
}
