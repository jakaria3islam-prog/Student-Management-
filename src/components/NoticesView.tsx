import React, { useMemo, useState } from 'react';
import { Trash2 } from 'lucide-react';
import { useSms } from '../store/SmsContext';
import type { Notice, NoticeAudience } from '../types/sms';
import { StatusText, inputCls, labelCls, primaryBtnCls } from './ui/Primitives';

export function NoticesView() {
  const { db, currentUser, can, addNotice, deleteNotice } = useSms();
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [audience, setAudience] = useState<NoticeAudience>('all');
  const [targetClassId, setTargetClassId] = useState(db.classes[0]?.id || '');
  const [priority, setPriority] = useState<Notice['priority']>('normal');
  const [publishDate, setPublishDate] = useState(new Date().toISOString().slice(0, 10));
  const [expiryDate, setExpiryDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 14);
    return d.toISOString().slice(0, 10);
  });
  const [sendEmail, setSendEmail] = useState(true);
  const [sendSms, setSendSms] = useState(false);

  const visibleNotices = useMemo(() => {
    if (currentUser.role === 'super_admin' || currentUser.role === 'admin') return db.notices;
    if (currentUser.role === 'teacher') return db.notices.filter((n) => n.audience === 'all' || n.audience === 'teachers' || n.audience === 'class');
    const student = db.students.find((s) => s.id === currentUser.linkedStudentId || s.guardianId === currentUser.linkedGuardianId);
    return db.notices.filter(
      (n) =>
        n.audience === 'all' ||
        (n.audience === 'class' && student && n.targetClassId === student.classId) ||
        (n.audience === 'student' && student && n.targetStudentId === student.id)
    );
  }, [db.notices, db.students, currentUser]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !body.trim()) return;
    const channels: Notice['channels'] = ['portal'];
    if (sendEmail && db.settings.emailNotificationsEnabled) channels.push('email');
    if (sendSms && db.settings.smsNotificationsEnabled) channels.push('sms');
    addNotice({
      title: title.trim(),
      body: body.trim(),
      audience,
      targetClassId: audience === 'class' ? targetClassId : undefined,
      priority,
      publishDate,
      expiryDate,
      channels,
    });
    setTitle('');
    setBody('');
  };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
      <div className="xl:col-span-2 space-y-4">
        <div>
          <h2 className="text-xl font-bold text-[#141233]">Notice Board & Announcements</h2>
          <p className="text-sm text-[#5B5F7A] mt-0.5 tabular-nums">{visibleNotices.length} active notice(s)</p>
        </div>

        <div className="space-y-3">
          {visibleNotices.map((n) => {
            const cls = n.targetClassId ? db.classes.find((c) => c.id === n.targetClassId) : undefined;
            return (
              <article key={n.id} className="bg-white border border-[#E5E7F0] rounded-xl p-5">
                <div className="flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2.5 flex-wrap mb-1">
                      <StatusText
                        label={n.priority.toUpperCase()}
                        tone={n.priority === 'urgent' ? 'danger' : n.priority === 'important' ? 'warning' : 'indigo'}
                      />
                      <span className="text-xs text-[#5B5F7A]">
                        Audience: {n.audience === 'class' ? cls?.name || 'Class' : n.audience}
                      </span>
                      <span className="text-xs text-[#5B5F7A] tabular-nums">
                        · {n.publishDate} to {n.expiryDate}
                      </span>
                    </div>
                    <h3 className="text-base font-semibold text-[#141233]">{n.title}</h3>
                  </div>
                  {can('notices:write') && (
                    <button
                      type="button"
                      onClick={() => deleteNotice(n.id)}
                      className="p-1.5 text-[#8E93AE] hover:text-[#DC2626] shrink-0 cursor-pointer"
                      aria-label="Delete notice"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
                <p className="text-sm text-[#5B5F7A] leading-relaxed mt-2">{n.body}</p>
                <p className="text-xs text-[#8E93AE] mt-3 pt-3 border-t border-[#E5E7F0]">
                  Posted by {n.createdByName} · Channels: {n.channels.join(', ')}
                </p>
              </article>
            );
          })}
          {visibleNotices.length === 0 && (
            <div className="bg-white border border-[#E5E7F0] rounded-xl p-10 text-center text-sm text-[#5B5F7A]">
              No notices published for your account.
            </div>
          )}
        </div>
      </div>

      {can('notices:write') && (
        <form onSubmit={handleSubmit} className="bg-white border border-[#E5E7F0] rounded-xl p-5 space-y-4 self-start">
          <h3 className="text-sm font-semibold text-[#141233]">Publish Announcement</h3>
          <div><label className={labelCls}>Title *</label><input required value={title} onChange={(e) => setTitle(e.target.value)} className={inputCls} /></div>
          <div><label className={labelCls}>Message *</label><textarea required rows={4} value={body} onChange={(e) => setBody(e.target.value)} className={inputCls} /></div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelCls}>Audience</label>
              <select value={audience} onChange={(e) => setAudience(e.target.value as NoticeAudience)} className={inputCls}>
                <option value="all">All Users</option>
                <option value="teachers">Teachers Only</option>
                <option value="class">Specific Class</option>
              </select>
            </div>
            <div>
              <label className={labelCls}>Priority</label>
              <select value={priority} onChange={(e) => setPriority(e.target.value as Notice['priority'])} className={inputCls}>
                <option value="normal">Normal</option>
                <option value="important">Important</option>
                <option value="urgent">Urgent</option>
              </select>
            </div>
          </div>
          {audience === 'class' && (
            <div>
              <label className={labelCls}>Target Class</label>
              <select value={targetClassId} onChange={(e) => setTargetClassId(e.target.value)} className={inputCls}>
                {db.classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
          )}
          <div className="grid grid-cols-2 gap-3">
            <div><label className={labelCls}>Publish Date</label><input type="date" value={publishDate} onChange={(e) => setPublishDate(e.target.value)} className={inputCls} /></div>
            <div><label className={labelCls}>Expiry Date</label><input type="date" value={expiryDate} onChange={(e) => setExpiryDate(e.target.value)} className={inputCls} /></div>
          </div>
          <div className="space-y-1.5 text-xs text-[#5B5F7A]">
            <label className="flex items-center gap-2"><input type="checkbox" checked={sendEmail} onChange={(e) => setSendEmail(e.target.checked)} /> Email notification ({db.settings.emailNotificationsEnabled ? 'enabled' : 'disabled in settings'})</label>
            <label className="flex items-center gap-2"><input type="checkbox" checked={sendSms} onChange={(e) => setSendSms(e.target.checked)} /> SMS notification ({db.settings.smsNotificationsEnabled ? 'enabled' : 'configure in settings'})</label>
          </div>
          <button type="submit" className={`${primaryBtnCls} w-full`}>Publish Notice</button>
        </form>
      )}
    </div>
  );
}
