import React, { useMemo, useState } from 'react';
import {
  Check,
  Copy,
  ExternalLink,
  MessageCircle,
  Phone,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import { useAuth } from '../store/AuthContext';

type SupportCategory = 'service_request' | 'support' | 'billing';

const WHATSAPP_DISPLAY = '01993-438786';
const WHATSAPP_E164 = '+8801993438786';
const WHATSAPP_WA_ID = '8801993438786';

const CATEGORY_OPTIONS: Array<{
  id: SupportCategory;
  labelBn: string;
  labelEn: string;
}> = [
  { id: 'service_request', labelBn: 'নতুন সার্ভিস / ফিচার যোগ', labelEn: 'Add Service / Feature' },
  { id: 'support', labelBn: 'সিস্টেম সাপোর্ট', labelEn: 'System Support' },
  { id: 'billing', labelBn: 'বিলিং ও পেমেন্ট', labelEn: 'Billing & Payment' },
];

const QUICK_PROMPTS: Array<{
  category: SupportCategory;
  bn: string;
  en: string;
}> = [
  {
    category: 'service_request',
    bn: 'আমার সিস্টেমে SMS / WhatsApp নোটিফিকেশন সার্ভিস যোগ করতে চাই।',
    en: 'I would like to add SMS / WhatsApp notification service to my system.',
  },
  {
    category: 'service_request',
    bn: 'কোচিংয়ের জন্য আলাদা একটি কাস্টম ফিচার বা রিপোর্ট যোগ করতে চাই।',
    en: 'I want to request a custom feature or report for my coaching center.',
  },
  {
    category: 'support',
    bn: 'ড্যাশবোর্ড ব্যবহার বা সেটআপ নিয়ে সাপোর্ট প্রয়োজন।',
    en: 'I need help with dashboard setup or usage.',
  },
];

function getCategoryLabel(cat: SupportCategory, lang: 'bn' | 'en'): string {
  const found = CATEGORY_OPTIONS.find((c) => c.id === cat);
  if (!found) return '';
  return lang === 'bn' ? found.labelBn : found.labelEn;
}

export function SupportChatView() {
  const { lang } = useLanguage();
  const { user, subscription } = useAuth();
  const [category, setCategory] = useState<SupportCategory>('service_request');
  const [message, setMessage] = useState('');
  const [copied, setCopied] = useState(false);

  const activePlanText = subscription?.isSubscribed
    ? subscription.activePlan || 'Active'
    : subscription?.isTrialActive
      ? 'Free Trial'
      : 'Expired';

  const whatsappHref = useMemo(() => {
    const topicLabel = getCategoryLabel(category, lang);
    const bodyText =
      message.trim() ||
      (lang === 'bn'
        ? 'হ্যালো, আমি Student Management System নিয়ে কথা বলতে চাই।'
        : 'Hello, I would like assistance with Student Management System.');

    const lines = [
      `[${topicLabel}]`,
      bodyText,
      '',
      `Name: ${user?.name || 'Customer'}`,
      user?.email ? `Email: ${user.email}` : '',
      `Plan: ${activePlanText}`,
    ].filter((line, idx, arr) => !(line === '' && arr[idx - 1] === ''));

    return `https://wa.me/${WHATSAPP_WA_ID}?text=${encodeURIComponent(lines.join('\n'))}`;
  }, [category, message, lang, user?.name, user?.email, activePlanText]);

  const directWhatsappHref = `https://wa.me/${WHATSAPP_WA_ID}`;

  const handleCopyNumber = async () => {
    try {
      await navigator.clipboard.writeText(WHATSAPP_DISPLAY);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard failures in restricted webviews
    }
  };

  return (
    <div className="space-y-5 max-w-5xl mx-auto">
      {/* Header Row */}
      <div>
        <h2 className="text-xl sm:text-2xl font-bold text-[#141233] tracking-tight">
          {lang === 'bn' ? 'WhatsApp সাপোর্ট ও সার্ভিস রিকোয়েস্ট' : 'WhatsApp Support & Service Request'}
        </h2>
        <p className="text-sm text-[#5B5F7A] mt-0.5">
          {lang === 'bn'
            ? 'সিস্টেমে নতুন কোনো সার্ভিস যোগ করতে বা যেকোনো সাপোর্টের জন্য সরাসরি আমাদের WhatsApp নম্বরে মেসেজ পাঠান।'
            : 'Send a WhatsApp message directly to request new system services or get support.'}
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left: Message Composer -> Opens WhatsApp directly */}
        <div className="lg:col-span-7 bg-white border border-[#E5E7F0] rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-[#E5E7F0] bg-[#FAFAFD] flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="h-9 w-9 rounded-lg bg-[#231F6B] text-white flex items-center justify-center shrink-0">
                <Sparkles className="h-4 w-4" />
              </div>
              <div>
                <p className="text-sm font-bold text-[#141233]">
                  {lang === 'bn' ? 'মেসেজ লিখে WhatsApp-এ পাঠান' : 'Compose Message for WhatsApp'}
                </p>
                <p className="text-xs text-[#5B5F7A]">
                  {lang === 'bn'
                    ? 'আপনার নাম ও অ্যাকাউন্ট তথ্য স্বয়ংক্রিয়ভাবে যুক্ত হবে'
                    : 'Your account details are attached automatically'}
                </p>
              </div>
            </div>
          </div>

          <div className="p-5 space-y-5">
            {/* Topic Selector */}
            <div>
              <p className="text-xs font-semibold text-[#141233] mb-2">
                {lang === 'bn' ? 'বিষয় নির্বাচন করুন' : 'Select Topic'}
              </p>
              <div className="flex flex-wrap gap-2">
                {CATEGORY_OPTIONS.map((opt) => {
                  const active = category === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setCategory(opt.id)}
                      className={`px-3 py-1.5 rounded-lg border text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                        active
                          ? 'bg-[#231F6B] border-[#231F6B] text-white'
                          : 'bg-[#F8F8FC] border-[#E5E7F0] text-[#5B5F7A] hover:text-[#141233]'
                      }`}
                    >
                      {lang === 'bn' ? opt.labelBn : opt.labelEn}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Quick Templates */}
            <div>
              <p className="text-xs font-semibold text-[#141233] mb-2">
                {lang === 'bn' ? 'দ্রুত টেমপ্লেট (ক্লিক করুন)' : 'Quick Prompts'}
              </p>
              <div className="space-y-2">
                {QUICK_PROMPTS.map((item, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => {
                      setCategory(item.category);
                      setMessage(lang === 'bn' ? item.bn : item.en);
                    }}
                    className="w-full text-left px-3.5 py-2.5 rounded-lg bg-[#F8F8FC] hover:bg-[#FFF7F2] border border-[#E5E7F0] hover:border-[#F25C05]/40 text-xs font-medium text-[#141233] transition-colors cursor-pointer"
                  >
                    {lang === 'bn' ? item.bn : item.en}
                  </button>
                ))}
              </div>
            </div>

            {/* Message Input */}
            <div>
              <label htmlFor="wa-support-msg" className="block text-xs font-semibold text-[#141233] mb-2">
                {lang === 'bn' ? 'আপনার মেসেজ / রিকোয়েস্ট লিখুন' : 'Your Message / Request'}
              </label>
              <textarea
                id="wa-support-msg"
                rows={4}
                maxLength={1500}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder={
                  lang === 'bn'
                    ? 'আপনি সিস্টেমে কী সার্ভিস যোগ করতে চান বা কী সাহায্য প্রয়োজন তা লিখুন...'
                    : 'Describe the service you want to add or any help you need...'
                }
                className="w-full resize-none rounded-lg border border-[#E5E7F0] bg-[#F8F8FC] focus:bg-white focus:border-[#231F6B] focus:outline-none px-3.5 py-2.5 text-sm text-[#141233] placeholder:text-[#8E93AD]"
              />
            </div>

            <a
              href={whatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#15803D] hover:bg-[#166534] text-sm font-bold text-white transition-colors"
            >
              <MessageCircle className="h-4 w-4 shrink-0" />
              <span>{lang === 'bn' ? 'WhatsApp-এ মেসেজ পাঠান' : 'Send Message on WhatsApp'}</span>
              <ExternalLink className="h-3.5 w-3.5 shrink-0 opacity-85" />
            </a>
          </div>
        </div>

        {/* Right: Direct WhatsApp Number Card */}
        <div className="lg:col-span-5 space-y-4">
          <div className="bg-[#231F6B] text-white rounded-xl p-6 space-y-5">
            <div className="flex items-center gap-3">
              <div className="h-11 w-11 rounded-xl bg-[#25D366] text-white flex items-center justify-center shrink-0">
                <MessageCircle className="h-5 w-5" />
              </div>
              <div>
                <p className="text-xs font-medium text-white/75">
                  {lang === 'bn' ? 'সরাসরি WhatsApp সাপোর্ট নম্বর' : 'Direct WhatsApp Support'}
                </p>
                <p className="text-2xl font-extrabold font-mono tracking-wide tabular-nums mt-0.5">
                  {WHATSAPP_DISPLAY}
                </p>
              </div>
            </div>

            <p className="text-xs text-white/80 leading-relaxed">
              {lang === 'bn'
                ? 'কাস্টম সার্ভিস, নতুন ফিচার সেটআপ, সাবস্ক্রিপশন ভেরিফিকেশন কিংবা টেকনিক্যাল সহায়তার জন্য সরাসরি এই WhatsApp নম্বরে যোগাযোগ করুন।'
                : 'Contact this WhatsApp number directly for custom services, new features, subscription verification, or technical assistance.'}
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-2.5">
              <a
                href={directWhatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#F25C05] hover:bg-[#D94E00] text-xs font-bold text-white transition-colors"
              >
                <MessageCircle className="h-4 w-4 shrink-0" />
                <span>{lang === 'bn' ? 'সরাসরি WhatsApp চ্যাট খুলুন' : 'Open WhatsApp Chat'}</span>
              </a>

              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => void handleCopyNumber()}
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-lg bg-white/10 hover:bg-white/15 border border-white/15 text-xs font-semibold text-white transition-colors cursor-pointer"
                >
                  {copied ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-[#4ADE80]" />
                      <span>{lang === 'bn' ? 'কপি হয়েছে' : 'Copied'}</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      <span>{lang === 'bn' ? 'নম্বর কপি' : 'Copy Number'}</span>
                    </>
                  )}
                </button>

                <a
                  href={`tel:${WHATSAPP_E164}`}
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-lg bg-white/10 hover:bg-white/15 border border-white/15 text-xs font-semibold text-white transition-colors"
                >
                  <Phone className="h-3.5 w-3.5" />
                  <span>{lang === 'bn' ? 'কল করুন' : 'Call Now'}</span>
                </a>
              </div>
            </div>
          </div>

          <div className="bg-white border border-[#E5E7F0] rounded-xl p-4 space-y-2.5">
            <div className="flex items-center gap-2 text-xs font-bold text-[#141233]">
              <ShieldCheck className="h-4 w-4 text-[#231F6B] shrink-0" />
              <span>{lang === 'bn' ? 'আপনার অ্যাকাউন্ট তথ্য' : 'Your Account Info'}</span>
            </div>
            <div className="text-xs text-[#5B5F7A] space-y-1">
              <p className="truncate">
                <span className="font-semibold text-[#141233]">
                  {lang === 'bn' ? 'নাম:' : 'Name:'}
                </span>{' '}
                {user?.name || '—'}
              </p>
              <p className="truncate">
                <span className="font-semibold text-[#141233]">
                  {lang === 'bn' ? 'ইমেইল:' : 'Email:'}
                </span>{' '}
                {user?.email || '—'}
              </p>
              <p>
                <span className="font-semibold text-[#141233]">
                  {lang === 'bn' ? 'প্ল্যান:' : 'Plan:'}
                </span>{' '}
                {activePlanText}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
