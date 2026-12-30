import React, { useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  CreditCard,
  Download,
  FileText,
  Layers,
  Monitor,
  ShieldCheck,
  Smartphone,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { useLanguage } from '../i18n/LanguageContext';
import { useAuth } from '../store/AuthContext';
import type { PlanId } from '../types/auth';
import { PLAN_CARDS } from './auth/planCards';
import { PWAInstallButton } from './PWAInstallButton';

interface LandingPageProps {
  onStartTrial: () => void;
  onLoginClick: () => void;
  onSelectPlan: (planId: PlanId) => void;
}

export function LandingPage({ onStartTrial, onLoginClick, onSelectPlan }: LandingPageProps) {
  const { lang, setLang } = useLanguage();
  const { config } = useAuth();
  const { isInstallable, isInstalled, install } = usePWAInstall();
  const [showWindowsGuide, setShowWindowsGuide] = useState(false);
  const plans = config.plans;

  const handleWindowsClick = async () => {
    if (isInstallable) {
      await install();
      return;
    }
    setShowWindowsGuide(true);
  };

  const features = [
    {
      icon: Users,
      titleBn: 'সহজ শিক্ষার্থী ব্যবস্থাপনা',
      titleEn: 'Simple Student Database',
      descBn: 'অটো স্টুডেন্ট আইডি, অভিভাবকের নম্বর, ব্যাচ ও সর্বোচ্চ ১ MB ছবিসহ সব তথ্য এক জায়গায়।',
      descEn: 'Auto student IDs, guardian phones, batches, and up to 1 MB photo upload in one place.',
    },
    {
      icon: Layers,
      titleBn: 'ব্যাচ ও বিষয় পরিচালনা',
      titleEn: 'Batch Management',
      descBn: 'ক্লাস ও বিষয়ভিত্তিক ব্যাচ তৈরি, নির্ধারিত ফি ও শিক্ষার্থী যুক্ত বা পরিবর্তন করুন সহজেই।',
      descEn: 'Create class-wise batches with monthly tuition fees and effortless student assignment.',
    },
    {
      icon: CreditCard,
      titleBn: 'মাসিক ও আংশিক ফি ট্র্যাকিং',
      titleEn: 'Monthly & Partial Payments',
      descBn: 'একই মাসে একাধিক আংশিক পেমেন্ট রেকর্ড রাখুন — কোনো পুরোনো তথ্য মুছে না গিয়ে।',
      descEn: 'Record multiple partial payments per month without overwriting past transactions.',
    },
    {
      icon: FileText,
      titleBn: 'প্রিন্টযোগ্য পেমেন্ট রশিদ',
      titleEn: 'Printable Fee Receipts',
      descBn: 'নগদ, বিকাশ, নগদ বা ব্যাংক পেমেন্টের সাথে সাথেই প্রফেশনাল রশিদ তৈরি ও প্রিন্ট করুন।',
      descEn: 'Generate clean printable receipts for Cash, bKash, Nagad, and Bank payments instantly.',
    },
    {
      icon: Wallet,
      titleBn: 'বকেয়া ফি ও আয়-ব্যয়ের হিসাব',
      titleEn: 'Due Tracker & Finance',
      descBn: 'কার কত বকেয়া আছে তা রিয়েল-টাইমে দেখুন এবং কোচিং সেন্টারের মাসিক খরচ ও লাভ ট্র্যাক করুন।',
      descEn: 'Track pending dues in real time alongside monthly rent, utility, and honorarium expenses.',
    },
    {
      icon: ShieldCheck,
      titleBn: 'নিরাপদ লগইন ও ক্লাউড ব্যাকআপ',
      titleEn: 'Secure Login & Cloud Sync',
      descBn: 'Google ও Email/Password দিয়ে নিরাপদ লগইন—প্রতিটি কোচিং সেন্টারের ডেটা সম্পূর্ণ আলাদা।',
      descEn: 'Protected Google and Email/Password login with isolated cloud data per coaching center.',
    },
  ];

  const scrollToPricing = () => {
    document.getElementById('pricing')?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen bg-[#0B1020] text-white flex flex-col">
      {/* Header */}
      <header className="sticky top-0 z-40 h-16 px-4 sm:px-8 border-b border-white/10 bg-[#0B1020]/90 backdrop-blur">
        <div className="max-w-6xl mx-auto h-full flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <span className="h-8 w-8 rounded-lg bg-[#F25C05] text-white font-extrabold text-sm flex items-center justify-center shrink-0">
              WK
            </span>
            <span className="font-bold text-xs sm:text-base text-white leading-tight tracking-tight">
              Student Management System
            </span>
          </div>

          <nav className="hidden md:flex items-center gap-6 text-xs font-medium text-white/75">
            <a href="#pricing" className="hover:text-white transition-colors">
              {lang === 'bn' ? 'প্রাইসিং' : 'Pricing'}
            </a>
            <a href="#features" className="hover:text-white transition-colors">
              {lang === 'bn' ? 'ফিচারসমূহ' : 'Features'}
            </a>
          </nav>

          <div className="flex items-center gap-2.5">
            <div className="flex items-center p-0.5 rounded-lg bg-white/5 border border-white/15">
              <button
                type="button"
                onClick={() => setLang('bn')}
                className={`px-2.5 py-1 text-xs font-semibold rounded-md cursor-pointer ${
                  lang === 'bn' ? 'bg-[#F25C05] text-white' : 'text-white/70'
                }`}
              >
                বাংলা
              </button>
              <button
                type="button"
                onClick={() => setLang('en')}
                className={`px-2.5 py-1 text-xs font-semibold rounded-md cursor-pointer ${
                  lang === 'en' ? 'bg-[#F25C05] text-white' : 'text-white/70'
                }`}
              >
                EN
              </button>
            </div>

            <PWAInstallButton variant="dark" />

            <button
              type="button"
              onClick={onLoginClick}
              className="px-3.5 py-1.5 rounded-lg border border-white/20 text-xs font-semibold text-white hover:bg-white/10 transition-colors cursor-pointer"
            >
              {lang === 'bn' ? 'লগইন' : 'Log In'}
            </button>

            <button
              type="button"
              onClick={onStartTrial}
              className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#F25C05] hover:bg-[#D94E00] text-xs font-semibold text-white transition-colors cursor-pointer"
            >
              {lang === 'bn' ? '১৫ দিন ফ্রি ট্রায়াল' : '15-Day Free Trial'}
            </button>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden px-4 sm:px-8 pt-16 sm:pt-24 pb-14 sm:pb-20">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 w-[780px] h-[360px] rounded-full bg-gradient-to-r from-[#231F6B]/60 via-[#5432D3]/35 to-[#F25C05]/25 blur-3xl"
        />

        <div className="relative max-w-4xl mx-auto text-center">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/10 border border-white/15 text-xs font-semibold text-[#FDE047] mb-6">
            {lang === 'bn'
              ? 'কোচিং সেন্টার ও প্রাইভেট টিউটরের আধুনিক সমাধান'
              : 'Smart Management for Coaching Centers & Private Tutors'}
          </div>

          <h1 className="text-3xl sm:text-5xl lg:text-[54px] font-extrabold tracking-tight leading-[1.18] text-white">
            {lang === 'bn' ? (
              <>
                শিক্ষার্থী, ব্যাচ ও মাসিক ফি পরিচালনা করুন{' '}
                <span className="text-[#F25C05]">এক ক্লিকে</span>
              </>
            ) : (
              <>
                Manage Students, Batches &amp; Monthly Fees in{' '}
                <span className="text-[#F25C05]">One Place</span>
              </>
            )}
          </h1>

          <p className="mt-5 text-sm sm:text-base text-white/75 max-w-2xl mx-auto leading-relaxed">
            {lang === 'bn'
              ? 'খাতা-কলমের ঝামেলা বাদ দিয়ে এক প্ল্যাটফর্মেই রাখুন প্রতিটি শিক্ষার্থীর তথ্য, আংশিক পেমেন্টের সম্পূর্ণ হিসাব, বকেয়া তালিকা ও প্রিন্টযোগ্য রশিদ। শুরু করুন সম্পূর্ণ বিনামূল্যে ১৫ দিনের ট্রায়াল দিয়ে।'
              : 'Replace spreadsheets and notebooks with one Student Management System. Track student profiles, multi-partial tuition payments, due balances, and printable receipts — starting with a 15-day free trial.'}
          </p>

          <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3.5">
            <button
              type="button"
              onClick={onStartTrial}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-xl bg-[#F25C05] hover:bg-[#D94E00] text-sm font-bold text-white shadow-lg shadow-[#F25C05]/25 transition-colors cursor-pointer"
            >
              {lang === 'bn' ? '১৫ দিনের ফ্রি ট্রায়াল শুরু করুন' : 'Start 15-Day Free Trial'}
              <ArrowRight className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={scrollToPricing}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/20 text-sm font-semibold text-white transition-colors cursor-pointer"
            >
              {lang === 'bn' ? 'প্রাইসিং প্যাকেজ দেখুন' : 'View Pricing Plans'}
            </button>
          </div>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs text-white/65">
            <span>✓ {lang === 'bn' ? '১৫ দিন সম্পূর্ণ ফ্রি ট্রায়াল' : '15 days completely free'}</span>
            <span>✓ {lang === 'bn' ? 'Google ও Email লগইন' : 'Google & Email login'}</span>
            <span>✓ {lang === 'bn' ? 'বাংলা ও ইংরেজি সাপোর্ট' : 'Bangla & English UI'}</span>
          </div>

          {/* Compact App Download Buttons inside Hero */}
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <a
              href="/api/download/android-apk"
              download="StudentMS.apk"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#10B981]/15 hover:bg-[#10B981]/25 border border-[#34D399]/40 text-xs font-semibold text-[#A7F3D0] hover:text-white transition-colors"
            >
              <Smartphone className="h-3.5 w-3.5 shrink-0" />
              <span>{lang === 'bn' ? 'Android APK ডাউনলোড' : 'Download APK'}</span>
              <Download className="h-3.5 w-3.5 shrink-0 opacity-80" />
            </a>

            {isInstalled ? (
              <span className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-white/10 border border-white/20 text-xs font-semibold text-[#93C5FD]">
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                <span>{lang === 'bn' ? 'Windows অ্যাপ ইনস্টল আছে' : 'Windows App Installed'}</span>
              </span>
            ) : (
              <button
                type="button"
                onClick={handleWindowsClick}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#3B82F6]/15 hover:bg-[#3B82F6]/25 border border-[#60A5FA]/40 text-xs font-semibold text-[#BFDBFE] hover:text-white transition-colors cursor-pointer"
              >
                <Monitor className="h-3.5 w-3.5 shrink-0" />
                <span>{lang === 'bn' ? 'Windows অ্যাপ ইনস্টল' : 'Windows App'}</span>
                <Download className="h-3.5 w-3.5 shrink-0 opacity-80" />
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Pricing Section directly below Hero */}
      <section id="pricing" className="px-4 sm:px-8 py-12 sm:py-16 border-t border-white/10">
        <div className="max-w-6xl mx-auto">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <h2 className="text-2xl sm:text-4xl font-extrabold text-white tracking-tight">
              {lang === 'bn' ? 'সহজ ও সাশ্রয়ী প্রাইসিং প্ল্যান' : 'Simple, Transparent Pricing'}
            </h2>
            <p className="text-sm text-white/70 mt-3 leading-relaxed">
              {lang === 'bn'
                ? '১৫ দিনের ফ্রি ট্রায়াল শেষ হলে আপনার কোচিং সেন্টারের শিক্ষার্থীর সংখ্যা অনুযায়ী যেকোনো প্যাকেজ বেছে নিন।'
                : 'After your 15-day free trial, choose the package that fits your coaching center size.'}
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-stretch pt-2">
            {PLAN_CARDS.map((card) => {
              const info = plans[card.id];
              const cardFeatures = lang === 'bn' ? card.featuresBn : card.featuresEn;

              return (
                <div
                  key={card.id}
                  className={`relative rounded-2xl border ${card.cardGradient} ${card.borderClass} ${
                    card.glowClass || ''
                  } p-6 sm:p-7 flex flex-col transition-transform duration-200 hover:-translate-y-1`}
                >
                  <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 whitespace-nowrap">
                    <span
                      className={`inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full text-[11px] font-bold tracking-wide shadow ${card.badgeClass}`}
                    >
                      ★ {lang === 'bn' ? card.badgeBn : card.badgeEn}
                    </span>
                  </div>

                  <div className="pt-3">
                    <h3 className="text-sm font-bold tracking-wide text-white uppercase">
                      {lang === 'bn' ? card.titleBn : card.titleEn}
                    </h3>
                    <p className="text-xs text-white/75 mt-1.5 leading-relaxed min-h-[36px]">
                      {lang === 'bn' ? card.descBn : card.descEn}
                    </p>

                    <div className="mt-5 flex items-baseline gap-2">
                      <span className="text-4xl font-extrabold text-white tracking-tight tabular-nums">
                        ৳{info.amount.toLocaleString()}
                      </span>
                      <span className="text-xs font-medium text-white/70">
                        {lang === 'bn' ? card.durationBn : card.durationEn}
                      </span>
                    </div>

                    <div className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-white/95 bg-white/10 rounded-lg px-2.5 py-1">
                      {info.maxStudents === null
                        ? lang === 'bn'
                          ? 'আনলিমিটেড শিক্ষার্থী'
                          : 'Unlimited Students'
                        : lang === 'bn'
                          ? `সর্বোচ্চ ${info.maxStudents} জন শিক্ষার্থী`
                          : `Up to ${info.maxStudents} Students`}
                    </div>
                  </div>

                  <div className="my-5 h-px bg-white/15" />

                  <ul className="space-y-3 flex-1">
                    {cardFeatures.map((feat) => (
                      <li
                        key={feat}
                        className="flex items-start gap-2.5 text-xs sm:text-[13px] text-white/90 leading-snug"
                      >
                        <CheckCircle2 className={`h-4 w-4 shrink-0 mt-0.5 ${card.checkClass}`} />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>

                  <button
                    type="button"
                    onClick={() => onSelectPlan(card.id)}
                    className={`mt-7 w-full py-3 rounded-xl text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer ${card.buttonClass}`}
                  >
                    {lang === 'bn' ? 'শুরু করুন' : 'Get Started'}
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Key Features */}
      <section id="features" className="px-4 sm:px-8 py-14 sm:py-20 border-t border-white/10 bg-[#0E1428]">
        <div className="max-w-6xl mx-auto">
          <div className="text-center max-w-2xl mx-auto mb-10">
            <h2 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
              {lang === 'bn' ? 'একটি ড্যাশবোর্ডেই সবকিছু' : 'Everything You Need in One Dashboard'}
            </h2>
            <p className="text-sm text-white/65 mt-2">
              {lang === 'bn'
                ? 'কোনো জটিল স্কুল ERP নয় — প্রাইভেট কোচিং সেন্টারের জন্য সহজ ও দ্রুত ব্যবস্থাপনা।'
                : 'Not a bloated school ERP — built specifically to keep coaching center management fast and clear.'}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {features.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.titleEn}
                  className="rounded-2xl border border-white/10 bg-white/[0.04] p-5 hover:border-white/20 transition-colors"
                >
                  <div className="h-10 w-10 rounded-xl bg-[#F25C05]/15 text-[#F25C05] flex items-center justify-center mb-4">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="text-sm font-bold text-white">
                    {lang === 'bn' ? item.titleBn : item.titleEn}
                  </h3>
                  <p className="text-xs text-white/70 mt-1.5 leading-relaxed">
                    {lang === 'bn' ? item.descBn : item.descEn}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="px-4 sm:px-8 py-8 border-t border-white/10 bg-[#0B1020]">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-white/60">
          <div className="flex items-center gap-2">
            <span className="h-6 w-6 rounded-md bg-[#F25C05] text-white font-extrabold text-[11px] flex items-center justify-center">
              WK
            </span>
            <span className="font-semibold text-white">Student Management System</span>
          </div>
          <button
            type="button"
            onClick={onStartTrial}
            className="text-[#F25C05] hover:text-[#FF7A2F] font-semibold cursor-pointer"
          >
            {lang === 'bn' ? '১৫ দিনের ফ্রি ট্রায়াল শুরু করুন →' : 'Start 15-Day Free Trial →'}
          </button>
        </div>
      </footer>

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
                    <strong>৩.</strong> অথবা <strong>⋮ মেনু → Apps → Install Student Management System</strong> ক্লিক করুন।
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
                    <strong>3.</strong> Or open <strong>⋮ menu → Apps → Install Student Management System</strong>.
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
    </div>
  );
}
