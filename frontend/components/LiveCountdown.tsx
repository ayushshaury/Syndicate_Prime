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
    { label: 'D', value: timeLeft.days, live: false },
    { label: 'H', value: timeLeft.hours, live: false },
    { label: 'M', value: timeLeft.minutes, live: false },
    { label: 'S', value: timeLeft.seconds, live: true },
  ];

  return (
    <div className="inline-flex flex-wrap items-center gap-3">
      {label && (
        <span
          className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#b81c30]"
          style={{ fontFamily: 'var(--font-cinema)' }}
        >
          {label}
        </span>
      )}
      <div className="flex items-center gap-1.5">
        {units.map((u, idx) => (
          <React.Fragment key={u.label}>
            <div
              className={`relative flex items-baseline gap-1 overflow-hidden rounded border px-2.5 py-1.5 ${
                u.live
                  ? 'border-[#b80c24]/85 bg-gradient-to-b from-[#2b050b] via-[#120306] to-[#050102] shadow-[0_0_20px_rgba(165,0,24,0.45)]'
                  : 'border-[#610b16]/65 bg-gradient-to-b from-[#170508] via-[#0b0305] to-[#040102] shadow-[inset_0_1px_0_rgba(255,215,210,0.09)]'
              }`}
            >
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-0 h-[1px] bg-gradient-to-r from-transparent via-[#c9142b]/80 to-transparent"
              />
              <span
                className={`text-sm font-bold tabular-nums ${
                  u.live
                    ? 'text-[#ff2846] drop-shadow-[0_0_10px_rgba(232,28,54,0.85)]'
                    : 'text-[#f2eae3]'
                }`}
                style={{ fontFamily: 'var(--font-cinema)' }}
              >
                {String(u.value).padStart(2, '0')}
              </span>
              <span className="text-[9px] font-bold tracking-[0.14em] text-[#9e1b2c]">
                {u.label}
              </span>
            </div>
            {idx < units.length - 1 && (
              <span className="text-xs font-bold text-[#780e1c]">:</span>
            )}
          </React.Fragment>
        ))}
      </div>
    </div>
  );
}
