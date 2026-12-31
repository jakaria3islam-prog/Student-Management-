import React, { useState } from 'react';
import { ArrowLeft, Download, Lock, Mail, Monitor, Smartphone, User } from 'lucide-react';
import { ANDROID_APK_DOWNLOAD_URL, WINDOWS_EXE_DOWNLOAD_URL } from '../../constants/downloads';
import { useLanguage } from '../../i18n/LanguageContext';
import { useAuth } from '../../store/AuthContext';
import type { PlanId } from '../../types/auth';
import { isInstalledApp } from '../../utils/isAppShell';
import { inputCls, labelCls, primaryBtnCls } from '../ui/Primitives';
import { PLAN_CARDS } from './planCards';

interface AuthScreenProps {
  initialMode?: 'login' | 'signup';
  selectedPlan?: PlanId | null;
  onBackHome?: () => void;
}

export function AuthScreen({ initialMode = 'login', selectedPlan = null, onBackHome }: AuthScreenProps) {
  const { lang, setLang, t } = useLanguage();
  const { config, loginWithEmail, signupWithEmail, loginWithGoogle } = useAuth();

  const [mode, setMode] = useState<'login' | 'signup'>(initialMode);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [googleSubmitting, setGoogleSubmitting] = useState(false);
  const [downloading, setDownloading] = useState<'apk' | 'exe' | null>(null);
  const [error, setError] = useState('');

  const handleDownloadClick = (type: 'apk' | 'exe') => {
    setDownloading(type);
    window.setTimeout(() => {
      setDownloading((prev) => (prev === type ? null : prev));
    }, 5000);
  };

  const handleGoogleLogin = async () => {
    setError('');
    setGoogleSubmitting(true);
    const res = await loginWithGoogle();
    if (!res.ok) {
      setError(res.error || 'Google sign-in failed.');
    }
    setGoogleSubmitting(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    const res =
      mode === 'signup'
        ? await signupWithEmail(name.trim(), email.trim(), password)
        : await loginWithEmail(email.trim(), password);
    if (!res.ok) {
      setError(res.error || 'Authentication failed.');
    }
    setSubmitting(false);
  };

  return (
    <div className="min-h-screen bg-[#F8F8FC] flex flex-col">
      {/* Top Bar */}
      <header className="h-16 px-4 sm:px-8 flex items-center justify-between border-b border-[#E5E7F0] bg-white">
        <div className="flex items-center gap-3">
          {onBackHome && (
            <button
              type="button"
              onClick={onBackHome}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#5B5F7A] hover:text-[#231F6B] transition-colors cursor-pointer"
            >
              <ArrowLeft className="h-4 w-4" />
              <span className="hidden sm:inline">{lang === 'bn' ? 'হোম পেজ' : 'Home'}</span>
            </button>
          )}
          <div className="flex items-center gap-2.5">
            <span className="h-8 w-8 rounded-lg bg-[#F25C05] text-white font-extrabold text-sm flex items-center justify-center shrink-0">
              WK
            </span>
            <span className="font-bold text-xs sm:text-base text-[#231F6B] leading-tight tracking-tight">
              Student Management System
            </span>
          </div>
        </div>

        <div className="flex items-center p-0.5 rounded-lg bg-[#F8F8FC] border border-[#E5E7F0]">
          <button
            type="button"
            onClick={() => setLang('bn')}
            className={`px-2.5 py-1 text-xs font-semibold rounded-md cursor-pointer ${
              lang === 'bn' ? 'bg-[#231F6B] text-white' : 'text-[#5B5F7A]'
            }`}
          >
            বাংলা
          </button>
          <button
            type="button"
            onClick={() => setLang('en')}
            className={`px-2.5 py-1 text-xs font-semibold rounded-md cursor-pointer ${
              lang === 'en' ? 'bg-[#231F6B] text-white' : 'text-[#5B5F7A]'
            }`}
          >
            EN
          </button>
        </div>
      </header>

      {/* Main Card */}
      <main className="flex-1 flex flex-col items-center justify-center p-4 sm:p-6 gap-4">
        <div className="w-full max-w-md bg-white border border-[#E5E7F0] rounded-2xl p-6 sm:p-8 shadow-sm">
          <div className="text-center mb-6">
            <h1 className="text-xl font-bold text-[#141233]">
              {mode === 'login' ? t('authTitleLogin') : t('authTitleSignup')}
            </h1>
            <p className="text-xs text-[#5B5F7A] mt-1.5 leading-relaxed">{t('authSubtitle')}</p>
          </div>

          {selectedPlan && (
            <div className="mb-5 rounded-xl border border-[#C7D2FE] bg-[#EEF2FF] px-3.5 py-2.5 text-xs text-[#231F6B] leading-relaxed">
              {(() => {
                const card = PLAN_CARDS.find((c) => c.id === selectedPlan);
                const info = config.plans[selectedPlan];
                const title = card ? (lang === 'bn' ? card.titleBn : card.titleEn) : selectedPlan;
                return lang === 'bn'
                  ? `নির্বাচিত প্যাকেজ: ${title} (৳${info.amount.toLocaleString()}) — এগিয়ে যেতে লগইন বা সাইন-আপ করুন।`
                  : `Selected plan: ${title} (৳${info.amount.toLocaleString()}) — log in or sign up to continue.`;
              })()}
            </div>
          )}

          {/* Login / Sign Up Switcher */}
          <div className="grid grid-cols-2 gap-1 p-1 bg-[#F8F8FC] border border-[#E5E7F0] rounded-xl mb-6">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError('');
              }}
              className={`py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                mode === 'login' ? 'bg-[#231F6B] text-white' : 'text-[#5B5F7A] hover:text-[#141233]'
              }`}
            >
              {t('tabLogin')}
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('signup');
                setError('');
              }}
              className={`py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                mode === 'signup' ? 'bg-[#231F6B] text-white' : 'text-[#5B5F7A] hover:text-[#141233]'
              }`}
            >
              {t('tabSignup')}
            </button>
          </div>

          {/* Google Sign-In */}
          <button
            type="button"
            disabled={googleSubmitting || submitting}
            onClick={handleGoogleLogin}
            className="w-full flex items-center justify-center gap-2.5 px-4 py-2.5 rounded-lg border border-[#E5E7F0] bg-white hover:bg-[#F8F8FC] disabled:opacity-60 text-sm font-medium text-[#141233] transition-colors cursor-pointer"
          >
            <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="#4285F4"
                d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z"
              />
              <path
                fill="#34A853"
                d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
              />
              <path
                fill="#FBBC05"
                d="M5.84 14.09a6.97 6.97 0 0 1 0-4.18V7.07H2.18a11.01 11.01 0 0 0 0 9.86l3.66-2.84z"
              />
              <path
                fill="#EA4335"
                d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
              />
            </svg>
            {googleSubmitting ? t('pleaseWait') : t('continueWithGoogle')}
          </button>

          {/* Divider */}
          <div className="my-5 flex items-center gap-3">
            <div className="h-px bg-[#E5E7F0] flex-1" />
            <span className="text-[11px] font-medium text-[#5B5F7A]">{t('orUseEmail')}</span>
            <div className="h-px bg-[#E5E7F0] flex-1" />
          </div>

          {/* Email / Password Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'signup' && (
              <div>
                <label className={labelCls}>{t('fullName')} *</label>
                <div className="relative">
                  <User className="h-4 w-4 text-[#8E93AE] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    required
                    minLength={2}
                    maxLength={80}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder={lang === 'bn' ? 'আপনার নাম লিখুন' : 'Your full name'}
                    className={`${inputCls} pl-9`}
                  />
                </div>
              </div>
            )}

            <div>
              <label className={labelCls}>{t('emailLabel')} *</label>
              <div className="relative">
                <Mail className="h-4 w-4 text-[#8E93AE] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@example.com"
                  className={`${inputCls} pl-9`}
                />
              </div>
            </div>

            <div>
              <label className={labelCls}>{t('passwordLabel')} *</label>
              <div className="relative">
                <Lock className="h-4 w-4 text-[#8E93AE] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  required
                  minLength={mode === 'signup' ? 6 : 1}
                  maxLength={128}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={mode === 'signup' ? t('passwordHint') : '••••••••'}
                  className={`${inputCls} pl-9`}
                />
              </div>
            </div>

            {error && (
              <p className="text-xs text-[#991B1B] bg-[#FEF2F2] border border-[#FECACA] rounded-lg px-3 py-2 leading-relaxed">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting || googleSubmitting}
              className={`${primaryBtnCls} w-full py-2.5`}
            >
              {submitting ? t('pleaseWait') : mode === 'login' ? t('loginBtn') : t('signupBtn')}
            </button>
          </form>

          <p className="mt-5 text-[11px] text-center text-[#5B5F7A] leading-relaxed">
            {t('authTrialNote')}
          </p>
        </div>

        {/* Compact Android APK & Windows App Install buttons (hidden inside already-installed APK/EXE/PWA) */}
        {!isInstalledApp() && (
          <div className="flex flex-wrap items-center justify-center gap-2.5">
            <a
              href={ANDROID_APK_DOWNLOAD_URL}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => handleDownloadClick('apk')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#ECFDF5] hover:bg-[#D1FAE5] border border-[#A7F3D0] text-xs font-semibold text-[#065F46] transition-colors"
            >
              <Smartphone className="h-3.5 w-3.5 shrink-0" />
              <span>
                {downloading === 'apk'
                  ? lang === 'bn'
                    ? 'APK শুরু হচ্ছে...'
                    : 'Starting APK...'
                  : lang === 'bn'
                    ? 'Android APK ডাউনলোড'
                    : 'Download APK'}
              </span>
              <Download className="h-3.5 w-3.5 shrink-0 opacity-75" />
            </a>

            <a
              href={WINDOWS_EXE_DOWNLOAD_URL}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => handleDownloadClick('exe')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#EFF6FF] hover:bg-[#DBEAFE] border border-[#BFDBFE] text-xs font-semibold text-[#1D4ED8] transition-colors"
            >
              <Monitor className="h-3.5 w-3.5 shrink-0" />
              <span>
                {downloading === 'exe'
                  ? lang === 'bn'
                    ? 'EXE শুরু হচ্ছে...'
                    : 'Starting EXE...'
                  : lang === 'bn'
                    ? 'Windows EXE ডাউনলোড'
                    : 'Download Windows EXE'}
              </span>
              <Download className="h-3.5 w-3.5 shrink-0 opacity-75" />
            </a>
          </div>
        )}
      </main>
    </div>
  );
}
