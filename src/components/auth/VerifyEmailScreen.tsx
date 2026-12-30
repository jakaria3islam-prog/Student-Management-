import React, { useEffect, useState } from 'react';
import { CheckCircle2, LogOut, Mail, RefreshCw } from 'lucide-react';
import { useLanguage } from '../../i18n/LanguageContext';
import { useAuth } from '../../store/AuthContext';
import { primaryBtnCls } from '../ui/Primitives';

export function VerifyEmailScreen() {
  const { lang, setLang } = useLanguage();
  const { unverifiedEmail, resendVerificationEmail, checkEmailVerified, logout } = useAuth();

  const [checking, setChecking] = useState(false);
  const [resending, setResending] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const [message, setMessage] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setInterval(() => setCooldown((c) => Math.max(0, c - 1)), 1000);
    return () => clearInterval(t);
  }, [cooldown]);

  const handleCheck = async () => {
    setMessage(null);
    setChecking(true);
    const res = await checkEmailVerified();
    if (!res.ok) {
      setMessage({
        type: 'err',
        text:
          res.error ||
          (lang === 'bn'
            ? 'এখনো ইমেইল ভেরিফাই করা হয়নি। Inbox বা Spam ফোল্ডার চেক করে লিংকে ক্লিক করুন।'
            : 'Email is not verified yet. Please check your Inbox or Spam folder and click the link.'),
      });
    }
    setChecking(false);
  };

  const handleResend = async () => {
    if (cooldown > 0) return;
    setMessage(null);
    setResending(true);
    const res = await resendVerificationEmail();
    if (res.ok) {
      setCooldown(60);
      setMessage({
        type: 'ok',
        text:
          lang === 'bn'
            ? 'নতুন ভেরিফিকেশন ইমেইল পাঠানো হয়েছে! Inbox ও Spam ফোল্ডার চেক করুন।'
            : 'Verification email sent! Please check your Inbox and Spam folder.',
      });
    } else {
      setMessage({
        type: 'err',
        text:
          res.error ||
          (lang === 'bn'
            ? 'ইমেইল পাঠানো যায়নি। কিছুক্ষণ পর আবার চেষ্টা করুন।'
            : 'Could not send email. Please try again shortly.'),
      });
    }
    setResending(false);
  };

  return (
    <div className="min-h-screen bg-[#F8F8FC] flex flex-col">
      <header className="h-16 px-4 sm:px-8 flex items-center justify-between border-b border-[#E5E7F0] bg-white">
        <div className="flex items-center gap-2.5">
          <span className="h-8 w-8 rounded-lg bg-[#F25C05] text-white font-extrabold text-sm flex items-center justify-center shrink-0">
            WK
          </span>
          <span className="font-bold text-xs sm:text-base text-[#231F6B] leading-tight tracking-tight">
            Student Management System
          </span>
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

      <main className="flex-1 flex items-center justify-center p-4 sm:p-6">
        <div className="w-full max-w-md bg-white border border-[#E5E7F0] rounded-2xl p-6 sm:p-8 shadow-sm text-center">
          <div className="h-14 w-14 rounded-2xl bg-[#FFF7ED] border border-[#FED7AA] text-[#F25C05] flex items-center justify-center mx-auto mb-5">
            <Mail className="h-7 w-7" />
          </div>

          <h1 className="text-xl font-bold text-[#141233]">
            {lang === 'bn' ? 'আপনার ইমেইল ভেরিফাই করুন' : 'Verify Your Email'}
          </h1>

          <p className="text-xs sm:text-sm text-[#5B5F7A] mt-2.5 leading-relaxed">
            {lang === 'bn' ? (
              <>
                আমরা <strong className="text-[#141233]">{unverifiedEmail}</strong> ঠিকানায় একটি
                ভেরিফিকেশন লিংক পাঠিয়েছি। অ্যাকাউন্ট চালু করতে <strong>Inbox</strong> অথবা{' '}
                <strong>Spam / Junk</strong> ফোল্ডার চেক করে লিংকটিতে ক্লিক করুন।
              </>
            ) : (
              <>
                We sent a verification link to{' '}
                <strong className="text-[#141233]">{unverifiedEmail}</strong>. Please check your{' '}
                <strong>Inbox</strong> or <strong>Spam / Junk</strong> folder and click the link to
                activate your account.
              </>
            )}
          </p>

          {message && (
            <p
              className={`mt-4 text-xs rounded-lg px-3 py-2 border leading-relaxed ${
                message.type === 'ok'
                  ? 'bg-[#F0FDF4] border-[#BBF7D0] text-[#166534]'
                  : 'bg-[#FEF2F2] border-[#FECACA] text-[#991B1B]'
              }`}
            >
              {message.text}
            </p>
          )}

          <div className="mt-6 space-y-2.5">
            <button
              type="button"
              disabled={checking}
              onClick={handleCheck}
              className={`${primaryBtnCls} w-full py-2.5 inline-flex items-center justify-center gap-2`}
            >
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>
                {checking
                  ? lang === 'bn'
                    ? 'যাচাই করা হচ্ছে...'
                    : 'Checking...'
                  : lang === 'bn'
                    ? 'আমি ইমেইল ভেরিফাই করেছি'
                    : "I've Verified My Email"}
              </span>
            </button>

            <button
              type="button"
              disabled={resending || cooldown > 0}
              onClick={handleResend}
              className="w-full py-2.5 px-4 rounded-lg border border-[#E5E7F0] bg-white hover:bg-[#F8F8FC] disabled:opacity-60 text-xs font-semibold text-[#231F6B] inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <RefreshCw className={`h-3.5 w-3.5 shrink-0 ${resending ? 'animate-spin' : ''}`} />
              <span>
                {cooldown > 0
                  ? lang === 'bn'
                    ? `আবার পাঠান (${cooldown} সেকেন্ড পর)`
                    : `Resend Email (${cooldown}s)`
                  : lang === 'bn'
                    ? 'আবার ভেরিফিকেশন ইমেইল পাঠান'
                    : 'Resend Verification Email'}
              </span>
            </button>

            <button
              type="button"
              onClick={logout}
              className="w-full py-2 px-4 rounded-lg text-xs font-medium text-[#5B5F7A] hover:text-[#141233] inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5 shrink-0" />
              <span>{lang === 'bn' ? 'অন্য অ্যাকাউন্ট দিয়ে লগইন করুন' : 'Sign Out / Use Another Account'}</span>
            </button>
          </div>
        </div>
      </main>
    </div>
  );
}
