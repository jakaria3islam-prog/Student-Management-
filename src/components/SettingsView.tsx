import React, { useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { useSms } from '../store/SmsContext';
import type { GradingRule, UserRole } from '../types/sms';
import { ROLE_LABELS, ROLE_PERMISSIONS } from '../utils/permissions';
import { ConfirmDialog, inputCls, labelCls, primaryBtnCls, secondaryBtnCls } from './ui/Primitives';

export function SettingsView() {
  const { db, currentUser, can, updateSettings, updateGradingRules, resetDemoData } = useSms();
  const [tab, setTab] = useState<'institute' | 'grading' | 'roles' | 'audit'>('institute');
  const [confirmReset, setConfirmReset] = useState(false);

  const [name, setName] = useState(db.settings.name);
  const [tagline, setTagline] = useState(db.settings.tagline);
  const [address, setAddress] = useState(db.settings.address);
  const [phone, setPhone] = useState(db.settings.phone);
  const [email, setEmail] = useState(db.settings.email);
  const [principalName, setPrincipalName] = useState(db.settings.principalName);
  const [emailNotif, setEmailNotif] = useState(db.settings.emailNotificationsEnabled);
  const [smsNotif, setSmsNotif] = useState(db.settings.smsNotificationsEnabled);
  const [smsSender, setSmsSender] = useState(db.settings.smsGatewaySenderId);

  const [rules, setRules] = useState<GradingRule[]>(db.gradingRules);

  const handleSaveInstitute = (e: React.FormEvent) => {
    e.preventDefault();
    updateSettings({
      name,
      tagline,
      address,
      phone,
      email,
      principalName,
      emailNotificationsEnabled: emailNotif,
      smsNotificationsEnabled: smsNotif,
      smsGatewaySenderId: smsSender,
    });
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 bg-white border border-[#E5E7F0] rounded-lg">
          {[
            { id: 'institute' as const, label: 'Institute & Notifications' },
            { id: 'grading' as const, label: 'Grading Rules' },
            { id: 'roles' as const, label: 'Roles & Permissions' },
            { id: 'audit' as const, label: 'Audit Logs' },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap cursor-pointer ${
                tab === t.id ? 'bg-[#231F6B] text-white' : 'text-[#5B5F7A]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {currentUser.role === 'super_admin' && (
          <button type="button" onClick={() => setConfirmReset(true)} className={secondaryBtnCls}>
            <RotateCcw className="h-4 w-4" /> Reset Demo Data
          </button>
        )}
      </div>

      {tab === 'institute' && (
        <form onSubmit={handleSaveInstitute} className="bg-white border border-[#E5E7F0] rounded-xl p-6 max-w-3xl space-y-5">
          <div>
            <h3 className="text-base font-semibold text-[#141233]">Institute Branding & Profile</h3>
            <p className="text-xs text-[#5B5F7A]">Displayed on invoices, money receipts, marksheets, ID cards, and certificates.</p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div><label className={labelCls}>Institute Name</label><input value={name} onChange={(e) => setName(e.target.value)} className={inputCls} /></div>
            <div><label className={labelCls}>Principal Name</label><input value={principalName} onChange={(e) => setPrincipalName(e.target.value)} className={inputCls} /></div>
            <div className="sm:col-span-2"><label className={labelCls}>Tagline</label><input value={tagline} onChange={(e) => setTagline(e.target.value)} className={inputCls} /></div>
            <div className="sm:col-span-2"><label className={labelCls}>Address</label><input value={address} onChange={(e) => setAddress(e.target.value)} className={inputCls} /></div>
            <div><label className={labelCls}>Phone</label><input value={phone} onChange={(e) => setPhone(e.target.value)} className={inputCls} /></div>
            <div><label className={labelCls}>Email</label><input type="email" value={email} onChange={(e) => setEmail(e.target.value)} className={inputCls} /></div>
          </div>

          <div className="pt-4 border-t border-[#E5E7F0] space-y-3">
            <h4 className="text-sm font-semibold text-[#141233]">Notification Channels</h4>
            <label className="flex items-center gap-2 text-sm text-[#141233]">
              <input type="checkbox" checked={emailNotif} onChange={(e) => setEmailNotif(e.target.checked)} />
              Enable Email notifications for notices & receipts
            </label>
            <label className="flex items-center gap-2 text-sm text-[#141233]">
              <input type="checkbox" checked={smsNotif} onChange={(e) => setSmsNotif(e.target.checked)} />
              Enable SMS gateway notifications
            </label>
            <div className="max-w-xs">
              <label className={labelCls}>SMS Sender ID</label>
              <input value={smsSender} onChange={(e) => setSmsSender(e.target.value)} className={inputCls} />
            </div>
          </div>

          {can('settings:manage') && (
            <button type="submit" className={primaryBtnCls}>Save Configuration</button>
          )}
        </form>
      )}

      {tab === 'grading' && (
        <div className="bg-white border border-[#E5E7F0] rounded-xl overflow-hidden max-w-3xl">
          <div className="px-5 py-4 border-b border-[#E5E7F0] flex items-center justify-between">
            <div>
              <h3 className="text-sm font-semibold text-[#141233]">Grading Scale & GPA Rules</h3>
              <p className="text-xs text-[#5B5F7A]">Applied automatically across marksheets, results, and merit rankings.</p>
            </div>
            {can('settings:manage') && (
              <button type="button" onClick={() => updateGradingRules(rules)} className={primaryBtnCls}>
                Save Rules
              </button>
            )}
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-[#F8F8FC] text-left text-xs text-[#5B5F7A] border-b border-[#E5E7F0]">
                  <th className="px-5 py-3">Grade</th>
                  <th className="px-4 py-3">Min %</th>
                  <th className="px-4 py-3">Max %</th>
                  <th className="px-4 py-3">GPA</th>
                  <th className="px-5 py-3">Remark</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E7F0]">
                {rules.map((r, idx) => (
                  <tr key={r.id}>
                    <td className="px-5 py-2.5 font-semibold text-[#231F6B]">{r.grade}</td>
                    <td className="px-4 py-2.5">
                      <input type="number" value={r.minPercent} onChange={(e) => setRules((p) => p.map((x, i) => (i === idx ? { ...x, minPercent: Number(e.target.value) } : x)))} className="w-16 px-2 py-1 border border-[#E5E7F0] rounded tabular-nums text-xs" />
                    </td>
                    <td className="px-4 py-2.5">
                      <input type="number" value={r.maxPercent} onChange={(e) => setRules((p) => p.map((x, i) => (i === idx ? { ...x, maxPercent: Number(e.target.value) } : x)))} className="w-16 px-2 py-1 border border-[#E5E7F0] rounded tabular-nums text-xs" />
                    </td>
                    <td className="px-4 py-2.5">
                      <input type="number" step="0.1" value={r.gpa} onChange={(e) => setRules((p) => p.map((x, i) => (i === idx ? { ...x, gpa: Number(e.target.value) } : x)))} className="w-16 px-2 py-1 border border-[#E5E7F0] rounded tabular-nums text-xs" />
                    </td>
                    <td className="px-5 py-2.5">
                      <input value={r.remark} onChange={(e) => setRules((p) => p.map((x, i) => (i === idx ? { ...x, remark: e.target.value } : x)))} className="w-36 px-2 py-1 border border-[#E5E7F0] rounded text-xs" />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'roles' && (
        <div className="bg-white border border-[#E5E7F0] rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-[#E5E7F0]">
            <h3 className="text-sm font-semibold text-[#141233]">Role-Based Access Control Matrix</h3>
            <p className="text-xs text-[#5B5F7A]">Permissions enforced on both UI navigation and store mutations.</p>
          </div>
          <div className="divide-y divide-[#E5E7F0]">
            {(Object.keys(ROLE_LABELS) as UserRole[]).map((role) => (
              <div key={role} className="px-5 py-4">
                <p className="text-sm font-semibold text-[#231F6B]">{ROLE_LABELS[role]}</p>
                <p className="text-xs text-[#5B5F7A] mt-1 leading-relaxed">
                  {ROLE_PERMISSIONS[role].join(' · ')}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'audit' && (
        <div className="bg-white border border-[#E5E7F0] rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-[#E5E7F0] flex items-center justify-between">
            <h3 className="text-sm font-semibold text-[#141233]">System Activity & Audit Logs</h3>
            <span className="text-xs text-[#5B5F7A] tabular-nums">{db.activityLogs.length} events</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-[#F8F8FC] text-left text-xs text-[#5B5F7A] border-b border-[#E5E7F0]">
                  <th className="px-5 py-3">Timestamp</th>
                  <th className="px-4 py-3">Actor</th>
                  <th className="px-4 py-3">Action</th>
                  <th className="px-5 py-3">Summary</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E7F0]">
                {db.activityLogs.map((log) => (
                  <tr key={log.id}>
                    <td className="px-5 py-2.5 text-xs tabular-nums text-[#5B5F7A] whitespace-nowrap">
                      {new Date(log.timestamp).toLocaleString()}
                    </td>
                    <td className="px-4 py-2.5 text-xs whitespace-nowrap">
                      <span className="font-medium text-[#141233]">{log.actorName}</span> · {ROLE_LABELS[log.actorRole]}
                    </td>
                    <td className="px-4 py-2.5 font-mono text-[11px] text-[#231F6B] whitespace-nowrap">{log.action}</td>
                    <td className="px-5 py-2.5 text-xs text-[#5B5F7A]">{log.summary}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={confirmReset}
        onClose={() => setConfirmReset(false)}
        onConfirm={resetDemoData}
        title="Clear Local Records?"
        description="This will remove all local students, products, orders, invoices, and notices so you can start fresh."
        confirmLabel="Clear Data"
      />
    </div>
  );
}
