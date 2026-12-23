import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useAuth } from './AuthContext';
import { useSms } from './SmsContext';
import type {
  CoachingBatch,
  CoachingDatabase,
  CoachingExpense,
  CoachingPayment,
  CoachingPaymentMethod,
  CoachingSettings,
  CoachingStudent,
  ComputedFeeSummary,
  MonthlyFeeRecord,
} from '../types/coaching';

function createEmptyDbForUser(ownerId: string, name: string, email: string): CoachingDatabase {
  return {
    batches: [],
    students: [],
    monthlyFees: [],
    payments: [],
    expenses: [],
    settingsByOwner: {
      [ownerId]: {
        ownerId,
        centerName: `${name} Coaching Center`,
        tagline: 'Focused Academic Coaching & Tuition Care',
        ownerName: name,
        address: '',
        phone: '',
        email,
        currencySymbol: '৳',
        currencyCode: 'BDT',
      },
    },
    counters: {
      student: 0,
      receipt: 0,
    },
  };
}

interface ActionResult {
  ok: boolean;
  error?: string;
}

interface CoachingContextValue {
  ownerId: string;
  settings: CoachingSettings;
  batches: CoachingBatch[];
  students: CoachingStudent[];
  monthlyFees: MonthlyFeeRecord[];
  feeSummaries: ComputedFeeSummary[];
  payments: CoachingPayment[];
  expenses: CoachingExpense[];

  getFeeSummary: (monthlyFeeId: string) => ComputedFeeSummary | undefined;
  getStudentFeeSummaries: (studentId: string) => ComputedFeeSummary[];
  getStudentPayments: (studentId: string) => CoachingPayment[];

  addStudent: (payload: Omit<CoachingStudent, 'id' | 'ownerId' | 'studentCode' | 'createdAt'>) => ActionResult;
  updateStudent: (id: string, updates: Partial<CoachingStudent>) => ActionResult;
  deleteStudent: (id: string) => ActionResult;
  assignStudentToBatch: (studentId: string, batchId: string) => ActionResult;

  addBatch: (payload: Omit<CoachingBatch, 'id' | 'ownerId' | 'createdAt'>) => ActionResult;
  updateBatch: (id: string, updates: Partial<CoachingBatch>) => ActionResult;
  deleteBatch: (id: string) => ActionResult;

  generateMonthlyFees: (monthKey: string) => { ok: boolean; created: number; skipped: number };
  recordPayment: (payload: {
    monthlyFeeId: string;
    amount: number;
    method: CoachingPaymentMethod;
    transactionId?: string;
    paymentDate: string;
    notes?: string;
  }) => { ok: boolean; payment?: CoachingPayment; error?: string };
  ensureFeeAndRecordPayment: (payload: {
    studentId: string;
    monthKey: string;
    amount: number;
    method: CoachingPaymentMethod;
    transactionId?: string;
    paymentDate: string;
    notes?: string;
  }) => { ok: boolean; payment?: CoachingPayment; error?: string };

  addExpense: (payload: Omit<CoachingExpense, 'id' | 'ownerId' | 'createdAt'>) => ActionResult;
  deleteExpense: (id: string) => ActionResult;

  updateSettings: (updates: Partial<CoachingSettings>) => ActionResult;
  resetCoachingData: () => void;
}

const CoachingContext = createContext<CoachingContextValue | null>(null);

