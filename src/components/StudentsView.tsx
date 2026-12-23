import React, { useMemo, useState } from 'react';
import { Eye, Pencil, Plus, Search, Trash2, Upload } from 'lucide-react';
import { useSms } from '../store/SmsContext';
import type { Guardian, Student, StudentDocument } from '../types/sms';
import { gradeForPercent } from '../utils/exports';
import {
  Avatar,
  ConfirmDialog,
  EmptyState,
  Modal,
  StatusText,
  indigoBtnCls,
  inputCls,
  labelCls,
  primaryBtnCls,
  secondaryBtnCls,
} from './ui/Primitives';

const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];

function StudentFormModal({
  open,
  onClose,
  editing,
}: {
  open: boolean;
  onClose: () => void;
  editing: Student | null;
}) {
  const { db, addStudent, updateStudent, toast } = useSms();
  const guardian = editing ? db.guardians.find((g) => g.id === editing.guardianId) : undefined;
  const activeSession = db.sessions.find((s) => s.isCurrent) || db.sessions[0];

  const [firstName, setFirstName] = useState(editing?.firstName || '');
  const [lastName, setLastName] = useState(editing?.lastName || '');
  const [gender, setGender] = useState<Student['gender']>(editing?.gender || 'Male');
  const [dob, setDob] = useState(editing?.dob || '2011-01-15');
  const [bloodGroup, setBloodGroup] = useState(editing?.bloodGroup || 'O+');
  const [phone, setPhone] = useState(editing?.phone || '');
  const [email, setEmail] = useState(editing?.email || '');
  const [address, setAddress] = useState(editing?.address || '');
  const [previousSchool, setPreviousSchool] = useState(editing?.previousSchool || '');
  const [emergencyContact, setEmergencyContact] = useState(editing?.emergencyContact || '');
  const [admissionDate, setAdmissionDate] = useState(editing?.admissionDate || new Date().toISOString().slice(0, 10));
  const [classId, setClassId] = useState(editing?.classId || db.classes[0]?.id || '');
  const [sectionId, setSectionId] = useState(editing?.sectionId || db.sections[0]?.id || '');
  const [rollNumber, setRollNumber] = useState(editing?.rollNumber || 1);
  const [status, setStatus] = useState<Student['status']>(editing?.status || 'active');
  const [scholarshipPercent, setScholarshipPercent] = useState(editing?.scholarshipPercent || 0);
  const [photo, setPhoto] = useState<string | undefined>(editing?.photo);

  const [gName, setGName] = useState(guardian?.name || '');
  const [gRelation, setGRelation] = useState<Guardian['relation']>(guardian?.relation || 'Father');
  const [gPhone, setGPhone] = useState(guardian?.phone || '');
  const [gEmail, setGEmail] = useState(guardian?.email || '');
  const [gOccupation, setGOccupation] = useState(guardian?.occupation || '');

  const classSections = db.sections.filter((s) => s.classId === classId);

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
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

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!firstName.trim() || !lastName.trim() || !gName.trim() || !gPhone.trim()) {
      toast('Please fill student name, guardian name, and guardian phone.', 'error');
      return;
    }
    const targetSection = classSections.some((s) => s.id === sectionId) ? sectionId : classSections[0]?.id || sectionId;
    if (editing) {
      updateStudent(
        editing.id,
        {
          firstName: firstName.trim(),
          lastName: lastName.trim(),
          gender,
          dob,
          bloodGroup,
          phone,
          email,
          address,
          previousSchool,
          emergencyContact: emergencyContact || gPhone,
          admissionDate,
          classId,
          sectionId: targetSection,
          rollNumber: Number(rollNumber) || 1,
          status,
          scholarshipPercent: Number(scholarshipPercent) || 0,
          photo,
        },
        {
          name: gName.trim(),
          relation: gRelation,
          phone: gPhone.trim(),
          email: gEmail.trim(),
          occupation: gOccupation.trim(),
          address,
        }
      );
    } else {
      addStudent(
        {
          firstName: firstName.trim(),
          lastName: lastName.trim(),
          gender,
          dob,
          bloodGroup,
          phone,
          email,
          address,
          previousSchool,
          emergencyContact: emergencyContact || gPhone,
          admissionDate,
          sessionId: activeSession?.id || 'ses-2026',
          classId,
          sectionId: targetSection,
          rollNumber: Number(rollNumber) || 1,
          status,
          scholarshipPercent: Number(scholarshipPercent) || 0,
          photo,
        },
        {
          name: gName.trim(),
          relation: gRelation,
          phone: gPhone.trim(),
          email: gEmail.trim(),
          occupation: gOccupation.trim(),
          address,
        }
      );
    }
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editing ? `Edit Student — ${editing.firstName} ${editing.lastName}` : 'Add New Student'}
      subtitle={editing ? `Student ID: ${editing.studentCode}` : 'Student ID & Admission Number are generated automatically.'}
      maxWidth="max-w-3xl"
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        <div className="flex items-center gap-4 pb-4 border-b border-[#E5E7F0]">
          <Avatar src={photo} name={`${firstName || 'N'} ${lastName || 'S'}`} size="xl" />
          <div>
            <label className={`${secondaryBtnCls} cursor-pointer`}>
              <Upload className="h-4 w-4" />
              Upload Photo
              <input type="file" accept="image/*" onChange={handlePhotoUpload} className="hidden" />
            </label>
            <p className="text-xs text-[#5B5F7A] mt-1">JPG or PNG, max 400 KB.</p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className={labelCls}>First Name *</label>
            <input required value={firstName} onChange={(e) => setFirstName(e.target.value)} className={inputCls} />
          </div>
          <div>
            <label className={labelCls}>Last Name *</label>
            <input required value={lastName} onChange={(e) => setLastName(e.target.value)} className={inputCls} />
          </div>
          <div>
            <label className={labelCls}>Gender</label>
            <select value={gender} onChange={(e) => setGender(e.target.value as Student['gender'])} className={inputCls}>
              <option value="Male">Male</option>
              <option value="Female">Female</option>
              <option value="Other">Other</option>
            </select>
          </div>
          <div>
            <label className={labelCls}>Date of Birth</label>
            <input type="date" value={dob} onChange={(e) => setDob(e.target.value)} className={inputCls} />
          </div>
          <div>
            <label className={labelCls}>Blood Group</label>
            <select value={bloodGroup} onChange={(e) => setBloodGroup(e.target.value)} className={inputCls}>
              {BLOOD_GROUPS.map((bg) => (
                <option key={bg} value={bg}>{bg}</option>
              ))}
            </select>
          </div>
          <div>
            <label className={labelCls}>Admission Date</label>
            <input type="date" value={admissionDate} onChange={(e) => setAdmissionDate(e.target.value)} className={inputCls} />
          </div>
          <div>
            <label className={labelCls}>Class</label>
            <select
              value={classId}
              onChange={(e) => {
                setClassId(e.target.value);
                const firstSec = db.sections.find((s) => s.classId === e.target.value);
                if (firstSec) setSectionId(firstSec.id);
              }}
              className={inputCls}
            >
              {db.classes.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className={labelCls}>Section</label>
            <select value={sectionId} onChange={(e) => setSectionId(e.target.value)} className={inputCls}>
              {classSections.map((s) => (
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className={labelCls}>Roll Number</label>
            <input type="number" min={1} value={rollNumber} onChange={(e) => setRollNumber(Number(e.target.value))} className={`${inputCls} tabular-nums`} />
          </div>
          <div>
            <label className={labelCls}>Student Phone</label>
            <input value={phone} onChange={(e) => setPhone(e.target.value)} className={inputCls} placeholder="+880..." />
          </div>
          <div>
            <label className={labelCls}>Student Email</label>
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} className={inputCls} />
          </div>
          <div>
            <label className={labelCls}>Scholarship Discount (%)</label>
            <input type="number" min={0} max={100} value={scholarshipPercent} onChange={(e) => setScholarshipPercent(Number(e.target.value))} className={`${inputCls} tabular-nums`} />
          </div>
          <div className="sm:col-span-2">
            <label className={labelCls}>Address</label>
            <input value={address} onChange={(e) => setAddress(e.target.value)} className={inputCls} />
          </div>
          <div>
            <label className={labelCls}>Status</label>
            <select value={status} onChange={(e) => setStatus(e.target.value as Student['status'])} className={inputCls}>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
              <option value="graduated">Graduated</option>
              <option value="transferred">Transferred</option>
            </select>
          </div>
          <div className="sm:col-span-2">
            <label className={labelCls}>Previous School</label>
            <input value={previousSchool} onChange={(e) => setPreviousSchool(e.target.value)} className={inputCls} />
          </div>
          <div>
            <label className={labelCls}>Emergency Contact</label>
            <input value={emergencyContact} onChange={(e) => setEmergencyContact(e.target.value)} className={inputCls} />
          </div>
        </div>

        <div className="pt-4 border-t border-[#E5E7F0]">
          <h3 className="text-sm font-semibold text-[#141233] mb-3">Parent / Guardian Information</h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className={labelCls}>Guardian Name *</label>
              <input required value={gName} onChange={(e) => setGName(e.target.value)} className={inputCls} />
            </div>
            <div>
              <label className={labelCls}>Relation</label>
              <select value={gRelation} onChange={(e) => setGRelation(e.target.value as Guardian['relation'])} className={inputCls}>
                <option value="Father">Father</option>
                <option value="Mother">Mother</option>
                <option value="Guardian">Guardian</option>
              </select>
            </div>
            <div>
              <label className={labelCls}>Guardian Phone *</label>
              <input required value={gPhone} onChange={(e) => setGPhone(e.target.value)} className={inputCls} />
            </div>
            <div className="sm:col-span-2">
              <label className={labelCls}>Guardian Email</label>
              <input type="email" value={gEmail} onChange={(e) => setGEmail(e.target.value)} className={inputCls} />
            </div>
            <div>
              <label className={labelCls}>Occupation</label>
              <input value={gOccupation} onChange={(e) => setGOccupation(e.target.value)} className={inputCls} />
            </div>
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 pt-4 border-t border-[#E5E7F0]">
          <button type="button" onClick={onClose} className={secondaryBtnCls}>Cancel</button>
          <button type="submit" className={primaryBtnCls}>
            {editing ? 'Save Changes' : 'Enroll Student'}
          </button>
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
  const { db, can, addStudentDocument, removeStudentDocument, toast } = useSms();
  const [tab, setTab] = useState<'personal' | 'academic' | 'attendance' | 'payments' | 'results' | 'documents'>('personal');
  const [docTitle, setDocTitle] = useState('');
  const [docCategory, setDocCategory] = useState<StudentDocument['category']>('Birth Certificate');

  const student = db.students.find((s) => s.id === studentId);
  if (!student) return null;

  const cls = db.classes.find((c) => c.id === student.classId);
  const sec = db.sections.find((s) => s.id === student.sectionId);
  const session = db.sessions.find((s) => s.id === student.sessionId);
  const guardian = db.guardians.find((g) => g.id === student.guardianId);
  const attRecords = db.attendance.filter((a) => a.studentId === student.id).sort((a, b) => b.date.localeCompare(a.date));
  const attPct =
    attRecords.length > 0
      ? Math.round(
          (attRecords.filter((a) => a.status === 'present' || a.status === 'late').length / attRecords.length) * 100
        )
      : 0;
  const studentInvoices = db.invoices.filter((i) => i.studentId === student.id);
  const studentPayments = db.payments.filter((p) => p.studentId === student.id);
  const studentMarks = db.marks.filter((m) => m.studentId === student.id);

  const handleDocUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!docTitle.trim()) {
      toast('Enter a document title first.', 'error');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      addStudentDocument(student.id, {
        title: docTitle.trim(),
        category: docCategory,
        fileName: file.name,
        dataUrl: file.size <= 350_000 ? String(reader.result) : undefined,
      });
      setDocTitle('');
    };
    reader.readAsDataURL(file);
  };

  const tabs: { id: typeof tab; label: string }[] = [
    { id: 'personal', label: 'Personal' },
    { id: 'academic', label: 'Academic' },
    { id: 'attendance', label: 'Attendance' },
    { id: 'payments', label: 'Payments' },
    { id: 'results', label: 'Results' },
    { id: 'documents', label: 'Documents' },
  ];

  return (
    <Modal
      open={Boolean(studentId)}
      onClose={onClose}
      title={`${student.firstName} ${student.lastName}`}
      subtitle={`${student.studentCode} · ${cls?.name || '—'} · ${sec?.name || '—'} · Roll ${student.rollNumber}`}
      maxWidth="max-w-4xl"
    >
      <div className="flex flex-wrap items-center gap-4 pb-4 border-b border-[#E5E7F0]">
        <Avatar src={student.photo} name={`${student.firstName} ${student.lastName}`} size="xl" />
        <div className="flex-1 min-w-[200px]">
          <div className="flex items-center gap-3 flex-wrap">
            <h3 className="text-lg font-bold text-[#141233]">{student.firstName} {student.lastName}</h3>
            <StatusText label={student.status.toUpperCase()} tone={student.status === 'active' ? 'success' : 'muted'} />
          </div>
          <p className="text-xs text-[#5B5F7A] mt-1">
            Admission No: <span className="font-mono">{student.admissionNumber}</span> · Session {session?.name} · Attendance{' '}
            <span className="tabular-nums font-semibold text-[#141233]">{attPct}%</span>
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-1 p-1 bg-[#F8F8FC] rounded-lg mt-4 overflow-x-auto">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap transition-colors cursor-pointer ${
              tab === t.id ? 'bg-white text-[#231F6B] shadow-sm' : 'text-[#5B5F7A] hover:text-[#141233]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="mt-5">
        {tab === 'personal' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-4 text-sm">
            {[
              ['Full Name', `${student.firstName} ${student.lastName}`],
              ['Gender', student.gender],
              ['Date of Birth', student.dob],
              ['Blood Group', student.bloodGroup],
              ['Phone', student.phone || '—'],
              ['Email', student.email || '—'],
              ['Emergency Contact', student.emergencyContact],
              ['Address', student.address || '—'],
              ['Guardian Name', `${guardian?.name || '—'} (${guardian?.relation || ''})`],
              ['Guardian Phone', guardian?.phone || '—'],
              ['Guardian Email', guardian?.email || '—'],
              ['Occupation', guardian?.occupation || '—'],
            ].map(([k, v]) => (
              <div key={k} className="pb-2 border-b border-[#E5E7F0]">
                <p className="text-xs text-[#5B5F7A]">{k}</p>
                <p className="text-sm font-medium text-[#141233] mt-0.5">{v}</p>
              </div>
            ))}
          </div>
        )}

        {tab === 'academic' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-4 text-sm">
            {[
              ['Student ID', student.studentCode],
              ['Admission Number', student.admissionNumber],
              ['Admission Date', student.admissionDate],
              ['Academic Session', session?.name || '—'],
              ['Class', cls?.name || '—'],
              ['Section', sec?.name || '—'],
              ['Roll Number', String(student.rollNumber)],
              ['Scholarship Discount', `${student.scholarshipPercent}%`],
              ['Previous School', student.previousSchool || '—'],
              ['Enrollment Status', student.status],
            ].map(([k, v]) => (
              <div key={k} className="pb-2 border-b border-[#E5E7F0]">
                <p className="text-xs text-[#5B5F7A]">{k}</p>
                <p className="text-sm font-medium text-[#141233] mt-0.5">{v}</p>
              </div>
            ))}
          </div>
        )}

        {tab === 'attendance' && (
          <div>
            <p className="text-xs text-[#5B5F7A] mb-3">
              Recorded days: <span className="font-semibold text-[#141233] tabular-nums">{attRecords.length}</span> · Overall rate:{' '}
              <span className="font-semibold text-[#231F6B] tabular-nums">{attPct}%</span>
            </p>
            <div className="overflow-x-auto border border-[#E5E7F0] rounded-lg">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-[#F8F8FC] text-left text-xs text-[#5B5F7A] border-b border-[#E5E7F0]">
                    <th className="px-4 py-2.5">Date</th>
                    <th className="px-4 py-2.5">Status</th>
                    <th className="px-4 py-2.5">Remarks</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5E7F0]">
                  {attRecords.map((a) => (
                    <tr key={a.id}>
                      <td className="px-4 py-2 tabular-nums">{a.date}</td>
                      <td className="px-4 py-2">
                        <StatusText
                          label={a.status.toUpperCase()}
                          tone={a.status === 'present' ? 'success' : a.status === 'absent' ? 'danger' : 'warning'}
                        />
                      </td>
                      <td className="px-4 py-2 text-xs text-[#5B5F7A]">{a.remarks || '—'}</td>
                    </tr>
                  ))}
                  {attRecords.length === 0 && (
                    <tr><td colSpan={3} className="px-4 py-6 text-center text-xs text-[#5B5F7A]">No attendance records yet.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {tab === 'payments' && (
          <div className="space-y-4">
            <div className="overflow-x-auto border border-[#E5E7F0] rounded-lg">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-[#F8F8FC] text-left text-xs text-[#5B5F7A] border-b border-[#E5E7F0]">
                    <th className="px-4 py-2.5">Invoice</th>
                    <th className="px-4 py-2.5">Title</th>
                    <th className="px-4 py-2.5 text-right">Total</th>
                    <th className="px-4 py-2.5 text-right">Verified Paid</th>
                    <th className="px-4 py-2.5 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5E7F0]">
                  {studentInvoices.map((inv) => (
                    <tr key={inv.id}>
                      <td className="px-4 py-2 font-mono text-xs">{inv.invoiceNumber}</td>
                      <td className="px-4 py-2">{inv.title}</td>
                      <td className="px-4 py-2 text-right tabular-nums">{db.settings.currencySymbol}{inv.totalAmount.toLocaleString()}</td>
                      <td className="px-4 py-2 text-right tabular-nums">{db.settings.currencySymbol}{inv.paidAmount.toLocaleString()}</td>
                      <td className="px-4 py-2 text-right">
                        <StatusText label={inv.status.toUpperCase()} tone={inv.status === 'paid' ? 'success' : inv.status === 'partial' ? 'warning' : 'danger'} />
                      </td>
                    </tr>
                  ))}
                  {studentInvoices.length === 0 && (
                    <tr><td colSpan={5} className="px-4 py-6 text-center text-xs text-[#5B5F7A]">No invoices issued.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
            {studentPayments.length > 0 && (
              <div>
                <h4 className="text-xs font-semibold text-[#5B5F7A] mb-2">Payment History</h4>
                <div className="overflow-x-auto border border-[#E5E7F0] rounded-lg">
                  <table className="w-full text-xs">
                    <tbody className="divide-y divide-[#E5E7F0]">
                      {studentPayments.map((p) => (
                        <tr key={p.id}>
                          <td className="px-3 py-2 font-mono">{p.receiptNumber}</td>
                          <td className="px-3 py-2">{p.method} · {p.transactionId}</td>
                          <td className="px-3 py-2 tabular-nums">{p.paymentDate}</td>
                          <td className="px-3 py-2 text-right tabular-nums font-semibold">{db.settings.currencySymbol}{p.amount.toLocaleString()}</td>
                          <td className="px-3 py-2 text-right">
                            <StatusText
                              label={p.verificationStatus.replace('_', ' ')}
                              tone={p.verificationStatus === 'verified' ? 'success' : p.verificationStatus === 'rejected' ? 'danger' : 'warning'}
                            />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}

        {tab === 'results' && (
          <div className="overflow-x-auto border border-[#E5E7F0] rounded-lg">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-[#F8F8FC] text-left text-xs text-[#5B5F7A] border-b border-[#E5E7F0]">
                  <th className="px-4 py-2.5">Exam</th>
                  <th className="px-4 py-2.5">Subject</th>
                  <th className="px-4 py-2.5 text-right">Written</th>
                  <th className="px-4 py-2.5 text-right">MCQ</th>
                  <th className="px-4 py-2.5 text-right">Practical</th>
                  <th className="px-4 py-2.5 text-right">Total</th>
                  <th className="px-4 py-2.5 text-right">Grade</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E7F0]">
                {studentMarks.map((m) => {
                  const exam = db.exams.find((e) => e.id === m.examId);
                  const sub = db.subjects.find((s) => s.id === m.subjectId);
                  const pct = sub && sub.fullMarks > 0 ? Math.round((m.total / sub.fullMarks) * 100) : m.total;
                  const g = gradeForPercent(pct, db.gradingRules);
                  return (
                    <tr key={m.id}>
                      <td className="px-4 py-2 text-xs">{exam?.name || '—'}</td>
                      <td className="px-4 py-2 font-medium">{sub?.name || '—'}</td>
                      <td className="px-4 py-2 text-right tabular-nums">{m.written}</td>
                      <td className="px-4 py-2 text-right tabular-nums">{m.mcq}</td>
                      <td className="px-4 py-2 text-right tabular-nums">{m.practical}</td>
                      <td className="px-4 py-2 text-right tabular-nums font-semibold">{m.total}</td>
                      <td className="px-4 py-2 text-right font-semibold text-[#231F6B]">{g.grade}</td>
                    </tr>
                  );
                })}
                {studentMarks.length === 0 && (
                  <tr><td colSpan={7} className="px-4 py-6 text-center text-xs text-[#5B5F7A]">No examination marks recorded yet.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        )}

        {tab === 'documents' && (
          <div className="space-y-4">
            {can('students:write') && (
              <div className="flex flex-wrap items-end gap-3 p-4 rounded-lg bg-[#F8F8FC] border border-[#E5E7F0]">
                <div className="flex-1 min-w-[180px]">
                  <label className={labelCls}>Document Title</label>
                  <input value={docTitle} onChange={(e) => setDocTitle(e.target.value)} placeholder="e.g. Transfer Certificate" className={inputCls} />
                </div>
                <div className="w-44">
                  <label className={labelCls}>Category</label>
                  <select value={docCategory} onChange={(e) => setDocCategory(e.target.value as StudentDocument['category'])} className={inputCls}>
                    <option>Birth Certificate</option>
                    <option>Transfer Certificate</option>
                    <option>ID Proof</option>
                    <option>Medical</option>
                    <option>Other</option>
                  </select>
                </div>
                <label className={`${indigoBtnCls} cursor-pointer`}>
                  <Upload className="h-4 w-4" /> Attach File
                  <input type="file" onChange={handleDocUpload} className="hidden" />
                </label>
              </div>
            )}
            <div className="divide-y divide-[#E5E7F0] border border-[#E5E7F0] rounded-lg">
              {student.documents.map((doc) => (
                <div key={doc.id} className="px-4 py-3 flex items-center justify-between gap-4">
                  <div>
                    <p className="text-sm font-medium text-[#141233]">{doc.title}</p>
                    <p className="text-xs text-[#5B5F7A]">{doc.category} · {doc.fileName} · {doc.uploadedAt}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    {doc.dataUrl && (
                      <a href={doc.dataUrl} download={doc.fileName} className="text-xs font-medium text-[#231F6B] hover:underline">
                        Download
                      </a>
                    )}
                    {can('students:write') && (
                      <button
                        type="button"
                        onClick={() => removeStudentDocument(student.id, doc.id)}
                        className="p-1.5 text-[#5B5F7A] hover:text-[#DC2626] cursor-pointer"
                        aria-label="Remove document"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
              {student.documents.length === 0 && (
                <p className="px-4 py-8 text-center text-xs text-[#5B5F7A]">No documents uploaded for this student yet.</p>
              )}
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
}

export function StudentsView() {
  const { db, can, deleteStudent, getVisibleStudents } = useSms();
  const [search, setSearch] = useState('');
  const [classFilter, setClassFilter] = useState('all');
  const [sectionFilter, setSectionFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Student | null>(null);
  const [viewingId, setViewingId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<Student | null>(null);

  const visibleStudents = getVisibleStudents();
  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return visibleStudents.filter((s) => {
      if (classFilter !== 'all' && s.classId !== classFilter) return false;
      if (sectionFilter !== 'all' && s.sectionId !== sectionFilter) return false;
      if (statusFilter !== 'all' && s.status !== statusFilter) return false;
      if (!q) return true;
      return `${s.firstName} ${s.lastName} ${s.studentCode} ${s.admissionNumber} ${s.phone}`.toLowerCase().includes(q);
    });
  }, [visibleStudents, search, classFilter, sectionFilter, statusFilter]);

  const sectionsForFilter = classFilter === 'all' ? db.sections : db.sections.filter((s) => s.classId === classFilter);

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-[#141233] tracking-tight">Student Directory</h2>
          <p className="text-sm text-[#5B5F7A] mt-0.5 tabular-nums">
            Showing {filtered.length} of {visibleStudents.length} student records
          </p>
        </div>
        {can('students:write') && (
          <button
            type="button"
            onClick={() => {
              setEditing(null);
              setFormOpen(true);
            }}
            className={primaryBtnCls}
          >
            <Plus className="h-4 w-4" /> Add Student
          </button>
        )}
      </div>

      {/* Filters */}
      <div className="bg-white border border-[#E5E7F0] rounded-xl p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="relative">
          <Search className="h-4 w-4 text-[#8E93AE] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name, ID, admission no..."
            className={`${inputCls} pl-9`}
          />
        </div>
        <select
          value={classFilter}
          onChange={(e) => {
            setClassFilter(e.target.value);
            setSectionFilter('all');
          }}
          className={inputCls}
        >
          <option value="all">All Classes</option>
          {db.classes.map((c) => (
            <option key={c.id} value={c.id}>{c.name}</option>
          ))}
        </select>
        <select value={sectionFilter} onChange={(e) => setSectionFilter(e.target.value)} className={inputCls}>
          <option value="all">All Sections</option>
          {sectionsForFilter.map((s) => (
            <option key={s.id} value={s.id}>{s.name}</option>
          ))}
        </select>
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className={inputCls}>
          <option value="all">All Status</option>
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
          <option value="graduated">Graduated</option>
          <option value="transferred">Transferred</option>
        </select>
      </div>

      {/* Table */}
      <div className="bg-white border border-[#E5E7F0] rounded-xl overflow-hidden">
        {filtered.length === 0 ? (
          <EmptyState
            title="No students match your filters"
            description="Try adjusting your search or class filter, or enroll a new student."
            actionLabel={can('students:write') ? 'Add Student' : undefined}
            onAction={can('students:write') ? () => { setEditing(null); setFormOpen(true); } : undefined}
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-[#F8F8FC] text-left text-xs font-medium text-[#5B5F7A] border-b border-[#E5E7F0]">
                  <th className="px-5 py-3">Student</th>
                  <th className="px-4 py-3">Student ID</th>
                  <th className="px-4 py-3">Class / Section</th>
                  <th className="px-4 py-3 text-right">Roll</th>
                  <th className="px-4 py-3">Guardian Contact</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E7F0]">
                {filtered.map((s) => {
                  const cls = db.classes.find((c) => c.id === s.classId);
                  const sec = db.sections.find((sc) => sc.id === s.sectionId);
                  const grd = db.guardians.find((g) => g.id === s.guardianId);
                  return (
                    <tr key={s.id} className="hover:bg-[#F8F8FC]/70 transition-colors">
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-3">
                          <Avatar src={s.photo} name={`${s.firstName} ${s.lastName}`} size="sm" />
                          <div className="min-w-0">
                            <p className="font-medium text-[#141233] truncate">{s.firstName} {s.lastName}</p>
                            <p className="text-xs text-[#5B5F7A]">{s.gender} · {s.bloodGroup}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-[#5B5F7A] whitespace-nowrap">{s.studentCode}</td>
                      <td className="px-4 py-3 whitespace-nowrap">{cls?.name || '—'} · {sec?.name || '—'}</td>
                      <td className="px-4 py-3 text-right tabular-nums">{s.rollNumber}</td>
                      <td className="px-4 py-3 text-xs text-[#5B5F7A] whitespace-nowrap">
                        <p className="text-[#141233] font-medium">{grd?.name || '—'}</p>
                        <p className="tabular-nums">{grd?.phone || '—'}</p>
                      </td>
                      <td className="px-4 py-3">
                        <StatusText
                          label={s.status.charAt(0).toUpperCase() + s.status.slice(1)}
                          tone={s.status === 'active' ? 'success' : 'muted'}
                        />
                      </td>
                      <td className="px-5 py-3">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            type="button"
                            onClick={() => setViewingId(s.id)}
                            className="p-1.5 rounded-lg text-[#5B5F7A] hover:text-[#231F6B] hover:bg-[#EFEFFA] cursor-pointer"
                            aria-label="View profile"
                          >
                            <Eye className="h-4 w-4" />
                          </button>
                          {can('students:write') && (
                            <button
                              type="button"
                              onClick={() => {
                                setEditing(s);
                                setFormOpen(true);
                              }}
                              className="p-1.5 rounded-lg text-[#5B5F7A] hover:text-[#231F6B] hover:bg-[#EFEFFA] cursor-pointer"
                              aria-label="Edit student"
                            >
                              <Pencil className="h-4 w-4" />
                            </button>
                          )}
                          {can('students:delete') && (
                            <button
                              type="button"
                              onClick={() => setDeleting(s)}
                              className="p-1.5 rounded-lg text-[#5B5F7A] hover:text-[#DC2626] hover:bg-[#FEF2F2] cursor-pointer"
                              aria-label="Delete student"
                            >
                              <Trash2 className="h-4 w-4" />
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
        )}
      </div>

      {formOpen && (
        <StudentFormModal
          open={formOpen}
          editing={editing}
          onClose={() => {
            setFormOpen(false);
            setEditing(null);
          }}
        />
      )}

      <StudentProfileModal studentId={viewingId} onClose={() => setViewingId(null)} />

      <ConfirmDialog
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        onConfirm={() => deleting && deleteStudent(deleting.id)}
        title="Delete Student Record?"
        description={`This will permanently delete ${deleting?.firstName} ${deleting?.lastName} (${deleting?.studentCode}) along with linked attendance, invoice, payment, and marks records.`}
      />
    </div>
  );
}
