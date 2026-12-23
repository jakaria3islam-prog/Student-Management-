import React, { useMemo } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ArrowRight } from 'lucide-react';
import { useSms } from '../store/SmsContext';
import type { NavSection } from '../types/sms';
import { Avatar, StatusText, indigoBtnCls, primaryBtnCls } from './ui/Primitives';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function OverviewView({ onNavigate }: { onNavigate: (s: NavSection) => void }) {
  const { db, can } = useSms();
  const sym = db.settings.currencySymbol;
  const today = new Date().toISOString().slice(0, 10);

  const stats = useMemo(() => {
    const totalStudents = db.students.length;
    const activeStudents = db.students.filter((s) => s.status === 'active').length;
    const totalTeachers = db.teachers.filter((t) => t.status === 'active').length;
    const totalClasses = db.classes.length;

    const todayAtt = db.attendance.filter((a) => a.date === today);
    const presentToday = todayAtt.filter((a) => a.status === 'present' || a.status === 'late').length;
    const absentToday = todayAtt.filter((a) => a.status === 'absent').length;

    const verifiedCollected = db.payments
      .filter((p) => p.verificationStatus === 'verified')
      .reduce((sum, p) => sum + p.amount, 0);

    const pendingVerificationCount = db.payments.filter(
      (p) => p.verificationStatus === 'pending_verification'
    ).length;

    const outstandingFees = db.invoices.reduce(
      (sum, inv) => sum + Math.max(0, inv.totalAmount - inv.paidAmount),
      0
    );

    const upcomingExams = db.exams.filter((e) => e.startDate >= today);

    return {
      totalStudents,
      activeStudents,
      totalTeachers,
      totalClasses,
      presentToday,
      absentToday,
      verifiedCollected,
      pendingVerificationCount,
      outstandingFees,
      upcomingExams,
    };
  }, [db, today]);

  // 1. Monthly Student Admissions (from real admissionDate)
  const admissionsChartData = useMemo(() => {
    const counts = new Array(12).fill(0);
    db.students.forEach((s) => {
      const m = new Date(s.admissionDate).getMonth();
      if (!Number.isNaN(m)) counts[m] += 1;
    });
    return MONTHS.map((month, i) => ({ month, admissions: counts[i] }));
  }, [db.students]);

  // 2. Attendance Statistics (last 7 recorded dates)
  const attendanceChartData = useMemo(() => {
    const byDate = new Map<string, { date: string; present: number; absent: number; late: number }>();
    db.attendance.forEach((r) => {
      const entry = byDate.get(r.date) || { date: r.date.slice(5), present: 0, absent: 0, late: 0 };
      if (r.status === 'present') entry.present += 1;
      else if (r.status === 'absent') entry.absent += 1;
      else if (r.status === 'late') entry.late += 1;
      byDate.set(r.date, entry);
    });
    return Array.from(byDate.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .slice(-7)
      .map(([, val]) => val);
  }, [db.attendance]);

  // 3. Monthly Fee Collection (strictly verified payments)
  const feeChartData = useMemo(() => {
    const totals = new Array(12).fill(0);
    db.payments
      .filter((p) => p.verificationStatus === 'verified')
      .forEach((p) => {
        const m = new Date(p.paymentDate).getMonth();
        if (!Number.isNaN(m)) totals[m] += p.amount;
      });
    return MONTHS.map((month, i) => ({ month, collected: totals[i] }));
  }, [db.payments]);

  // 4. Academic Performance by Class (average % across real marks)
  const performanceChartData = useMemo(() => {
    return db.classes.map((cls) => {
      const clsMarks = db.marks.filter((m) => m.classId === cls.id);
      if (clsMarks.length === 0) return { className: cls.name, average: 0 };
      const sumPct = clsMarks.reduce((acc, m) => {
        const sub = db.subjects.find((s) => s.id === m.subjectId);
        const full = sub?.fullMarks || 100;
        return acc + (m.total / full) * 100;
      }, 0);
      return { className: cls.name, average: Math.round(sumPct / clsMarks.length) };
    });
  }, [db.classes, db.marks, db.subjects]);

  const recentAdmissions = useMemo(
    () => [...db.students].sort((a, b) => b.admissionDate.localeCompare(a.admissionDate)).slice(0, 5),
    [db.students]
  );

  const kpis = [
    { label: 'Total Students', value: stats.totalStudents.toLocaleString(), sub: `${stats.activeStudents} active`, tone: 'indigo' as const },
    { label: 'Total Teachers', value: stats.totalTeachers.toLocaleString(), sub: `${stats.totalClasses} classes`, tone: 'indigo' as const },
    { label: "Today's Present", value: stats.presentToday.toLocaleString(), sub: `${stats.absentToday} absent today`, tone: 'success' as const },
    { label: 'Fee Collected', value: `${sym}${stats.verifiedCollected.toLocaleString()}`, sub: 'Verified receipts', tone: 'success' as const },
    { label: 'Outstanding Fees', value: `${sym}${stats.outstandingFees.toLocaleString()}`, sub: `${stats.pendingVerificationCount} pending review`, tone: 'warning' as const },
    { label: 'Upcoming Exams', value: stats.upcomingExams.length.toLocaleString(), sub: stats.upcomingExams[0]?.name || 'None scheduled', tone: 'indigo' as const },
  ];

  return (
    <div className="space-y-6">
      {/* Top Action Strip */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-[#141233] tracking-tight">Institution Overview</h2>
          <p className="text-sm text-[#5B5F7A] mt-0.5">
            Live metrics computed from enrolled students, verified receipts, attendance, and exam marks.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          {can('attendance:mark') && (
            <button type="button" onClick={() => onNavigate('attendance')} className={indigoBtnCls}>
              Mark Attendance
            </button>
          )}
          {can('admissions:write') && (
            <button type="button" onClick={() => onNavigate('admissions')} className={primaryBtnCls}>
              New Admission
            </button>
          )}
        </div>
      </div>

      {/* KPI Grid */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4" aria-label="Key metrics">
        {kpis.map((kpi) => (
          <div
            key={kpi.label}
            className="bg-white border border-[#E5E7F0] rounded-xl p-4 flex flex-col justify-between transition-colors hover:border-[#231F6B]/30"
          >
            <p className="text-xs font-medium text-[#5B5F7A]">{kpi.label}</p>
            <p className="text-2xl font-bold text-[#141233] tabular-nums mt-2 tracking-tight">{kpi.value}</p>
            <p className="text-xs text-[#5B5F7A] mt-1.5 truncate">{kpi.sub}</p>
          </div>
        ))}
      </section>

      {/* Primary Charts Row */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="bg-white border border-[#E5E7F0] rounded-xl p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-semibold text-[#141233]">Monthly Fee Collection</h3>
              <p className="text-xs text-[#5B5F7A]">Verified payments only ({db.settings.currencyCode})</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('fees')}
              className="text-xs font-medium text-[#231F6B] hover:text-[#F25C05] inline-flex items-center gap-1 cursor-pointer"
            >
              View Fees <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={feeChartData}>
                <defs>
                  <linearGradient id="feeGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#231F6B" stopOpacity={0.22} />
                    <stop offset="95%" stopColor="#231F6B" stopOpacity={0.01} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5E7F0" vertical={false} />
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#5B5F7A' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#5B5F7A' }} axisLine={false} tickLine={false} />
                <Tooltip
                  formatter={(v) => [`${sym}${Number(v ?? 0).toLocaleString()}`, 'Collected']}
                  contentStyle={{ borderRadius: 10, borderColor: '#E5E7F0', fontSize: 12 }}
                />
                <Area type="monotone" dataKey="collected" stroke="#231F6B" strokeWidth={2} fill="url(#feeGrad)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white border border-[#E5E7F0] rounded-xl p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-semibold text-[#141233]">Attendance Statistics</h3>
              <p className="text-xs text-[#5B5F7A]">Recent 7 school days (Present / Late / Absent)</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('attendance')}
              className="text-xs font-medium text-[#231F6B] hover:text-[#F25C05] inline-flex items-center gap-1 cursor-pointer"
            >
              Attendance <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={attendanceChartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5E7F0" vertical={false} />
                <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#5B5F7A' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#5B5F7A' }} axisLine={false} tickLine={false} allowDecimals={false} />
                <Tooltip contentStyle={{ borderRadius: 10, borderColor: '#E5E7F0', fontSize: 12 }} />
                <Bar dataKey="present" name="Present" fill="#231F6B" radius={[4, 4, 0, 0]} />
                <Bar dataKey="late" name="Late" fill="#D97706" radius={[4, 4, 0, 0]} />
                <Bar dataKey="absent" name="Absent" fill="#F25C05" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </section>

      {/* Secondary Charts Row */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="bg-white border border-[#E5E7F0] rounded-xl p-5">
          <div className="mb-4">
            <h3 className="text-sm font-semibold text-[#141233]">Monthly Student Admissions</h3>
            <p className="text-xs text-[#5B5F7A]">Enrollments recorded by admission date</p>
          </div>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={admissionsChartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5E7F0" vertical={false} />
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#5B5F7A' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#5B5F7A' }} axisLine={false} tickLine={false} allowDecimals={false} />
                <Tooltip contentStyle={{ borderRadius: 10, borderColor: '#E5E7F0', fontSize: 12 }} />
                <Bar dataKey="admissions" name="Admissions" fill="#F25C05" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white border border-[#E5E7F0] rounded-xl p-5">
          <div className="mb-4">
            <h3 className="text-sm font-semibold text-[#141233]">Academic Performance</h3>
            <p className="text-xs text-[#5B5F7A]">Average score percentage by class from entered marks</p>
          </div>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={performanceChartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5E7F0" vertical={false} />
                <XAxis dataKey="className" tick={{ fontSize: 11, fill: '#5B5F7A' }} axisLine={false} tickLine={false} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#5B5F7A' }} axisLine={false} tickLine={false} unit="%" />
                <Tooltip
                  formatter={(v) => [`${v ?? 0}%`, 'Average Score']}
                  contentStyle={{ borderRadius: 10, borderColor: '#E5E7F0', fontSize: 12 }}
                />
                <Bar dataKey="average" name="Avg %" fill="#231F6B" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </section>

      {/* Bottom Tables: Recent Admissions & Recent Activities / Upcoming Exams */}
      <section className="grid grid-cols-1 xl:grid-cols-3 gap-5">
        <div className="xl:col-span-2 bg-white border border-[#E5E7F0] rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-[#E5E7F0] flex items-center justify-between">
            <h3 className="text-sm font-semibold text-[#141233]">Recent Admissions</h3>
            <button
              type="button"
              onClick={() => onNavigate('students')}
              className="text-xs font-medium text-[#231F6B] hover:text-[#F25C05] cursor-pointer"
            >
              View All Students
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs font-medium text-[#5B5F7A] border-b border-[#E5E7F0] bg-[#F8F8FC]">
                  <th className="px-5 py-3">Student</th>
                  <th className="px-4 py-3">ID</th>
                  <th className="px-4 py-3">Class</th>
                  <th className="px-4 py-3">Admission Date</th>
                  <th className="px-5 py-3 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E7F0]">
                {recentAdmissions.map((s) => {
                  const cls = db.classes.find((c) => c.id === s.classId);
                  const sec = db.sections.find((sc) => sc.id === s.sectionId);
                  return (
                    <tr key={s.id} className="hover:bg-[#F8F8FC]/70 transition-colors">
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-3">
                          <Avatar src={s.photo} name={`${s.firstName} ${s.lastName}`} size="sm" />
                          <span className="font-medium text-[#141233] whitespace-nowrap">
                            {s.firstName} {s.lastName}
                          </span>
                        </div>
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-[#5B5F7A] tabular-nums whitespace-nowrap">
                        {s.studentCode}
                      </td>
                      <td className="px-4 py-3 text-[#5B5F7A] whitespace-nowrap">
                        {cls?.name || '—'} · {sec?.name || '—'}
                      </td>
                      <td className="px-4 py-3 text-[#5B5F7A] tabular-nums whitespace-nowrap">
                        {s.admissionDate}
                      </td>
                      <td className="px-5 py-3 text-right">
                        <StatusText
                          label={s.status === 'active' ? 'Active' : s.status.charAt(0).toUpperCase() + s.status.slice(1)}
                          tone={s.status === 'active' ? 'success' : 'muted'}
                        />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        <div className="bg-white border border-[#E5E7F0] rounded-xl p-5 flex flex-col gap-5">
          <div>
            <h3 className="text-sm font-semibold text-[#141233]">Upcoming Examinations</h3>
            {stats.upcomingExams.length === 0 ? (
              <p className="text-xs text-[#5B5F7A] mt-2">No upcoming exams scheduled.</p>
            ) : (
              <div className="mt-3 space-y-3">
                {stats.upcomingExams.map((e) => (
                  <div key={e.id} className="pb-3 border-b border-[#E5E7F0] last:border-b-0 last:pb-0">
                    <p className="text-sm font-medium text-[#141233]">{e.name}</p>
                    <p className="text-xs text-[#5B5F7A] tabular-nums mt-0.5">
                      {e.startDate} to {e.endDate} · {e.classIds.length} classes
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="pt-4 border-t border-[#E5E7F0]">
            <h3 className="text-sm font-semibold text-[#141233]">Recent Activities</h3>
            <div className="mt-3 space-y-3 max-h-60 overflow-y-auto pr-1">
              {db.activityLogs.slice(0, 6).map((log) => (
                <div key={log.id} className="text-xs">
                  <p className="text-[#141233] leading-snug">{log.summary}</p>
                  <p className="text-[#5B5F7A] mt-0.5">
                    {log.actorName} · {new Date(log.timestamp).toLocaleDateString()}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
