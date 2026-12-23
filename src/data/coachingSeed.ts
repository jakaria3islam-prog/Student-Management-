import type { CoachingDatabase } from '../types/coaching';

export function formatMonthLabel(monthKey: string): string {
  const [y, m] = monthKey.split('-').map(Number);
  if (!y || !m) return monthKey;
  const date = new Date(y, m - 1, 1);
  return date.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
}

export function createInitialCoachingSeed(): CoachingDatabase {
  return {
    batches: [],
    students: [],
    monthlyFees: [],
    payments: [],
    expenses: [],
    settingsByOwner: {},
    counters: {
      student: 0,
      receipt: 0,
    },
  };
}
