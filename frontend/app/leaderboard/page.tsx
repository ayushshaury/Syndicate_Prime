'use client';

import React, { useEffect, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { LeaderboardTable } from '@/components/LeaderboardTable';
import { TopThreePodium } from '@/components/TopThreePodium';
import { PageShell } from '@/components/PageShell';
import { Scroll3DReveal } from '@/components/Scroll3D';
import { apiFetch } from '@/lib/api';
import { SAMPLE_LEADERBOARD } from '@/lib/sampleData';
import { LeaderboardRow } from '@/lib/types';

export default function LeaderboardPage() {
  const [rows, setRows] = useState<LeaderboardRow[]>(SAMPLE_LEADERBOARD);
  const [eventTitle, setEventTitle] = useState('Crimson Clash Invitational');
  const [scope, setScope] = useState('overall');
  const [refreshing, setRefreshing] = useState(false);

  const loadLeaderboard = async (selectedScope = scope) => {
    setRefreshing(true);
    try {
      const res = await apiFetch<{
        event: { title: string } | null;
        rows: LeaderboardRow[];
        dbConnected: boolean;
      }>(`/leaderboard?scope=${selectedScope}`);
      if (res.dbConnected && res.event) {
        setEventTitle(res.event.title);
        setRows(res.rows);
      }
    } catch {
      // keep sample preview
    } finally {
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadLeaderboard(scope);
    const interval = setInterval(() => loadLeaderboard(scope), 15000);
    return () => clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scope]);

  return (
    <PageShell>
      <div className="sp-container py-14">
        <Scroll3DReveal>
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <div className="sp-eyebrow text-[#ffb020]">
                <span className="sp-live-dot" />
                <span>02 // Standings</span>
              </div>
              <h1 className="font-heading mt-2 text-4xl text-[#f3dcdc] md:text-6xl">
                LIVE <span className="text-[var(--sp-red)]">LEADERBOARD</span>
              </h1>
              <p className="mt-2 text-sm text-[var(--sp-muted)]">{eventTitle}</p>
            </div>

            <div className="flex items-center gap-3">
              <select
                value={scope}
                onChange={(e) => setScope(e.target.value)}
                className="rounded-full border border-[var(--sp-red)]/35 bg-[#080607]/85 px-4 py-2 text-xs font-bold uppercase tracking-[0.16em] text-white focus:border-[var(--sp-red)]"
              >
                <option value="overall">Overall Standings</option>
                <option value="day-1">Day 1</option>
                <option value="day-2">Day 2</option>
              </select>

              <button
                type="button"
                onClick={() => loadLeaderboard(scope)}
                className="sp-btn-secondary !rounded-full !py-2 !px-4 !text-xs"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />
                Refresh
              </button>
            </div>
          </div>
        </Scroll3DReveal>

        <Scroll3DReveal delay={0.08} className="mt-8">
          <TopThreePodium rows={rows} />
        </Scroll3DReveal>

        <Scroll3DReveal delay={0.14} className="mt-8">
          <LeaderboardTable rows={rows} searchable />
        </Scroll3DReveal>
      </div>
    </PageShell>
  );
}
