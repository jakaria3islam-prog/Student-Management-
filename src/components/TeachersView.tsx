import React, { useState } from 'react';
import { Pencil, Plus, Trash2, Upload } from 'lucide-react';
import { useSms } from '../store/SmsContext';
import type { AttendanceStatus, Teacher } from '../types/sms';
import {
  Avatar,
  ConfirmDialog,
  Modal,
  StatusText,
  indigoBtnCls,
  inputCls,
  labelCls,
  primaryBtnCls,
  secondaryBtnCls,
} from './ui/Primitives';

export function TeachersView() {
  const { db, can, addTeacher, updateTeacher, deleteTeacher, markTeacherAttendance, toast } = useSms();
  const [tab, setTab] = useState<'directory' | 'attendance'>('directory');
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Teacher | null>(null);
  const [deleting, setDeleting] = useState<Teacher | null>(null);

  // Teacher Attendance state
  const [attDate, setAttDate] = useState(new Date().toISOString().slice(0, 10));
  const [draftAtt, setDraftAtt] = useState<Record<string, AttendanceStatus>>(() => {
    const init: Record<string, AttendanceStatus> = {};
    db.teachers.forEach((t) => {
      const existing = db.teacherAttendance.find((r) => r.teacherId === t.id && r.date === attDate);
      init[t.id] = existing?.status || 'present';
    });
    return init;
  });

  // Form fields
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [gender, setGender] = useState<Teacher['gender']>('Male');
  const [designation, setDesignation] = useState('');
  const [departmentId, setDepartmentId] = useState(db.departments[0]?.id || '');
  const [qualification, setQualification] = useState('');
  const [salary, setSalary] = useState(45000);
  const [address, setAddress] = useState('');
  const [photo, setPhoto] = useState<string | undefined>(undefined);
  const [assignedClassIds, setAssignedClassIds] = useState<string[]>([]);
  const [assignedSubjectIds, setAssignedSubjectIds] = useState<string[]>([]);

  const openAdd = () => {
    setEditing(null);
    setName('');
    setEmail('');
    setPhone('');
    setGender('Male');
    setDesignation('Lecturer');
    setDepartmentId(db.departments[0]?.id || '');
    setQualification('');
    setSalary(45000);
    setAddress('');
    setPhoto(undefined);
    setAssignedClassIds([]);
    setAssignedSubjectIds([]);
    setFormOpen(true);
  };

  const openEdit = (t: Teacher) => {
    setEditing(t);
    setName(t.name);
    setEmail(t.email);
    setPhone(t.phone);
    setGender(t.gender);
    setDesignation(t.designation);
    setDepartmentId(t.departmentId);
    setQualification(t.qualification);
    setSalary(t.salary);
    setAddress(t.address);
    setPhoto(t.photo);
    setAssignedClassIds(t.assignedClassIds);
    setAssignedSubjectIds(t.assignedSubjectIds);
    setFormOpen(true);
  };

  const handlePhoto = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 400_000) {
      toast('Photo must be under 400 KB.', 'error');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => setPhoto(String(reader.result));
    reader.readAsDataURL(file);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim()) {
      toast('Name and email are required.', 'error');
      return;
    }
    const payload = {
      name: name.trim(),
      email: email.trim(),
      phone: phone.trim(),
      gender,
      designation: designation.trim(),
      departmentId,
      qualification: qualification.trim(),
      joiningDate: editing?.joiningDate || new Date().toISOString().slice(0, 10),
      salary: Number(salary) || 0,
      address: address.trim(),
      photo,
      assignedClassIds,
      assignedSubjectIds,
      accountEmail: email.trim(),
      status: editing?.status || ('active' as const),
    };
    if (editing) updateTeacher(editing.id, payload);
    else addTeacher(payload);
    setFormOpen(false);
  };

  const toggleArr = (arr: string[], id: string, setter: (v: string[]) => void) => {
    setter(arr.includes(id) ? arr.filter((x) => x !== id) : [...arr, id]);
  };

  const saveTeacherAtt = () => {
    const entries = db.teachers.map((t) => ({
      teacherId: t.id,
      status: draftAtt[t.id] || 'present',
    }));
    markTeacherAttendance(entries, attDate);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-[#141233]">Teachers & Faculty</h2>
          <p className="text-sm text-[#5B5F7A] mt-0.5 tabular-nums">{db.teachers.length} faculty members</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1 p-1 bg-white border border-[#E5E7F0] rounded-lg">
            <button
              type="button"
              onClick={() => setTab('directory')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer ${tab === 'directory' ? 'bg-[#231F6B] text-white' : 'text-[#5B5F7A]'}`}
            >
              Directory
            </button>
            <button
              type="button"
              onClick={() => setTab('attendance')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer ${tab === 'attendance' ? 'bg-[#231F6B] text-white' : 'text-[#5B5F7A]'}`}
            >
              Attendance
            </button>
          </div>
          {can('teachers:write') && (
            <button type="button" onClick={openAdd} className={primaryBtnCls}>
              <Plus className="h-4 w-4" /> Add Teacher
            </button>
          )}
        </div>
      </div>

      {tab === 'directory' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {db.teachers.map((t) => {
            const dept = db.departments.find((d) => d.id === t.departmentId);
            const classes = t.assignedClassIds.map((cid) => db.classes.find((c) => c.id === cid)?.name).filter(Boolean);
            const subjects = t.assignedSubjectIds.map((sid) => db.subjects.find((s) => s.id === sid)?.name).filter(Boolean);
            return (
              <div key={t.id} className="bg-white border border-[#E5E7F0] rounded-xl p-5 flex flex-col gap-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <Avatar src={t.photo} name={t.name} size="lg" />
                    <div className="min-w-0">
                      <h3 className="font-semibold text-[#141233] truncate">{t.name}</h3>
                      <p className="text-xs text-[#5B5F7A] truncate">{t.designation}</p>
                      <p className="text-[11px] font-mono text-[#231F6B] mt-0.5">{t.employeeCode} · {dept?.code || '—'}</p>
                    </div>
                  </div>
                  <StatusText label={t.status === 'active' ? 'Active' : 'Inactive'} tone={t.status === 'active' ? 'success' : 'muted'} />
                </div>

                <div className="space-y-1.5 text-xs text-[#5B5F7A] border-t border-[#E5E7F0] pt-3">
                  <p><span className="text-[#141233] font-medium">Email:</span> {t.email}</p>
                  <p><span className="text-[#141233] font-medium">Phone:</span> <span className="tabular-nums">{t.phone}</span></p>
                  <p><span className="text-[#141233] font-medium">Classes:</span> {classes.length ? classes.join(', ') : 'Unassigned'}</p>
                  <p><span className="text-[#141233] font-medium">Subjects:</span> {subjects.length ? subjects.join(', ') : 'Unassigned'}</p>
                </div>

                {can('teachers:write') && (
                  <div className="flex items-center justify-end gap-2 mt-auto pt-2 border-t border-[#E5E7F0]">
                    <button type="button" onClick={() => openEdit(t)} className={secondaryBtnCls}>
                      <Pencil className="h-3.5 w-3.5" /> Edit
                    </button>
                    {can('teachers:delete') && (
                      <button
                        type="button"
                        onClick={() => setDeleting(t)}
                        className="p-2 rounded-lg border border-[#E5E7F0] text-[#5B5F7A] hover:text-[#DC2626] hover:border-[#FECACA] cursor-pointer"
                        aria-label="Delete teacher"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      ) : (
        <div className="bg-white border border-[#E5E7F0] rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-[#E5E7F0] flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <label className="text-xs font-medium text-[#5B5F7A]">Attendance Date</label>
              <input
                type="date"
                value={attDate}
                onChange={(e) => {
                  const nextDate = e.target.value;
                  setAttDate(nextDate);
                  const nextDraft: Record<string, AttendanceStatus> = {};
                  db.teachers.forEach((t) => {
                    const ex = db.teacherAttendance.find((r) => r.teacherId === t.id && r.date === nextDate);
                    nextDraft[t.id] = ex?.status || 'present';
                  });
                  setDraftAtt(nextDraft);
                }}
                className="px-3 py-1.5 text-sm border border-[#E5E7F0] rounded-lg"
              />
            </div>
            {can('teachers:write') && (
              <button type="button" onClick={saveTeacherAtt} className={indigoBtnCls}>
                Save Attendance
              </button>
            )}
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-[#F8F8FC] text-left text-xs text-[#5B5F7A] border-b border-[#E5E7F0]">
                  <th className="px-5 py-3">Teacher</th>
                  <th className="px-4 py-3">Code</th>
                  <th className="px-5 py-3 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E7F0]">
                {db.teachers.map((t) => (
                  <tr key={t.id}>
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-3">
                        <Avatar src={t.photo} name={t.name} size="sm" />
                        <span className="font-medium text-[#141233]">{t.name}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-[#5B5F7A]">{t.employeeCode}</td>
                    <td className="px-5 py-3">
                      <div className="flex items-center justify-end gap-1.5">
                        {(['present', 'absent', 'late', 'leave'] as AttendanceStatus[]).map((st) => (
                          <button
                            key={st}
                            type="button"
                            disabled={!can('teachers:write')}
                            onClick={() => setDraftAtt((prev) => ({ ...prev, [t.id]: st }))}
                            className={`px-2.5 py-1 text-xs font-medium rounded-md border capitalize cursor-pointer ${
                              draftAtt[t.id] === st
                                ? st === 'present'
                                  ? 'bg-[#231F6B] border-[#231F6B] text-white'
                                  : st === 'absent'
                                    ? 'bg-[#DC2626] border-[#DC2626] text-white'
                                    : 'bg-[#F25C05] border-[#F25C05] text-white'
                                : 'border-[#E5E7F0] text-[#5B5F7A] bg-white'
                            }`}
                          >
                            {st}
                          </button>
                        ))}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <Modal open={formOpen} onClose={() => setFormOpen(false)} title={editing ? 'Edit Teacher' : 'Add Teacher'} maxWidth="max-w-2xl">
        <form onSubmit={handleSave} className="space-y-4">
          <div className="flex items-center gap-4">
            <Avatar src={photo} name={name || 'Teacher'} size="xl" />
            <label className={`${secondaryBtnCls} cursor-pointer`}>
              <Upload className="h-4 w-4" /> Upload Photo
              <input type="file" accept="image/*" onChange={handlePhoto} className="hidden" />
            </label>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div><label className={labelCls}>Full Name *</label><input required value={name} onChange={(e) => setName(e.target.value)} className={inputCls} /></div>
            <div><label className={labelCls}>Email (Login Account) *</label><input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} className={inputCls} /></div>
            <div><label className={labelCls}>Phone</label><input value={phone} onChange={(e) => setPhone(e.target.value)} className={inputCls} /></div>
            <div><label className={labelCls}>Gender</label><select value={gender} onChange={(e) => setGender(e.target.value as Teacher['gender'])} className={inputCls}><option>Male</option><option>Female</option><option>Other</option></select></div>
            <div><label className={labelCls}>Designation</label><input value={designation} onChange={(e) => setDesignation(e.target.value)} className={inputCls} /></div>
            <div><label className={labelCls}>Department</label><select value={departmentId} onChange={(e) => setDepartmentId(e.target.value)} className={inputCls}>{db.departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}</select></div>
            <div><label className={labelCls}>Qualification</label><input value={qualification} onChange={(e) => setQualification(e.target.value)} className={inputCls} /></div>
            <div><label className={labelCls}>Monthly Salary ({db.settings.currencyCode})</label><input type="number" value={salary} onChange={(e) => setSalary(Number(e.target.value))} className={`${inputCls} tabular-nums`} /></div>
            <div className="sm:col-span-2"><label className={labelCls}>Address</label><input value={address} onChange={(e) => setAddress(e.target.value)} className={inputCls} /></div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-[#E5E7F0]">
            <div>
              <p className={labelCls}>Assigned Classes</p>
              <div className="space-y-1.5 mt-1">
                {db.classes.map((c) => (
                  <label key={c.id} className="flex items-center gap-2 text-sm text-[#141233]">
                    <input type="checkbox" checked={assignedClassIds.includes(c.id)} onChange={() => toggleArr(assignedClassIds, c.id, setAssignedClassIds)} />
                    {c.name}
                  </label>
                ))}
              </div>
            </div>
            <div>
              <p className={labelCls}>Assigned Subjects</p>
              <div className="space-y-1.5 mt-1 max-h-36 overflow-y-auto">
                {db.subjects.map((s) => (
                  <label key={s.id} className="flex items-center gap-2 text-xs text-[#141233]">
                    <input type="checkbox" checked={assignedSubjectIds.includes(s.id)} onChange={() => toggleArr(assignedSubjectIds, s.id, setAssignedSubjectIds)} />
                    {s.name} ({s.code})
                  </label>
                ))}
              </div>
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t border-[#E5E7F0]">
            <button type="button" onClick={() => setFormOpen(false)} className={secondaryBtnCls}>Cancel</button>
            <button type="submit" className={primaryBtnCls}>{editing ? 'Save Changes' : 'Add Teacher'}</button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        onConfirm={() => deleting && deleteTeacher(deleting.id)}
        title="Delete Teacher Account?"
        description={`Remove ${deleting?.name} (${deleting?.employeeCode}) from the faculty directory?`}
      />
    </div>
  );
}