export function CoachingProvider({ children }: { children: React.ReactNode }) {
  const { user, subscription, supabaseReady, authedFetch } = useAuth();
  const { toast } = useSms();
  const ownerId = user?.id || 'guest';
  const ownerName = user?.name || 'WebKino Owner';
  const ownerEmail = user?.email || '';

  const [dbState, setDbState] = useState<CoachingDatabase>(() =>
    createEmptyDbForUser(ownerId, ownerName, ownerEmail)
  );

  const loadAll = useCallback(async () => {
    if (!user || subscription?.isLocked || !supabaseReady) return;
    try {
      const res = await authedFetch('/api/coaching/data');
      if (!res.ok) return;
      const body = (await res.json()) as {
        batches: CoachingBatch[];
        students: CoachingStudent[];
        monthlyFees: MonthlyFeeRecord[];
        payments: CoachingPayment[];
        expenses: CoachingExpense[];
        settings: CoachingSettings;
        counters: { student: number; receipt: number };
      };
      setDbState({
        batches: body.batches || [],
        students: body.students || [],
        monthlyFees: body.monthlyFees || [],
        payments: body.payments || [],
        expenses: body.expenses || [],
        settingsByOwner: { [user.id]: body.settings },
        counters: body.counters || { student: 0, receipt: 0 },
      });
    } catch {
      // Keep current state on transient failure
    }
  }, [user, subscription?.isLocked, supabaseReady, authedFetch]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const batches = useMemo(() => dbState.batches.filter((b) => b.ownerId === ownerId), [dbState.batches, ownerId]);
  const students = useMemo(() => dbState.students.filter((s) => s.ownerId === ownerId), [dbState.students, ownerId]);
  const monthlyFees = useMemo(() => dbState.monthlyFees.filter((f) => f.ownerId === ownerId), [dbState.monthlyFees, ownerId]);
  const payments = useMemo(() => dbState.payments.filter((p) => p.ownerId === ownerId), [dbState.payments, ownerId]);
  const expenses = useMemo(() => dbState.expenses.filter((e) => e.ownerId === ownerId), [dbState.expenses, ownerId]);

  const settings: CoachingSettings = useMemo(() => {
    return (
      dbState.settingsByOwner[ownerId] || {
        ownerId,
        centerName: `${ownerName} Coaching Center`,
        tagline: 'Focused Academic Coaching & Tuition Care',
        ownerName,
        address: '',
        phone: '',
        email: ownerEmail,
        currencySymbol: '৳',
        currencyCode: 'BDT',
      }
    );
  }, [dbState.settingsByOwner, ownerId, ownerName, ownerEmail]);

  const feeSummaries = useMemo<ComputedFeeSummary[]>(() => {
    const byFee = new Map<string, CoachingPayment[]>();
    payments.forEach((p) => {
      const list = byFee.get(p.monthlyFeeId) || [];
      list.push(p);
      byFee.set(p.monthlyFeeId, list);
    });
    return monthlyFees.map((fee) => {
      const txns = (byFee.get(fee.id) || []).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      const paidAmount = txns.reduce((sum, p) => sum + p.amount, 0);
      const dueAmount = Math.max(0, fee.feeAmount - paidAmount);
      const status = paidAmount >= fee.feeAmount ? 'paid' : paidAmount > 0 ? 'partial' : 'unpaid';
      return { fee, paidAmount, dueAmount, status, payments: txns };
    });
  }, [monthlyFees, payments]);

  const getFeeSummary = useCallback(
    (monthlyFeeId: string) => feeSummaries.find((s) => s.fee.id === monthlyFeeId),
    [feeSummaries]
  );

  const getStudentFeeSummaries = useCallback(
    (studentId: string) =>
      feeSummaries
        .filter((s) => s.fee.studentId === studentId)
        .sort((a, b) => b.fee.monthKey.localeCompare(a.fee.monthKey)),
    [feeSummaries]
  );

  const getStudentPayments = useCallback(
    (studentId: string) =>
      payments
        .filter((p) => p.studentId === studentId)
        .sort((a, b) => b.paymentDate.localeCompare(a.paymentDate)),
    [payments]
  );

  const addStudent: CoachingContextValue['addStudent'] = (payload) => {
    if (!payload.name.trim() || !payload.phone.trim()) {
      toast('Student name and phone number are required.', 'error');
      return { ok: false, error: 'Missing required fields' };
    }
    void (async () => {
      try {
        const res = await authedFetch('/api/coaching/students', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        const data = (await res.json()) as {
          error?: string;
          student?: CoachingStudent;
          autoFee?: MonthlyFeeRecord | null;
          studentCounter?: number;
        };
        if (!res.ok || !data.student) {
          toast(data.error || 'Could not save student.', 'error');
          return;
        }
        setDbState((prev) => ({
          ...prev,
          students: [data.student!, ...prev.students],
          monthlyFees: data.autoFee ? [data.autoFee, ...prev.monthlyFees] : prev.monthlyFees,
          counters: { ...prev.counters, student: data.studentCounter ?? prev.counters.student + 1 },
        }));
        toast('Student added and saved to Supabase.');
      } catch {
        toast('Network error while saving student.', 'error');
      }
    })();
    return { ok: true };
  };

  const updateStudent: CoachingContextValue['updateStudent'] = (id, updates) => {
    setDbState((prev) => ({
      ...prev,
      students: prev.students.map((s) => (s.id === id && s.ownerId === ownerId ? { ...s, ...updates } : s)),
    }));
    void authedFetch(`/api/coaching/students/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(updates),
    })
      .then(async (res) => {
        if (!res.ok) {
          const data = (await res.json()) as { error?: string };
          toast(data.error || 'Could not update student.', 'error');
          void loadAll();
        } else {
          toast('Student information updated.');
        }
      })
      .catch(() => {
        toast('Network error while updating student.', 'error');
      });
    return { ok: true };
  };

  const deleteStudent: CoachingContextValue['deleteStudent'] = (id) => {
    setDbState((prev) => ({
      ...prev,
      students: prev.students.filter((s) => !(s.id === id && s.ownerId === ownerId)),
      monthlyFees: prev.monthlyFees.filter((f) => !(f.studentId === id && f.ownerId === ownerId)),
      payments: prev.payments.filter((p) => !(p.studentId === id && p.ownerId === ownerId)),
    }));
    void authedFetch(`/api/coaching/students/${encodeURIComponent(id)}`, { method: 'DELETE' })
      .then((res) => {
        if (!res.ok) {
          toast('Could not delete student.', 'error');
          void loadAll();
        } else {
          toast('Student and linked records deleted.');
        }
      })
      .catch(() => {
        toast('Network error while deleting student.', 'error');
      });
    return { ok: true };
  };

  const assignStudentToBatch: CoachingContextValue['assignStudentToBatch'] = (studentId, batchId) => {
    return updateStudent(studentId, { batchId });
  };

  const addBatch: CoachingContextValue['addBatch'] = (payload) => {
    if (!payload.name.trim()) {
      toast('Batch name is required.', 'error');
      return { ok: false, error: 'Missing batch name' };
    }
    void authedFetch('/api/coaching/batches', {
      method: 'POST',
      body: JSON.stringify(payload),
    })
      .then(async (res) => {
        const data = (await res.json()) as { error?: string; batch?: CoachingBatch };
        if (!res.ok || !data.batch) {
          toast(data.error || 'Could not create batch.', 'error');
          return;
        }
        setDbState((prev) => ({ ...prev, batches: [data.batch!, ...prev.batches] }));
        toast(`Batch "${payload.name}" created.`);
      })
      .catch(() => {
        toast('Network error while creating batch.', 'error');
      });
    return { ok: true };
  };

  const updateBatch: CoachingContextValue['updateBatch'] = (id, updates) => {
    setDbState((prev) => ({
      ...prev,
      batches: prev.batches.map((b) => (b.id === id && b.ownerId === ownerId ? { ...b, ...updates } : b)),
    }));
    void authedFetch(`/api/coaching/batches/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(updates),
    })
      .then((res) => {
        if (!res.ok) {
          toast('Could not update batch.', 'error');
          void loadAll();
        } else {
          toast('Batch updated.');
        }
      })
      .catch(() => {
        toast('Network error while updating batch.', 'error');
      });
    return { ok: true };
  };

  const deleteBatch: CoachingContextValue['deleteBatch'] = (id) => {
    setDbState((prev) => ({
      ...prev,
      batches: prev.batches.filter((b) => !(b.id === id && b.ownerId === ownerId)),
      students: prev.students.map((s) => (s.batchId === id && s.ownerId === ownerId ? { ...s, batchId: '' } : s)),
    }));
    void authedFetch(`/api/coaching/batches/${encodeURIComponent(id)}`, { method: 'DELETE' })
      .then((res) => {
        if (!res.ok) {
          toast('Could not delete batch.', 'error');
          void loadAll();
        } else {
          toast('Batch deleted.');
        }
      })
      .catch(() => {
        toast('Network error while deleting batch.', 'error');
      });
    return { ok: true };
  };

  const generateMonthlyFees: CoachingContextValue['generateMonthlyFees'] = (monthKey) => {
    void authedFetch('/api/coaching/fees/generate', {
      method: 'POST',
      body: JSON.stringify({ monthKey }),
    })
      .then(async (res) => {
        const data = (await res.json()) as {
          error?: string;
          created?: number;
          skipped?: number;
          fees?: MonthlyFeeRecord[];
        };
        if (!res.ok) {
          toast(data.error || 'Could not generate monthly fees.', 'error');
          return;
        }
        if (data.fees && data.fees.length > 0) {
          setDbState((prev) => ({ ...prev, monthlyFees: [...data.fees!, ...prev.monthlyFees] }));
          toast(`Generated ${data.created} fee record(s) (${data.skipped} skipped as existing).`);
        } else {
          toast('All active students already have fee records for this month.', 'info');
        }
      })
      .catch(() => {
        toast('Network error while generating fees.', 'error');
      });
    return { ok: true, created: 0, skipped: 0 };
  };

  const recordPayment: CoachingContextValue['recordPayment'] = (payload) => {
    if (payload.amount <= 0) {
      toast('Payment amount must be greater than zero.', 'error');
      return { ok: false, error: 'Invalid amount' };
    }
    const summary = feeSummaries.find((s) => s.fee.id === payload.monthlyFeeId);
    if (!summary) {
      toast('Monthly fee record not found.', 'error');
      return { ok: false, error: 'Fee record missing' };
    }
    if (payload.amount > summary.dueAmount) {
      toast(`Amount cannot exceed remaining due (${settings.currencySymbol}${summary.dueAmount.toLocaleString()}).`, 'error');
      return { ok: false, error: 'Overpayment rejected' };
    }

    const tempPayment: CoachingPayment = {
      id: `tmp-${Date.now()}`,
      ownerId,
      receiptNumber: 'PENDING',
      monthlyFeeId: summary.fee.id,
      studentId: summary.fee.studentId,
      monthKey: summary.fee.monthKey,
      amount: Math.round(payload.amount),
      method: payload.method,
      transactionId: payload.transactionId?.trim() || undefined,
      paymentDate: payload.paymentDate || new Date().toISOString().slice(0, 10),
      notes: payload.notes?.trim() || undefined,
      createdAt: new Date().toISOString(),
    };

    void authedFetch('/api/coaching/payments', {
      method: 'POST',
      body: JSON.stringify(payload),
    })
      .then(async (res) => {
        const data = (await res.json()) as {
          error?: string;
          payment?: CoachingPayment;
          receiptCounter?: number;
        };
        if (!res.ok || !data.payment) {
          toast(data.error || 'Could not record payment.', 'error');
          return;
        }
        setDbState((prev) => ({
          ...prev,
          payments: [data.payment!, ...prev.payments],
          counters: { ...prev.counters, receipt: data.receiptCounter ?? prev.counters.receipt + 1 },
        }));
        const newDue = summary.dueAmount - payload.amount;
        toast(
          newDue === 0
            ? 'Payment recorded — PAID in full.'
            : `Partial payment recorded — ${settings.currencySymbol}${newDue.toLocaleString()} remaining due.`
        );
      })
      .catch(() => {
        toast('Network error while recording payment.', 'error');
      });

    return { ok: true, payment: tempPayment };
  };

  const ensureFeeAndRecordPayment: CoachingContextValue['ensureFeeAndRecordPayment'] = (payload) => {
    const student = students.find((s) => s.id === payload.studentId);
    if (!student) {
      toast('Student not found.', 'error');
      return { ok: false, error: 'Student missing' };
    }
    if (payload.amount <= 0) {
      toast('Enter a valid payment amount.', 'error');
      return { ok: false, error: 'Invalid amount' };
    }

    const tempPayment: CoachingPayment = {
      id: `tmp-${Date.now()}`,
      ownerId,
      receiptNumber: 'PENDING',
      monthlyFeeId: `mf-${student.id}-${payload.monthKey}`,
      studentId: student.id,
      monthKey: payload.monthKey,
      amount: Math.round(payload.amount),
      method: payload.method,
      transactionId: payload.transactionId?.trim() || undefined,
      paymentDate: payload.paymentDate || new Date().toISOString().slice(0, 10),
      notes: payload.notes?.trim() || undefined,
      createdAt: new Date().toISOString(),
    };

    void authedFetch('/api/coaching/payments', {
      method: 'POST',
      body: JSON.stringify(payload),
    })
      .then(async (res) => {
        const data = (await res.json()) as {
          error?: string;
          payment?: CoachingPayment;
          createdFee?: MonthlyFeeRecord | null;
          receiptCounter?: number;
        };
        if (!res.ok || !data.payment) {
          toast(data.error || 'Could not record payment.', 'error');
          return;
        }
        setDbState((prev) => ({
          ...prev,
          monthlyFees: data.createdFee ? [data.createdFee, ...prev.monthlyFees] : prev.monthlyFees,
          payments: [data.payment!, ...prev.payments],
          counters: { ...prev.counters, receipt: data.receiptCounter ?? prev.counters.receipt + 1 },
        }));
        toast(`Payment recorded (${settings.currencySymbol}${payload.amount.toLocaleString()}) — receipt issued.`);
      })
      .catch(() => {
        toast('Network error while recording payment.', 'error');
      });

    return { ok: true, payment: tempPayment };
  };

  const addExpense: CoachingContextValue['addExpense'] = (payload) => {
    if (!payload.title.trim() || payload.amount <= 0) {
      toast('Enter an expense title and positive amount.', 'error');
      return { ok: false, error: 'Invalid expense' };
    }
    void authedFetch('/api/coaching/expenses', {
      method: 'POST',
      body: JSON.stringify(payload),
    })
      .then(async (res) => {
        const data = (await res.json()) as { error?: string; expense?: CoachingExpense };
        if (!res.ok || !data.expense) {
          toast(data.error || 'Could not record expense.', 'error');
          return;
        }
        setDbState((prev) => ({ ...prev, expenses: [data.expense!, ...prev.expenses] }));
        toast('Expense recorded.');
      })
      .catch(() => {
        toast('Network error while recording expense.', 'error');
      });
    return { ok: true };
  };

  const deleteExpense: CoachingContextValue['deleteExpense'] = (id) => {
    setDbState((prev) => ({
      ...prev,
      expenses: prev.expenses.filter((e) => !(e.id === id && e.ownerId === ownerId)),
    }));
    void authedFetch(`/api/coaching/expenses/${encodeURIComponent(id)}`, { method: 'DELETE' })
      .then((res) => {
        if (!res.ok) {
          toast('Could not delete expense.', 'error');
          void loadAll();
        } else {
          toast('Expense deleted.');
        }
      })
      .catch(() => {
        toast('Network error while deleting expense.', 'error');
      });
    return { ok: true };
  };

  const updateSettings: CoachingContextValue['updateSettings'] = (updates) => {
    const merged: CoachingSettings = { ...settings, ...updates, ownerId };
    setDbState((prev) => ({
      ...prev,
      settingsByOwner: { ...prev.settingsByOwner, [ownerId]: merged },
    }));
    void authedFetch('/api/coaching/settings', {
      method: 'PUT',
      body: JSON.stringify(updates),
    })
      .then((res) => {
        if (res.ok) toast('Coaching center settings saved.');
        else toast('Could not save settings.', 'error');
      })
      .catch(() => {
        toast('Network error while saving settings.', 'error');
      });
    return { ok: true };
  };

  const resetCoachingData = () => {
    void loadAll();
    toast('Refreshed data from Supabase.', 'info');
  };

  return (
    <CoachingContext.Provider
      value={{
        ownerId,
        settings,
        batches,
        students,
        monthlyFees,
        feeSummaries,
        payments,
        expenses,
        getFeeSummary,
        getStudentFeeSummaries,
        getStudentPayments,
        addStudent,
        updateStudent,
        deleteStudent,
        assignStudentToBatch,
        addBatch,
        updateBatch,
        deleteBatch,
        generateMonthlyFees,
        recordPayment,
        ensureFeeAndRecordPayment,
        addExpense,
        deleteExpense,
        updateSettings,
        resetCoachingData,
      }}
    >
      {children}
    </CoachingContext.Provider>
  );
}

export function useCoaching() {
  const ctx = useContext(CoachingContext);
  if (!ctx) throw new Error('useCoaching must be used inside CoachingProvider');
  return ctx;
}
