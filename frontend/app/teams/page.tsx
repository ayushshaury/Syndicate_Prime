'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Crown, Lock, Search } from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { Team } from '@/lib/types';
import { PageShell } from '@/components/PageShell';
import { Scroll3DGrid, Scroll3DReveal, Tilt3DCard } from '@/components/Scroll3D';

export default function TeamsPage() {
  const [teams, setTeams] = useState<Team[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  useEffect(() => {
    apiFetch<{ teams: Team[]; dbConnected: boolean }>('/teams')
      .then((res) => {
        if (res.dbConnected) {
          setTeams(res.teams || []);
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const filtered = teams.filter(
    (t) =>
      !search.trim() ||
      t.name.toLowerCase().includes(search.toLowerCase()) ||
      t.tag.toLowerCase().includes(search.toLowerCase()) ||
      (t.leaderName || '').toLowerCase().includes(search.toLowerCase())
  );

  return (
    <PageShell>
      <div className="sp-container py-14">
        <Scroll3DReveal>
          <div className="flex flex-col gap-4 border-b border-[var(--sp-line)] pb-6 md:flex-row md:items-end md:justify-between">
            <div>
              <span className="sp-eyebrow text-[#ffb020]">Published Rosters</span>
              <h1 className="font-heading mt-2 text-4xl text-[#f3dcdc] md:text-6xl">
                APPROVED <span className="text-[var(--sp-red)]">TEAMS</span>
              </h1>
            </div>
            <div className="relative w-full md:w-72">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--sp-muted)]" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search team name, tag or leader..."
                className="w-full rounded-full border border-[var(--sp-red)]/30 bg-white/[0.04] py-2.5 pl-10 pr-4 text-sm text-white placeholder:text-[var(--sp-muted)] focus:border-[var(--sp-red)]"
              />
            </div>
          </div>
        </Scroll3DReveal>

        {loading ? (
          <div className="sp-hud-glass mt-10 p-10 text-center text-sm text-[var(--sp-muted)]">
            Loading approved teams...
          </div>
        ) : filtered.length === 0 ? (
          <div className="sp-hud-glass mt-10 p-10 text-center">
            <Lock className="mx-auto h-7 w-7 text-[#ffb020]" />
            <h2 className="font-heading mt-3 text-2xl text-white">
              {teams.length === 0
                ? 'ROSTERS PENDING ADMIN PUBLICATION'
                : 'NO MATCHING PUBLISHED SQUADS'}
            </h2>
            <p className="mx-auto mt-2 max-w-xl text-sm text-[var(--sp-muted)]">
              {teams.length === 0
                ? 'Verified squad cards remain in private review until tournament admins publish them for the live event.'
                : 'Try adjusting your team name, tag, or leader search query.'}
            </p>
          </div>
        ) : (
          <Scroll3DGrid className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((team) => (
              <Tilt3DCard key={team.id}>
                <Link
                  href={`/teams/${team.slug}`}
                  className="sp-card sp-bracket-tl flex items-center justify-between p-5"
                >
                  <div className="flex min-w-0 items-center gap-3.5">
                    <span className="inline-flex h-12 w-14 shrink-0 items-center justify-center rounded border border-[var(--sp-red)]/40 bg-[#080607] font-numeric text-base font-bold text-[var(--sp-red)]">
                      {team.tag}
                    </span>
                    <div className="min-w-0">
                      <h2 className="truncate font-semibold text-white">{team.name}</h2>
                      <p className="mt-0.5 flex items-center gap-1.5 truncate text-xs text-[#ffb020]">
                        {team.leaderName ? (
                          <>
                            <Crown className="h-3 w-3 shrink-0" />
                            <span>Leader: {team.leaderName}</span>
                          </>
                        ) : (
                          <span>{team.region}</span>
                        )}
                      </p>
                    </div>
                  </div>
                  <ArrowRight className="ml-2 h-4 w-4 shrink-0 text-[var(--sp-muted)]" />
                </Link>
              </Tilt3DCard>
            ))}
          </Scroll3DGrid>
        )}
      </div>
    </PageShell>
  );
}
