'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Crown, RefreshCw, Search, Shield } from 'lucide-react';
import { LockedTeamsView } from '@/components/LockedTeamsView';
import { PageShell } from '@/components/PageShell';
import { Scroll3DReveal, Tilt3DCard } from '@/components/Scroll3D';
import { apiFetch } from '@/lib/api';
import { Team } from '@/lib/types';

export default function TeamsPage() {
  const [teams, setTeams] = useState<Team[]>([]);
  const [search, setSearch] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  const loadTeams = useCallback(async () => {
    setRefreshing(true);
    try {
      const res = await apiFetch<{ teams?: Team[]; dbConnected?: boolean }>('/teams');
      if (res.dbConnected) {
        setTeams(res.teams || []);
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
