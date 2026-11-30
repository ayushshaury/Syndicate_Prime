'use client';

import React, { useEffect, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { LeaderboardTable } from '@/components/LeaderboardTable';
import { TopThreePodium } from '@/components/TopThreePodium';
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
    <div className="sp-container py-14">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="sp-eyebrow">
            <span className="sp-live-dot" />
            <span>Standings</span>
          </div>
          <h1 className="font-display mt-2 text-5xl text-white md:text-6xl">
            Leaderboard
          </h1>
          <p className="mt-2 text-sm text-[var(--sp-muted)]">{eventTitle}</p>
        </div>

        <div className="flex items-center gap-3">
          <select
            value={scope}
            onChange={(e) => setScope(e.target.value)}
            className="border border-[var(--sp-line)] bg-[var(--sp-panel)] px-3.5 py-2 text-xs font-bold uppercase tracking-wider text-white"
          >
            <option value="overall">Overall Standings</option>
            <option value="day-1">Day 1</option>
            <option value="day-2">Day 2</option>
          </select>

          <button
            type="button"
            onClick={() => loadLeaderboard(scope)}
            className="sp-btn-secondary !py-2 !px-3.5 !text-xs"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>
      </div>

      <div className="mt-8">
        <TopThreePodium rows={rows} />
      </div>

      <div className="mt-8">
        <LeaderboardTable rows={rows} searchable />
      </div>
    </div>
  );
}
