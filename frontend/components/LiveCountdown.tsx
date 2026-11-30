'use client';

import React, { useEffect, useState } from 'react';

interface TimeLeft {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
}

function getTimeLeft(targetIso: string): TimeLeft {
  const diff = Math.max(0, new Date(targetIso).getTime() - Date.now());
  return {
    days: Math.floor(diff / (1000 * 60 * 60 * 24)),
    hours: Math.floor((diff / (1000 * 60 * 60)) % 24),
    minutes: Math.floor((diff / (1000 * 60)) % 60),
    seconds: Math.floor((diff / 1000) % 60),
  };
}

export function LiveCountdown({
  targetDate,
  label = 'Next Kickoff In',
}: {
  targetDate: string;
  label?: string;
}) {
  const [timeLeft, setTimeLeft] = useState<TimeLeft>(() => getTimeLeft(targetDate));

  useEffect(() => {
    const id = setInterval(() => {
      setTimeLeft(getTimeLeft(targetDate));
    }, 1000);
    return () => clearInterval(id);
  }, [targetDate]);

  const units = [
    { label: 'D', value: timeLeft.days },
    { label: 'H', value: timeLeft.hours },
    { label: 'M', value: timeLeft.minutes },
    { label: 'S', value: timeLeft.seconds },
  ];

  return (
    <div className="inline-flex flex-wrap items-center gap-3">
      <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-[var(--sp-muted)]">
        {label}
      </span>
      <div className="flex items-center gap-1.5">
        {units.map((u, idx) => (
          <React.Fragment key={u.label}>
            <div className="flex items-baseline gap-1 border border-[var(--sp-line)] bg-[var(--sp-black)] px-2.5 py-1">
              <span className="font-numeric text-sm font-bold text-white">
                {String(u.value).padStart(2, '0')}
              </span>
              <span className="text-[10px] font-bold text-[var(--sp-red)]">
                {u.label}
              </span>
            </div>
            {idx < units.length - 1 && (
              <span className="font-numeric text-xs text-[var(--sp-line)]">:</span>
            )}
          </React.Fragment>
        ))}
      </div>
    </div>
  );
}
