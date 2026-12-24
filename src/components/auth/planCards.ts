import type { PlanId } from '../../types/auth';

export interface CardSpec {
  id: PlanId;
  badgeBn: string;
  badgeEn: string;
  titleBn: string;
  titleEn: string;
  descBn: string;
  descEn: string;
  durationBn: string;
  durationEn: string;
  featuresBn: string[];
  featuresEn: string[];
  cardGradient: string;
  borderClass: string;
  badgeClass: string;
  checkClass: string;
  buttonClass: string;
  glowClass?: string;
}

export const PLAN_CARDS: CardSpec[] = [
  {
    id: 'starter',
    badgeBn: 'STARTING PACKAGE',
    badgeEn: 'STARTING PACKAGE',
    titleBn: 'স্টার্টিং প্যাকেজ',
    titleEn: 'STARTING PACKAGE',
    descBn: 'ছোট কোচিং সেন্টার ও ব্যক্তিগত টিউটরের জন্য আদর্শ শুরু।',
    descEn: 'Best for private tutors and growing coaching batches.',
    durationBn: '/ ১ মাস',
    durationEn: '/ 1 month',
    featuresBn: [
      'সর্বোচ্চ ১০০ জন শিক্ষার্থী যুক্ত করার সুবিধা',
      'সম্পূর্ণ ব্যাচ ম্যানেজমেন্ট সিস্টেম',
      'মাসিক ফি ও আংশিক পেমেন্ট ট্র্যাকিং',
      'বকেয়া ফি (Due) তালিকা ও স্বয়ংক্রিয় হিসাব',
      'প্রিন্টযোগ্য পেমেন্ট রশিদ তৈরি',
      'শিক্ষার্থীর সর্বোচ্চ ১ MB ছবি আপলোড',
      'আয় ও ব্যয়ের পূর্ণাঙ্গ হিসাব',
      'বাংলা ও ইংরেজি দুই ভাষায় ব্যবহার',
    ],
    featuresEn: [
      'Add up to 100 active students',
      'Complete batch management system',
      'Monthly fee & partial payment tracking',
      'Automatic due balance calculation',
      'Printable fee payment receipts',
      'Student photo upload up to 1 MB',
      'Income & expense ledger tracking',
      'Full Bangla & English interface',
    ],
    cardGradient: 'bg-gradient-to-b from-[#0E2A68] via-[#0B2C78] to-[#0742A8]',
    borderClass: 'border-[#3B82F6]/60',
    badgeClass: 'bg-[#93C5FD] text-[#0F172A]',
    checkClass: 'text-[#60A5FA]',
    buttonClass:
      'bg-[#0284C7]/35 hover:bg-[#0284C7] border border-[#38BDF8] text-white',
  },
  {
    id: 'popular',
    badgeBn: 'MOST POPULAR',
    badgeEn: 'MOST POPULAR',
    titleBn: 'ফুল অ্যাক্সেস',
    titleEn: 'FULL ACCESS',
    descBn: 'মাঝারি কোচিং সেন্টারের জন্য সেরা পছন্দ ও বাড়তি ধারণক্ষমতা।',
    descEn: 'Built for active coaching centers managing larger batches.',
    durationBn: '/ ৬ মাস',
    durationEn: '/ 6 months',
    featuresBn: [
      'সর্বোচ্চ ২৫০ জন শিক্ষার্থী যুক্ত করার সুবিধা',
      'আনলিমিটেড ব্যাচ ও বিষয় পরিচালনা',
      'মাসিক ফি ও একাধিক আংশিক পেমেন্ট লগ',
      'বকেয়া ফি তালিকা ও দ্রুত Paid মার্ক করা',
      'প্রিন্টযোগ্য পেশাদার পেমেন্ট রশিদ',
      'শিক্ষার্থীর সর্বোচ্চ ১ MB ছবি আপলোড',
      'সম্পূর্ণ আয় ও ব্যয় রিপোর্ট ড্যাশবোর্ড',
      'অগ্রাধিকার সাপোর্ট ও নিরাপদ ক্লাউড ব্যাকআপ',
      'বাংলা ও ইংরেজি দুই ভাষায় ব্যবহার',
    ],
    featuresEn: [
      'Add up to 250 active students',
      'Unlimited batches & subjects',
      'Monthly fee & multi-partial payment log',
      'Due tracker with quick Mark as Paid',
      'Professional printable receipts',
      'Student photo upload up to 1 MB',
      'Complete income & expense analytics',
      'Priority support & secure cloud backup',
      'Full Bangla & English interface',
    ],
    cardGradient: 'bg-gradient-to-b from-[#4338CA] via-[#5432D3] to-[#6D28D9]',
    borderClass: 'border-[#A78BFA]/80',
    badgeClass: 'bg-[#FACC15] text-[#111827]',
    checkClass: 'text-[#FDE047]',
    buttonClass:
      'bg-white hover:bg-[#EEF2FF] text-[#4338CA] border border-white font-bold shadow-lg',
    glowClass: 'shadow-[0_0_50px_rgba(124,58,237,0.38)]',
  },
  {
    id: 'unlimited',
    badgeBn: 'BEST VALUE — 12 MONTHS',
    badgeEn: 'BEST VALUE — 12 MONTHS',
    titleBn: 'আনলিমিটেড বার্ষিক প্যাকেজ',
    titleEn: 'UNLIMITED ANNUAL PACKAGE',
    descBn: 'একবারে ১২ মাসের জন্য আনলিমিটেড শিক্ষার্থী ও সব ফিচার।',
    descEn: 'Everything unlocked for 12 full months with unlimited students.',
    durationBn: '/ ১২ মাস',
    durationEn: '/ 12 months',
    featuresBn: [
      'আনলিমিটেড শিক্ষার্থী যুক্ত করার সুবিধা',
      '১২ মাস (৩৬৫ দিন) নিরবচ্ছিন্ন অ্যাক্সেস',
      'আনলিমিটেড ব্যাচ ও শিক্ষক অ্যাসাইন',
      'মাসিক ফি ও আংশিক পেমেন্টের সম্পূর্ণ হিস্ট্রি',
      'বকেয়া ফি (Due) রিয়েল-টাইম মনিটরিং',
      'প্রিন্টযোগ্য রশিদ ও দ্রুত পেমেন্ট এন্ট্রি',
      'শিক্ষার্থীর সর্বোচ্চ ১ MB ছবি আপলোড',
      'আয় ও ব্যয়ের বিস্তারিত ফাইনান্স ড্যাশবোর্ড',
      'নিরাপদ ক্লাউড সিঙ্ক ও রিয়েল-টাইম সুরক্ষা',
      'বাংলা ও ইংরেজি দুই ভাষায় সম্পূর্ণ সাপোর্ট',
    ],
    featuresEn: [
      'Unlimited active students',
      '12 full months (365 days) uninterrupted access',
      'Unlimited batches & teacher assignments',
      'Immutable fee & partial payment ledger',
      'Real-time due balance monitoring',
      'Printable receipts & fast payment entry',
      'Student photo upload up to 1 MB',
      'Full income & expense finance dashboard',
      'Secure cloud sync & account protection',
      'Full Bangla & English interface support',
    ],
    cardGradient: 'bg-gradient-to-b from-[#065F46] via-[#064E3B] to-[#047857]',
    borderClass: 'border-[#34D399]/60',
    badgeClass: 'bg-[#6EE7B7] text-[#052E16]',
    checkClass: 'text-[#34D399]',
    buttonClass:
      'bg-[#10B981]/35 hover:bg-[#10B981] border border-[#34D399] text-white',
  },
];
