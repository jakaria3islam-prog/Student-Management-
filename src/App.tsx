import React, { useEffect, useState } from 'react';
import { Lock } from 'lucide-react';
import { AuthScreen } from './components/auth/AuthScreen';
import { SubscriptionView } from './components/auth/SubscriptionView';
import { VerifyEmailScreen } from './components/auth/VerifyEmailScreen';
import { LandingPage } from './components/LandingPage';
import { CoachingBatchesView } from './components/coaching/CoachingBatchesView';
import { CoachingFinanceView } from './components/coaching/CoachingFinanceView';
import { CoachingOverviewView } from './components/coaching/CoachingOverviewView';
import { CoachingPaymentsView } from './components/coaching/CoachingPaymentsView';
import { CoachingReportsView } from './components/coaching/CoachingReportsView';
import { CoachingSettingsView } from './components/coaching/CoachingSettingsView';
import { CoachingStudentsView } from './components/coaching/CoachingStudentsView';
import { AcademicsView } from './components/AcademicsView';
import { AdmissionsView } from './components/AdmissionsView';
import { AttendanceView } from './components/AttendanceView';
import { ExamsView } from './components/ExamsView';
import { FeesView } from './components/FeesView';
import { IdCardsView } from './components/IdCardsView';
import { AppShell } from './components/Layout';
import { NoticesView } from './components/NoticesView';
import { OverviewView } from './components/OverviewView';
import { ParentPortalView } from './components/ParentPortalView';
import { ReportsView } from './components/ReportsView';
import { RoutineView } from './components/RoutineView';
import { SettingsView } from './components/SettingsView';
import { StudentsView } from './components/StudentsView';
import { TeachersView } from './components/TeachersView';
import { LanguageProvider, useLanguage } from './i18n/LanguageContext';
import { OfflineIndicator } from './components/OfflineIndicator';
import { SupportChatView } from './components/SupportChatView';
import { ToastContainer } from './components/ui/Primitives';
import { auth } from './firebase';
import { AuthProvider, useAuth } from './store/AuthContext';
import { CoachingProvider } from './store/CoachingContext';
import { SmsProvider, useSms } from './store/SmsContext';
import type { PlanId, SubscriptionState } from './types/auth';
import type { NavSection } from './types/sms';
import { apiUrl } from './utils/api';
import { isInstalledApp } from './utils/isAppShell';
import { canAccessNav, defaultNavForRole } from './utils/permissions';

function SubscriptionLiveSync() {
  const { user, subscription, applySubscriptionUpdate } = useAuth();
  const { toast } = useSms();
  const { lang } = useLanguage();
  const prevOrderStatusRef = React.useRef<Map<string, string>>(new Map());

  React.useEffect(() => {
    if (!user || !subscription) {
      prevOrderStatusRef.current = new Map();
      return;
    }
    const prev = prevOrderStatusRef.current;
    const next = new Map<string, string>();
    for (const p of subscription.payments || []) {
      const st = p.status || 'approved';
      next.set(p.id, st);
      if (prev.get(p.id) === 'pending' && st === 'approved') {
        toast(
          lang === 'bn'
            ? 'আপনার সাবস্ক্রিপশন অর্ডারটি অনুমোদিত হয়েছে এবং প্যাকেজ চালু হয়েছে!'
            : 'Your subscription order has been approved and activated!',
          'success'
        );
      } else if (prev.get(p.id) === 'pending' && st === 'rejected') {
        toast(
          lang === 'bn'
            ? 'আপনার সাবস্ক্রিপশন অর্ডারটি বাতিল করা হয়েছে।'
            : 'Your subscription order was rejected.',
          'error'
        );
      }
    }
    prevOrderStatusRef.current = next;
  }, [user, subscription, toast, lang]);

  React.useEffect(() => {
    if (!user) return;
    let cancelled = false;
    let retryTimer: number | null = null;
    let activeController: AbortController | null = null;
    let backoffMs = 1500;

    const connectStream = async () => {
      if (cancelled) return;
      const fbUser = auth.currentUser;
      if (!fbUser) return;

      activeController = new AbortController();
      try {
        const token = await fbUser.getIdToken();
        const res = await fetch(apiUrl('/api/support/stream'), {
          headers: { Authorization: `Bearer ${token}` },
          signal: activeController.signal,
        });
        if (!res.ok || !res.body) {
          throw new Error(`Stream status ${res.status}`);
        }
        backoffMs = 1500;
        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '';
        let currentEvent = 'message';

        while (!cancelled) {
          const { value, done } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split(/\r?\n/);
          buffer = lines.pop() || '';

          for (const line of lines) {
            if (line.startsWith('event:')) {
              currentEvent = line.slice(6).trim();
            } else if (line.startsWith('data:')) {
              const rawJson = line.slice(5).trim();
              if (!rawJson) continue;
              try {
                const payload = JSON.parse(rawJson) as { subscription?: SubscriptionState };
                if (currentEvent === 'subscription:updated' && payload.subscription) {
                  applySubscriptionUpdate(payload.subscription);
                }
              } catch {
                // Ignore malformed SSE payload
              }
            } else if (line === '') {
              currentEvent = 'message';
            }
          }
        }
      } catch {
        // Reconnect below unless cancelled
      }

      if (!cancelled) {
        retryTimer = window.setTimeout(() => {
          backoffMs = Math.min(backoffMs * 2, 15000);
          void connectStream();
        }, backoffMs);
      }
    };

    void connectStream();

    return () => {
      cancelled = true;
      if (retryTimer !== null) window.clearTimeout(retryTimer);
      activeController?.abort();
    };
  }, [user, applySubscriptionUpdate]);

  return null;
}

