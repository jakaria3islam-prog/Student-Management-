import React, { useState } from 'react';
import { Download, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { useLanguage } from '../i18n/LanguageContext';
import { isInstalledApp } from '../utils/isAppShell';

interface PWAInstallButtonProps {
  variant?: 'dark' | 'light';
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ variant = 'light' }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const { lang } = useLanguage();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled || isInstalledApp()) {
    return null;
  }

  const buttonClasses =
    variant === 'dark'
      ? 'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-white/25 bg-white/10 hover:bg-white/20 text-xs font-semibold text-white transition-colors whitespace-nowrap cursor-pointer'
      : 'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-[#F25C05]/30 bg-[#FFF7ED] hover:bg-[#FFEDD5] text-[#C2410C] text-[11px] font-semibold transition-colors whitespace-nowrap cursor-pointer';

  if (isInstallable) {
    return (
      <button type="button" onClick={install} className={buttonClasses}>
        <Download className="h-3.5 w-3.5 shrink-0" />
        <span className="hidden sm:inline">{lang === 'bn' ? 'অ্যাপ ইনস্টল' : 'Install App'}</span>
        <span className="sm:hidden">{lang === 'bn' ? 'ইনস্টল' : 'Install'}</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button type="button" onClick={() => setShowIOSGuide(true)} className={buttonClasses}>
          <Download className="h-3.5 w-3.5 shrink-0" />
          <span>{lang === 'bn' ? 'অ্যাপ ইনস্টল' : 'Install'}</span>
        </button>

        {showIOSGuide && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
            role="dialog"
            aria-modal="true"
          >
            <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-2xl border border-[#E5E7F0] text-[#141233]">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-base font-bold">
                  {lang === 'bn' ? 'iPhone / iPad-এ ইনস্টল করুন' : 'Install on iPhone / iPad'}
                </h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  className="p-1 rounded-lg text-[#5B5F7A] hover:bg-[#F8F8FC] cursor-pointer"
                  aria-label="Close"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <p className="text-sm text-[#5B5F7A] leading-relaxed">
                {lang === 'bn' ? (
                  <>
                    ১. Safari-এর নিচের <strong>Share</strong> বাটনে ট্যাপ করুন।
                    <br />
                    ২. স্ক্রল করে <strong>Add to Home Screen</strong> নির্বাচন করুন।
                  </>
                ) : (
                  <>
                    1. Tap the <strong>Share</strong> button in Safari toolbar.
                    <br />
                    2. Scroll down and tap <strong>Add to Home Screen</strong>.
                  </>
                )}
              </p>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-5 w-full rounded-xl bg-[#231F6B] hover:bg-[#1A1652] py-2.5 text-sm font-semibold text-white transition-colors cursor-pointer"
              >
                {lang === 'bn' ? 'বুঝেছি' : 'Got it'}
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};
