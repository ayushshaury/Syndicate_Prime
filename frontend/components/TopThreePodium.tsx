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
            className={`group relative flex flex-col justify-between border p-5 transition-all hover:-translate-y-0.5 ${
              isFirst
                ? 'border-[var(--sp-red)] bg-[#111111] text-white'
                : light
                ? 'border-[#d8d3d3] bg-white text-[#111111] hover:border-[var(--sp-red)]'
                : 'border-[var(--sp-line)] bg-[var(--sp-panel)] text-white hover:border-[var(--sp-red)]'
            }`}
          >
            <div className="flex items-center justify-between">
              <span
                className={`font-numeric inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-bold uppercase tracking-wider ${
                  isFirst
                    ? 'bg-[var(--sp-red)] text-white'
                    : light
                    ? 'bg-[#111111] text-white'
                    : 'bg-[var(--sp-black)] text-[var(--sp-red)] border border-[var(--sp-line)]'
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
              <h3 className="font-heading text-2xl tracking-wide group-hover:text-[var(--sp-red)]">
                {row.teamName}
              </h3>
            </div>

            <div className="mt-5 grid grid-cols-3 gap-2 border-t border-current/15 pt-4 text-xs">
              <div>
                <p className="uppercase tracking-wider opacity-65">Booyah</p>
                <p className="font-numeric mt-0.5 text-base font-bold">{row.booyahs}</p>
              </div>
              <div>
                <p className="uppercase tracking-wider opacity-65">Kills</p>
                <p className="font-numeric mt-0.5 text-base font-bold">{row.kills}</p>
              </div>
              <div className="text-right">
                <p className="uppercase tracking-wider opacity-65">Points</p>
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
