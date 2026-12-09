'use client';

import React, { useEffect, useState } from 'react';
import { Crown, RefreshCw, Skull } from 'lucide-react';
import { PoolLeaderboardView } from '@/components/PoolLeaderboardView';
import { GrandFinalsLeaderboard } from '@/components/GrandFinalsLeaderboard';
import { LockedLeaderboardView } from '@/components/LockedLeaderboardView';
import { PageShell } from '@/components/PageShell';
import { Scroll3DReveal } from '@/components/Scroll3D';
import { apiFetch } from '@/lib/api';
import { LeaderboardRow, PoolLeaderboard } from '@/lib/types';

interface TopPlayer {
  playerId: string;
  ign: string;
  realName?: string;
  teamName: string;
  teamTag: string;
  teamSlug: string;
  kills: number;
  damage: number;
  matchesPlayed: number;
}

interface LeaderboardEventOption {
  id: string;
  title: string;
  slug: string;
  status: string;
}

export default function LeaderboardPage() {
  const [eventsList, setEventsList] = useState<LeaderboardEventOption[]>([]);
  const [eventSlug, setEventSlug] = useState('');
  const [eventTitle, setEventTitle] = useState('');
  const [leaderboardPublished, setLeaderboardPublished] = useState(false);
  const [rows, setRows] = useState<LeaderboardRow[]>([]);
  const [poolLeaderboards, setPoolLeaderboards] = useState<PoolLeaderboard[]>([]);
  const [defaultPool, setDefaultPool] = useState('all');
  const [topPlayers, setTopPlayers] = useState<TopPlayer[]>([]);
  const [scope, setScope] = useState<'day-1' | 'day-2'>('day-2');
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const evParam = params.get('event') || params.get('eventSlug') || '';
    const poolParam = params.get('pool') || '';
    if (evParam) setEventSlug(evParam);
    if (poolParam) {
      setDefaultPool(poolParam);
      setScope('day-1');
    }
  }, []);

  const loadLeaderboard = async (selectedScope = scope, selectedEvent = eventSlug) => {
    setRefreshing(true);
    try {
      const qs = new URLSearchParams({ scope: selectedScope });
      if (selectedEvent) qs.set('eventSlug', selectedEvent);

      const res = await apiFetch<{
        event: { title: string; slug: string; leaderboardPublished?: boolean } | null;
        events?: LeaderboardEventOption[];
        leaderboardPublished?: boolean;
        rows?: LeaderboardRow[];
        poolLeaderboards?: PoolLeaderboard[];
        topPlayers?: TopPlayer[];
        dbConnected: boolean;
      }>(`/leaderboard?${qs.toString()}`);
      if (res.dbConnected) {
        if (res.events) setEventsList(res.events);
        if (res.event) {
          setEventTitle(res.event.title);
          const published = Boolean(
            res.leaderboardPublished ?? res.event.leaderboardPublished
          );
          setLeaderboardPublished(published);
          setRows(published ? res.rows || [] : []);
          setPoolLeaderboards(published ? res.poolLeaderboards || [] : []);
          setTopPlayers(published ? res.topPlayers || [] : []);
          if (!selectedEvent && res.event.slug) {
            setEventSlug(res.event.slug);
          }
        } else {
          setEventTitle('');
          setLeaderboardPublished(false);
          setRows([]);
          setPoolLeaderboards([]);
          setTopPlayers([]);
        }
      }
    } catch {
      // keep current state on transient refresh error
    } finally {
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadLeaderboard(scope, eventSlug);
    const interval = setInterval(() => loadLeaderboard(scope, eventSlug), 15000);
    const onFocusOrShow = () => {
      if (!document.hidden) loadLeaderboard(scope, eventSlug);
    };
    window.addEventListener('focus', onFocusOrShow);
    document.addEventListener('visibilitychange', onFocusOrShow);
    return () => {
      clearInterval(interval);
      window.removeEventListener('focus', onFocusOrShow);
      document.removeEventListener('visibilitychange', onFocusOrShow);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scope, eventSlug]);

  return (
    <PageShell>
      <div className="sp-container py-14">
        <Scroll3DReveal>
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <div className="sp-eyebrow text-[var(--sp-red)]">
                <span className="sp-live-dot" />
                <span>Standings</span>
              </div>
              <h1 className="font-heading mt-2 text-4xl text-[#f3dcdc] md:text-6xl">
                LIVE <span className="text-[var(--sp-red)]">LEADERBOARD</span>
              </h1>
              <p className="mt-2 text-sm text-[var(--sp-muted)]">{eventTitle}</p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {eventsList.length > 1 && (
                <select
                  value={eventSlug}
                  onChange={(e) => setEventSlug(e.target.value)}
                  className="rounded-full border border-white/15 bg-[#080607]/85 px-4 py-2 text-xs font-bold uppercase tracking-[0.12em] text-white focus:border-[var(--sp-red)]"
                >
                  {eventsList.map((ev) => (
                    <option key={ev.id} value={ev.slug}>
                      {ev.title}
                    </option>
                  ))}
                </select>
              )}

              <button
                type="button"
                onClick={() => loadLeaderboard(scope, eventSlug)}
                className="sp-btn-secondary !rounded-full !py-2 !px-4 !text-xs"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />
                Refresh
              </button>
            </div>
          </div>

          {/* Two Stage Sections: Grand Finals (Default) & Qualifiers */}
          <div className="mt-8 flex flex-wrap items-center gap-3 border-b border-white/10 pb-4">
            <button
              type="button"
              onClick={() => setScope('day-2')}
              className={`inline-flex cursor-pointer items-center gap-2 rounded-full px-5 py-2 text-xs font-bold uppercase tracking-[0.18em] transition-all ${
                scope === 'day-2'
                  ? 'sp-clay-pill'
                  : 'border border-[#780e1c]/60 bg-[#120407] text-white/85 hover:border-[var(--sp-red)] hover:text-white'
              }`}
            >
              <Crown className="h-3.5 w-3.5" />
              Grand Finals
            </button>

            <button
              type="button"
              onClick={() => setScope('day-1')}
              className={`inline-flex cursor-pointer items-center gap-2 rounded-full px-5 py-2 text-xs font-bold uppercase tracking-[0.18em] transition-all ${
                scope === 'day-1'
                  ? 'sp-clay-pill'
                  : 'border border-white/15 bg-[#0a0406] text-[var(--sp-muted)] hover:border-[var(--sp-red)]/60 hover:text-white'
              }`}
            >
              <Skull className="h-3.5 w-3.5" />
              Qualifiers &middot; Pool A / B / C
            </button>
          </div>
        </Scroll3DReveal>

        {!leaderboardPublished ? (
          <div className="mt-8">
            <LockedLeaderboardView />
          </div>
        ) : scope === 'day-2' ? (
          rows.length === 0 ? (
            <div className="mt-8">
              <LockedLeaderboardView
                eyebrow="Grand Finals · Tonight 7:00 PM"
                leadText="ONLY 12"
                fracturedWord="SURVIVED."
                bleedingLine="The Throne Is Sealed In Blood."
                tagline={
                  <>
                    12 finalists enter tonight&apos;s{' '}
                    <span className="font-semibold not-italic text-[#c9142b] drop-shadow-[0_0_12px_rgba(180,0,24,0.65)]">
                      bloodbath
                    </span>
                    . Live Grand Finals standings unlock{' '}
                    <span className="font-semibold text-[#ede4dc]">
                      when the first drop turns red.
                    </span>
                  </>
                }
              />
            </div>
          ) : (
            <div className="mt-8">
              <GrandFinalsLeaderboard rows={rows} topPlayers={topPlayers} />
            </div>
          )
        ) : (
          <div className="mt-8">
            <PoolLeaderboardView
              poolLeaderboards={poolLeaderboards}
              rows={rows}
              topPlayers={topPlayers}
              searchable
              defaultPool={defaultPool}
            />
          </div>
        )}
      </div>
    </PageShell>
  );
}
