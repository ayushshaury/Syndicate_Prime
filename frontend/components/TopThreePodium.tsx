import React from 'react';
import Link from 'next/link';
import { Trophy } from 'lucide-react';
import { LeaderboardRow } from '@/lib/types';

export function TopThreePodium({
  rows,
  light = false,
}: {
  rows: LeaderboardRow[];
  light?: boolean;
}) {
  const top3 = rows.slice(0, 3);
  if (top3.length === 0) return null;

  return (
    <div className="grid gap-4 md:grid-cols-3">
      {top3.map((row) => {
        const isFirst = row.rank === 1;
        return (
          <Link
            key={row.teamId}
            href={`/teams/${row.teamSlug}`}
            className={`group relative flex flex-col justify-between p-5 transition-all hover:-translate-y-1 ${
              isFirst
                ? 'sp-hud-glass border-[var(--sp-red)]/60 text-white'
                : light
                ? 'sp-card-light text-[#110b0c]'
                : 'sp-card sp-bracket-tl text-white'
            }`}
          >
            <div className="flex items-center justify-between">
              <span
                className={`font-numeric inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[10px] font-bold uppercase tracking-[0.18em] ${
                  isFirst
                    ? 'bg-[var(--sp-red)] text-white shadow-[0_0_12px_rgba(255,40,70,0.55)]'
                    : 'border border-[var(--sp-line)] bg-[#080607] text-[#ffb020]'
                }`}
              >
                {isFirst && <Trophy className="h-3 w-3" />}
                Rank #{row.rank}
              </span>
              <span className="font-numeric text-xs font-bold uppercase tracking-widest text-[var(--sp-muted)]">
                [{row.teamTag}]
              </span>
            </div>

            <div className="mt-5">
              <h3
                className="text-xl font-bold uppercase tracking-[0.06em] transition-colors group-hover:text-[var(--sp-red)]"
                style={{ fontFamily: 'var(--font-heading)' }}
              >
                {row.teamName}
              </h3>
            </div>

            <div className="mt-5 grid grid-cols-3 gap-2 border-t border-white/10 pt-4 text-xs">
              <div>
                <p className="uppercase tracking-wider text-[var(--sp-muted)]">Booyah</p>
                <p className="font-numeric mt-0.5 text-base font-bold">{row.booyahs}</p>
              </div>
              <div>
                <p className="uppercase tracking-wider text-[var(--sp-muted)]">Kills</p>
                <p className="font-numeric mt-0.5 text-base font-bold">{row.kills}</p>
              </div>
              <div className="text-right">
                <p className="uppercase tracking-wider text-[var(--sp-muted)]">Points</p>
                <p className="font-numeric mt-0.5 text-xl font-bold text-[var(--sp-red)]">
                  {row.totalPoints}
                </p>
              </div>
            </div>
          </Link>
        );
      })}
    </div>
  );
}
