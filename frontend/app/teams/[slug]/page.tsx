'use client';

import React, { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, Shield } from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { SAMPLE_TEAMS } from '@/lib/sampleData';
import { Team } from '@/lib/types';
import { PageShell } from '@/components/PageShell';
import { Scroll3DGrid, Scroll3DReveal, Tilt3DCard } from '@/components/Scroll3D';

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
      <PageShell>
        <div className="sp-container py-20 text-center text-[var(--sp-muted)]">
          Team not found.
        </div>
      </PageShell>
    );
  }

  return (
    <PageShell>
      <div className="sp-container py-14">
        <Link
          href="/teams"
          className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.2em] text-[#ffb020] hover:text-white"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          All Teams
        </Link>

        <Scroll3DReveal>
          <div className="sp-hud-glass mt-6 flex items-center gap-5 p-6 md:p-8">
            <span className="inline-flex h-20 w-24 items-center justify-center rounded border border-[var(--sp-red)] bg-[#080607] font-numeric text-2xl font-bold text-[var(--sp-red)]">
              {team.tag}
            </span>
            <div>
              <h1 className="font-heading text-3xl text-[#f3dcdc] md:text-5xl">
                {team.name}
              </h1>
              <p className="mt-1 text-sm text-[#ffb020]">
                Region: {team.region}
              </p>
            </div>
          </div>
        </Scroll3DReveal>

        <div className="mt-10">
          <h2 className="font-heading text-xl text-white">ACTIVE ROSTER</h2>
          {team.roster && team.roster.length > 0 ? (
            <Scroll3DGrid className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {team.roster.map((player) => (
                <Tilt3DCard key={player.id}>
                  <div className="sp-card sp-bracket-tl p-5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold uppercase tracking-[0.18em] text-[#ffb020]">
                        {player.role} {player.isSub ? '(Sub)' : ''}
                      </span>
                      <Shield className="h-4 w-4 text-[var(--sp-red)]" />
                    </div>
                    <p className="mt-2 text-lg font-bold text-white">{player.ign}</p>
                    <p className="font-numeric mt-1 text-xs text-[var(--sp-muted)]">
                      UID: {player.ffUid}
                    </p>
                  </div>
                </Tilt3DCard>
              ))}
            </Scroll3DGrid>
          ) : (
            <div className="sp-card mt-4 p-6 text-sm text-[var(--sp-muted)]">
              Public roster details will appear once verified for an active tournament.
            </div>
          )}
        </div>
      </div>
    </PageShell>
  );
}