function AppContent({
  initialPlan = null,
  onClearPlan,
}: {
  initialPlan?: PlanId | null;
  onClearPlan?: () => void;
}) {
  const { currentUser, toasts, dismissToast } = useSms();
  const { subscription } = useAuth();
  const { lang } = useLanguage();
  const isLocked = Boolean(subscription?.isLocked);

  const [section, setSection] = useState<NavSection>(() =>
    !subscription?.isSubscribed || subscription?.isLocked
      ? 'coaching-subscription'
      : defaultNavForRole(currentUser.role)
  );
  const [showLockModal, setShowLockModal] = useState(() => Boolean(subscription?.isLocked));
  const routedSubForRef = React.useRef<boolean>(false);

  useEffect(() => {
    if (isLocked) {
      setSection('coaching-subscription');
      setShowLockModal(true);
    } else {
      setShowLockModal(false);
    }
  }, [isLocked]);

  // On initial login/entry: if user has no active paid subscription (free trial or pending plan),
  // land them straight on the Dashboard's Subscription section across website, APK, and EXE.
  useEffect(() => {
    if (routedSubForRef.current) return;
    if (!subscription) return;
    routedSubForRef.current = true;
    if (!subscription.isSubscribed || initialPlan) {
      setSection('coaching-subscription');
    }
  }, [subscription, initialPlan]);

  useEffect(() => {
    if (isLocked) return;
    if (!canAccessNav(currentUser.role, section)) {
      setSection(defaultNavForRole(currentUser.role));
    }
  }, [currentUser.role, section, isLocked]);

  const handleNavigate = (next: NavSection) => {
    if (isLocked && next !== 'coaching-subscription') {
      setShowLockModal(true);
      return;
    }
    setSection(next);
  };

  const renderView = () => {
    if (isLocked) {
      return (
        <SubscriptionView
          locked={true}
          standalone={false}
          initialPlan={initialPlan}
          onContinue={() => {
            setShowLockModal(false);
            onClearPlan?.();
          }}
        />
      );
    }

    switch (section) {
      case 'coaching-overview':
        return <CoachingOverviewView onNavigate={handleNavigate} />;
      case 'coaching-students':
        return <CoachingStudentsView />;
      case 'coaching-batches':
        return <CoachingBatchesView />;
      case 'coaching-payments':
        return <CoachingPaymentsView key="c-pay" mode="payments" />;
      case 'coaching-dues':
        return <CoachingPaymentsView key="c-dues" mode="dues" />;
      case 'coaching-finance':
        return <CoachingFinanceView />;
      case 'coaching-subscription':
        return (
          <SubscriptionView
            standalone={false}
            initialPlan={initialPlan}
            onContinue={() => onClearPlan?.()}
          />
        );
      case 'coaching-support':
        return <SupportChatView />;
      case 'coaching-reports':
        return <CoachingReportsView />;
      case 'coaching-settings':
        return <CoachingSettingsView />;
      case 'overview':
        return <OverviewView onNavigate={handleNavigate} />;
      case 'students':
        return <StudentsView />;
      case 'admissions':
        return <AdmissionsView />;
      case 'teachers':
        return <TeachersView />;
      case 'academics':
        return <AcademicsView key="classes" defaultTab="classes" />;
      case 'subjects':
        return <AcademicsView key="subjects" defaultTab="subjects" />;
      case 'attendance':
        return <AttendanceView />;
      case 'fees':
        return <FeesView />;
      case 'exams':
        return <ExamsView key="exams" defaultMode="exams" />;
      case 'results':
        return <ExamsView key="results" defaultMode="results" />;
      case 'routine':
        return <RoutineView />;
      case 'notices':
        return <NoticesView />;
      case 'id-cards':
        return <IdCardsView />;
      case 'reports':
        return <ReportsView />;
      case 'parent-portal':
        return <ParentPortalView />;
      case 'settings':
        return <SettingsView />;
      default:
        return <CoachingOverviewView onNavigate={handleNavigate} />;
    }
  };

  return (
    <AppShell active={isLocked ? 'coaching-subscription' : section} onNavigate={handleNavigate}>
      {renderView()}
      <ToastContainer toasts={toasts} onDismiss={dismissToast} />

      {showLockModal && isLocked && (
        <div
          className="fixed inset-0 z-50 bg-[#0B1020]/70 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md bg-white rounded-2xl border border-[#FECACA] shadow-2xl overflow-hidden">
            <div className="px-6 py-5 bg-[#FEF2F2] border-b border-[#FECACA] flex items-center gap-3">
              <div className="h-10 w-10 rounded-xl bg-[#FEE2E2] text-[#DC2626] flex items-center justify-center shrink-0">
                <Lock className="h-5 w-5" />
              </div>
              <h3 className="text-base font-bold text-[#991B1B]">
                {lang === 'bn' ? 'সাবস্ক্রিপশন শেষ হয়েছে' : 'Subscription Ended'}
              </h3>
            </div>
            <div className="p-6 space-y-5">
              <p className="text-sm text-[#141233] leading-relaxed">
                {lang === 'bn'
                  ? 'আপনার সাবস্ক্রিপশন শেষ হয়েছে। দয়া করে সাবস্ক্রিপশন রিনিউ করুন—রিনিউ না করা পর্যন্ত সব ফিচার লক থাকবে।'
                  : 'Your subscription has ended. Please renew your subscription—all features remain locked until you renew.'}
              </p>
              <button
                type="button"
                onClick={() => {
                  setShowLockModal(false);
                  setSection('coaching-subscription');
                }}
                className="w-full py-3 rounded-xl bg-[#F25C05] hover:bg-[#D94E00] text-sm font-bold text-white transition-colors cursor-pointer"
              >
                {lang === 'bn' ? 'সাবস্ক্রিপশন রিনিউ করুন' : 'Renew Subscription'}
              </button>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}

function AuthGate() {
  const { ready, user, needsEmailVerification } = useAuth();
  const inApp = React.useMemo(() => isInstalledApp(), []);
  const [authView, setAuthView] = useState<'landing' | 'auth'>(() => (inApp ? 'auth' : 'landing'));
  const [authMode, setAuthMode] = useState<'login' | 'signup'>('login');
  const [pendingPlan, setPendingPlan] = useState<PlanId | null>(null);
  const wasLoggedInRef = React.useRef(false);

  useEffect(() => {
    if (user) {
      wasLoggedInRef.current = true;
    } else if (wasLoggedInRef.current) {
      wasLoggedInRef.current = false;
      setPendingPlan(null);
      setAuthView(inApp ? 'auth' : 'landing');
    }
  }, [user, inApp]);

  if (!ready) {
    return (
      <div className="min-h-screen bg-[#0B1020] flex items-center justify-center">
        <div className="h-8 w-8 rounded-full border-2 border-white/20 border-t-[#F25C05] animate-spin" />
      </div>
    );
  }

  // Block unverified email/password accounts until the user clicks the verification link in their inbox
  if (needsEmailVerification) {
    return <VerifyEmailScreen />;
  }

  // Inside APK / EXE / installed PWA -> skip Homepage and go straight to Login / Sign Up.
  // On regular website -> show Homepage (LandingPage) first.
  if (!user) {
    if (inApp || authView === 'auth') {
      return (
        <AuthScreen
          key={`${authMode}-${pendingPlan || 'none'}`}
          initialMode={authMode}
          selectedPlan={pendingPlan}
          onBackHome={inApp ? undefined : () => setAuthView('landing')}
        />
      );
    }
    return (
      <LandingPage
        onStartTrial={() => {
          setPendingPlan(null);
          setAuthMode('signup');
          setAuthView('auth');
        }}
        onLoginClick={() => {
          setPendingPlan(null);
          setAuthMode('login');
          setAuthView('auth');
        }}
        onSelectPlan={(planId) => {
          setPendingPlan(planId);
          setAuthMode('login');
          setAuthView('auth');
        }}
      />
    );
  }

  return (
    <SmsProvider>
      <CoachingProvider>
        <SubscriptionLiveSync />
        <AppContent
          key={user.id}
          initialPlan={pendingPlan}
          onClearPlan={() => setPendingPlan(null)}
        />
      </CoachingProvider>
    </SmsProvider>
  );
}

export default function App() {
  return (
    <LanguageProvider>
      <AuthProvider>
        <AuthGate />
        <OfflineIndicator />
      </AuthProvider>
    </LanguageProvider>
  );
}
