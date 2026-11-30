'use client';

import React, { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, Shield } from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { SAMPLE_TEAMS } from '@/lib/sampleData';
import { Team } from '@/lib/types';

export default function TeamProfilePage() {
  const params = useParams<{ slug: string }>();
  const [team, setTeam] = useState<Team | null>(
    SAMPLE_TEAMS.find((t) => t.slug === params?.slug) || null
  );

  useEffect(() => {
    if (!params?.slug) return;
    apiFetch<{ team: Team }>(`/teams/${params.slug}`)
      .then((res) => {
        if (res.team) setTeam(res.team);
      })
      .catch(() => {});
  }, [params?.slug]);

  if (!team) {
    return (
      <div className="sp-container py-20 text-center text-[var(--sp-muted)]">
        Team not found.
      </div>
    );
  }

  return (
    <div className="sp-container py-14">
      <Link
        href="/teams"
        className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[var(--sp-muted)] hover:text-white"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        All Teams
      </Link>

      <div className="mt-6 flex items-center gap-5 border-b border-[var(--sp-line)] pb-8">
        <span className="inline-flex h-20 w-24 items-center justify-center border border-[var(--sp-red)] bg-[var(--sp-panel)] font-numeric text-2xl font-bold text-[var(--sp-red)]">
          {team.tag}
        </span>
        <div>
          <h1 className="font-display text-4xl text-white md:text-5xl">
            {team.name}
          </h1>
          <p className="mt-1 text-sm text-[var(--sp-muted)]">
            Region: {team.region}
          </p>
        </div>
      </div>

      <div className="mt-10">
        <h2 className="font-display text-2xl text-white">Active Roster</h2>
        {team.roster && team.roster.length > 0 ? (
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {team.roster.map((player) => (
              <div key={player.id} className="sp-card p-5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-[var(--sp-red)]">
                    {player.role} {player.isSub ? '(Sub)' : ''}
                  </span>
                  <Shield className="h-4 w-4 text-[var(--sp-muted)]" />
                </div>
                <p className="mt-2 text-lg font-bold text-white">{player.ign}</p>
                <p className="font-numeric mt-1 text-xs text-[var(--sp-muted)]">
                  UID: {player.ffUid}
                </p>
              </div>
            ))}
          </div>
        ) : (
          <div className="sp-card mt-4 p-6 text-sm text-[var(--sp-muted)]">
            Public roster details will appear once verified for an active tournament.
          </div>
        )}
      </div>
    </div>
  );
}
