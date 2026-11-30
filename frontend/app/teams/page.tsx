'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Search } from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { SAMPLE_TEAMS } from '@/lib/sampleData';
import { Team } from '@/lib/types';
import { PageShell } from '@/components/PageShell';
import { Scroll3DGrid, Scroll3DReveal, Tilt3DCard } from '@/components/Scroll3D';

export default function TeamsPage() {
  const [teams, setTeams] = useState<Team[]>(SAMPLE_TEAMS);
  const [search, setSearch] = useState('');

  useEffect(() => {
    apiFetch<{ teams: Team[]; dbConnected: boolean }>('/teams')
      .then((res) => {
        if (res.dbConnected && res.teams.length > 0) {
          setTeams(res.teams);
        }
      })
      .catch(() => {});
  }, []);

  const filtered = teams.filter(
    (t) =>
      !search.trim() ||
      t.name.toLowerCase().includes(search.toLowerCase()) ||
      t.tag.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <PageShell>
      <div className="sp-container py-14">
        <Scroll3DReveal>
          <div className="flex flex-col gap-4 border-b border-[var(--sp-line)] pb-6 md:flex-row md:items-end md:justify-between">
            <div>
              <span className="sp-eyebrow text-[#ffb020]">03 // Verified Rosters</span>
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
                placeholder="Search team name or tag..."
                className="w-full rounded-full border border-[var(--sp-red)]/30 bg-white/[0.04] py-2.5 pl-10 pr-4 text-sm text-white placeholder:text-[var(--sp-muted)] focus:border-[var(--sp-red)]"
              />
            </div>
          </div>
        </Scroll3DReveal>

        <Scroll3DGrid className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((team) => (
            <Tilt3DCard key={team.id}>
              <Link
                href={`/teams/${team.slug}`}
                className="sp-card sp-bracket-tl flex items-center justify-between p-5"
              >
                <div className="flex items-center gap-3.5">
                  <span className="inline-flex h-12 w-14 items-center justify-center rounded border border-[var(--sp-red)]/40 bg-[#080607] font-numeric text-base font-bold text-[var(--sp-red)]">
                    {team.tag}
                  </span>
                  <div>
                    <h2 className="font-semibold text-white">{team.name}</h2>
                    <p className="text-xs text-[#ffb020]">{team.region}</p>
                  </div>
                </div>
                <ArrowRight className="h-4 w-4 text-[var(--sp-muted)]" />
              </Link>
            </Tilt3DCard>
          ))}
        </Scroll3DGrid>
      </div>
    </PageShell>
  );
}
