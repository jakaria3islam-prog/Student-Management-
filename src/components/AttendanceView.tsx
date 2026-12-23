import React, { useEffect, useMemo, useState } from 'react';
import { Download } from 'lucide-react';
import { useSms } from '../store/SmsContext';
import type { AttendanceStatus } from '../types/sms';
import { exportToCsv } from '../utils/exports';
import { Avatar, StatusText, indigoBtnCls, inputCls, labelCls, primaryBtnCls, secondaryBtnCls } from './ui/Primitives';

export function AttendanceView() {
  const { db, currentUser, can, saveBulkAttendance } = useSms();
  const [tab, setTab] = useState<'daily' | 'monthly'>('daily');

  // Filter classes assigned to teacher if logged in as teacher
  const availableClasses = useMemo(() => {
    if (currentUser.role === 'teacher' && currentUser.linkedTeacherId) {
      const t = db.teachers.find((x) => x.id === currentUser.linkedTeacherId);
      if (t) return db.classes.filter((c) => t.assignedClassIds.includes(c.id));
    }
    return db.classes;
  }, [db.classes, db.teachers, currentUser]);

  const [classId, setClassId] = useState(availableClasses[0]?.id || db.classes[0]?.id || '');
  const sections = db.sections.filter((s) => s.classId === classId);
  const [sectionId, setSectionId] = useState(sections[0]?.id || '');
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [month, setMonth] = useState(new Date().toISOString().slice(0, 7));

  useEffect(() => {
    if (!availableClasses.some((c) => c.id === classId) && availableClasses[0]) {
      setClassId(availableClasses[0].id);
    }
  }, [availableClasses, classId]);

  useEffect(() => {
    const secs = db.sections.filter((s) => s.classId === classId);
    if (!secs.some((s) => s.id === sectionId) && secs[0]) {
      setSectionId(secs[0].id);
    }
  }, [classId, db.sections, sectionId]);

  const students = useMemo(
    () =>
      db.students
        .filter((s) => s.classId === classId && s.sectionId === sectionId && s.status === 'active')
        .sort((a, b) => a.rollNumber - b.rollNumber),
    [db.students, classId, sectionId]
  );

  const [draft, setDraft] = useState<Record<string, { status: AttendanceStatus; remarks: string }>>({});

  useEffect(() => {
    const next: Record<string, { status: AttendanceStatus; remarks: string }> = {};
    students.forEach((stu) => {
      const existing = db.attendance.find((a) => a.studentId === stu.id && a.date === date);
      next[stu.id] = {
        status: existing?.status || 'present',
        remarks: existing?.remarks || '',
      };
    });
    setDraft(next);
  }, [students, date, db.attendance]);

  const alreadyMarkedCount = students.filter((s) =>
    db.attendance.some((a) => a.studentId === s.id && a.date === date)
  ).length;

  const markAll = (status: AttendanceStatus) => {
    const next: Record<string, { status: AttendanceStatus; remarks: string }> = {};
    students.forEach((s) => {
      next[s.id] = { status, remarks: draft[s.id]?.remarks || '' };
    });
    setDraft(next);
  };

  const handleSave = () => {
    const entries = students.map((s) => ({
      studentId: s.id,
      status: draft[s.id]?.status || 'present',
      remarks: draft[s.id]?.remarks || '',
    }));
    saveBulkAttendance(classId, sectionId, date, entries);
  };

  // Monthly Report rows
  const monthlyRows = useMemo(() => {
    return students.map((s) => {
      const recs = db.attendance.filter((a) => a.studentId === s.id && a.date.startsWith(month));
      const present = recs.filter((a) => a.status === 'present').length;
      const absent = recs.filter((a) => a.status === 'absent').length;
      const late = recs.filter((a) => a.status === 'late').length;
      const leave = recs.filter((a) => a.status === 'leave').length;
      const total = recs.length;
      const pct = total > 0 ? Math.round(((present + late) / total) * 100) : 0;
      return { student: s, present, absent, late, leave, total, pct };
    });
  }, [students, db.attendance, month]);

  const exportMonthlyCsv = () => {
    exportToCsv(
      `Attendance_${month}_${classId}.csv`,
      ['Student ID', 'Name', 'Roll', 'Present', 'Absent', 'Late', 'Leave', 'Total Days', 'Attendance %'],
      monthlyRows.map((r) => [
        r.student.studentCode,
        `${r.student.firstName} ${r.student.lastName}`,
        r.student.rollNumber,
        r.present,
        r.absent,
        r.late,
        r.leave,
        r.total,
        `${r.pct}%`,
      ])
    );
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-[#141233]">Attendance Management</h2>
          <p className="text-sm text-[#5B5F7A] mt-0.5">
            Unique student + date enforcement automatically prevents duplicate attendance entries.
          </p>
        </div>
        <div className="flex items-center gap-1 p-1 bg-white border border-[#E5E7F0] rounded-lg w-fit">
          <button
            type="button"
            onClick={() => setTab('daily')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer ${tab === 'daily' ? 'bg-[#231F6B] text-white' : 'text-[#5B5F7A]'}`}
          >
            Daily Attendance
          </button>
          <button
            type="button"
            onClick={() => setTab('monthly')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer ${tab === 'monthly' ? 'bg-[#231F6B] text-white' : 'text-[#5B5F7A]'}`}
          >
            Monthly Report
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white border border-[#E5E7F0] rounded-xl p-4 grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div>
          <label className={labelCls}>Class</label>
          <select value={classId} onChange={(e) => setClassId(e.target.value)} className={inputCls}>
            {availableClasses.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>
        <div>
          <label className={labelCls}>Section</label>
          <select value={sectionId} onChange={(e) => setSectionId(e.target.value)} className={inputCls}>
            {sections.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        </div>
        {tab === 'daily' ? (
          <div>
            <label className={labelCls}>Date</label>
            <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className={inputCls} />
          </div>
        ) : (
          <div>
            <label className={labelCls}>Month</label>
            <input type="month" value={month} onChange={(e) => setMonth(e.target.value)} className={inputCls} />
          </div>
        )}
      </div>

      {tab === 'daily' ? (
        <div className="bg-white border border-[#E5E7F0] rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-[#E5E7F0] flex flex-wrap items-center justify-between gap-3">
            <div className="text-xs text-[#5B5F7A]">
              <span className="font-semibold text-[#141233] tabular-nums">{students.length}</span> active students ·{' '}
              {alreadyMarkedCount > 0 ? (
                <StatusText label={`Recorded (${alreadyMarkedCount}/${students.length}) — editing updates existing records`} tone="indigo" />
              ) : (
                'Not yet recorded for this date'
              )}
            </div>
            {can('attendance:mark') && students.length > 0 && (
              <div className="flex flex-wrap items-center gap-2">
                <button type="button" onClick={() => markAll('present')} className={secondaryBtnCls}>All Present</button>
                <button type="button" onClick={() => markAll('absent')} className={secondaryBtnCls}>All Absent</button>
                <button type="button" onClick={handleSave} className={primaryBtnCls}>Save Attendance</button>
              </div>
            )}
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-[#F8F8FC] text-left text-xs text-[#5B5F7A] border-b border-[#E5E7F0]">
                  <th className="px-5 py-3 w-16">Roll</th>
                  <th className="px-4 py-3">Student</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-5 py-3">Remarks</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E7F0]">
                {students.map((s) => {
                  const row = draft[s.id] || { status: 'present' as AttendanceStatus, remarks: '' };
                  return (
                    <tr key={s.id}>
                      <td className="px-5 py-3 font-mono text-xs tabular-nums text-[#5B5F7A]">{s.rollNumber}</td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <Avatar src={s.photo} name={`${s.firstName} ${s.lastName}`} size="sm" />
                          <div>
                            <p className="font-medium text-[#141233]">{s.firstName} {s.lastName}</p>
                            <p className="text-xs font-mono text-[#5B5F7A]">{s.studentCode}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap items-center gap-1.5">
                          {(['present', 'absent', 'late', 'leave'] as AttendanceStatus[]).map((st) => (
                            <button
                              key={st}
                              type="button"
                              disabled={!can('attendance:mark')}
                              onClick={() => setDraft((prev) => ({ ...prev, [s.id]: { ...row, status: st } }))}
                              className={`px-2.5 py-1 text-xs font-medium rounded-md border capitalize cursor-pointer ${
                                row.status === st
                                  ? st === 'present'
                                    ? 'bg-[#231F6B] border-[#231F6B] text-white'
                                    : st === 'absent'
                                      ? 'bg-[#DC2626] border-[#DC2626] text-white'
                                      : st === 'late'
                                        ? 'bg-[#D97706] border-[#D97706] text-white'
                                        : 'bg-[#5B5F7A] border-[#5B5F7A] text-white'
                                  : 'border-[#E5E7F0] text-[#5B5F7A] bg-white hover:bg-[#F8F8FC]'
                              }`}
                            >
                              {st}
                            </button>
                          ))}
                        </div>
                      </td>
                      <td className="px-5 py-3">
                        <input
                          value={row.remarks}
                          disabled={!can('attendance:mark')}
                          onChange={(e) => setDraft((prev) => ({ ...prev, [s.id]: { ...row, remarks: e.target.value } }))}
                          placeholder="Optional note..."
                          className="w-full min-w-[160px] px-2.5 py-1.5 text-xs rounded-lg border border-[#E5E7F0] bg-white"
                        />
                      </td>
                    </tr>
                  );
                })}
                {students.length === 0 && (
                  <tr><td colSpan={4} className="px-5 py-10 text-center text-xs text-[#5B5F7A]">No active students found in this class/section.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="bg-white border border-[#E5E7F0] rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-[#E5E7F0] flex items-center justify-between">
            <h3 className="text-sm font-semibold text-[#141233]">Monthly Summary — {month}</h3>
            <button type="button" onClick={exportMonthlyCsv} className={indigoBtnCls}>
              <Download className="h-4 w-4" /> Export CSV
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-[#F8F8FC] text-left text-xs text-[#5B5F7A] border-b border-[#E5E7F0]">
                  <th className="px-5 py-3">Roll</th>
                  <th className="px-4 py-3">Student</th>
                  <th className="px-4 py-3 text-right">Present</th>
                  <th className="px-4 py-3 text-right">Absent</th>
                  <th className="px-4 py-3 text-right">Late</th>
                  <th className="px-4 py-3 text-right">Leave</th>
                  <th className="px-4 py-3 text-right">Days</th>
                  <th className="px-5 py-3 text-right">Rate %</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E7F0]">
                {monthlyRows.map((r) => (
                  <tr key={r.student.id}>
                    <td className="px-5 py-3 tabular-nums font-mono text-xs text-[#5B5F7A]">{r.student.rollNumber}</td>
                    <td className="px-4 py-3 font-medium text-[#141233]">{r.student.firstName} {r.student.lastName}</td>
                    <td className="px-4 py-3 text-right tabular-nums text-[#15803D]">{r.present}</td>
                    <td className="px-4 py-3 text-right tabular-nums text-[#DC2626]">{r.absent}</td>
                    <td className="px-4 py-3 text-right tabular-nums text-[#B45309]">{r.late}</td>
                    <td className="px-4 py-3 text-right tabular-nums text-[#5B5F7A]">{r.leave}</td>
                    <td className="px-4 py-3 text-right tabular-nums">{r.total}</td>
                    <td className="px-5 py-3 text-right tabular-nums font-semibold text-[#231F6B]">{r.pct}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
