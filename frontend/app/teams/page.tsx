'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Search } from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { SAMPLE_TEAMS } from '@/lib/sampleData';
import { Team } from '@/lib/types';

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
    <div className="sp-container py-14">
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <span className="sp-eyebrow">Verified Rosters</span>
          <h1 className="font-display mt-2 text-5xl text-white md:text-6xl">
            Approved Teams
          </h1>
        </div>
        <div className="relative w-full md:w-72">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--sp-muted)]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search team name or tag..."
            className="w-full border border-[var(--sp-line)] bg-[var(--sp-panel)] py-2.5 pl-9 pr-3 text-sm text-white"
          />
        </div>
      </div>

      <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {filtered.map((team) => (
          <Link
            key={team.id}
            href={`/teams/${team.slug}`}
            className="sp-card flex items-center justify-between p-5"
          >
            <div className="flex items-center gap-3.5">
              <span className="inline-flex h-12 w-14 items-center justify-center border border-[var(--sp-line)] bg-[var(--sp-black)] font-numeric text-base font-bold text-[var(--sp-red)]">
                {team.tag}
              </span>
              <div>
                <h2 className="font-semibold text-white">{team.name}</h2>
                <p className="text-xs text-[var(--sp-muted)]">{team.region}</p>
              </div>
            </div>
            <ArrowRight className="h-4 w-4 text-[var(--sp-muted)]" />
          </Link>
        ))}
      </div>
    </div>
  );
}
