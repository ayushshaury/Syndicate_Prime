'use client';

import React, { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, Shield } from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { Team } from '@/lib/types';
import { PageShell } from '@/components/PageShell';
import { Scroll3DGrid, Scroll3DReveal, Tilt3DCard } from '@/components/Scroll3D';

export default function TeamProfilePage() {
  const params = useParams<{ slug: string }>();
  const [team, setTeam] = useState<Team | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!params?.slug) {
      setLoading(false);
      return;
    }
    apiFetch<{ team: Team }>(`/teams/${params.slug}`)
      .then((res) => {
        if (res.team) setTeam(res.team);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [params?.slug]);

  if (loading) {
    return (
      <PageShell>
        <div className="sp-container py-20 text-center text-sm text-[var(--sp-muted)]">
          Loading team...
        </div>
      </PageShell>
    );
  }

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
          <div className="sp-hud-glass mt-6 flex flex-col justify-between gap-6 p-6 md:flex-row md:items-center md:p-8">
            <div className="flex items-center gap-5">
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

            {team.stats && team.stats.matchesPlayed > 0 && (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {[
                  { label: 'Matches', val: team.stats.matchesPlayed },
                  { label: 'Booyahs', val: team.stats.booyahs },
                  { label: 'Total Kills', val: team.stats.totalKills },
                  { label: 'Total Pts', val: team.stats.totalPoints, red: true },
                ].map((s) => (
                  <div
                    key={s.label}
                    className="rounded border border-white/10 bg-[#080607]/85 px-4 py-2.5 text-center"
                  >
                    <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--sp-muted)]">
                      {s.label}
                    </p>
                    <p
                      className={`font-numeric mt-0.5 text-xl font-bold ${
                        s.red ? 'text-[var(--sp-red)]' : 'text-white'
                      }`}
                    >
                      {s.val}
                    </p>
                  </div>
                ))}
              </div>
            )}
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
                    <div className="mt-4 grid grid-cols-3 gap-2 border-t border-white/10 pt-3 text-center text-xs">
                      <div>
                        <p className="text-[10px] uppercase text-[var(--sp-muted)]">Kills</p>
                        <p className="font-numeric font-bold text-[var(--sp-red)]">
                          {player.totalKills ?? 0}
                        </p>
                      </div>
                      <div>
                        <p className="text-[10px] uppercase text-[var(--sp-muted)]">Damage</p>
                        <p className="font-numeric font-bold text-white">
                          {player.totalDamage ?? 0}
                        </p>
                      </div>
                      <div>
                        <p className="text-[10px] uppercase text-[var(--sp-muted)]">Matches</p>
                        <p className="font-numeric font-bold text-white">
                          {player.matchesPlayed ?? 0}
                        </p>
                      </div>
                    </div>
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

        {team.recentMatches && team.recentMatches.length > 0 && (
          <div className="mt-12">
            <h2 className="font-heading text-xl text-white">MATCH HISTORY</h2>
            <div className="mt-4 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {team.recentMatches.map((m, idx) => (
                <div key={`${m.day}-${m.matchNo}-${idx}`} className="sp-card p-5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold uppercase tracking-wider text-[#ffb020]">
                      Day {m.day} · Match {m.matchNo} ({m.map})
                    </span>
                    <span className="font-numeric font-bold text-[var(--sp-red)]">
                      #{m.placement}
                    </span>
                  </div>
                  <div className="mt-3 flex items-center justify-between font-numeric text-sm">
                    <span className="text-white">{m.kills} Kills</span>
                    <span className="text-[var(--sp-muted)]">{m.damage || 0} DMG</span>
                    <span className="font-bold text-[var(--sp-red)]">{m.points} pts</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </PageShell>
  );
}
