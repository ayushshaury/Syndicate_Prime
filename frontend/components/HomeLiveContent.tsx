'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { EventCard } from '@/components/EventCard';
import { LeaderboardTable } from '@/components/LeaderboardTable';
import { TopThreePodium } from '@/components/TopThreePodium';
import { PollCard } from '@/components/PollCard';
import { apiFetch } from '@/lib/api';
import {
  SAMPLE_EVENTS,
  SAMPLE_LEADERBOARD,
  SAMPLE_POLLS,
  SAMPLE_TEAMS,
} from '@/lib/sampleData';
import { LeaderboardRow, Poll, Team, TournamentEvent } from '@/lib/types';
import { Scroll3DGrid, Scroll3DReveal, Tilt3DCard } from '@/components/Scroll3D';

export function HomeLiveContent() {
  const [events, setEvents] = useState<TournamentEvent[]>(SAMPLE_EVENTS.slice(0, 3));
  const [leaderboard, setLeaderboard] = useState<LeaderboardRow[]>(SAMPLE_LEADERBOARD.slice(0, 5));
  const [teams, setTeams] = useState<Team[]>(SAMPLE_TEAMS);
  const [poll, setPoll] = useState<Poll>(SAMPLE_POLLS[0]);
  const [liveEventTitle, setLiveEventTitle] = useState(
    'Crimson Clash Invitational — Finals Day 1'
  );

  useEffect(() => {
    apiFetch<{ events: TournamentEvent[]; dbConnected: boolean }>('/events')
      .then((res) => {
        if (res.dbConnected && res.events.length > 0) {
          setEvents(res.events.slice(0, 3));
        }
      })
      .catch(() => {});

    apiFetch<{ event: { title: string } | null; rows: LeaderboardRow[]; dbConnected: boolean }>(
      '/leaderboard?scope=overall'
    )
      .then((res) => {
        if (res.dbConnected && res.event) {
          setLiveEventTitle(res.event.title);
          if (res.rows.length > 0) {
            setLeaderboard(res.rows.slice(0, 5));
          }
        }
      })
      .catch(() => {});

    apiFetch<{ teams: Team[]; dbConnected: boolean }>('/teams')
      .then((res) => {
        if (res.dbConnected && res.teams.length > 0) {
          setTeams(res.teams.slice(0, 6));
        }
      })
      .catch(() => {});

    apiFetch<{ polls: Poll[]; dbConnected: boolean }>('/polls')
      .then((res) => {
        if (res.dbConnected && res.polls.length > 0) {
          setPoll(res.polls[0]);
        }
      })
      .catch(() => {});
  }, []);

  return (
    <>
      {/* 2. Live / Next Event Strip */}
      <section className="border-b border-[var(--sp-line)] bg-[var(--sp-deep-black)] py-4">
        <div className="sp-container flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="sp-live-dot" />
            <span className="text-xs font-bold uppercase tracking-[0.14em] text-white">
              Live Now: {liveEventTitle}
            </span>
          </div>
          <Link
            href="/leaderboard"
            className="text-xs font-bold uppercase tracking-[0.14em] text-[var(--sp-red)] hover:underline"
          >
            View Live Standings &rarr;
          </Link>
        </div>
      </section>

      {/* 3. Featured Events (Dark) */}
      <section className="border-b border-[var(--sp-line)] bg-[var(--sp-black)] py-20">
        <div className="sp-container">
          <Scroll3DReveal>
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <span className="sp-eyebrow">01 // Tournaments</span>
                <h2 className="font-heading mt-2 text-4xl text-white md:text-5xl">
                  Featured Events
                </h2>
              </div>
              <Link href="/events" className="sp-btn-secondary !py-2.5 !px-4 !text-xs">
                All Events
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </Scroll3DReveal>

          <Scroll3DGrid className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {events.map((ev) => (
              <Tilt3DCard key={ev.id} className="h-full">
                <EventCard event={ev} />
              </Tilt3DCard>
            ))}
          </Scroll3DGrid>
        </div>
      </section>

      {/* 4. Leaderboard Preview with Flat Top-3 Podium (Off-White Contrast Section) */}
      <section className="border-b border-[#d8d3d3] bg-[var(--sp-off-white)] py-20 text-[var(--sp-text-on-light)]">
        <div className="sp-container">
          <Scroll3DReveal>
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <span className="sp-eyebrow">02 // Standings</span>
                <h2 className="font-heading mt-2 text-4xl text-[#111111] md:text-5xl">
                  Live Leaderboard
                </h2>
                <p className="mt-2 max-w-xl text-sm text-[#555050]">
                  12 placement points for Booyah, 1 point per elimination. Click any
                  squad row to inspect match-by-match splits.
                </p>
              </div>
              <Link
                href="/leaderboard"
                className="sp-btn-primary !py-2.5 !px-5 !text-xs"
              >
                Full Scoreboard
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </Scroll3DReveal>

          <Scroll3DReveal delay={0.08} rotateX={14} className="mt-10">
            <TopThreePodium rows={leaderboard} light />
          </Scroll3DReveal>

          <Scroll3DReveal delay={0.14} rotateX={10} className="mt-6">
            <LeaderboardTable rows={leaderboard} compact />
          </Scroll3DReveal>
        </div>
      </section>

      {/* 5. Approved Teams + Community Poll (Dark) */}
      <section className="border-b border-[var(--sp-line)] bg-[var(--sp-deep-black)] py-20">
        <div className="sp-container grid gap-12 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <Scroll3DReveal>
              <span className="sp-eyebrow">03 // Verified Squads</span>
              <h2 className="font-heading mt-2 text-4xl text-white md:text-5xl">
                Approved Teams
              </h2>
            </Scroll3DReveal>
            <Scroll3DGrid className="mt-8 grid gap-4 sm:grid-cols-2">
              {teams.map((team) => (
                <Tilt3DCard key={team.id}>
                  <Link
                    href={`/teams/${team.slug}`}
                    className="sp-card flex items-center justify-between p-4"
                  >
                    <div className="flex items-center gap-3">
                      <span className="inline-flex h-10 w-12 items-center justify-center border border-[var(--sp-line)] bg-[var(--sp-black)] font-numeric text-sm font-bold text-[var(--sp-red)]">
                        {team.tag}
                      </span>
                      <div>
                        <p className="font-semibold text-white">{team.name}</p>
                        <p className="text-xs text-[var(--sp-muted)]">{team.region}</p>
                      </div>
                    </div>
                    <ArrowRight className="h-4 w-4 text-[var(--sp-muted)]" />
                  </Link>
                </Tilt3DCard>
              ))}
            </Scroll3DGrid>
          </div>

          <Scroll3DReveal delay={0.1} rotateY={-10} rotateX={12} className="lg:col-span-5">
            <span className="sp-eyebrow">04 // Community Voice</span>
            <h2 className="font-heading mt-2 text-4xl text-white md:text-5xl">
              Active Poll
            </h2>
            <div className="mt-8">
              <Tilt3DCard>
                <PollCard poll={poll} />
              </Tilt3DCard>
            </div>
          </Scroll3DReveal>
        </div>
      </section>
    </>
  );
}
