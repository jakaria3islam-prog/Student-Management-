import React, { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { useSms } from '../store/SmsContext';
import type { Room, Subject } from '../types/sms';
import { StatusText, indigoBtnCls, inputCls, labelCls, primaryBtnCls } from './ui/Primitives';

export function AcademicsView({ defaultTab = 'classes' }: { defaultTab?: 'classes' | 'subjects' | 'rooms' | 'sessions' | 'promote' }) {
  const {
    db,
    can,
    addClass,
    addSection,
    updateSectionTeacher,
    addDepartment,
    addSubject,
    deleteSubject,
    addRoom,
    addSession,
    setCurrentSession,
    promoteStudents,
  } = useSms();

  const [tab, setTab] = useState(defaultTab);

  // Class & Section form
  const [clsName, setClsName] = useState('');
  const [clsLevel, setClsLevel] = useState(11);
  const [clsDept, setClsDept] = useState(db.departments[0]?.id || '');
  const [clsFee, setClsFee] = useState(4500);
  const [secClassId, setSecClassId] = useState(db.classes[0]?.id || '');
  const [secName, setSecName] = useState('Section B');
  const [secCap, setSecCap] = useState(35);
  const [deptName, setDeptName] = useState('');
  const [deptCode, setDeptCode] = useState('');

  // Subject form
  const [subName, setSubName] = useState('');
  const [subCode, setSubCode] = useState('');
  const [subClass, setSubClass] = useState(db.classes[0]?.id || '');
  const [subType, setSubType] = useState<Subject['type']>('Theory');
  const [subWritten, setSubWritten] = useState(70);
  const [subMcq, setSubMcq] = useState(30);
  const [subPractical, setSubPractical] = useState(0);

  // Room form
  const [rmName, setRmName] = useState('');
  const [rmBuilding, setRmBuilding] = useState('Main Hall');
  const [rmCap, setRmCap] = useState(40);
  const [rmType, setRmType] = useState<Room['type']>('Classroom');

  // Session form
  const [sesName, setSesName] = useState('2027');
  const [sesStart, setSesStart] = useState('2027-01-01');
  const [sesEnd, setSesEnd] = useState('2027-12-31');

  // Promotion form
  const [fromClassId, setFromClassId] = useState(db.classes[0]?.id || '');
  const [toClassId, setToClassId] = useState(db.classes[1]?.id || db.classes[0]?.id || '');
  const [toSectionId, setToSectionId] = useState(db.sections.find((s) => s.classId === (db.classes[1]?.id || db.classes[0]?.id))?.id || '');
  const [toSessionId, setToSessionId] = useState(db.sessions[db.sessions.length - 1]?.id || '');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  const candidates = db.students.filter((s) => s.classId === fromClassId && s.status === 'active');

  const tabs: { id: typeof tab; label: string }[] = [
    { id: 'classes', label: 'Classes & Sections' },
    { id: 'subjects', label: 'Subjects' },
    { id: 'rooms', label: 'Rooms & Depts' },
    { id: 'sessions', label: 'Academic Sessions' },
    { id: 'promote', label: 'Student Promotion' },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-1 p-1 bg-white border border-[#E5E7F0] rounded-lg w-fit">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap cursor-pointer ${
              tab === t.id ? 'bg-[#231F6B] text-white' : 'text-[#5B5F7A] hover:text-[#141233]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'classes' && (
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
          <div className="xl:col-span-2 bg-white border border-[#E5E7F0] rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-[#E5E7F0]">
              <h3 className="text-sm font-semibold text-[#141233]">Classes & Sections</h3>
            </div>
            <div className="divide-y divide-[#E5E7F0]">
              {db.classes.map((cls) => {
                const secs = db.sections.filter((s) => s.classId === cls.id);
                const stuCount = db.students.filter((s) => s.classId === cls.id).length;
                const dept = db.departments.find((d) => d.id === cls.departmentId);
                return (
                  <div key={cls.id} className="p-5">
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                      <div>
                        <h4 className="font-semibold text-[#141233]">{cls.name}</h4>
                        <p className="text-xs text-[#5B5F7A]">
                          {dept?.name || 'General'} · Monthly Tuition {db.settings.currencySymbol}{cls.monthlyFee.toLocaleString()} ·{' '}
                          <span className="tabular-nums">{stuCount} students</span>
                        </p>
                      </div>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {secs.map((sec) => (
                        <div key={sec.id} className="p-3 rounded-lg bg-[#F8F8FC] flex items-center justify-between gap-3">
                          <div className="min-w-0">
                            <p className="text-sm font-medium text-[#141233]">{sec.name}</p>
                            <p className="text-xs text-[#5B5F7A] tabular-nums">Capacity: {sec.capacity}</p>
                          </div>
                          <select
                            disabled={!can('academics:write')}
                            value={sec.classTeacherId || ''}
                            onChange={(e) => updateSectionTeacher(sec.id, e.target.value)}
                            className="text-xs px-2 py-1.5 rounded-md border border-[#E5E7F0] bg-white max-w-[160px]"
                          >
                            <option value="">Assign Teacher</option>
                            {db.teachers.map((t) => (
                              <option key={t.id} value={t.id}>{t.name}</option>
                            ))}
                          </select>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {can('academics:write') && (
            <div className="space-y-5">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!clsName.trim()) return;
                  addClass({ name: clsName.trim(), numericLevel: Number(clsLevel), departmentId: clsDept, monthlyFee: Number(clsFee) });
                  setClsName('');
                }}
                className="bg-white border border-[#E5E7F0] rounded-xl p-5 space-y-3"
              >
                <h3 className="text-sm font-semibold text-[#141233]">Add New Class</h3>
                <div><label className={labelCls}>Class Name</label><input required value={clsName} onChange={(e) => setClsName(e.target.value)} placeholder="e.g. Class 11" className={inputCls} /></div>
                <div className="grid grid-cols-2 gap-3">
                  <div><label className={labelCls}>Level</label><input type="number" value={clsLevel} onChange={(e) => setClsLevel(Number(e.target.value))} className={inputCls} /></div>
                  <div><label className={labelCls}>Monthly Fee</label><input type="number" value={clsFee} onChange={(e) => setClsFee(Number(e.target.value))} className={inputCls} /></div>
                </div>
                <div><label className={labelCls}>Department</label><select value={clsDept} onChange={(e) => setClsDept(e.target.value)} className={inputCls}>{db.departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}</select></div>
                <button type="submit" className={`${primaryBtnCls} w-full`}><Plus className="h-4 w-4" /> Create Class</button>
              </form>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!secName.trim()) return;
                  addSection({ classId: secClassId, name: secName.trim(), capacity: Number(secCap) });
                  setSecName('');
                }}
                className="bg-white border border-[#E5E7F0] rounded-xl p-5 space-y-3"
              >
                <h3 className="text-sm font-semibold text-[#141233]">Add Section</h3>
                <div><label className={labelCls}>Class</label><select value={secClassId} onChange={(e) => setSecClassId(e.target.value)} className={inputCls}>{db.classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></div>
                <div className="grid grid-cols-2 gap-3">
                  <div><label className={labelCls}>Section Name</label><input required value={secName} onChange={(e) => setSecName(e.target.value)} className={inputCls} /></div>
                  <div><label className={labelCls}>Capacity</label><input type="number" value={secCap} onChange={(e) => setSecCap(Number(e.target.value))} className={inputCls} /></div>
                </div>
                <button type="submit" className={`${indigoBtnCls} w-full`}><Plus className="h-4 w-4" /> Create Section</button>
              </form>
            </div>
          )}
        </div>
      )}

      {tab === 'subjects' && (
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
          <div className="xl:col-span-2 bg-white border border-[#E5E7F0] rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-[#F8F8FC] text-left text-xs text-[#5B5F7A] border-b border-[#E5E7F0]">
                    <th className="px-5 py-3">Subject</th>
                    <th className="px-4 py-3">Code</th>
                    <th className="px-4 py-3">Class</th>
                    <th className="px-4 py-3">Type</th>
                    <th className="px-4 py-3 text-right">Marks Breakdown</th>
                    {can('academics:write') && <th className="px-5 py-3 text-right">Remove</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5E7F0]">
                  {db.subjects.map((sub) => {
                    const cls = db.classes.find((c) => c.id === sub.classId);
                    return (
                      <tr key={sub.id}>
                        <td className="px-5 py-3 font-medium text-[#141233]">{sub.name}</td>
                        <td className="px-4 py-3 font-mono text-xs text-[#5B5F7A]">{sub.code}</td>
                        <td className="px-4 py-3">{cls?.name || '—'}</td>
                        <td className="px-4 py-3 text-xs text-[#5B5F7A]">{sub.type}</td>
                        <td className="px-4 py-3 text-right text-xs tabular-nums text-[#5B5F7A]">
                          W:{sub.writtenMax} / MCQ:{sub.mcqMax} / P:{sub.practicalMax}
                        </td>
                        {can('academics:write') && (
                          <td className="px-5 py-3 text-right">
                            <button type="button" onClick={() => deleteSubject(sub.id)} className="p-1.5 text-[#5B5F7A] hover:text-[#DC2626] cursor-pointer" aria-label="Delete subject">
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </td>
                        )}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {can('academics:write') && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!subName.trim() || !subCode.trim()) return;
                const full = Number(subWritten) + Number(subMcq) + Number(subPractical);
                addSubject({
                  name: subName.trim(),
                  code: subCode.trim().toUpperCase(),
                  classId: subClass,
                  type: subType,
                  writtenMax: Number(subWritten),
                  mcqMax: Number(subMcq),
                  practicalMax: Number(subPractical),
                  fullMarks: full,
                  passMarks: Math.round(full * 0.33),
                });
                setSubName('');
                setSubCode('');
              }}
              className="bg-white border border-[#E5E7F0] rounded-xl p-5 space-y-3 self-start"
            >
              <h3 className="text-sm font-semibold text-[#141233]">Add Subject</h3>
              <div><label className={labelCls}>Subject Name</label><input required value={subName} onChange={(e) => setSubName(e.target.value)} className={inputCls} /></div>
              <div className="grid grid-cols-2 gap-3">
                <div><label className={labelCls}>Code</label><input required value={subCode} onChange={(e) => setSubCode(e.target.value)} placeholder="BIO-10" className={inputCls} /></div>
                <div><label className={labelCls}>Type</label><select value={subType} onChange={(e) => setSubType(e.target.value as Subject['type'])} className={inputCls}><option>Theory</option><option>Practical</option><option>Combined</option></select></div>
              </div>
              <div><label className={labelCls}>Class</label><select value={subClass} onChange={(e) => setSubClass(e.target.value)} className={inputCls}>{db.classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></div>
              <div className="grid grid-cols-3 gap-2">
                <div><label className={labelCls}>Written</label><input type="number" value={subWritten} onChange={(e) => setSubWritten(Number(e.target.value))} className={inputCls} /></div>
                <div><label className={labelCls}>MCQ</label><input type="number" value={subMcq} onChange={(e) => setSubMcq(Number(e.target.value))} className={inputCls} /></div>
                <div><label className={labelCls}>Practical</label><input type="number" value={subPractical} onChange={(e) => setSubPractical(Number(e.target.value))} className={inputCls} /></div>
              </div>
              <button type="submit" className={`${primaryBtnCls} w-full`}><Plus className="h-4 w-4" /> Add Subject</button>
            </form>
          )}
        </div>
      )}

      {tab === 'rooms' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div className="bg-white border border-[#E5E7F0] rounded-xl p-5 space-y-4">
            <h3 className="text-sm font-semibold text-[#141233]">Departments</h3>
            <div className="divide-y divide-[#E5E7F0]">
              {db.departments.map((d) => (
                <div key={d.id} className="py-2.5 flex items-center justify-between text-sm">
                  <span className="font-medium text-[#141233]">{d.name}</span>
                  <span className="font-mono text-xs text-[#5B5F7A]">{d.code}</span>
                </div>
              ))}
            </div>
            {can('academics:write') && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!deptName.trim() || !deptCode.trim()) return;
                  addDepartment({ name: deptName.trim(), code: deptCode.trim().toUpperCase() });
                  setDeptName('');
                  setDeptCode('');
                }}
                className="flex gap-2 pt-3 border-t border-[#E5E7F0]"
              >
                <input required value={deptName} onChange={(e) => setDeptName(e.target.value)} placeholder="Department name" className={inputCls} />
                <input required value={deptCode} onChange={(e) => setDeptCode(e.target.value)} placeholder="Code" className={`${inputCls} w-24`} />
                <button type="submit" className={indigoBtnCls}>Add</button>
              </form>
            )}
          </div>

          <div className="bg-white border border-[#E5E7F0] rounded-xl p-5 space-y-4">
            <h3 className="text-sm font-semibold text-[#141233]">Rooms & Labs</h3>
            <div className="divide-y divide-[#E5E7F0]">
              {db.rooms.map((r) => (
                <div key={r.id} className="py-2.5 flex items-center justify-between text-sm">
                  <div>
                    <p className="font-medium text-[#141233]">{r.name}</p>
                    <p className="text-xs text-[#5B5F7A]">{r.building} · {r.type}</p>
                  </div>
                  <span className="text-xs text-[#5B5F7A] tabular-nums">{r.capacity} seats</span>
                </div>
              ))}
            </div>
            {can('academics:write') && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!rmName.trim()) return;
                  addRoom({ name: rmName.trim(), building: rmBuilding, capacity: Number(rmCap), type: rmType });
                  setRmName('');
                }}
                className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-3 border-t border-[#E5E7F0]"
              >
                <input required value={rmName} onChange={(e) => setRmName(e.target.value)} placeholder="Room 302" className={inputCls} />
                <input value={rmBuilding} onChange={(e) => setRmBuilding(e.target.value)} placeholder="Building" className={inputCls} />
                <select value={rmType} onChange={(e) => setRmType(e.target.value as Room['type'])} className={inputCls}><option>Classroom</option><option>Lab</option><option>Hall</option><option>Library</option></select>
                <button type="submit" className={indigoBtnCls}>Add</button>
              </form>
            )}
          </div>
        </div>
      )}

      {tab === 'sessions' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div className="bg-white border border-[#E5E7F0] rounded-xl p-5 space-y-3">
            <h3 className="text-sm font-semibold text-[#141233]">Academic Years & Sessions</h3>
            <div className="divide-y divide-[#E5E7F0]">
              {db.sessions.map((s) => (
                <div key={s.id} className="py-3 flex items-center justify-between">
                  <div>
                    <p className="font-semibold text-[#141233]">Session {s.name}</p>
                    <p className="text-xs text-[#5B5F7A] tabular-nums">{s.startDate} to {s.endDate}</p>
                  </div>
                  {s.isCurrent ? (
                    <StatusText label="Active Session" tone="success" />
                  ) : (
                    can('academics:write') && (
                      <button type="button" onClick={() => setCurrentSession(s.id)} className="text-xs font-medium text-[#231F6B] hover:text-[#F25C05] cursor-pointer">
                        Set Active
                      </button>
                    )
                  )}
                </div>
              ))}
            </div>
          </div>

          {can('academics:write') && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                addSession({ name: sesName, startDate: sesStart, endDate: sesEnd, isCurrent: false });
              }}
              className="bg-white border border-[#E5E7F0] rounded-xl p-5 space-y-3 self-start"
            >
              <h3 className="text-sm font-semibold text-[#141233]">Create Academic Session</h3>
              <div><label className={labelCls}>Session Label</label><input required value={sesName} onChange={(e) => setSesName(e.target.value)} className={inputCls} /></div>
              <div className="grid grid-cols-2 gap-3">
                <div><label className={labelCls}>Start Date</label><input type="date" value={sesStart} onChange={(e) => setSesStart(e.target.value)} className={inputCls} /></div>
                <div><label className={labelCls}>End Date</label><input type="date" value={sesEnd} onChange={(e) => setSesEnd(e.target.value)} className={inputCls} /></div>
              </div>
              <button type="submit" className={primaryBtnCls}>Add Session</button>
            </form>
          )}
        </div>
      )}

      {tab === 'promote' && (
        <div className="bg-white border border-[#E5E7F0] rounded-xl p-5 space-y-5">
          <div>
            <h3 className="text-sm font-semibold text-[#141233]">Student Promotion</h3>
            <p className="text-xs text-[#5B5F7A]">Promote active students to the next class, section, and academic year.</p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <div>
              <label className={labelCls}>From Class</label>
              <select value={fromClassId} onChange={(e) => { setFromClassId(e.target.value); setSelectedIds([]); }} className={inputCls}>
                {db.classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
            <div>
              <label className={labelCls}>To Class</label>
              <select
                value={toClassId}
                onChange={(e) => {
                  setToClassId(e.target.value);
                  const sec = db.sections.find((s) => s.classId === e.target.value);
                  if (sec) setToSectionId(sec.id);
                }}
                className={inputCls}
              >
                {db.classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
            <div>
              <label className={labelCls}>Target Section</label>
              <select value={toSectionId} onChange={(e) => setToSectionId(e.target.value)} className={inputCls}>
                {db.sections.filter((s) => s.classId === toClassId).map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </div>
            <div>
              <label className={labelCls}>Target Session</label>
              <select value={toSessionId} onChange={(e) => setToSessionId(e.target.value)} className={inputCls}>
                {db.sessions.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </div>
          </div>

          <div className="border border-[#E5E7F0] rounded-lg divide-y divide-[#E5E7F0]">
            {candidates.map((s) => (
              <label key={s.id} className="px-4 py-3 flex items-center justify-between text-sm hover:bg-[#F8F8FC] cursor-pointer">
                <span className="flex items-center gap-3">
                  <input
                    type="checkbox"
                    checked={selectedIds.includes(s.id)}
                    onChange={() => setSelectedIds((p) => (p.includes(s.id) ? p.filter((x) => x !== s.id) : [...p, s.id]))}
                  />
                  <span className="font-medium text-[#141233]">{s.firstName} {s.lastName}</span>
                  <span className="font-mono text-xs text-[#5B5F7A]">{s.studentCode}</span>
                </span>
                <span className="text-xs text-[#5B5F7A] tabular-nums">Roll {s.rollNumber}</span>
              </label>
            ))}
            {candidates.length === 0 && <p className="p-6 text-center text-xs text-[#5B5F7A]">No active students in this class.</p>}
          </div>

          <div className="flex items-center justify-between">
            <span className="text-xs text-[#5B5F7A] tabular-nums">{selectedIds.length} selected</span>
            <button
              type="button"
              disabled={!can('academics:write') || selectedIds.length === 0}
              onClick={() => {
                promoteStudents(selectedIds, toSessionId, toClassId, toSectionId);
                setSelectedIds([]);
              }}
              className={primaryBtnCls}
            >
              Promote Selected Students
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
