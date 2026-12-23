import React, { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { useSms } from '../store/SmsContext';
import type { TimetableEntry } from '../types/sms';
import { inputCls, labelCls, primaryBtnCls } from './ui/Primitives';

const DAYS: TimetableEntry['dayOfWeek'][] = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export function RoutineView() {
  const { db, can, addTimetableEntry, deleteTimetableEntry } = useSms();
  const [classId, setClassId] = useState(db.classes[2]?.id || db.classes[0]?.id || '');
  const sections = db.sections.filter((s) => s.classId === classId);
  const [sectionId, setSectionId] = useState(sections[0]?.id || db.sections[0]?.id || '');

  const [dayOfWeek, setDayOfWeek] = useState<TimetableEntry['dayOfWeek']>('Monday');
  const [startTime, setStartTime] = useState('10:25');
  const [endTime, setEndTime] = useState('11:10');
  const [subjectId, setSubjectId] = useState('');
  const [teacherId, setTeacherId] = useState(db.teachers[0]?.id || '');
  const [roomId, setRoomId] = useState(db.rooms[0]?.id || '');

  const activeSec = sections.some((s) => s.id === sectionId) ? sectionId : sections[0]?.id || '';
  const classSubjects = db.subjects.filter((s) => s.classId === classId);
  const entries = db.timetables.filter((t) => t.classId === classId && t.sectionId === activeSec);

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const sub = subjectId || classSubjects[0]?.id;
    if (!sub) return;
    addTimetableEntry({
      classId,
      sectionId: activeSec,
      dayOfWeek,
      startTime,
      endTime,
      subjectId: sub,
      teacherId,
      roomId,
    });
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-[#141233]">Class Routine & Weekly Timetable</h2>
          <p className="text-sm text-[#5B5F7A] mt-0.5">Automatic conflict detection prevents double-booking teachers or rooms.</p>
        </div>
        <div className="flex items-center gap-3">
          <select
            value={classId}
            onChange={(e) => {
              setClassId(e.target.value);
              const s = db.sections.find((x) => x.classId === e.target.value);
              if (s) setSectionId(s.id);
              setSubjectId('');
            }}
            className={`${inputCls} w-36`}
          >
            {db.classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
          <select value={activeSec} onChange={(e) => setSectionId(e.target.value)} className={`${inputCls} w-36`}>
            {sections.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        </div>
      </div>

      {can('routine:write') && (
        <form onSubmit={handleAdd} className="bg-white border border-[#E5E7F0] rounded-xl p-4 grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3 items-end">
          <div>
            <label className={labelCls}>Day</label>
            <select value={dayOfWeek} onChange={(e) => setDayOfWeek(e.target.value as TimetableEntry['dayOfWeek'])} className={inputCls}>
              {DAYS.map((d) => <option key={d}>{d}</option>)}
            </select>
          </div>
          <div><label className={labelCls}>Start</label><input type="time" value={startTime} onChange={(e) => setStartTime(e.target.value)} className={inputCls} /></div>
          <div><label className={labelCls}>End</label><input type="time" value={endTime} onChange={(e) => setEndTime(e.target.value)} className={inputCls} /></div>
          <div>
            <label className={labelCls}>Subject</label>
            <select value={subjectId || classSubjects[0]?.id || ''} onChange={(e) => setSubjectId(e.target.value)} className={inputCls}>
              {classSubjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </div>
          <div>
            <label className={labelCls}>Teacher</label>
            <select value={teacherId} onChange={(e) => setTeacherId(e.target.value)} className={inputCls}>
              {db.teachers.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
            </select>
          </div>
          <div>
            <label className={labelCls}>Room</label>
            <select value={roomId} onChange={(e) => setRoomId(e.target.value)} className={inputCls}>
              {db.rooms.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
            </select>
          </div>
          <button type="submit" className={primaryBtnCls}><Plus className="h-4 w-4" /> Add Slot</button>
        </form>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {DAYS.map((day) => {
          const dayEntries = entries.filter((e) => e.dayOfWeek === day).sort((a, b) => a.startTime.localeCompare(b.startTime));
          return (
            <div key={day} className="bg-white border border-[#E5E7F0] rounded-xl overflow-hidden">
              <div className="px-4 py-3 bg-[#F8F8FC] border-b border-[#E5E7F0] flex items-center justify-between">
                <h3 className="text-sm font-semibold text-[#231F6B]">{day}</h3>
                <span className="text-xs text-[#5B5F7A] tabular-nums">{dayEntries.length} period(s)</span>
              </div>
              <div className="divide-y divide-[#E5E7F0]">
                {dayEntries.map((item) => {
                  const sub = db.subjects.find((s) => s.id === item.subjectId);
                  const tch = db.teachers.find((t) => t.id === item.teacherId);
                  const rm = db.rooms.find((r) => r.id === item.roomId);
                  return (
                    <div key={item.id} className="px-4 py-3 flex items-start justify-between gap-2">
                      <div>
                        <p className="font-mono text-xs text-[#F25C05] font-semibold tabular-nums">{item.startTime} – {item.endTime}</p>
                        <p className="text-sm font-semibold text-[#141233] mt-0.5">{sub?.name || 'Subject'}</p>
                        <p className="text-xs text-[#5B5F7A]">{tch?.name || '—'} · {rm?.name || '—'}</p>
                      </div>
                      {can('routine:write') && (
                        <button
                          type="button"
                          onClick={() => deleteTimetableEntry(item.id)}
                          className="p-1 text-[#8E93AE] hover:text-[#DC2626] cursor-pointer"
                          aria-label="Delete period"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  );
                })}
                {dayEntries.length === 0 && (
                  <p className="px-4 py-6 text-center text-xs text-[#8E93AE]">No periods scheduled.</p>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
