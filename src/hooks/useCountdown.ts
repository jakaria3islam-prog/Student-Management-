import { useEffect, useState } from 'react';

export interface CountdownState {
  expired: boolean;
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  formattedBn: string;
  formattedEn: string;
  compact: string;
}

function compute(targetIso: string | null | undefined): CountdownState {
  if (!targetIso) {
    return {
      expired: true,
      days: 0,
      hours: 0,
      minutes: 0,
      seconds: 0,
      formattedBn: '0দিন 00:00:00',
      formattedEn: '0d 00:00:00',
      compact: '0d 00:00:00',
    };
  }
  const diff = Math.max(0, new Date(targetIso).getTime() - Date.now());
  const totalSec = Math.floor(diff / 1000);
  const days = Math.floor(totalSec / 86400);
  const hours = Math.floor((totalSec % 86400) / 3600);
  const minutes = Math.floor((totalSec % 3600) / 60);
  const seconds = totalSec % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  const clock = `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`;
  return {
    expired: diff <= 0,
    days,
    hours,
    minutes,
    seconds,
    formattedBn: `${days}দিন ${clock}`,
    formattedEn: `${days}d ${clock}`,
    compact: `${days}d ${clock}`,
  };
}

export function useCountdown(targetIso: string | null | undefined): CountdownState {
  const [state, setState] = useState<CountdownState>(() => compute(targetIso));

  useEffect(() => {
    setState(compute(targetIso));
    if (!targetIso) return;
    const timer = setInterval(() => {
      setState(compute(targetIso));
    }, 1000);
    return () => clearInterval(timer);
  }, [targetIso]);

  return state;
}
