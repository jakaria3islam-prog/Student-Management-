import React, { useState } from 'react';
import { CheckCircle2, Download, Monitor, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { useLanguage } from '../i18n/LanguageContext';

const ANDROID_APK_DOWNLOAD_URL = '/api/download/android-apk';

export function AppDownloadSection() {
  const { lang } = useLanguage();
  const { isInstallable, isInstalled, install } = usePWAInstall();
  const [showWindowsGuide, setShowWindowsGuide] = useState(false);

  const handleWindowsClick = async () => {
    if (isInstallable) {
      await install();
      return;
    }
    setShowWindowsGuide(true);
  };

  return (
    <section
      id="download"
      className="px-4 sm:px-8 py-10 sm:py-12 border-t border-white/10 bg-[#0E1428]/70"
    >
      <div className="max-w-5xl mx-auto">
        <div className="text-center max-w-2xl mx-auto mb-8">
          <h2 className="text-xl sm:text-3xl font-extrabold text-white tracking-tight">
            {lang === 'bn'
              ? 'অ্যাপ ডাউনলোড করুন — Android ও Windows'
              : 'Download the App for Android & Windows'}
          </h2>
          <p className="text-xs sm:text-sm text-white/70 mt-2 leading-relaxed">
            {lang === 'bn'
              ? 'ব্রাউজার ছাড়াই মোবাইল বা কম্পিউটারে দ্রুত ব্যবহার করুন। সব অর্ডার ও ডেটা সরাসরি লাইভ সিঙ্ক থাকবে।'
              : 'Use it smoothly as a standalone app on mobile or desktop. All orders and student data stay synced in real time.'}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {/* Android APK Card */}
          <div className="rounded-2xl border border-[#34D399]/35 bg-gradient-to-br from-[#064E3B]/70 via-[#0B1F2A] to-[#0B1020] p-6 flex flex-col justify-between gap-5">
            <div className="flex items-start gap-4">
              <div className="h-12 w-12 rounded-xl bg-[#10B981]/20 border border-[#34D399]/40 text-[#34D399] flex items-center justify-center shrink-0">
                <Smartphone className="h-6 w-6" />
              </div>
              <div className="min-w-0">
                <h3 className="text-base font-bold text-white">
                  {lang === 'bn' ? 'Android অ্যাপ (APK)' : 'Android App (APK)'}
                </h3>
                <p className="text-xs text-white/70 mt-1 leading-relaxed">
                  {lang === 'bn'
                    ? 'সরাসরি এই ওয়েবসাইট থেকেই Android APK ডাউনলোড করে ইনস্টল করুন। Google ও Email লগইন সম্পূর্ণ সাপোর্টেড।'
                    : 'Download the Android APK directly from this website. Full Google & Email login support.'}
                </p>
              </div>
            </div>

            <div className="space-y-2.5">
              <a
                href={ANDROID_APK_DOWNLOAD_URL}
                download="StudentMS.apk"
                className="w-full py-3 px-4 rounded-xl bg-[#10B981] hover:bg-[#059669] text-white text-sm font-bold flex items-center justify-center gap-2 transition-colors shadow-lg shadow-[#10B981]/20"
              >
                <Download className="h-4 w-4 shrink-0" />
                <span>{lang === 'bn' ? 'Android APK ডাউনলোড করুন' : 'Download Android APK'}</span>
              </a>
              <p className="text-[11px] text-white/55 text-center">
                {lang === 'bn'
                  ? 'সরাসরি ডাউনলোড • StudentMS.apk (~১ MB)'
                  : 'Direct download • StudentMS.apk (~1 MB)'}
              </p>
            </div>
          </div>

          {/* Windows App (PWA) Card */}
          <div className="rounded-2xl border border-[#60A5FA]/35 bg-gradient-to-br from-[#0E2A68]/75 via-[#0E1733] to-[#0B1020] p-6 flex flex-col justify-between gap-5">
            <div className="flex items-start gap-4">
              <div className="h-12 w-12 rounded-xl bg-[#3B82F6]/20 border border-[#60A5FA]/40 text-[#60A5FA] flex items-center justify-center shrink-0">
                <Monitor className="h-6 w-6" />
              </div>
              <div className="min-w-0">
                <h3 className="text-base font-bold text-white">
                  {lang === 'bn' ? 'Windows অ্যাপ (PC / Laptop)' : 'Windows App (PC / Laptop)'}
                </h3>
                <p className="text-xs text-white/70 mt-1 leading-relaxed">
                  {lang === 'bn'
                    ? 'Windows 10/11-এ Chrome বা Microsoft Edge দিয়ে ডেস্কটপ অ্যাপের মতো ইনস্টল করে ব্যবহার করুন।'
                    : 'Install directly as a lightweight desktop app on Windows 10/11 via Chrome or Microsoft Edge.'}
                </p>
              </div>
            </div>

            <div className="space-y-2.5">
              {isInstalled ? (
                <div className="w-full py-3 px-4 rounded-xl bg-white/10 border border-white/20 text-[#93C5FD] text-sm font-bold flex items-center justify-center gap-2">
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                  <span>{lang === 'bn' ? 'অ্যাপটি ইতিমধ্যেই ইনস্টল করা আছে' : 'App is already installed'}</span>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={handleWindowsClick}
                  className="w-full py-3 px-4 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-sm font-bold flex items-center justify-center gap-2 transition-colors shadow-lg shadow-[#2563EB]/25 cursor-pointer"
                >
                  <Download className="h-4 w-4 shrink-0" />
                  <span>
                    {lang === 'bn' ? 'Windows অ্যাপ ইনস্টল করুন' : 'Install Windows App'}
                  </span>
                </button>
              )}
              <p className="text-[11px] text-white/55 text-center">
                {lang === 'bn'
                  ? 'হালকা ও দ্রুত • Start Menu ও Taskbar থেকে সরাসরি চালু হবে'
                  : 'Fast & lightweight • Launches straight from Start Menu or Taskbar'}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Windows Manual Install Guide Modal */}
      {showWindowsGuide && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl border border-[#E5E7F0] text-[#141233]">
            <div className="flex items-center justify-between gap-3 mb-4">
              <div className="flex items-center gap-2.5">
                <div className="h-9 w-9 rounded-lg bg-[#EFF6FF] text-[#2563EB] flex items-center justify-center shrink-0">
                  <Monitor className="h-5 w-5" />
                </div>
                <h3 className="text-base font-bold">
                  {lang === 'bn' ? 'Windows-এ ইনস্টল করার নিয়ম' : 'How to Install on Windows'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowWindowsGuide(false)}
                className="p-1.5 rounded-lg text-[#5B5F7A] hover:bg-[#F8F8FC] cursor-pointer"
                aria-label="Close"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-3 text-sm text-[#3F435D] leading-relaxed">
              {lang === 'bn' ? (
                <>
                  <p>
                    <strong>১.</strong> Windows কম্পিউটারে <strong>Google Chrome</strong> অথবা{' '}
                    <strong>Microsoft Edge</strong> দিয়ে এই ওয়েবসাইটটি ওপেন করুন।
                  </p>
                  <p>
                    <strong>২.</strong> অ্যাড্রেস বারের ডান পাশে থাকা{' '}
                    <strong>Install (কম্পিউটার আইকন)</strong> বাটনে ক্লিক করুন।
                  </p>
                  <p>
                    <strong>৩.</strong> অথবা ব্রাউজারের <strong>⋮ মেনু → Apps / Cast, save, and share → Install Student Management System</strong> ক্লিক করুন।
                  </p>
                </>
              ) : (
                <>
                  <p>
                    <strong>1.</strong> Open this website on your Windows PC using{' '}
                    <strong>Google Chrome</strong> or <strong>Microsoft Edge</strong>.
                  </p>
                  <p>
                    <strong>2.</strong> Click the <strong>Install app</strong> icon on the right side
                    of the address bar.
                  </p>
                  <p>
                    <strong>3.</strong> Or open the browser <strong>⋮ menu → Apps → Install Student Management System</strong>.
                  </p>
                </>
              )}
            </div>

            <button
              type="button"
              onClick={() => setShowWindowsGuide(false)}
              className="mt-5 w-full rounded-xl bg-[#231F6B] hover:bg-[#1A1652] py-2.5 text-sm font-semibold text-white transition-colors cursor-pointer"
            >
              {lang === 'bn' ? 'বুঝেছি' : 'Got it'}
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
