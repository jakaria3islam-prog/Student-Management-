import React, { useState } from 'react';
import {
  CalendarClock,
  Clock,
  CreditCard,
  Layers,
  LayoutDashboard,
  Lock,
  LogOut,
  Menu,
  ShieldCheck,
  ShoppingBag,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { useCountdown } from '../hooks/useCountdown';
import { useLanguage, type TranslationKey } from '../i18n/LanguageContext';
import { useAuth } from '../store/AuthContext';
import { useCoaching } from '../store/CoachingContext';
import { useSms } from '../store/SmsContext';
import type { NavSection } from '../types/sms';
import { canAccessNav } from '../utils/permissions';
import { PWAInstallButton } from './PWAInstallButton';
import { Avatar } from './ui/Primitives';

interface NavItem {
  id: NavSection;
  labelKey: TranslationKey;
  icon: React.ComponentType<{ className?: string }>;
}

const COACHING_NAV: NavItem[] = [
  { id: 'coaching-overview', labelKey: 'navOverview', icon: LayoutDashboard },
  { id: 'coaching-students', labelKey: 'navStudents', icon: Users },
  { id: 'coaching-batches', labelKey: 'navBatches', icon: Layers },
  { id: 'coaching-payments', labelKey: 'navPayments', icon: CreditCard },
  { id: 'coaching-dues', labelKey: 'navDueFees', icon: CalendarClock },
  { id: 'coaching-finance', labelKey: 'navFinance', icon: Wallet },
  { id: 'coaching-subscription', labelKey: 'navSubscription', icon: ShieldCheck },
];

export function AppShell({
  active,
  onNavigate,
  children,
}: {
  active: NavSection;
  onNavigate: (section: NavSection) => void;
  children: React.ReactNode;
}) {
  const { currentUser } = useSms();
  const { user, subscription, logout } = useAuth();
  const { feeSummaries, settings } = useCoaching();
  const { lang, setLang, t } = useLanguage();
  const [mobileOpen, setMobileOpen] = useState(false);

  const countdownTarget = subscription?.isSubscribed
    ? subscription.subscriptionEndsAt
    : subscription?.trialEndsAt;
  const countdown = useCountdown(countdownTarget);

  const isLocked = Boolean(subscription?.isLocked);
  const coachingDueCount = feeSummaries.filter((f) => f.dueAmount > 0).length;
  const visibleCoachingNav = COACHING_NAV.filter((item) => canAccessNav(currentUser.role, item.id));
  const showStorefront = canAccessNav(currentUser.role, 'ecommerce');

  const getActiveTitle = (): string => {
    const found = COACHING_NAV.find((i) => i.id === active);
    if (found) return t(found.labelKey);
    if (active === 'ecommerce') return t('storefrontTitle');
    return t('navOverview');
  };

  const handleSelect = (id: NavSection) => {
    onNavigate(id);
    setMobileOpen(false);
  };

  const displayName = user?.name || currentUser.name;
  const displayEmail = user?.email || currentUser.email;
  const displayAvatar = user?.avatar || currentUser.avatar;

  const sidebarContent = (
    <div className="flex flex-col h-full bg-[#231F6B] text-white">
      <div className="flex items-center justify-between px-5 h-16 border-b border-white/10 shrink-0">
        <button
          type="button"
          onClick={() => handleSelect('coaching-overview')}
          className="flex items-center gap-2.5 text-left cursor-pointer"
        >
          <span className="h-8 w-8 rounded-lg bg-[#F25C05] text-white font-extrabold text-sm flex items-center justify-center shrink-0">
            WK
          </span>
          <span className="font-bold text-sm leading-tight tracking-tight">Student Management System</span>
        </button>
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          className="lg:hidden p-1.5 rounded-lg text-white/70 hover:text-white"
          aria-label={t('closeMenu')}
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
        {showStorefront && (
          <div>
            <p className="px-3 mb-2 text-[11px] font-medium text-white/50">{t('platform')}</p>
            <button
              type="button"
              onClick={() => handleSelect('ecommerce')}
              className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                isLocked
                  ? 'text-white/55 hover:text-white/85 hover:bg-white/10'
                  : active === 'ecommerce'
                    ? 'bg-[#F25C05] text-white'
                    : 'text-white/80 hover:text-white hover:bg-white/10'
              }`}
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <ShoppingBag className="h-4 w-4 shrink-0" />
                <span className="truncate">{t('storefront')}</span>
              </span>
              {isLocked && <Lock className="h-3.5 w-3.5 text-[#FCA5A5] shrink-0" />}
            </button>
          </div>
        )}

        {visibleCoachingNav.length > 0 && (
          <div>
            <p className="px-3 mb-2 text-[11px] font-medium text-white/50">{t('coachingManagement')}</p>
            <nav className="space-y-0.5" aria-label={t('coachingManagement')}>
              {visibleCoachingNav.map((item) => {
                const Icon = item.icon;
                const isSubItem = item.id === 'coaching-subscription';
                const itemLocked = isLocked && !isSubItem;
                const isActive = active === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelect(item.id)}
                    className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                      itemLocked
                        ? 'text-white/55 hover:text-white/85 hover:bg-white/10'
                        : isActive
                          ? 'bg-[#F25C05] text-white'
                          : 'text-white/80 hover:text-white hover:bg-white/10'
                    }`}
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <Icon className="h-4 w-4 shrink-0" />
                      <span className="truncate">{t(item.labelKey)}</span>
                    </span>
                    {itemLocked ? (
                      <Lock className="h-3.5 w-3.5 text-[#FCA5A5] shrink-0" />
                    ) : (
                      item.id === 'coaching-dues' &&
                      coachingDueCount > 0 && (
                        <span className="text-[11px] font-semibold tabular-nums px-1.5 py-0.5 rounded bg-white/15 text-white shrink-0">
                          {coachingDueCount}
                        </span>
                      )
                    )}
                  </button>
                );
              })}
            </nav>
          </div>
        )}
      </div>

      {/* Signed-in Account + Sign Out */}
      <div className="p-3 border-t border-white/10 shrink-0 space-y-3">
        <div className="flex items-center gap-2.5 px-1">
          <Avatar src={displayAvatar} name={displayName} size="sm" />
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold text-white truncate">{displayName}</p>
            <p className="text-[11px] text-white/60 truncate">{displayEmail}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={logout}
          className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg bg-white/10 hover:bg-white/15 border border-white/15 text-xs font-medium text-white transition-colors cursor-pointer"
        >
          <LogOut className="h-3.5 w-3.5" />
          {t('signOut')}
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#F8F8FC]">
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen no-print">
        {sidebarContent}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex no-print">
          <div className="fixed inset-0 bg-[#141233]/50" onClick={() => setMobileOpen(false)} />
          <aside className="relative w-64 max-w-[82vw] h-full z-10">{sidebarContent}</aside>
        </div>
      )}

      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 h-16 bg-white border-b border-[#E5E7F0] px-4 sm:px-6 flex items-center justify-between gap-4 no-print">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 -ml-2 rounded-lg text-[#5B5F7A] hover:text-[#141233] hover:bg-[#F8F8FC]"
              aria-label={t('openMenu')}
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="min-w-0 flex items-center gap-2.5 text-sm">
              <span className="h-8 w-8 rounded-lg bg-[#F25C05] text-white font-extrabold text-sm flex items-center justify-center shrink-0">
                WK
              </span>
              <span className="hidden sm:inline font-bold text-[#231F6B] tracking-tight whitespace-nowrap">
                Student Management System
              </span>
              <span className="hidden sm:inline text-[#CBD0E2]">/</span>
              <h1 className="font-semibold text-[#141233] truncate">{getActiveTitle()}</h1>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {subscription?.isLocked ? (
              <button
                type="button"
                onClick={() => handleSelect('coaching-subscription')}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border bg-[#FEF2F2] border-[#FECACA] text-[#991B1B] hover:bg-[#FEE2E2] text-[11px] font-semibold cursor-pointer whitespace-nowrap"
              >
                <Lock className="h-3.5 w-3.5 shrink-0" />
                <span>{lang === 'bn' ? 'সাবস্ক্রিপশন শেষ' : 'Subscription Ended'}</span>
              </button>
            ) : subscription?.isSubscribed ? (
              <button
                type="button"
                onClick={() => handleSelect('coaching-subscription')}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-[11px] font-semibold tabular-nums cursor-pointer whitespace-nowrap ${
                  countdown.days < 3
                    ? 'bg-[#FEF2F2] border-[#FECACA] text-[#991B1B] hover:bg-[#FEE2E2]'
                    : 'bg-[#ECFDF5] border-[#A7F3D0] text-[#065F46] hover:bg-[#D1FAE5]'
                }`}
              >
                <Clock className="h-3.5 w-3.5 shrink-0" />
                <span className="hidden sm:inline">{t('subscriptionActive')}:</span>
                <span>{lang === 'bn' ? countdown.formattedBn : countdown.formattedEn}</span>
              </button>
            ) : (
              subscription?.isTrialActive && (
                <button
                  type="button"
                  onClick={() => handleSelect('coaching-subscription')}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-[11px] font-semibold tabular-nums cursor-pointer whitespace-nowrap ${
                    countdown.days < 3
                      ? 'bg-[#FEF2F2] border-[#FECACA] text-[#991B1B] hover:bg-[#FEE2E2]'
                      : 'bg-[#FFFBEB] border-[#FDE68A] text-[#92400E] hover:bg-[#FEF3C7]'
                  }`}
                >
                  <Clock className="h-3.5 w-3.5 shrink-0" />
                  <span className="hidden sm:inline">{t('freeTrialActive')}:</span>
                  <span>{lang === 'bn' ? countdown.formattedBn : countdown.formattedEn}</span>
                </button>
              )
            )}
            <PWAInstallButton variant="light" />
            <span className="hidden xl:inline text-xs text-[#5B5F7A] whitespace-nowrap">
              {settings.centerName}
            </span>
            {/* Language Toggle: Default Bangla */}
            <div
              className="flex items-center p-0.5 rounded-lg bg-[#F8F8FC] border border-[#E5E7F0]"
              role="group"
              aria-label="Language switcher"
            >
              <button
                type="button"
                onClick={() => setLang('bn')}
                className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  lang === 'bn'
                    ? 'bg-[#231F6B] text-white'
                    : 'text-[#5B5F7A] hover:text-[#141233]'
                }`}
              >
                বাংলা
              </button>
              <button
                type="button"
                onClick={() => setLang('en')}
                className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  lang === 'en'
                    ? 'bg-[#231F6B] text-white'
                    : 'text-[#5B5F7A] hover:text-[#141233]'
                }`}
              >
                EN
              </button>
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 max-w-[1440px] w-full mx-auto">{children}</main>
      </div>
    </div>
  );
}
