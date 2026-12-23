export type PlanId = 'starter' | 'popular' | 'unlimited';
export type SubscriptionPayMethod = 'bKash' | 'Nagad';
export type SubscriptionOrderStatus = 'pending' | 'approved' | 'rejected';

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  avatar?: string;
  provider: 'email' | 'google';
  createdAt: string;
}

export interface SubscriptionPaymentRecord {
  id: string;
  plan: PlanId;
  amount: number;
  currency: string;
  method: SubscriptionPayMethod;
  transactionId: string;
  payerName?: string;
  payerPhone?: string;
  periodStart: string;
  periodEnd: string;
  status?: SubscriptionOrderStatus;
  rejectionReason?: string;
  reviewedAt?: string;
  createdAt: string;
}

export interface SubscriptionState {
  status: 'trial' | 'active' | 'expired';
  isLocked: boolean;
  isSubscribed: boolean;
  isTrialActive: boolean;
  trialDaysTotal: number;
  trialEndsAt: string;
  subscriptionEndsAt: string | null;
  activePlan: PlanId | null;
  maxStudents: number | null; // null = unlimited
  daysRemaining: number;
  payments: SubscriptionPaymentRecord[];
}

export interface PlanInfo {
  days: number;
  amount: number;
  currency: string;
  maxStudents: number | null; // null = unlimited
}

export interface AuthConfig {
  googleEnabled: boolean;
  googleClientId: string | null;
  trialDays: number;
  approvalRequired?: boolean;
  plans: Record<PlanId, PlanInfo>;
}
