import React, { useEffect, useMemo, useState } from 'react';
import { Download, Plus } from 'lucide-react';
import { useSms } from '../store/SmsContext';
import { downloadMarksheetPdf, gradeForPercent } from '../utils/exports';
import { Modal, StatusText, indigoBtnCls, inputCls, labelCls, primaryBtnCls, secondaryBtnCls } from './ui/Primitives';

export function ExamsView({ defaultMode = 'exams' }: { defaultMode?: 'exams' | 'results' }) {
  const { db, currentUser, can, addExamination, togglePublishExam, saveMarksBatch, getVisibleStudents } = useSms();
  const [tab, setTab] = useState<'exams' | 'marks' | 'results'>(defaultMode === 'results' ? 'results' : 'exams');
  const [createOpen, setCreateOpen] = useState(false);

  const [exName, setExName] = useState('');
  const [exStart, setExStart] = useState(new Date().toISOString().slice(0, 10));
  const [exEnd, setExEnd] = useState(new Date().toISOString().slice(0, 10));
  const [exClasses, setExClasses] = useState<string[]>(db.classes.map((c) => c.id));

  const [examId, setExamId] = useState(db.exams[0]?.id || '');
  const [classId, setClassId] = useState(db.classes[2]?.id || db.classes[0]?.id || '');
  const subjectsForClass = useMemo(() => db.subjects.filter((s) => s.classId === classId), [db.subjects, classId]);
  const [subjectId, setSubjectId] = useState(subjectsForClass[0]?.id || '');

  useEffect(() => {
    if (!subjectsForClass.some((s) => s.id === subjectId) && subjectsForClass[0]) {
      setSubjectId(subjectsForClass[0].id);
    }
  }, [subjectsForClass, subjectId]);

  const activeExam = db.exams.find((e) => e.id === examId);
  const activeSubject = db.subjects.find((s) => s.id === subjectId);
  const visibleStudents = getVisibleStudents();
  const classStudents = useMemo(
    () => db.students.filter((s) => s.classId === classId).sort((a, b) => a.rollNumber - b.rollNumber),
    [db.students, classId]
  );

  // Draft marks
  const [draft, setDraft] = useState<Record<string, { written: number; mcq: number; practical: number }>>({});
  useEffect(() => {
    const next: Record<string, { written: number; mcq: number; practical: number }> = {};
    classStudents.forEach((stu) => {
      const m = db.marks.find((x) => x.examId === examId && x.studentId === stu.id && x.subjectId === subjectId);
      next[stu.id] = { written: m?.written ?? 0, mcq: m?.mcq ?? 0, practical: m?.practical ?? 0 };
    });
    setDraft(next);
  }, [classStudents, db.marks, examId, subjectId]);

  // Merit list calculation for Results tab
  const meritList = useMemo(() => {
    const pool =
      currentUser.role === 'parent' || currentUser.role === 'student'
        ? visibleStudents.filter((s) => s.classId === classId)
        : classStudents;

    const fullPool = classStudents.map((stu) => {
      let obtained = 0;
      let full = 0;
      let gpaSum = 0;
      let anyFail = false;
      const stuMarks = db.marks.filter((m) => m.examId === examId && m.studentId === stu.id);
      subjectsForClass.forEach((sub) => {
        const m = stuMarks.find((x) => x.subjectId === sub.id);
        const total = m?.total ?? 0;
        const pct = sub.fullMarks > 0 ? Math.round((total / sub.fullMarks) * 100) : 0;
        const g = gradeForPercent(pct, db.gradingRules);
        obtained += total;
        full += sub.fullMarks;
        gpaSum += g.gpa;
        if (m && g.gpa === 0) anyFail = true;
      });
      const hasAnyMark = stuMarks.length > 0;
      const avgGpa = !hasAnyMark ? 0 : anyFail ? 0 : subjectsForClass.length > 0 ? gpaSum / subjectsForClass.length : 0;
      const pct = full > 0 ? Math.round((obtained / full) * 100) : 0;
      const grade = !hasAnyMark ? '—' : anyFail ? 'F' : gradeForPercent(pct, db.gradingRules).grade;
      return { student: stu, obtained, full, pct, gpa: avgGpa, grade, hasAnyMark, marks: stuMarks };
    });

    const ranked = [...fullPool]
      .sort((a, b) => b.obtained - a.obtained)
      .map((item, idx) => ({ ...item, rank: item.hasAnyMark ? idx + 1 : null }));

    const allowedIds = new Set(pool.map((s) => s.id));
    return ranked.filter((r) => allowedIds.has(r.student.id));
  }, [classStudents, visibleStudents, currentUser.role, db.marks, examId, subjectsForClass, db.gradingRules, classId]);

  const showExamsTab = currentUser.role !== 'parent' && currentUser.role !== 'student';

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-[#141233]">Examinations & Results</h2>
          <p className="text-sm text-[#5B5F7A] mt-0.5">
            Automatic totals, GPA calculation, merit position ranking, and printable PDF marksheets.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1 p-1 bg-white border border-[#E5E7F0] rounded-lg">
            {showExamsTab && (
              <>
                <button type="button" onClick={() => setTab('exams')} className={`px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer ${tab === 'exams' ? 'bg-[#231F6B] text-white' : 'text-[#5B5F7A]'}`}>Exams</button>
                <button type="button" onClick={() => setTab('marks')} className={`px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer ${tab === 'marks' ? 'bg-[#231F6B] text-white' : 'text-[#5B5F7A]'}`}>Marks Entry</button>
              </>
            )}
            <button type="button" onClick={() => setTab('results')} className={`px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer ${tab === 'results' ? 'bg-[#231F6B] text-white' : 'text-[#5B5F7A]'}`}>Results</button>
          </div>
          {can('exams:manage') && (
            <button type="button" onClick={() => setCreateOpen(true)} className={primaryBtnCls}>
              <Plus className="h-4 w-4" /> Create Exam
            </button>
          )}
        </div>
      </div>

      {tab === 'exams' && (
        <div className="bg-white border border-[#E5E7F0] rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-[#F8F8FC] text-left text-xs text-[#5B5F7A] border-b border-[#E5E7F0]">
                  <th className="px-5 py-3">Examination</th>
                  <th className="px-4 py-3">Dates</th>
                  <th className="px-4 py-3">Classes</th>
                  <th className="px-4 py-3">Result Status</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E7F0]">
                {db.exams.map((ex) => (
                  <tr key={ex.id}>
                    <td className="px-5 py-3 font-semibold text-[#141233]">{ex.name}</td>
                    <td className="px-4 py-3 text-xs tabular-nums text-[#5B5F7A]">{ex.startDate} to {ex.endDate}</td>
                    <td className="px-4 py-3 text-xs text-[#5B5F7A]">
                      {ex.classIds.map((cid) => db.classes.find((c) => c.id === cid)?.name).filter(Boolean).join(', ')}
                    </td>
                    <td className="px-4 py-3">
                      <StatusText label={ex.isPublished ? 'Published' : 'Draft'} tone={ex.isPublished ? 'success' : 'warning'} />
                    </td>
                    <td className="px-5 py-3 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => { setExamId(ex.id); setTab('marks'); }}
                          className={secondaryBtnCls}
                        >
                          Enter Marks
                        </button>
                        {can('exams:publish') && (
                          <button
                            type="button"
                            onClick={() => togglePublishExam(ex.id)}
                            className={ex.isPublished ? secondaryBtnCls : indigoBtnCls}
                          >
                            {ex.isPublished ? 'Unpublish' : 'Publish'}
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {(tab === 'marks' || tab === 'results') && (
        <div className="bg-white border border-[#E5E7F0] rounded-xl p-4 grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className={labelCls}>Examination</label>
            <select value={examId} onChange={(e) => setExamId(e.target.value)} className={inputCls}>
              {db.exams.map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}
            </select>
          </div>
          <div>
            <label className={labelCls}>Class</label>
            <select value={classId} onChange={(e) => setClassId(e.target.value)} className={inputCls}>
              {db.classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
          {tab === 'marks' && (
            <div>
              <label className={labelCls}>Subject</label>
              <select value={subjectId} onChange={(e) => setSubjectId(e.target.value)} className={inputCls}>
                {subjectsForClass.map((s) => <option key={s.id} value={s.id}>{s.name} ({s.code})</option>)}
              </select>
            </div>
          )}
        </div>
      )}

      {tab === 'marks' && (
        <div className="bg-white border border-[#E5E7F0] rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-[#E5E7F0] flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-[#5B5F7A]">
              Max Marks: Written <span className="tabular-nums font-semibold text-[#141233]">{activeSubject?.writtenMax ?? 70}</span> ·
              MCQ <span className="tabular-nums font-semibold text-[#141233]">{activeSubject?.mcqMax ?? 30}</span> ·
              Practical <span className="tabular-nums font-semibold text-[#141233]">{activeSubject?.practicalMax ?? 0}</span>
            </p>
            {can('exams:marks') && (
              <button
                type="button"
                onClick={() => {
                  const entries = classStudents.map((s) => ({
                    studentId: s.id,
                    written: Number(draft[s.id]?.written || 0),
                    mcq: Number(draft[s.id]?.mcq || 0),
                    practical: Number(draft[s.id]?.practical || 0),
                  }));
                  saveMarksBatch(examId, classId, subjectId, entries);
                }}
                className={primaryBtnCls}
              >
                Save All Marks
              </button>
            )}
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-[#F8F8FC] text-left text-xs text-[#5B5F7A] border-b border-[#E5E7F0]">
                  <th className="px-5 py-3">Roll</th>
                  <th className="px-4 py-3">Student</th>
                  <th className="px-4 py-3 text-right">Written</th>
                  <th className="px-4 py-3 text-right">MCQ</th>
                  <th className="px-4 py-3 text-right">Practical</th>
                  <th className="px-4 py-3 text-right">Total</th>
                  <th className="px-5 py-3 text-right">Grade</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E7F0]">
                {classStudents.map((s) => {
                  const row = draft[s.id] || { written: 0, mcq: 0, practical: 0 };
                  const total = row.written + row.mcq + row.practical;
                  const pct = activeSubject && activeSubject.fullMarks > 0 ? Math.round((total / activeSubject.fullMarks) * 100) : total;
                  const g = gradeForPercent(pct, db.gradingRules);
                  return (
                    <tr key={s.id}>
                      <td className="px-5 py-2.5 tabular-nums font-mono text-xs text-[#5B5F7A]">{s.rollNumber}</td>
                      <td className="px-4 py-2.5 font-medium text-[#141233]">{s.firstName} {s.lastName}</td>
                      <td className="px-4 py-2.5 text-right">
                        <input
                          type="number"
                          min={0}
                          max={activeSubject?.writtenMax ?? 100}
                          value={row.written}
                          onChange={(e) => setDraft((p) => ({ ...p, [s.id]: { ...row, written: Number(e.target.value) } }))}
                          className="w-20 px-2 py-1 text-right text-sm rounded border border-[#E5E7F0] tabular-nums"
                        />
                      </td>
                      <td className="px-4 py-2.5 text-right">
                        <input
                          type="number"
                          min={0}
                          max={activeSubject?.mcqMax ?? 100}
                          value={row.mcq}
                          onChange={(e) => setDraft((p) => ({ ...p, [s.id]: { ...row, mcq: Number(e.target.value) } }))}
                          className="w-20 px-2 py-1 text-right text-sm rounded border border-[#E5E7F0] tabular-nums"
                        />
                      </td>
                      <td className="px-4 py-2.5 text-right">
                        <input
                          type="number"
                          min={0}
                          max={activeSubject?.practicalMax ?? 100}
                          value={row.practical}
                          onChange={(e) => setDraft((p) => ({ ...p, [s.id]: { ...row, practical: Number(e.target.value) } }))}
                          className="w-20 px-2 py-1 text-right text-sm rounded border border-[#E5E7F0] tabular-nums"
                        />
                      </td>
                      <td className="px-4 py-2.5 text-right tabular-nums font-semibold">{total}</td>
                      <td className="px-5 py-2.5 text-right font-semibold text-[#231F6B]">{g.grade}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'results' && (
        <div className="bg-white border border-[#E5E7F0] rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-[#E5E7F0] flex items-center justify-between">
            <div>
              <h3 className="text-sm font-semibold text-[#141233]">Merit List — {activeExam?.name || 'Exam'}</h3>
              <p className="text-xs text-[#5B5F7A]">
                Status: {activeExam?.isPublished ? 'Published to student & parent portals' : 'Draft — internal preview'}
              </p>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-[#F8F8FC] text-left text-xs text-[#5B5F7A] border-b border-[#E5E7F0]">
                  <th className="px-5 py-3">Merit</th>
                  <th className="px-4 py-3">Student</th>
                  <th className="px-4 py-3 text-right">Roll</th>
                  <th className="px-4 py-3 text-right">Total Marks</th>
                  <th className="px-4 py-3 text-right">Percent</th>
                  <th className="px-4 py-3 text-right">GPA</th>
                  <th className="px-4 py-3 text-right">Grade</th>
                  <th className="px-5 py-3 text-right">Marksheet</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E7F0]">
                {meritList.map((r) => {
                  const cls = db.classes.find((c) => c.id === r.student.classId);
                  const sec = db.sections.find((s) => s.id === r.student.sectionId);
                  return (
                    <tr key={r.student.id}>
                      <td className="px-5 py-3 font-mono font-semibold text-[#231F6B] tabular-nums">{r.rank ? `#${r.rank}` : '—'}</td>
                      <td className="px-4 py-3 font-medium text-[#141233]">{r.student.firstName} {r.student.lastName}</td>
                      <td className="px-4 py-3 text-right tabular-nums text-[#5B5F7A]">{r.student.rollNumber}</td>
                      <td className="px-4 py-3 text-right tabular-nums">{r.obtained} / {r.full}</td>
                      <td className="px-4 py-3 text-right tabular-nums">{r.pct}%</td>
                      <td className="px-4 py-3 text-right tabular-nums font-semibold">{r.gpa.toFixed(2)}</td>
                      <td className="px-4 py-3 text-right font-semibold text-[#231F6B]">{r.grade}</td>
                      <td className="px-5 py-3 text-right">
                        {activeExam && (
                          <button
                            type="button"
                            onClick={() =>
                              downloadMarksheetPdf(r.student, activeExam, cls, sec, subjectsForClass, r.marks, db.gradingRules, r.rank, db.settings)
                            }
                            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#231F6B] hover:text-[#F25C05] cursor-pointer"
                          >
                            <Download className="h-3.5 w-3.5" /> PDF
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <Modal open={createOpen} onClose={() => setCreateOpen(false)} title="Create Examination" maxWidth="max-w-md">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!exName.trim()) return;
            addExamination({
              name: exName.trim(),
              sessionId: db.sessions.find((s) => s.isCurrent)?.id || 'ses-2026',
              classIds: exClasses,
              startDate: exStart,
              endDate: exEnd,
            });
            setExName('');
            setCreateOpen(false);
          }}
          className="space-y-4"
        >
          <div><label className={labelCls}>Examination Name *</label><input required value={exName} onChange={(e) => setExName(e.target.value)} placeholder="e.g. First Terminal Exam 2027" className={inputCls} /></div>
          <div className="grid grid-cols-2 gap-3">
            <div><label className={labelCls}>Start Date</label><input type="date" value={exStart} onChange={(e) => setExStart(e.target.value)} className={inputCls} /></div>
            <div><label className={labelCls}>End Date</label><input type="date" value={exEnd} onChange={(e) => setExEnd(e.target.value)} className={inputCls} /></div>
          </div>
          <div>
            <p className={labelCls}>Assigned Classes</p>
            <div className="space-y-1.5">
              {db.classes.map((c) => (
                <label key={c.id} className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={exClasses.includes(c.id)}
                    onChange={() => setExClasses((p) => (p.includes(c.id) ? p.filter((x) => x !== c.id) : [...p, c.id]))}
                  />
                  {c.name}
                </label>
              ))}
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setCreateOpen(false)} className={secondaryBtnCls}>Cancel</button>
            <button type="submit" className={primaryBtnCls}>Create Exam</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
