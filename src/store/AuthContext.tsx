import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  getRedirectResult,
  onAuthStateChanged,
  reload,
  sendEmailVerification,
  signInWithEmailAndPassword,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  updateProfile,
  type User as FirebaseUser,
} from 'firebase/auth';
import { auth, googleProvider } from '../firebase';
import { useLanguage } from '../i18n/LanguageContext';
import type {
  AuthConfig,
  AuthUser,
  PlanId,
  SubscriptionPayMethod,
  SubscriptionState,
} from '../types/auth';
import { apiUrl } from '../utils/api';

const TRIAL_DAYS = 15;
const TRIAL_MAX_STUDENTS = 50;
const DAY_MS = 24 * 60 * 60 * 1000;

const DEFAULT_CONFIG: AuthConfig = {
  googleEnabled: true,
  googleClientId: null,
  trialDays: TRIAL_DAYS,
  plans: {
    starter: { days: 30, amount: 99, currency: 'BDT', maxStudents: 100 },
    popular: { days: 180, amount: 299, currency: 'BDT', maxStudents: 300 },
    unlimited: { days: 365, amount: 599, currency: 'BDT', maxStudents: null },
  },
};

interface AuthActionResult {
  ok: boolean;
  error?: string;
  orderStatus?: 'pending' | 'approved' | 'rejected';
}

