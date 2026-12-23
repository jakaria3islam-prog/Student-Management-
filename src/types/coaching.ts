export type CoachingPaymentMethod = 'Cash' | 'bKash' | 'Nagad' | 'Bank';

export type CoachingFeeStatus = 'paid' | 'partial' | 'unpaid';

export type CoachingExpenseCategory =
  | 'Rent'
  | 'Utility Bills'
  | 'Teacher Honorarium'
  | 'Printing & Sheets'
  | 'Marketing'
  | 'Equipment'
  | 'Other';

export interface CoachingStudent {
  id: string;
  ownerId: string;
  studentCode: string; // e.g. CC-2026-0001
  name: string;
  photo?: string;
  phone: string;
  guardianName: string;
  guardianPhone: string;
  address: string;
  schoolName?: string;
  classGrade: string;
  batchId: string;
  subject: string;
  monthlyFee: number;
  admissionDate: string; // YYYY-MM-DD
  status: 'active' | 'inactive';
  createdAt: string;
}

export interface CoachingBatch {
  id: string;
  ownerId: string;
  name: string;
  classGrade: string;
  subject: string;
  teacherName?: string;
  schedule?: string;
  monthlyFee: number;
  createdAt: string;
}

export interface MonthlyFeeRecord {
  id: string;
  ownerId: string;
  studentId: string;
  batchId: string;
  monthKey: string; // YYYY-MM
  monthLabel: string; // e.g. December 2026
  feeAmount: number;
  createdAt: string;
}

export interface CoachingPayment {
  id: string;
  ownerId: string;
  receiptNumber: string; // e.g. CRCP-2026-0001
  monthlyFeeId: string;
  studentId: string;
  monthKey: string;
  amount: number;
  method: CoachingPaymentMethod;
  transactionId?: string;
  paymentDate: string; // YYYY-MM-DD
  notes?: string;
  createdAt: string;
}

export interface CoachingExpense {
  id: string;
  ownerId: string;
  title: string;
  category: CoachingExpenseCategory;
  amount: number;
  date: string; // YYYY-MM-DD
  notes?: string;
  createdAt: string;
}

export interface CoachingSettings {
  ownerId: string;
  centerName: string;
  tagline: string;
  ownerName: string;
  address: string;
  phone: string;
  email: string;
  currencySymbol: string;
  currencyCode: string;
}

export interface CoachingDatabase {
  batches: CoachingBatch[];
  students: CoachingStudent[];
  monthlyFees: MonthlyFeeRecord[];
  payments: CoachingPayment[];
  expenses: CoachingExpense[];
  settingsByOwner: Record<string, CoachingSettings>;
  counters: {
    student: number;
    receipt: number;
  };
}

export interface ComputedFeeSummary {
  fee: MonthlyFeeRecord;
  paidAmount: number;
  dueAmount: number;
  status: CoachingFeeStatus;
  payments: CoachingPayment[];
}

export type CoachingNavSection =
  | 'coaching-overview'
  | 'coaching-students'
  | 'coaching-batches'
  | 'coaching-payments'
  | 'coaching-dues'
  | 'coaching-finance'
  | 'coaching-reports'
  | 'coaching-settings';
