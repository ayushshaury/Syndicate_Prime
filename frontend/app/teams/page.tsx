'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Crown, RefreshCw, Search, Shield, Trophy } from 'lucide-react';
import { LockedTeamsView } from '@/components/LockedTeamsView';
import { PageShell } from '@/components/PageShell';
import { Scroll3DReveal, Tilt3DCard } from '@/components/Scroll3D';
import { apiFetch } from '@/lib/api';
import { DOMINATION_SERIES_SLUG } from '@/lib/dominationSeries';
import { LeaderboardRow, PoolLeaderboard, Team } from '@/lib/types';

export default function TeamsPage() {
  const [teams, setTeams] = useState<Team[]>([]);
  const [poolLeaderboards, setPoolLeaderboards] = useState<PoolLeaderboard[]>([]);
  const [search, setSearch] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  const loadTeams = useCallback(async () => {
    setRefreshing(true);
    try {
      const [teamsRes, lbRes] = await Promise.allSettled([
        apiFetch<{ teams?: Team[]; dbConnected?: boolean }>('/teams'),
        apiFetch<{
          leaderboardPublished?: boolean;
          poolLeaderboards?: PoolLeaderboard[];
          dbConnected?: boolean;
        }>(`/leaderboard?eventSlug=${DOMINATION_SERIES_SLUG}&scope=overall`),
      ]);
      if (teamsRes.status === 'fulfilled' && teamsRes.value.dbConnected) {
        setTeams(teamsRes.value.teams || []);
      }
      if (lbRes.status === 'fulfilled' && lbRes.value.dbConnected) {
        setPoolLeaderboards(
          lbRes.value.leaderboardPublished ? lbRes.value.poolLeaderboards || [] : []
        );
      }
    } catch {
      // keep current state on transient refresh error
    } finally {
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadTeams();
    const interval = setInterval(loadTeams, 15000);
    const onFocusOrShow = () => {
      if (!document.hidden) loadTeams();
    };
    window.addEventListener('focus', onFocusOrShow);
    document.addEventListener('visibilitychange', onFocusOrShow);
    return () => {
      clearInterval(interval);
      window.removeEventListener('focus', onFocusOrShow);
      document.removeEventListener('visibilitychange', onFocusOrShow);
    };
  }, [loadTeams]);

  const query = search.trim().toLowerCase();

  const finalsQualifiers = useMemo(() => {
    const teamById = new Map(teams.map((t) => [t.id, t]));
    const list: Array<{
      row: LeaderboardRow;
      poolName: string;
      team?: Team;
    }> = [];
    for (const pool of poolLeaderboards) {
      const cut = pool.advancingCount || 4;
      for (const row of pool.rows.slice(0, cut)) {
        list.push({
          row,
          poolName: pool.poolName,
          team: teamById.get(row.teamId),
        });
      }
    }
    if (!query) return list;
    return list.filter(
      ({ row, team }) =>
        row.teamName.toLowerCase().includes(query) ||
        row.teamTag.toLowerCase().includes(query) ||
        (team?.leaderName || '').toLowerCase().includes(query)
    );
  }, [poolLeaderboards, teams, query]);

  const filteredTeams = query
    ? teams.filter(
        (t) =>
          t.name.toLowerCase().includes(query) ||
          t.tag.toLowerCase().includes(query) ||
          (t.leaderName || '').toLowerCase().includes(query)
      )
    : teams;

  return (
    <PageShell>
      <div className="sp-container py-14">
        <Scroll3DReveal>
          <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--sp-line)] pb-6">
            <div>
              <span className="sp-eyebrow text-[#ffb020]">Published Rosters</span>
              <h1 className="font-heading mt-2 text-4xl text-[#f3dcdc] md:text-6xl">
                APPROVED <span className="text-[var(--sp-red)]">TEAMS</span>
              </h1>
            </div>

            {teams.length > 0 && (
              <div className="flex flex-wrap items-center gap-3">
                <label className="relative flex items-center">
                  <Search className="pointer-events-none absolute left-3 h-3.5 w-3.5 text-[var(--sp-muted)]" />
                  <input
                    type="search"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search squad, tag, or leader..."
                    className="rounded-full border border-white/15 bg-white/[0.03] py-2 pl-9 pr-4 text-xs text-white placeholder:text-[var(--sp-muted)] focus:border-[var(--sp-red)] focus:outline-none"
                  />
                </label>

                <button
                  type="button"
                  onClick={loadTeams}
                  disabled={refreshing}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.03] px-3.5 py-2 text-[11px] font-bold uppercase tracking-[0.16em] text-white/80 hover:border-[var(--sp-red)] hover:text-white disabled:opacity-50"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />
                  Sync
                </button>
              </div>
            )}
          </div>
        </Scroll3DReveal>

        <Scroll3DReveal delay={0.05} className="mt-10">
          <div className="mb-4 flex flex-wrap items-end justify-between gap-3 border-b border-[#780e1c]/45 pb-3">
            <div>
              <div className="flex items-center gap-2">
                <span className="sp-blood-dot h-2 w-2 rounded-full bg-[var(--sp-red)]" />
                <span
                  className="text-[11px] font-bold uppercase tracking-[0.22em] text-[var(--sp-red)]"
                  style={{ fontFamily: 'var(--font-cinema)' }}
                >
                  Tonight &middot; 7:00 PM
                </span>
              </div>
              <h2
                className="mt-1 text-2xl font-extrabold uppercase tracking-[0.06em] text-white md:text-3xl"
                style={{ fontFamily: 'var(--font-heading)' }}
              >
                GRAND FINALS <span className="text-[var(--sp-red)]">QUALIFIERS</span>
              </h2>
            </div>
            <span className="font-numeric inline-flex items-center gap-1.5 rounded-full border border-[var(--sp-red)]/50 bg-[#1a0509] px-3 py-1 text-[10px] font-bold uppercase tracking-[0.18em] text-white">
              <Trophy className="h-3.5 w-3.5 text-[var(--sp-red)]" />
              {finalsQualifiers.length}/12 Playing Finals
            </span>
          </div>

          {finalsQualifiers.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[#780e1c]/45 bg-[#090405]/70 px-6 py-8 text-center">
              <p className="text-sm font-semibold text-white">
                Grand Finals Lineup Locking Soon
              </p>
              <p className="mt-1 text-xs text-[var(--sp-muted)]">
                The Top 4 squads from Pool A, Pool B, and Pool C playing in tonight&apos;s 7:00 PM
                Grand Finals will appear here once the Qualifier leaderboard is published.
              </p>
            </div>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {finalsQualifiers.map(({ row, poolName, team }) => (
                <Link
                  key={`finals-${row.teamId}`}
                  href={`/teams/${row.teamSlug}`}
                  className="sp-survivor-glass group flex items-center justify-between rounded-xl border border-[var(--sp-red)]/45 p-4 transition-all duration-300 hover:-translate-y-1 hover:border-[var(--sp-red)]"
                >
                  <div className="flex min-w-0 items-center gap-3.5">
                    <span className="inline-flex h-12 w-14 shrink-0 items-center justify-center rounded border border-[var(--sp-red)]/55 bg-black/70 font-numeric text-base font-bold text-[var(--sp-red)]">
                      {row.teamTag}
                    </span>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-[var(--sp-red)]">
                          {poolName} #{row.rank}
                        </span>
                        <span className="inline-flex items-center gap-1 text-[9px] font-bold uppercase tracking-[0.16em] text-white/75">
                          <span className="sp-blood-dot h-1.5 w-1.5 rounded-full bg-[var(--sp-red)]" />
                          Finals
                        </span>
                      </div>
                      <p className="mt-0.5 truncate font-semibold text-white group-hover:text-[#ffd6dc]">
                        {row.teamName}
                      </p>
                      <p className="mt-0.5 truncate text-[11px] text-[var(--sp-muted)]">
                        {team?.leaderName ? `Leader: ${team.leaderName} · ` : ''}
                        <span className="font-numeric text-white/90">{row.totalPoints} PTS</span>
                      </p>
                    </div>
                  </div>
                  <ArrowRight className="ml-2 h-4 w-4 shrink-0 text-[var(--sp-red)] transition-transform group-hover:translate-x-1" />
                </Link>
              ))}
            </div>
          )}
        </Scroll3DReveal>

        <Scroll3DReveal delay={0.08} className="mt-10">
          {teams.length === 0 ? (
            <LockedTeamsView />
          ) : filteredTeams.length === 0 ? (
            <div className="sp-card p-10 text-center text-sm text-[var(--sp-muted)]">
              No published squads match &ldquo;{search}&rdquo;.
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {filteredTeams.map((team) => (
                <Tilt3DCard key={team.id}>
                  <Link
                    href={`/teams/${team.slug}`}
                    className="sp-card sp-bracket-tl flex h-full items-center justify-between p-5"
                  >
                    <div className="flex min-w-0 items-center gap-3.5">
                      <span className="inline-flex h-12 w-14 shrink-0 items-center justify-center rounded border border-[var(--sp-red)]/40 bg-[#080607] font-numeric text-base font-bold text-[var(--sp-red)]">
                        {team.tag}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-white">{team.name}</p>
                        <p className="mt-0.5 flex items-center gap-1.5 truncate text-xs text-[#ffb020]">
                          {team.leaderName ? (
                            <>
                              <Crown className="h-3 w-3 shrink-0" />
                              <span>Leader: {team.leaderName}</span>
                            </>
                          ) : (
                            <>
                              <Shield className="h-3 w-3 shrink-0" />
                              <span>{team.region || 'India'}</span>
                            </>
                          )}
                        </p>
                        {team.groupNo ? (
                          <p className="mt-1 text-[10px] font-bold uppercase tracking-[0.14em] text-[var(--sp-muted)]">
                            Pool {String.fromCharCode(64 + team.groupNo)}
                            {team.slotNo ? ` · Slot #${team.slotNo}` : ''}
                          </p>
                        ) : null}
                      </div>
                    </div>
                    <ArrowRight className="ml-2 h-4 w-4 shrink-0 text-[var(--sp-muted)]" />
                  </Link>
                </Tilt3DCard>
              ))}
            </div>
          )}
        </Scroll3DReveal>
      </div>
    </PageShell>
  );
}
