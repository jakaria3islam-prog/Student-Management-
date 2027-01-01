import React, { useState } from 'react';
import { ArrowRight, Check, CheckCircle2, Copy, Lock, LogOut, RefreshCw, ShieldCheck, Star, X } from 'lucide-react';
import { useCountdown } from '../../hooks/useCountdown';
import { translateMethod, useLanguage } from '../../i18n/LanguageContext';
import { useAuth } from '../../store/AuthContext';
import type { PlanId, SubscriptionPayMethod } from '../../types/auth';
import { inputCls, labelCls, primaryBtnCls } from '../ui/Primitives';
import { PLAN_CARDS } from './planCards';

const PAY_METHODS: SubscriptionPayMethod[] = ['bKash', 'Nagad'];
const PAYMENT_NUMBERS: Record<SubscriptionPayMethod, string> = {
  bKash: '01780766171',
  Nagad: '01611759052',
};

interface SubscriptionViewProps {
  locked?: boolean;
  onboarding?: boolean;
  standalone?: boolean;
  initialPlan?: PlanId | null;
  onContinue?: () => void;
}

export function SubscriptionView({
  locked = false,
  onboarding = false,
  standalone,
  initialPlan = null,
  onContinue,
}: SubscriptionViewProps) {
  const { lang, setLang, t } = useLanguage();
  const { user, config, subscription, activateSubscription, checkOrderStatus, dismissPricingGate, logout } = useAuth();

  const [checkoutPlan, setCheckoutPlan] = useState<PlanId | null>(initialPlan);
  const [method, setMethod] = useState<SubscriptionPayMethod>('bKash');
  const [payerName, setPayerName] = useState('');
  const [transactionId, setTransactionId] = useState('');
  const [payerPhone, setPayerPhone] = useState('');
  const [copiedMethod, setCopiedMethod] = useState<SubscriptionPayMethod | null>(null);
  const [checkingOrderId, setCheckingOrderId] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const countdownTarget = subscription?.isSubscribed
    ? subscription.subscriptionEndsAt
    : subscription?.trialEndsAt;
  const countdown = useCountdown(countdownTarget);

  if (!subscription || !user) return null;

  const isStandalone = standalone !== undefined ? standalone : locked || onboarding;
  const plans = config.plans;

  const planLabel = (id: PlanId) => {
    const found = PLAN_CARDS.find((c) => c.id === id);
    if (!found) return id;
    return lang === 'bn' ? found.titleBn : found.titleEn;
  };

  const methodLabel = (m: SubscriptionPayMethod) => translateMethod(m, lang);

  const handleCopyNumber = async (m: SubscriptionPayMethod) => {
    try {
      await navigator.clipboard.writeText(PAYMENT_NUMBERS[m]);
      setCopiedMethod(m);
      setTimeout(() => setCopiedMethod((prev) => (prev === m ? null : prev)), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  const formatDate = (iso: string | null) => {
    if (!iso) return '—';
    return new Date(iso).toLocaleDateString(lang === 'bn' ? 'bn-BD' : 'en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  const handleContinueToApp = () => {
    if (onContinue) onContinue();
    else dismissPricingGate();
  };

  const handleActivate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!checkoutPlan) return;
    setError('');
    setSuccess('');
    setSubmitting(true);
    const res = await activateSubscription({
      plan: checkoutPlan,
      method,
      payerName: payerName.trim(),
      transactionId: transactionId.trim(),
      payerPhone: payerPhone.trim() || undefined,
    });
    if (!res.ok) {
      setError(res.error || 'Could not activate subscription.');
    } else {
      const isPending = res.orderStatus === 'pending';
      setSuccess(
        isPending
          ? lang === 'bn'
            ? 'আপনার অর্ডারটি জমা হয়েছে! এডমিন অনুমোদন করার সাথে সাথেই সাবস্ক্রিপশন ও টাইমার চালু হয়ে যাবে।'
            : 'Order submitted! Your subscription and countdown timer will start once approved by admin.'
          : t('subscriptionActivatedMsg')
      );
      setPayerName('');
      setTransactionId('');
      setPayerPhone('');
      setTimeout(() => {
        setCheckoutPlan(null);
        setSuccess('');
        if (!isPending && (onboarding || locked)) {
          handleContinueToApp();
        }
      }, isPending ? 1800 : 900);
    }
    setSubmitting(false);
  };

  const pricingGrid = (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-stretch pt-4">
      {PLAN_CARDS.map((card) => {
        const info = plans[card.id];
        const isCurrent = subscription.isSubscribed && subscription.activePlan === card.id;
        const features = lang === 'bn' ? card.featuresBn : card.featuresEn;

        return (
          <div
            key={card.id}
            className={`relative rounded-2xl border ${card.cardGradient} ${card.borderClass} ${
              card.glowClass || ''
            } p-6 sm:p-7 flex flex-col transition-transform duration-200 hover:-translate-y-1`}
          >
            {/* Floating top pill badge matching reference screenshot */}
            <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 whitespace-nowrap">
              <span
                className={`inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full text-[11px] font-bold tracking-wide shadow ${card.badgeClass}`}
              >
                <Star className="h-3 w-3 fill-current" />
                {lang === 'bn' ? card.badgeBn : card.badgeEn}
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
              {features.map((feat) => (
                <li key={feat} className="flex items-start gap-2.5 text-xs sm:text-[13px] text-white/90 leading-snug">
                  <CheckCircle2 className={`h-4 w-4 shrink-0 mt-0.5 ${card.checkClass}`} />
                  <span>{feat}</span>
                </li>
              ))}
            </ul>

            <button
              type="button"
              onClick={() => {
                setError('');
                setSuccess('');
                setCheckoutPlan(card.id);
              }}
              className={`mt-7 w-full py-3 rounded-xl text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer ${card.buttonClass}`}
            >
              {isCurrent
                ? lang === 'bn'
                  ? 'প্ল্যান রিনিউ করুন'
                  : 'Renew Plan'
                : lang === 'bn'
                  ? 'শুরু করুন'
                  : 'Get Started'}
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        );
      })}
    </div>
  );

  const checkoutModal = checkoutPlan && (
    <div className="fixed inset-0 z-50 bg-[#0B1020]/75 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white rounded-2xl border border-[#E5E7F0] shadow-2xl overflow-hidden">
        <div className="px-6 py-4 bg-[#231F6B] text-white flex items-center justify-between">
          <div>
            <h3 className="text-base font-bold">{planLabel(checkoutPlan)}</h3>
            <p className="text-xs text-white/75 tabular-nums">
              ৳{plans[checkoutPlan].amount.toLocaleString()} • {plans[checkoutPlan].days}{' '}
              {t('daysAccess')} •{' '}
              {plans[checkoutPlan].maxStudents === null
                ? lang === 'bn'
                  ? 'আনলিমিটেড শিক্ষার্থী'
                  : 'Unlimited Students'
                : lang === 'bn'
                  ? `সর্বোচ্চ ${plans[checkoutPlan].maxStudents} জন শিক্ষার্থী`
                  : `Up to ${plans[checkoutPlan].maxStudents} Students`}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setCheckoutPlan(null)}
            className="p-1.5 rounded-lg hover:bg-white/10 text-white cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleActivate} className="p-6 space-y-4">
          {config.approvalRequired && (
            <p className="text-[11px] text-[#92400E] bg-[#FFFBEB] border border-[#FDE68A] rounded-lg px-3 py-2 leading-relaxed">
              {lang === 'bn'
                ? 'পেমেন্ট জমা দেওয়ার পর এডমিন প্যানেল থেকে অনুমোদন করা হলে আপনার সাবস্ক্রিপশন চালু হবে।'
                : 'After submission, your subscription will activate once approved from the admin panel.'}
            </p>
          )}

          {/* bKash / Nagad Selector */}
          <div>
            <label className={labelCls}>{lang === 'bn' ? 'পেমেন্ট মাধ্যম নির্বাচন করুন' : 'Select Payment Method'}</label>
            <div className="grid grid-cols-2 gap-2.5">
              {PAY_METHODS.map((m) => {
                const selected = method === m;
                const isBkash = m === 'bKash';
                return (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setMethod(m)}
                    className={`rounded-xl border-2 px-3 py-2.5 text-center transition-all cursor-pointer ${
                      selected
                        ? isBkash
                          ? 'border-[#E2136E] bg-[#FDF2F8] text-[#9D174D]'
                          : 'border-[#F25C05] bg-[#FFF7ED] text-[#9A3412]'
                        : 'border-[#E5E7F0] bg-white text-[#5B5F7A] hover:border-[#CBD0E2]'
                    }`}
                  >
                    <p className="text-sm font-bold">{methodLabel(m)}</p>
                    <p className="text-[11px] font-mono tabular-nums mt-0.5">{PAYMENT_NUMBERS[m]}</p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Highlighted Selected Number Box + Copy Button */}
          <div
            className={`rounded-xl border p-3.5 flex items-center justify-between gap-3 ${
              method === 'bKash'
                ? 'bg-[#FDF2F8] border-[#FBCFE8]'
                : 'bg-[#FFF7ED] border-[#FED7AA]'
            }`}
          >
            <div className="min-w-0">
              <p className="text-[11px] font-medium text-[#5B5F7A]">
                {lang === 'bn'
                  ? `নিচের ${methodLabel(method)} নম্বরে ৳${plans[checkoutPlan].amount.toLocaleString()} সেন্ড মানি করুন:`
                  : `Send Money ৳${plans[checkoutPlan].amount.toLocaleString()} to this ${methodLabel(method)} number:`}
              </p>
              <p
                className={`text-lg font-extrabold font-mono tracking-wide tabular-nums mt-0.5 ${
                  method === 'bKash' ? 'text-[#BE185D]' : 'text-[#C2410C]'
                }`}
              >
                {PAYMENT_NUMBERS[method]}
              </p>
            </div>
            <button
              type="button"
              onClick={() => handleCopyNumber(method)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-[#E5E7F0] text-xs font-semibold text-[#141233] hover:bg-[#F8F8FC] shrink-0 cursor-pointer"
            >
              {copiedMethod === method ? (
                <>
                  <Check className="h-3.5 w-3.5 text-[#15803D]" />
                  <span className="text-[#15803D]">{lang === 'bn' ? 'কপি হয়েছে' : 'Copied'}</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  <span>{lang === 'bn' ? 'কপি' : 'Copy'}</span>
                </>
              )}
            </button>
          </div>

          {/* Payer Name Box */}
          <div>
            <label className={labelCls}>{lang === 'bn' ? 'আপনার নাম *' : 'Your Name *'}</label>
            <input
              type="text"
              required
              minLength={2}
              maxLength={80}
              value={payerName}
              onChange={(e) => setPayerName(e.target.value)}
              placeholder={lang === 'bn' ? 'যেমন: রহিম উদ্দিন' : 'e.g. Rahim Uddin'}
              className={inputCls}
            />
          </div>

          <div>
            <label className={labelCls}>TrxID *</label>
            <input
              type="text"
              required
              minLength={4}
              maxLength={80}
              value={transactionId}
              onChange={(e) => setTransactionId(e.target.value)}
              placeholder="e.g. BK9X42Q7M1"
              className={inputCls}
            />
          </div>

          <div>
            <label className={labelCls}>{t('payerPhone')} *</label>
            <input
              type="tel"
              required
              minLength={6}
              maxLength={24}
              value={payerPhone}
              onChange={(e) => setPayerPhone(e.target.value)}
              placeholder="017..."
              className={inputCls}
            />
          </div>

          {error && (
            <p className="text-xs text-[#991B1B] bg-[#FEF2F2] border border-[#FECACA] rounded-lg px-3 py-2">
              {error}
            </p>
          )}
          {success && (
            <p className="text-xs text-[#166534] bg-[#F0FDF4] border border-[#BBF7D0] rounded-lg px-3 py-2">
              {success}
            </p>
          )}

          <div className="flex items-center justify-between gap-3 pt-2 border-t border-[#E5E7F0]">
            <p className="text-xs text-[#5B5F7A]">
              {t('total')}:{' '}
              <span className="font-bold text-[#141233] tabular-nums">
                ৳{plans[checkoutPlan].amount.toLocaleString()}
              </span>
            </p>
            <button type="submit" disabled={submitting} className={primaryBtnCls}>
              {submitting ? t('pleaseWait') : t('activateSubscriptionBtn')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );

  // Full-screen dark pricing showcase for first-time login/signup OR expired trial lock
  if (isStandalone) {
    return (
      <div className="min-h-screen bg-[#0B1020] text-white flex flex-col">
        <header className="h-16 px-4 sm:px-8 flex items-center justify-between border-b border-white/10 bg-[#0B1020]/90 backdrop-blur">
          <div className="flex items-center gap-2.5">
            <span className="h-8 w-8 rounded-lg bg-[#F25C05] text-white font-extrabold text-sm flex items-center justify-center shrink-0">
              WK
            </span>
            <span className="font-bold text-xs sm:text-base text-white leading-tight tracking-tight">
              Student Management System
            </span>
          </div>

          <div className="flex items-center gap-3">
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
            <button
              type="button"
              onClick={logout}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-white/20 text-xs font-semibold text-white/90 hover:bg-white/10 cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" /> {t('signOut')}
            </button>
          </div>
        </header>

        <main className="flex-1 px-4 sm:px-8 py-10 sm:py-12">
          <div className="max-w-6xl mx-auto space-y-8">
            <div className="text-center max-w-2xl mx-auto">
              {locked ? (
                <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#DC2626]/20 border border-[#EF4444]/40 text-[#FCA5A5] text-xs font-semibold mb-4">
                  <Lock className="h-3.5 w-3.5" />
                  {t('trialExpiredTitle')}
                </div>
              ) : (
                <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#10B981]/20 border border-[#34D399]/40 text-[#6EE7B7] text-xs font-semibold mb-4">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  <span className="tabular-nums">
                    {subscription.isSubscribed
                      ? `${t('subscriptionActive')} • ${lang === 'bn' ? countdown.formattedBn : countdown.formattedEn}`
                      : `${t('freeTrialActive')} • ${lang === 'bn' ? countdown.formattedBn : countdown.formattedEn}`}
                  </span>
                </div>
              )}

              <h1 className="text-2xl sm:text-4xl font-extrabold text-white tracking-tight">
                {lang === 'bn'
                  ? 'আপনার কোচিং সেন্টারের জন্য সেরা প্যাকেজ বেছে নিন'
                  : 'Choose the Right Plan for Your Coaching Center'}
              </h1>
              <p className="text-sm text-white/70 mt-3 leading-relaxed">
                {locked
                  ? t('trialExpiredDesc')
                  : lang === 'bn'
                    ? 'স্বাগতম! আপনার প্রয়োজনে যেকোনো প্যাকেজ নির্বাচন করুন অথবা ফ্রি ট্রায়াল চালু থাকলে ড্যাশবোর্ডে প্রবেশ করুন।'
                    : 'Welcome! Pick a plan below or continue to your dashboard while your free trial or subscription is active.'}
              </p>

              {!locked && (
                <div className="mt-6">
                  <button
                    type="button"
                    onClick={handleContinueToApp}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/25 text-sm font-semibold text-white transition-colors cursor-pointer"
                  >
                    {subscription.isSubscribed
                      ? lang === 'bn'
                        ? 'ড্যাশবোর্ডে প্রবেশ করুন'
                        : 'Continue to Dashboard'
                      : lang === 'bn'
                        ? `${subscription.daysRemaining} দিনের ফ্রি ট্রায়াল দিয়ে ড্যাশবোর্ডে যান`
                        : `Continue with ${subscription.daysRemaining}-Day Free Trial`}
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              )}
            </div>

            {pricingGrid}
          </div>
        </main>

        {checkoutModal}
      </div>
    );
  }

  // In-app Subscription section (inside dashboard sidebar)
  return (
    <div className="space-y-6">
      {(locked || subscription.isLocked) && (
        <div className="rounded-2xl border border-[#FECACA] bg-[#FEF2F2] p-5 flex flex-col sm:flex-row sm:items-center gap-4">
          <div className="h-11 w-11 rounded-xl bg-[#FEE2E2] text-[#DC2626] flex items-center justify-center shrink-0">
            <Lock className="h-5 w-5" />
          </div>
          <div className="flex-1 min-w-0">
            <h3 className="text-base font-bold text-[#991B1B]">{t('trialExpiredTitle')}</h3>
            <p className="text-xs sm:text-sm text-[#7F1D1D] mt-1 leading-relaxed">
              {t('trialExpiredDesc')}
            </p>
          </div>
        </div>
      )}

      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-[#141233]">{t('navSubscription')}</h2>
          <p className="text-sm text-[#5B5F7A] mt-0.5">{t('subscriptionSubtitle')}</p>
        </div>

        <div
          className={`flex items-center gap-3 border rounded-xl px-4 py-2.5 ${
            locked || subscription.isLocked
              ? 'bg-[#FEF2F2] border-[#FECACA]'
              : countdown.days < 3
                ? 'bg-[#FEF2F2] border-[#FECACA]'
                : 'bg-white border-[#E5E7F0]'
          }`}
        >
          {locked || subscription.isLocked ? (
            <Lock className="h-5 w-5 text-[#DC2626] shrink-0" />
          ) : (
            <ShieldCheck
              className={`h-5 w-5 shrink-0 ${
                countdown.days < 3 ? 'text-[#DC2626]' : 'text-[#231F6B]'
              }`}
            />
          )}
          <div>
            <p
              className={`text-xs font-bold ${
                locked || subscription.isLocked ? 'text-[#991B1B]' : 'text-[#141233]'
              }`}
            >
              {locked || subscription.isLocked
                ? t('subscriptionLockedBadge')
                : subscription.isSubscribed
                  ? planLabel(subscription.activePlan || 'starter')
                  : t('freeTrialActive')}
            </p>
            <p
              className={`text-xs font-semibold tabular-nums mt-0.5 ${
                locked || subscription.isLocked || countdown.days < 3
                  ? 'text-[#DC2626]'
                  : 'text-[#059669]'
              }`}
            >
              {locked || subscription.isLocked
                ? lang === 'bn'
                  ? '0দিন 00:00:00'
                  : '0d 00:00:00'
                : lang === 'bn'
                  ? countdown.formattedBn
                  : countdown.formattedEn}
              <span className="font-normal text-[#5B5F7A]">
                {' '}
                •{' '}
                {locked || subscription.isLocked
                  ? lang === 'bn'
                    ? 'সব ফিচার লক করা আছে'
                    : 'All features locked'
                  : subscription.maxStudents === null
                    ? lang === 'bn'
                      ? 'আনলিমিটেড শিক্ষার্থী'
                      : 'Unlimited Students'
                    : lang === 'bn'
                      ? `সর্বোচ্চ ${subscription.maxStudents} জন শিক্ষার্থী`
                      : `Max ${subscription.maxStudents} Students`}
              </span>
            </p>
          </div>
        </div>
      </div>

      {/* Dark rounded showcase framing the 3 gradient pricing cards matching the reference screenshot */}
      <div className="rounded-3xl bg-[#0B1020] p-5 sm:p-8 shadow-sm">
        {pricingGrid}
      </div>

      {/* Payment History */}
      <div className="bg-white border border-[#E5E7F0] rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-[#E5E7F0] flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-semibold text-[#141233]">{t('subscriptionHistory')}</h3>
          {subscription.payments.some((p) => (p.status || 'approved') === 'pending') && (
            <span className="text-xs font-medium text-[#92400E] bg-[#FFFBEB] border border-[#FDE68A] rounded-lg px-2.5 py-1">
              {lang === 'bn'
                ? 'এডমিন অনুমোদন করলে পেজ রিফ্রেশ ছাড়াই স্বয়ংক্রিয়ভাবে চালু হবে'
                : 'Activates automatically without page refresh once approved by admin'}
            </span>
          )}
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-[#F8F8FC] text-left text-xs text-[#5B5F7A] border-b border-[#E5E7F0]">
                <th className="px-5 py-3">{t('date')}</th>
                <th className="px-4 py-3">{t('navSubscription')}</th>
                <th className="px-4 py-3">{t('method')}</th>
                <th className="px-4 py-3">TrxID</th>
                <th className="px-4 py-3">{t('status')}</th>
                <th className="px-4 py-3 text-right">{t('amount')}</th>
                <th className="px-5 py-3 text-right">{t('expiresOn')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E7F0]">
              {subscription.payments.map((p) => {
                const st = p.status || 'approved';
                return (
                  <tr key={p.id}>
                    <td className="px-5 py-3 text-xs tabular-nums text-[#5B5F7A]">
                      {formatDate(p.createdAt)}
                    </td>
                    <td className="px-4 py-3 text-xs font-medium text-[#141233]">
                      {planLabel(p.plan)}
                    </td>
                    <td className="px-4 py-3 text-xs text-[#5B5F7A]">{methodLabel(p.method)}</td>
                    <td className="px-4 py-3 text-xs font-mono text-[#231F6B]">{p.transactionId}</td>
                    <td className="px-4 py-3 text-xs">
                      {st === 'pending' ? (
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="inline-flex px-2 py-0.5 rounded-full bg-[#FFFBEB] border border-[#FDE68A] text-[#92400E] font-semibold">
                            {lang === 'bn' ? 'অপেক্ষমান' : 'Pending'}
                          </span>
                          <button
                            type="button"
                            disabled={checkingOrderId === p.id}
                            onClick={async () => {
                              setCheckingOrderId(p.id);
                              await checkOrderStatus(p.id);
                              setCheckingOrderId(null);
                            }}
                            className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded border border-[#E5E7F0] text-[10px] font-medium text-[#231F6B] hover:bg-[#F8F8FC] cursor-pointer disabled:opacity-50"
                            title={lang === 'bn' ? 'স্ট্যাটাস যাচাই করুন' : 'Check status'}
                          >
                            <RefreshCw className={`h-2.5 w-2.5 ${checkingOrderId === p.id ? 'animate-spin' : ''}`} />
                            {lang === 'bn' ? 'চেক' : 'Check'}
                          </button>
                        </div>
                      ) : st === 'rejected' ? (
                        <div>
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="inline-flex px-2 py-0.5 rounded-full bg-[#FEF2F2] border border-[#FECACA] text-[#991B1B] font-semibold">
                              {lang === 'bn' ? 'বাতিল' : 'Rejected'}
                            </span>
                            {!p.rejectionReason && (
                              <button
                                type="button"
                                disabled={checkingOrderId === p.id}
                                onClick={async () => {
                                  setCheckingOrderId(p.id);
                                  await checkOrderStatus(p.id);
                                  setCheckingOrderId(null);
                                }}
                                className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded border border-[#E5E7F0] text-[10px] font-medium text-[#231F6B] hover:bg-[#F8F8FC] cursor-pointer disabled:opacity-50"
                                title={lang === 'bn' ? 'স্ট্যাটাস যাচাই করুন' : 'Check status'}
                              >
                                <RefreshCw className={`h-2.5 w-2.5 ${checkingOrderId === p.id ? 'animate-spin' : ''}`} />
                                {lang === 'bn' ? 'চেক' : 'Check'}
                              </button>
                            )}
                          </div>
                          {p.rejectionReason && (
                            <p className="text-[11px] text-[#991B1B] mt-0.5">{p.rejectionReason}</p>
                          )}
                        </div>
                      ) : (
                        <span className="inline-flex px-2 py-0.5 rounded-full bg-[#ECFDF5] border border-[#A7F3D0] text-[#065F46] font-semibold">
                          {lang === 'bn' ? 'অনুমোদিত' : 'Approved'}
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right text-xs font-semibold tabular-nums text-[#15803D]">
                      ৳{p.amount.toLocaleString()}
                    </td>
                    <td className="px-5 py-3 text-right text-xs tabular-nums text-[#5B5F7A]">
                      {st === 'approved' ? formatDate(p.periodEnd) : '—'}
                    </td>
                  </tr>
                );
              })}
              {subscription.payments.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-5 py-8 text-center text-xs text-[#5B5F7A]">
                    {t('noSubscriptionPayments')}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {checkoutModal}
    </div>
  );
}
