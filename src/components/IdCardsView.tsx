import React, { useState } from 'react';
import { Download, Printer } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { useSms } from '../store/SmsContext';
import { downloadCertificatePdf, downloadStudentIdCardPdf } from '../utils/exports';
import { Avatar, indigoBtnCls, inputCls, labelCls, primaryBtnCls, secondaryBtnCls } from './ui/Primitives';

const CERT_TYPES = [
  'Bonafide Student Certificate',
  'Character Certificate',
  'Transfer Certificate',
  'Certificate of Merit',
];

export function IdCardsView() {
  const { db, getVisibleStudents } = useSms();
  const students = getVisibleStudents();
  const [selectedId, setSelectedId] = useState(students[0]?.id || db.students[0]?.id || '');
  const [mode, setMode] = useState<'id' | 'certificate'>('id');
  const [certType, setCertType] = useState(CERT_TYPES[0]);
  const [customNote, setCustomNote] = useState('');

  const student = students.find((s) => s.id === selectedId) || students[0];
  if (!student) {
    return <div className="bg-white border border-[#E5E7F0] rounded-xl p-10 text-center text-sm text-[#5B5F7A]">No student available to generate ID cards.</div>;
  }

  const cls = db.classes.find((c) => c.id === student.classId);
  const sec = db.sections.find((s) => s.id === student.sectionId);
  const qrPayload = JSON.stringify({
    id: student.studentCode,
    name: `${student.firstName} ${student.lastName}`,
    class: cls?.name,
    institute: db.settings.name,
  });

  const defaultBody = `Student ID ${student.studentCode}, Admission No. ${student.admissionNumber}, is a bona fide student of ${cls?.name || ''} (${sec?.name || ''}), Roll No. ${student.rollNumber}, at ${db.settings.name}. They have maintained good conduct and academic standing.`;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 no-print">
        <div>
          <h2 className="text-xl font-bold text-[#141233]">ID Cards & Certificates</h2>
          <p className="text-sm text-[#5B5F7A] mt-0.5">Print-ready templates with real scannable QR codes and instant PDF export.</p>
        </div>
        <div className="flex items-center gap-1 p-1 bg-white border border-[#E5E7F0] rounded-lg w-fit">
          <button type="button" onClick={() => setMode('id')} className={`px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer ${mode === 'id' ? 'bg-[#231F6B] text-white' : 'text-[#5B5F7A]'}`}>Student ID Card</button>
          <button type="button" onClick={() => setMode('certificate')} className={`px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer ${mode === 'certificate' ? 'bg-[#231F6B] text-white' : 'text-[#5B5F7A]'}`}>Certificates</button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Controls */}
        <div className="bg-white border border-[#E5E7F0] rounded-xl p-5 space-y-4 no-print self-start">
          <div>
            <label className={labelCls}>Select Student</label>
            <select value={student.id} onChange={(e) => setSelectedId(e.target.value)} className={inputCls}>
              {students.map((s) => (
                <option key={s.id} value={s.id}>{s.firstName} {s.lastName} ({s.studentCode})</option>
              ))}
            </select>
          </div>

          {mode === 'certificate' && (
            <>
              <div>
                <label className={labelCls}>Certificate Template</label>
                <select value={certType} onChange={(e) => setCertType(e.target.value)} className={inputCls}>
                  {CERT_TYPES.map((t) => <option key={t}>{t}</option>)}
                </select>
              </div>
              <div>
                <label className={labelCls}>Custom Citation (Optional)</label>
                <textarea rows={4} value={customNote} onChange={(e) => setCustomNote(e.target.value)} placeholder={defaultBody} className={inputCls} />
              </div>
            </>
          )}

          <div className="flex flex-col gap-2 pt-2">
            <button
              type="button"
              onClick={() =>
                mode === 'id'
                  ? downloadStudentIdCardPdf(student, cls, sec, db.settings)
                  : downloadCertificatePdf(student, cls, sec, certType, customNote, db.settings)
              }
              className={primaryBtnCls}
            >
              <Download className="h-4 w-4" /> Download PDF
            </button>
            <button type="button" onClick={() => window.print()} className={secondaryBtnCls}>
              <Printer className="h-4 w-4" /> Print Preview
            </button>
          </div>
        </div>

        {/* Live Preview */}
        <div className="lg:col-span-2 flex items-center justify-center bg-white border border-[#E5E7F0] rounded-xl p-6 sm:p-10">
          {mode === 'id' ? (
            <div className="w-[300px] rounded-2xl overflow-hidden border border-[#E5E7F0] shadow-lg bg-white">
              <div className="bg-[#231F6B] text-white px-5 py-4 text-center border-b-4 border-[#F25C05]">
                <p className="text-sm font-bold tracking-wide">{db.settings.name}</p>
                <p className="text-[10px] text-white/75 mt-0.5 uppercase tracking-widest">Student Identity Card</p>
              </div>
              <div className="p-5 flex flex-col items-center text-center">
                <Avatar src={student.photo} name={`${student.firstName} ${student.lastName}`} size="xl" />
                <h3 className="text-base font-bold text-[#141233] mt-3">{student.firstName} {student.lastName}</h3>
                <p className="text-xs font-mono font-semibold text-[#F25C05] mt-0.5">{student.studentCode}</p>
                <div className="w-full mt-4 pt-3 border-t border-[#E5E7F0] space-y-1.5 text-xs text-left">
                  <div className="flex justify-between"><span className="text-[#5B5F7A]">Class / Section</span><span className="font-medium text-[#141233]">{cls?.name} · {sec?.name}</span></div>
                  <div className="flex justify-between"><span className="text-[#5B5F7A]">Roll Number</span><span className="font-medium text-[#141233] tabular-nums">{student.rollNumber}</span></div>
                  <div className="flex justify-between"><span className="text-[#5B5F7A]">Blood Group</span><span className="font-medium text-[#141233]">{student.bloodGroup}</span></div>
                  <div className="flex justify-between"><span className="text-[#5B5F7A]">Emergency</span><span className="font-medium text-[#141233] tabular-nums">{student.emergencyContact}</span></div>
                </div>
                <div className="mt-4 p-2 rounded-lg bg-[#F8F8FC] border border-[#E5E7F0]">
                  <QRCodeSVG value={qrPayload} size={76} fgColor="#231F6B" />
                </div>
              </div>
              <div className="bg-[#231F6B] text-white/80 text-[10px] text-center py-2 px-3">
                {db.settings.phone} · {db.settings.website}
              </div>
            </div>
          ) : (
            <div className="w-full max-w-2xl border-[6px] border-[#231F6B] p-2 bg-white">
              <div className="border-2 border-[#F25C05] px-8 py-10 text-center">
                <p className="text-xl font-extrabold text-[#231F6B] tracking-wide uppercase">{db.settings.name}</p>
                <p className="text-xs text-[#5B5F7A] mt-1">{db.settings.address}</p>
                <p className="text-sm font-bold text-[#F25C05] uppercase tracking-[0.2em] mt-6">{certType}</p>
                <p className="text-xs text-[#5B5F7A] mt-5">This is to certify that</p>
                <h3 className="text-2xl font-bold text-[#231F6B] mt-2">{student.firstName} {student.lastName}</h3>
                <p className="text-sm text-[#3F435E] leading-relaxed mt-4 max-w-lg mx-auto">
                  {customNote.trim() || defaultBody}
                </p>
                <div className="flex items-end justify-between mt-12 pt-4 text-xs text-[#5B5F7A]">
                  <div className="border-t border-[#CBD0E2] pt-1.5 px-4">Date: {new Date().toLocaleDateString()}</div>
                  <div className="border-t border-[#CBD0E2] pt-1.5 px-4">Principal · {db.settings.principalName}</div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
