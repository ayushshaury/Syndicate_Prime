'use client';

import React, { useEffect, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { PoolLeaderboardView } from '@/components/PoolLeaderboardView';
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
  const [scope, setScope] = useState('overall');
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const evParam = params.get('event') || params.get('eventSlug') || '';
    const poolParam = params.get('pool') || '';
    if (evParam) setEventSlug(evParam);
    if (poolParam) setDefaultPool(poolParam);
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
                onClick={() => loadLeaderboard(scope, eventSlug)}
                className="sp-btn-secondary !rounded-full !py-2 !px-4 !text-xs"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />
                Refresh
              </button>
            </div>
          </div>
        </Scroll3DReveal>

        {leaderboardPublished ? (
          <>
            <Scroll3DReveal delay={0.08} className="mt-8">
              <PoolLeaderboardView
                poolLeaderboards={poolLeaderboards}
                rows={rows}
                searchable
                defaultPool={defaultPool}
              />
            </Scroll3DReveal>

            {topPlayers.length > 0 && (
              <Scroll3DReveal delay={0.18} className="mt-12">
                <h2 className="font-heading text-2xl text-white">
                  TOP <span className="text-[var(--sp-red)]">FRAGGERS</span>
                </h2>
                <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
                  {topPlayers.slice(0, 5).map((p, idx) => (
                    <div key={p.playerId} className="sp-card sp-bracket-tl p-4">
                      <div className="flex items-center justify-between text-xs">
                        <span
                          className={`font-numeric font-bold ${
                            idx === 0 ? 'text-[var(--sp-red)]' : 'text-white'
                          }`}
                        >
                          #{idx + 1}
                        </span>
                        <span className="font-numeric text-[var(--sp-muted)]">
                          [{p.teamTag}]
                        </span>
                      </div>
                      <p className="mt-2 truncate font-bold text-white">{p.ign}</p>
                      {p.realName && p.realName.toLowerCase() !== p.ign.toLowerCase() && (
                        <p className="truncate text-[11px] text-[var(--sp-muted)]">{p.realName}</p>
                      )}
                      <div className="mt-3 flex items-center justify-between border-t border-white/10 pt-2 font-numeric text-xs">
                        <span className="font-bold text-[var(--sp-red)]">{p.kills} Kills</span>
                        <span className="text-[var(--sp-muted)]">{p.damage} DMG</span>
                      </div>
                    </div>
                  ))}
                </div>
              </Scroll3DReveal>
            )}
          </>
        ) : (
          <Scroll3DReveal delay={0.08} className="mt-8">
            <LockedLeaderboardView />
          </Scroll3DReveal>
        )}
      </div>
    </PageShell>
  );
}
