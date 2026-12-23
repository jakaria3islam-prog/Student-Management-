import React, { useEffect, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { useCoaching } from '../../store/CoachingContext';
import { ConfirmDialog, inputCls, labelCls, primaryBtnCls, secondaryBtnCls } from '../ui/Primitives';

export function CoachingSettingsView() {
  const { ownerId, settings, updateSettings, resetCoachingData } = useCoaching();
  const [confirmReset, setConfirmReset] = useState(false);

  const [centerName, setCenterName] = useState(settings.centerName);
  const [tagline, setTagline] = useState(settings.tagline);
  const [ownerName, setOwnerName] = useState(settings.ownerName);
  const [address, setAddress] = useState(settings.address);
  const [phone, setPhone] = useState(settings.phone);
  const [email, setEmail] = useState(settings.email);

  useEffect(() => {
    setCenterName(settings.centerName);
    setTagline(settings.tagline);
    setOwnerName(settings.ownerName);
    setAddress(settings.address);
    setPhone(settings.phone);
    setEmail(settings.email);
  }, [settings]);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    updateSettings({ centerName, tagline, ownerName, address, phone, email });
  };

  return (
    <div className="space-y-6 max-w-2xl">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-[#141233]">Coaching Center Settings</h2>
          <p className="text-sm text-[#5B5F7A] mt-0.5">
            Printed on receipts and PDF/Excel reports. Data is isolated per owner account (<span className="font-mono text-xs">{ownerId}</span>).
          </p>
        </div>
        <button type="button" onClick={() => setConfirmReset(true)} className={secondaryBtnCls}>
          <RotateCcw className="h-4 w-4" /> Reset Demo
        </button>
      </div>

      <form onSubmit={handleSave} className="bg-white border border-[#E5E7F0] rounded-xl p-6 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div><label className={labelCls}>Coaching Center Name</label><input required value={centerName} onChange={(e) => setCenterName(e.target.value)} className={inputCls} /></div>
          <div><label className={labelCls}>Owner / Tutor Name</label><input value={ownerName} onChange={(e) => setOwnerName(e.target.value)} className={inputCls} /></div>
          <div className="sm:col-span-2"><label className={labelCls}>Tagline</label><input value={tagline} onChange={(e) => setTagline(e.target.value)} className={inputCls} /></div>
          <div className="sm:col-span-2"><label className={labelCls}>Address</label><input value={address} onChange={(e) => setAddress(e.target.value)} className={inputCls} /></div>
          <div><label className={labelCls}>Phone Number</label><input value={phone} onChange={(e) => setPhone(e.target.value)} className={inputCls} /></div>
          <div><label className={labelCls}>Email Address</label><input type="email" value={email} onChange={(e) => setEmail(e.target.value)} className={inputCls} /></div>
        </div>
        <div className="pt-2">
          <button type="submit" className={primaryBtnCls}>Save Settings</button>
        </div>
      </form>

      <ConfirmDialog
        open={confirmReset}
        onClose={() => setConfirmReset(false)}
        onConfirm={resetCoachingData}
        title="Refresh Coaching Data?"
        description="Reload your coaching students, batches, monthly fees, payments, and expenses from Supabase?"
        confirmLabel="Refresh Data"
      />
    </div>
  );
}