interface AuthContextValue {
  ready: boolean;
  config: AuthConfig;
  supabaseReady: boolean;
  user: AuthUser | null;
  needsEmailVerification: boolean;
  unverifiedEmail: string | null;
  subscription: SubscriptionState | null;
  showPricingGate: boolean;
  dismissPricingGate: () => void;
  openPricingGate: () => void;
  signupWithEmail: (name: string, email: string, password: string) => Promise<AuthActionResult>;
  loginWithEmail: (email: string, password: string) => Promise<AuthActionResult>;
  loginWithGoogle: () => Promise<AuthActionResult>;
  resendVerificationEmail: () => Promise<AuthActionResult>;
  checkEmailVerified: () => Promise<AuthActionResult>;
  activateSubscription: (payload: {
    plan: PlanId;
    method: SubscriptionPayMethod;
    transactionId: string;
    payerName?: string;
    payerPhone?: string;
  }) => Promise<AuthActionResult>;
  checkOrderStatus: (orderId: string) => Promise<AuthActionResult>;
  applySubscriptionUpdate: (sub: SubscriptionState) => void;
  refreshSession: () => Promise<void>;
  logout: () => Promise<void>;
  authedFetch: (input: RequestInfo | URL, init?: RequestInit) => Promise<Response>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function mapFirebaseAuthError(error: unknown, lang: 'bn' | 'en'): string {
  const code = (error as { code?: string })?.code || '';
  if (lang === 'bn') {
    switch (code) {
      case 'auth/email-already-in-use':
        return 'এই ইমেইল দিয়ে আগেই একটি অ্যাকাউন্ট তৈরি করা আছে।';
      case 'auth/invalid-email':
        return 'সঠিক ইমেইল ঠিকানা দিন।';
      case 'auth/weak-password':
        return 'পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে।';
      case 'auth/invalid-credential':
      case 'auth/wrong-password':
      case 'auth/user-not-found':
        return 'ইমেইল অথবা পাসওয়ার্ড সঠিক নয়।';
      case 'auth/popup-closed-by-user':
        return 'Google লগইন পপআপ বন্ধ করা হয়েছে।';
      case 'auth/popup-blocked':
        return 'ব্রাউজার পপআপ ব্লক করেছে। পপআপ অনুমতি দিয়ে আবার চেষ্টা করুন।';
      case 'auth/operation-not-allowed':
        return 'Firebase Console-এ Google অথবা Email/Password লগইন চালু করা হয়নি।';
      case 'auth/unauthorized-domain': {
        const host = typeof window !== 'undefined' ? window.location.hostname : '';
        return host
          ? `Firebase Authentication → Settings → Authorized domains-এ "${host}" ডোমেইনটি যোগ করুন।`
          : 'Firebase Authentication → Settings → Authorized domains-এ এই সাইটের ডোমেইন যোগ করুন।';
      }
      case 'auth/too-many-requests':
        return 'অনেকবার চেষ্টা করা হয়েছে। কিছুক্ষণ পর আবার চেষ্টা করুন।';
      case 'auth/network-request-failed':
        return 'ইন্টারনেট সংযোগ পরীক্ষা করে আবার চেষ্টা করুন।';
      default:
        return error instanceof Error ? error.message : 'লগইন সম্পন্ন করা যায়নি।';
    }
  }
  switch (code) {
    case 'auth/email-already-in-use':
      return 'An account with this email already exists.';
    case 'auth/invalid-email':
      return 'Please enter a valid email address.';
    case 'auth/weak-password':
      return 'Password must be at least 6 characters long.';
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Invalid email or password.';
    case 'auth/popup-closed-by-user':
      return 'Google sign-in popup was closed.';
    case 'auth/popup-blocked':
      return 'Popup was blocked by your browser. Please allow popups and try again.';
    case 'auth/operation-not-allowed':
      return 'Enable Google and Email/Password sign-in in your Firebase Console.';
    case 'auth/unauthorized-domain': {
      const host = typeof window !== 'undefined' ? window.location.hostname : '';
      return host
        ? `Add "${host}" to Firebase Authentication → Settings → Authorized domains.`
        : 'Add this domain to Firebase Authentication → Settings → Authorized domains.';
    }
    case 'auth/too-many-requests':
      return 'Too many attempts. Please wait a moment and try again.';
    case 'auth/network-request-failed':
      return 'Network error. Please check your connection.';
    default:
      return error instanceof Error ? error.message : 'Authentication failed.';
  }
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const { lang } = useLanguage();
  const [ready, setReady] = useState(false);
  const [config, setConfig] = useState<AuthConfig>(DEFAULT_CONFIG);
  const [supabaseReady, setSupabaseReady] = useState(true);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [needsEmailVerification, setNeedsEmailVerification] = useState(false);
  const [unverifiedEmail, setUnverifiedEmail] = useState<string | null>(null);
  const [subscription, setSubscription] = useState<SubscriptionState | null>(null);
  const [showPricingGate, setShowPricingGate] = useState(false);
  const [serverBanner, setServerBanner] = useState<string | null>(null);
  const lastAuthUidRef = React.useRef<string | null>(null);
  const inFlightSyncRef = React.useRef<{ uid: string; promise: Promise<{ sub: SubscriptionState | null; error?: string }> } | null>(null);

  const requiresEmailVerification = (fbUser: FirebaseUser): boolean => {
    const isGoogle = fbUser.providerData.some((p) => p.providerId === 'google.com');
    const isPassword = fbUser.providerData.some((p) => p.providerId === 'password');
    return isPassword && !isGoogle && !fbUser.emailVerified;
  };

  const dismissPricingGate = useCallback(() => {
    setShowPricingGate(false);
    if (user?.id) {
      try {
        sessionStorage.setItem(`wk_pricing_seen_${user.id}`, '1');
      } catch {
        // ignore storage restrictions
      }
    }
  }, [user?.id]);

  const openPricingGate = useCallback(() => {
    setShowPricingGate(true);
  }, []);

  useEffect(() => {
    fetch(apiUrl('/api/config'))
      .then((res) => (res.ok ? res.json() : null))
      .then(
        (
          data: {
            supabaseConfigured?: boolean;
            trialDays?: number;
            approvalRequired?: boolean;
            plans?: AuthConfig['plans'];
          } | null
        ) => {
          if (!data) return;
          setSupabaseReady(Boolean(data.supabaseConfigured));
          setConfig((prev) => ({
            ...prev,
            trialDays: data.trialDays || TRIAL_DAYS,
            approvalRequired: Boolean(data.approvalRequired),
            plans: data.plans || prev.plans,
          }));
        }
      )
      .catch(() => {
        // Keep defaults
      });
  }, []);

  const authedFetch = useCallback(async (input: RequestInfo | URL, init?: RequestInit) => {
    const fbUser = auth.currentUser;
    const headers = new Headers(init?.headers || {});
    if (fbUser) {
      const idToken = await fbUser.getIdToken();
      headers.set('Authorization', `Bearer ${idToken}`);
    }
    if (init?.body && !headers.has('Content-Type')) {
      headers.set('Content-Type', 'application/json');
    }
    const target = typeof input === 'string' ? apiUrl(input) : input;
    const res = await fetch(target, { ...init, headers });
    if (res.status === 402) {
      try {
        const clone = res.clone();
        const body = (await clone.json()) as { subscription?: SubscriptionState };
        if (body?.subscription) {
          setSubscription(body.subscription);
        }
      } catch {
        // ignore
      }
    }
    return res;
  }, []);

  const syncProfileFromServer = useCallback(
    async (fbUser: FirebaseUser): Promise<{ sub: SubscriptionState | null; error?: string }> => {
      if (inFlightSyncRef.current && inFlightSyncRef.current.uid === fbUser.uid) {
        return inFlightSyncRef.current.promise;
      }

      const runSync = async (): Promise<{ sub: SubscriptionState | null; error?: string }> => {
        const buildFallbackSub = (): SubscriptionState => ({
          status: 'trial',
          isLocked: false,
          isSubscribed: false,
          isTrialActive: true,
          trialDaysTotal: TRIAL_DAYS,
          trialEndsAt: new Date(Date.now() + TRIAL_DAYS * DAY_MS).toISOString(),
          subscriptionEndsAt: null,
          activePlan: null,
          maxStudents: TRIAL_MAX_STUDENTS,
          daysRemaining: TRIAL_DAYS,
          payments: [],
        });

        const buildFallbackUser = (): AuthUser => ({
          id: fbUser.uid,
          name: fbUser.displayName || fbUser.email?.split('@')[0] || 'User',
          email: fbUser.email || '',
          avatar: fbUser.photoURL || undefined,
          provider: fbUser.providerData.some((p) => p.providerId === 'google.com')
            ? 'google'
            : 'email',
          createdAt: new Date().toISOString(),
        });

        try {
          const idToken = await fbUser.getIdToken();
          const meUrl = apiUrl('/api/me');
          let res: Response;
          try {
            res = await fetch(meUrl, {
              headers: { Authorization: `Bearer ${idToken}` },
            });
          } catch {
            // Retry once after brief pause (handles Render cold-start/transient network hiccup)
            await new Promise((r) => setTimeout(r, 1500));
            res = await fetch(meUrl, {
              headers: { Authorization: `Bearer ${idToken}` },
            });
          }

          const contentType = (res.headers.get('content-type') || '').toLowerCase();
          if (!contentType.includes('application/json')) {
            const msg =
              lang === 'bn'
                ? 'ব্যাকএন্ড সার্ভারের সাথে সংযোগ হয়নি (Netlify-তে VITE_API_BASE_URL হিসেবে আপনার Render সার্ভার URL সেট করুন)।'
                : 'Backend API returned HTML instead of JSON. Set VITE_API_BASE_URL in Netlify to your Render server URL.';
            setServerBanner(msg);
            return { sub: null, error: msg };
          }

          const data = (await res.json()) as {
            error?: string;
            code?: string;
            user?: AuthUser;
            subscription?: SubscriptionState;
          };
          if (res.status === 503 && data.code === 'SUPABASE_NOT_CONFIGURED') {
            setSupabaseReady(false);
            setServerBanner(
              lang === 'bn'
                ? 'Supabase ডেটাবেস এখনো কনফিগার করা হয়নি। Settings → Secrets-এ SUPABASE_URL ও SUPABASE_SECRET_KEY যোগ করুন।'
                : 'Supabase is not configured yet. Add SUPABASE_URL and SUPABASE_SECRET_KEY in Settings → Secrets.'
            );
            const fallbackSub = buildFallbackSub();
            setUser(buildFallbackUser());
            setSubscription(fallbackSub);
            return { sub: fallbackSub };
          }
          if (!res.ok || !data.user || !data.subscription) {
            if (res.status === 401) {
              const errMsg = data.error || (lang === 'bn' ? 'সেশন যাচাই করা যায়নি। আবার চেষ্টা করুন।' : 'Session verification failed. Please try again.');
              setServerBanner(errMsg);
              return { sub: null, error: errMsg };
            }
            setServerBanner(
              data.error ||
                (lang === 'bn'
                  ? 'Supabase ডেটাবেস থেকে তথ্য লোড করা যায়নি। supabase/schema.sql চালানো হয়েছে কিনা যাচাই করুন।'
                  : 'Could not load profile from Supabase. Make sure supabase/schema.sql has been executed.')
            );
            const fallbackSub = buildFallbackSub();
            setUser(buildFallbackUser());
            setSubscription(fallbackSub);
            return { sub: fallbackSub };
          }
          setSupabaseReady(true);
          setServerBanner(null);
          setUser(data.user);
          setSubscription(data.subscription);
          return { sub: data.subscription };
        } catch {
          const msg =
            lang === 'bn'
              ? 'সার্ভারের সাথে সংযোগ করা যায়নি। Render ব্যাকএন্ড চালু আছে এবং Netlify-তে VITE_API_BASE_URL ঠিক আছে কিনা দেখুন।'
              : 'Could not connect to backend server. Check that your Render server is running and VITE_API_BASE_URL is set.';
          setServerBanner(msg);
          return { sub: null, error: msg };
        } finally {
          if (inFlightSyncRef.current?.uid === fbUser.uid) {
            inFlightSyncRef.current = null;
          }
        }
      };

      const promise = runSync();
      inFlightSyncRef.current = { uid: fbUser.uid, promise };
      return promise;
    },
    [lang]
  );

  const applyPostAuthGate = useCallback((uid: string, sub: SubscriptionState | null, forceShow: boolean) => {
    if (!sub || sub.isSubscribed || sub.isLocked) {
      setShowPricingGate(false);
      return;
    }
    if (forceShow) {
      try {
        sessionStorage.removeItem(`wk_pricing_seen_${uid}`);
      } catch {
        // ignore storage restrictions
      }
      setShowPricingGate(true);
      return;
    }
    let alreadySeen = false;
    try {
      alreadySeen = sessionStorage.getItem(`wk_pricing_seen_${uid}`) === '1';
    } catch {
      alreadySeen = false;
    }
    setShowPricingGate(!alreadySeen);
  }, []);

  useEffect(() => {
    getRedirectResult(auth).catch((err) => {
      const code = (err as { code?: string })?.code || '';
      if (code && code !== 'auth/no-current-user') {
        setServerBanner(mapFirebaseAuthError(err, lang));
      }
    });
  }, [lang]);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (fbUser) => {
      if (!fbUser) {
        if (lastAuthUidRef.current) {
          try {
            sessionStorage.removeItem(`wk_pricing_seen_${lastAuthUidRef.current}`);
          } catch {
            // ignore
          }
        }
        lastAuthUidRef.current = null;
        setUser(null);
        setNeedsEmailVerification(false);
        setUnverifiedEmail(null);
        setSubscription(null);
        setShowPricingGate(false);
        setServerBanner(null);
        setReady(true);
        return;
      }
      if (requiresEmailVerification(fbUser)) {
        setNeedsEmailVerification(true);
        setUnverifiedEmail(fbUser.email || null);
        setUser(null);
        setSubscription(null);
        setShowPricingGate(false);
        setReady(true);
        return;
      }
      setNeedsEmailVerification(false);
      setUnverifiedEmail(null);
      const isNewSessionUser = lastAuthUidRef.current !== fbUser.uid;
      lastAuthUidRef.current = fbUser.uid;
      const { sub } = await syncProfileFromServer(fbUser);
      if (isNewSessionUser) {
        applyPostAuthGate(fbUser.uid, sub, false);
      }
      setReady(true);
    });
    return unsubscribe;
  }, [syncProfileFromServer, applyPostAuthGate]);

  // Real-time expiry lock: flips isLocked immediately when 15-day trial or subscription hits 0
  useEffect(() => {
    if (!subscription || subscription.isLocked) return;
    const targetIso = subscription.isSubscribed
      ? subscription.subscriptionEndsAt
      : subscription.trialEndsAt;
    if (!targetIso) return;
    const targetMs = new Date(targetIso).getTime();

    const checkExpiry = () => {
      if (Date.now() >= targetMs) {
        setSubscription((prev) =>
          prev && !prev.isLocked
            ? {
                ...prev,
                status: 'expired',
                isLocked: true,
                isSubscribed: false,
                isTrialActive: false,
                activePlan: null,
                maxStudents: 0,
                daysRemaining: 0,
              }
            : prev
        );
      }
    };

    checkExpiry();
    const timer = setInterval(checkExpiry, 1000);
    return () => clearInterval(timer);
  }, [subscription?.isLocked, subscription?.isSubscribed, subscription?.subscriptionEndsAt, subscription?.trialEndsAt]);

  const applySubscriptionUpdate = useCallback((sub: SubscriptionState) => {
    setSubscription(sub);
  }, []);

  const refreshSession = useCallback(async () => {
    if (!auth.currentUser) return;
    await syncProfileFromServer(auth.currentUser);
  }, [syncProfileFromServer]);

  const signupWithEmail: AuthContextValue['signupWithEmail'] = async (name, email, password) => {
    try {
      const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
      if (name.trim()) {
        await updateProfile(cred.user, { displayName: name.trim().slice(0, 80) });
      }
      await sendEmailVerification(cred.user);
      setNeedsEmailVerification(true);
      setUnverifiedEmail(cred.user.email || email.trim());
      setUser(null);
      setSubscription(null);
      setShowPricingGate(false);
      return { ok: true };
    } catch (err) {
      return { ok: false, error: mapFirebaseAuthError(err, lang) };
    }
  };

  const loginWithEmail: AuthContextValue['loginWithEmail'] = async (email, password) => {
    try {
      const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
      if (requiresEmailVerification(cred.user)) {
        setNeedsEmailVerification(true);
        setUnverifiedEmail(cred.user.email || email.trim());
        setUser(null);
        setSubscription(null);
        setShowPricingGate(false);
        return { ok: true };
      }
      setNeedsEmailVerification(false);
      setUnverifiedEmail(null);
      const { sub, error } = await syncProfileFromServer(cred.user);
      if (!sub && error) {
        return { ok: false, error };
      }
      applyPostAuthGate(cred.user.uid, sub, true);
      return { ok: true };
    } catch (err) {
      return { ok: false, error: mapFirebaseAuthError(err, lang) };
    }
  };

  const loginWithGoogle: AuthContextValue['loginWithGoogle'] = async () => {
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      setNeedsEmailVerification(false);
      setUnverifiedEmail(null);
      const { sub, error } = await syncProfileFromServer(cred.user);
      if (!sub && error) {
        return { ok: false, error };
      }
      applyPostAuthGate(cred.user.uid, sub, true);
      return { ok: true };
    } catch (err) {
      const code = (err as { code?: string })?.code || '';
      if (
        code === 'auth/popup-blocked' ||
        code === 'auth/operation-not-supported-in-this-environment'
      ) {
        try {
          await signInWithRedirect(auth, googleProvider);
          return { ok: true };
        } catch (redirectErr) {
          return { ok: false, error: mapFirebaseAuthError(redirectErr, lang) };
        }
      }
      return { ok: false, error: mapFirebaseAuthError(err, lang) };
    }
  };

  const resendVerificationEmail: AuthContextValue['resendVerificationEmail'] = async () => {
    try {
      if (!auth.currentUser) {
        return { ok: false, error: lang === 'bn' ? 'আবার লগইন করুন।' : 'Please sign in again.' };
      }
      await sendEmailVerification(auth.currentUser);
      return { ok: true };
    } catch (err) {
      return { ok: false, error: mapFirebaseAuthError(err, lang) };
    }
  };

  const checkEmailVerified: AuthContextValue['checkEmailVerified'] = async () => {
    try {
      const current = auth.currentUser;
      if (!current) {
        return { ok: false, error: lang === 'bn' ? 'আবার লগইন করুন।' : 'Please sign in again.' };
      }
      await reload(current);
      if (!current.emailVerified) {
        return {
          ok: false,
          error:
            lang === 'bn'
              ? 'এখনো ইমেইল ভেরিফাই করা হয়নি। Inbox বা Spam ফোল্ডারের লিংকে ক্লিক করে আবার চেষ্টা করুন।'
              : 'Email is not verified yet. Click the link in your Inbox or Spam folder and try again.',
        };
      }
      await current.getIdToken(true);
      setNeedsEmailVerification(false);
      setUnverifiedEmail(null);
      lastAuthUidRef.current = current.uid;
      const { sub, error } = await syncProfileFromServer(current);
      if (!sub && error) {
        return { ok: false, error };
      }
      applyPostAuthGate(current.uid, sub, true);
      return { ok: true };
    } catch (err) {
      return { ok: false, error: mapFirebaseAuthError(err, lang) };
    }
  };

  const activateSubscription: AuthContextValue['activateSubscription'] = async (payload) => {
    try {
      const res = await authedFetch('/api/subscription/activate', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as {
        error?: string;
        orderStatus?: 'pending' | 'approved' | 'rejected';
        subscription?: SubscriptionState;
      };
      if (!res.ok || !data.subscription) {
        return { ok: false, error: data.error || 'Activation failed.' };
      }
      setSubscription(data.subscription);
      return { ok: true, orderStatus: data.orderStatus || 'approved' };
    } catch {
      return { ok: false, error: lang === 'bn' ? 'নেটওয়ার্ক সমস্যা। আবার চেষ্টা করুন।' : 'Network error.' };
    }
  };

  const checkOrderStatus: AuthContextValue['checkOrderStatus'] = useCallback(
    async (orderId) => {
      try {
        const res = await authedFetch(`/api/subscription/orders/${encodeURIComponent(orderId)}/status`);
        const data = (await res.json()) as { error?: string; subscription?: SubscriptionState };
        if (!res.ok || !data.subscription) {
          return { ok: false, error: data.error || 'Could not check order status.' };
        }
        setSubscription(data.subscription);
        return { ok: true };
      } catch {
        return { ok: false, error: lang === 'bn' ? 'নেটওয়ার্ক সমস্যা।' : 'Network error.' };
      }
    },
    [authedFetch, lang]
  );

  const pendingOrderIdsKey = (subscription?.payments || [])
    .filter((p) => (p.status || 'approved') === 'pending')
    .map((p) => p.id)
    .join(',');

  // Automatic zero-refresh background sync whenever any subscription order is pending
  useEffect(() => {
    if (!user || !pendingOrderIdsKey) return;
    const pendingIds = pendingOrderIdsKey.split(',').filter(Boolean);
    if (pendingIds.length === 0) return;

    let cancelled = false;
    let inFlight = false;

    const pollPending = async () => {
      if (cancelled || inFlight) return;
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
      inFlight = true;
      try {
        for (const orderId of pendingIds) {
          if (cancelled) break;
          await checkOrderStatus(orderId);
        }
      } finally {
        inFlight = false;
      }
    };

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        void pollPending();
      }
    };

    const timer = window.setInterval(() => {
      void pollPending();
    }, 5000);
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      cancelled = true;
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [user, pendingOrderIdsKey, checkOrderStatus]);

  const logout = async () => {
    const prevUid = user?.id;
    await signOut(auth);
    if (prevUid) {
      try {
        sessionStorage.removeItem(`wk_pricing_seen_${prevUid}`);
      } catch {
        // ignore
      }
    }
    setUser(null);
    setNeedsEmailVerification(false);
    setUnverifiedEmail(null);
    setSubscription(null);
    setShowPricingGate(false);
    setServerBanner(null);
  };

  return (
    <AuthContext.Provider
      value={{
        ready,
        config,
        supabaseReady,
        user,
        needsEmailVerification,
        unverifiedEmail,
        subscription,
        showPricingGate,
        dismissPricingGate,
        openPricingGate,
        signupWithEmail,
        loginWithEmail,
        loginWithGoogle,
        resendVerificationEmail,
        checkEmailVerified,
        activateSubscription,
        checkOrderStatus,
        applySubscriptionUpdate,
        refreshSession,
        logout,
        authedFetch,
      }}
    >
      {serverBanner && (
        <div className="fixed bottom-4 left-4 right-4 sm:left-auto sm:max-w-md z-50 bg-[#FFFBEB] border border-[#FDE68A] text-[#92400E] rounded-xl px-4 py-3 text-xs shadow-lg leading-relaxed">
          {serverBanner}
        </div>
      )}
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
