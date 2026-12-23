import React, { useState } from 'react';
import { useSms } from '../store/SmsContext';
import type { Guardian, Student } from '../types/sms';
import { Avatar, StatusText, inputCls, labelCls, primaryBtnCls } from './ui/Primitives';

export function AdmissionsView() {
  const { db, addStudent, toast } = useSms();
  const activeSession = db.sessions.find((s) => s.isCurrent) || db.sessions[0];

  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [gender, setGender] = useState<Student['gender']>('Male');
  const [dob, setDob] = useState('2012-01-01');
  const [bloodGroup, setBloodGroup] = useState('O+');
  const [classId, setClassId] = useState(db.classes[0]?.id || '');
  const [sectionId, setSectionId] = useState(db.sections[0]?.id || '');
  const [previousSchool, setPreviousSchool] = useState('');
  const [address, setAddress] = useState('');
  const [scholarshipPercent, setScholarshipPercent] = useState(0);
  const [guardianName, setGuardianName] = useState('');
  const [relation, setRelation] = useState<Guardian['relation']>('Father');
  const [guardianPhone, setGuardianPhone] = useState('');
  const [guardianEmail, setGuardianEmail] = useState('');

  const sections = db.sections.filter((s) => s.classId === classId);
  const recent = [...db.students].sort((a, b) => b.admissionDate.localeCompare(a.admissionDate)).slice(0, 8);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!firstName.trim() || !lastName.trim() || !guardianName.trim() || !guardianPhone.trim()) {
      toast('Complete all required applicant and guardian fields.', 'error');
      return;
    }
    const targetSec = sections.some((s) => s.id === sectionId) ? sectionId : sections[0]?.id || '';
    const roll = db.students.filter((s) => s.classId === classId && s.sectionId === targetSec).length + 1;

    const res = addStudent(
      {
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        gender,
        dob,
        bloodGroup,
        phone: '',
        email: '',
        address,
        previousSchool,
        emergencyContact: guardianPhone,
        admissionDate: new Date().toISOString().slice(0, 10),
        sessionId: activeSession?.id || 'ses-2026',
        classId,
        sectionId: targetSec,
        rollNumber: roll,
        status: 'active',
        scholarshipPercent: Number(scholarshipPercent) || 0,
      },
      {
        name: guardianName.trim(),
        relation,
        phone: guardianPhone.trim(),
        email: guardianEmail.trim(),
        occupation: '',
        address,
      }
    );

    if (res.ok) {
      setFirstName('');
      setLastName('');
      setPreviousSchool('');
      setAddress('');
      setScholarshipPercent(0);
      setGuardianName('');
      setGuardianPhone('');
      setGuardianEmail('');
    }
  };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-5 gap-6">
      <form onSubmit={handleSubmit} className="xl:col-span-3 bg-white border border-[#E5E7F0] rounded-xl p-6 space-y-5">
        <div>
          <h2 className="text-lg font-bold text-[#141233]">New Student Admission</h2>
          <p className="text-xs text-[#5B5F7A] mt-0.5">
            Automatically generates Student ID, Admission Number, and assigns the next roll number.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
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
            <label className={labelCls}>Class</label>
            <select
              value={classId}
              onChange={(e) => {
                setClassId(e.target.value);
                const first = db.sections.find((s) => s.classId === e.target.value);
                if (first) setSectionId(first.id);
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
              {sections.map((s) => (
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className={labelCls}>Blood Group</label>
            <select value={bloodGroup} onChange={(e) => setBloodGroup(e.target.value)} className={inputCls}>
              {['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'].map((b) => (
                <option key={b}>{b}</option>
              ))}
            </select>
          </div>
          <div>
            <label className={labelCls}>Scholarship Discount (%)</label>
            <input type="number" min={0} max={100} value={scholarshipPercent} onChange={(e) => setScholarshipPercent(Number(e.target.value))} className={`${inputCls} tabular-nums`} />
          </div>
          <div className="sm:col-span-2">
            <label className={labelCls}>Previous School</label>
            <input value={previousSchool} onChange={(e) => setPreviousSchool(e.target.value)} className={inputCls} />
          </div>
          <div className="sm:col-span-2">
            <label className={labelCls}>Residential Address</label>
            <input value={address} onChange={(e) => setAddress(e.target.value)} className={inputCls} />
          </div>
        </div>

        <div className="pt-4 border-t border-[#E5E7F0] grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2">
            <h3 className="text-sm font-semibold text-[#141233]">Parent / Guardian Details</h3>
          </div>
          <div>
            <label className={labelCls}>Guardian Name *</label>
            <input required value={guardianName} onChange={(e) => setGuardianName(e.target.value)} className={inputCls} />
          </div>
          <div>
            <label className={labelCls}>Relation</label>
            <select value={relation} onChange={(e) => setRelation(e.target.value as Guardian['relation'])} className={inputCls}>
              <option value="Father">Father</option>
              <option value="Mother">Mother</option>
              <option value="Guardian">Guardian</option>
            </select>
          </div>
          <div>
            <label className={labelCls}>Phone Number *</label>
            <input required value={guardianPhone} onChange={(e) => setGuardianPhone(e.target.value)} className={inputCls} />
          </div>
          <div>
            <label className={labelCls}>Email Address</label>
            <input type="email" value={guardianEmail} onChange={(e) => setGuardianEmail(e.target.value)} className={inputCls} />
          </div>
        </div>

        <div className="flex justify-end pt-2">
          <button type="submit" className={primaryBtnCls}>Complete Admission</button>
        </div>
      </form>

      <div className="xl:col-span-2 bg-white border border-[#E5E7F0] rounded-xl overflow-hidden self-start">
        <div className="px-5 py-4 border-b border-[#E5E7F0]">
          <h3 className="text-sm font-semibold text-[#141233]">Recent Admissions</h3>
          <p className="text-xs text-[#5B5F7A] tabular-nums">{db.students.length} total enrolled</p>
        </div>
        <div className="divide-y divide-[#E5E7F0]">
          {recent.map((s) => {
            const cls = db.classes.find((c) => c.id === s.classId);
            return (
              <div key={s.id} className="px-5 py-3 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <Avatar src={s.photo} name={`${s.firstName} ${s.lastName}`} size="sm" />
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-[#141233] truncate">{s.firstName} {s.lastName}</p>
                    <p className="text-xs text-[#5B5F7A] font-mono truncate">{s.admissionNumber} · {cls?.name}</p>
                  </div>
                </div>
                <StatusText label={s.admissionDate} tone="muted" />
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
