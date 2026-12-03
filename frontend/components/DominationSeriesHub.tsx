'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  CheckCircle2,
  Crown,
  Download,
  Flame,
  Layers,
  Lock,
  MapPin,
  RefreshCw,
  Search,
  ShieldAlert,
  Sparkles,
  Trophy,
  Users,
  Zap,
} from 'lucide-react';
import {
  buildTournamentPools,
  DOMINATION_QUALIFIERS_ISO,
  DOMINATION_REGISTRATION_URL,
  getUrgencyFillPercent,
  DOMINATION_RULEBOOK_SECTIONS,
  DOMINATION_SCHEDULE,
  DOMINATION_SCORING_MATRIX,
  DOMINATION_SERIES_EVENT,
  DOMINATION_SERIES_SLUG,
  DOMINATION_TIEBREAKERS,
  FINALS_QUALIFIER_SLOTS,
  MAX_SQUADS_PER_POOL,
} from '@/lib/dominationSeries';
import { apiFetch } from '@/lib/api';
import { LeaderboardRow, Team, TournamentEvent } from '@/lib/types';
import { PageShell } from './PageShell';
import { StatusBadge } from './StatusBadge';
import { LiveCountdown } from './LiveCountdown';
import { LeaderboardTable } from './LeaderboardTable';
import { LockedLeaderboardView } from './LockedLeaderboardView';
import { LockedTeamsView } from './LockedTeamsView';
import { TopThreePodium } from './TopThreePodium';
import { Tilt3DCard } from './Scroll3D';

gsap.registerPlugin(ScrollTrigger);

const SECTION_LINKS = [
  { id: 'overview', label: 'Overview' },
  { id: 'leaderboard', label: 'Leaderboard' },
  { id: 'rules', label: 'Extreme Rules' },
  { id: 'schedule', label: 'Schedule' },
  { id: 'pools', label: 'Pools' },
  { id: 'squads', label: 'Squads' },
] as const;

type SectionId = (typeof SECTION_LINKS)[number]['id'];

export function DominationSeriesHub() {
  const [event, setEvent] = useState<TournamentEvent>(DOMINATION_SERIES_EVENT);
  const [dbConnected, setDbConnected] = useState(false);
  const [teams, setTeams] = useState<Team[]>([]);
  const [lbScope, setLbScope] = useState<'qualifiers' | 'finale' | 'overall'>('qualifiers');
  const [leaderboardPublished, setLeaderboardPublished] = useState(false);
  const [rows, setRows] = useState<LeaderboardRow[]>([]);
  const [topPlayers, setTopPlayers] = useState<
    Array<{ playerId: string; ign: string; teamTag: string; kills: number; damage: number }>
  >([]);
  const [refreshingLb, setRefreshingLb] = useState(false);
  const [activePoolId, setActivePoolId] = useState<string>('all');
  const [previewSquadCount, setPreviewSquadCount] = useState<number>(0);
  const [activeSection, setActiveSection] = useState<SectionId>('overview');
  const [squadQuery, setSquadQuery] = useState('');
  const [spotlight, setSpotlight] = useState<{ x: number; y: number; active: boolean }>({
    x: 50,
    y: 50,
    active: false,
  });

  const pageRef = useRef<HTMLDivElement>(null);
  const progressBarRef = useRef<HTMLDivElement>(null);
  const bannerWrapRef = useRef<HTMLDivElement>(null);
  const slotBarRef = useRef<HTMLDivElement>(null);
  const connectorBeamRef = useRef<HTMLDivElement>(null);

  const loadSeriesLeaderboard = useCallback(
    (scope: 'qualifiers' | 'finale' | 'overall' = lbScope) => {
      setRefreshingLb(true);
      const apiScope = scope === 'finale' ? 'day-2' : scope === 'qualifiers' ? 'day-1' : 'overall';
      apiFetch<{
        leaderboardPublished?: boolean;
        event?: { leaderboardPublished?: boolean } | null;
        rows?: LeaderboardRow[];
        topPlayers?: Array<{
          playerId: string;
          ign: string;
          teamTag: string;
          kills: number;
          damage: number;
        }>;
        dbConnected: boolean;
      }>(`/leaderboard?eventSlug=${DOMINATION_SERIES_SLUG}&scope=${apiScope}`)
        .then((res) => {
          if (res.dbConnected) {
            const published = Boolean(
              res.leaderboardPublished ?? res.event?.leaderboardPublished
            );
            setLeaderboardPublished(published);
            setRows(published ? res.rows || [] : []);
            setTopPlayers(published ? res.topPlayers || [] : []);
          }
        })
        .catch(() => {})
        .finally(() => setRefreshingLb(false));
    },
    [lbScope]
  );

  // Live sync event details, approved count, admin-published teams, pools & leaderboard from DB
  const fetchLiveEventState = useCallback(() => {
    apiFetch<{ event: TournamentEvent; dbConnected?: boolean }>(
      `/events/${DOMINATION_SERIES_SLUG}`
    )
      .then((res) => {
        if (res.event) {
          setDbConnected(true);
          setEvent(res.event);
          setTeams(res.event.teams || []);
          setLeaderboardPublished(Boolean(res.event.leaderboardPublished));
          if (typeof res.event.approvedTeamsCount === 'number') {
            setPreviewSquadCount(res.event.approvedTeamsCount);
          }
        }
      })
      .catch(() => {});
    loadSeriesLeaderboard(lbScope);
  }, [lbScope, loadSeriesLeaderboard]);

  useEffect(() => {
    fetchLiveEventState();
    const interval = setInterval(fetchLiveEventState, 15000);
    const onFocusOrShow = () => {
      if (!document.hidden) fetchLiveEventState();
    };
    window.addEventListener('focus', onFocusOrShow);
    document.addEventListener('visibilitychange', onFocusOrShow);
    return () => {
      clearInterval(interval);
      window.removeEventListener('focus', onFocusOrShow);
      document.removeEventListener('visibilitychange', onFocusOrShow);
    };
  }, [fetchLiveEventState]);

  const filled = dbConnected ? (event.approvedTeamsCount ?? teams.length) : 0;
  const totalSlots = event.slots || 48;
  const pct = getUrgencyFillPercent(filled, totalSlots);
  const registrationUrl = event.registrationUrl || DOMINATION_REGISTRATION_URL;

  const pools = dbConnected
    ? event.poolsPublished && event.pools
      ? event.pools
      : []
    : buildTournamentPools(teams, previewSquadCount);
  const visiblePools =
    activePoolId === 'all' ? pools : pools.filter((p) => p.id === activePoolId);

  const normalizedQuery = squadQuery.trim().toLowerCase();
  const filteredTeams = normalizedQuery
    ? teams.filter(
        (t) =>
          t.name.toLowerCase().includes(normalizedQuery) ||
          t.tag.toLowerCase().includes(normalizedQuery) ||
          (t.leaderName || '').toLowerCase().includes(normalizedQuery)
      )
    : teams;

  // Scroll-spy for section navigation pills
  useEffect(() => {
    const observers: IntersectionObserver[] = [];
    for (const sec of SECTION_LINKS) {
      const el = document.getElementById(sec.id);
      if (!el) continue;
      const obs = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            if (entry.isIntersecting) {
              setActiveSection(sec.id);
            }
          }
        },
        { rootMargin: '-32% 0px -55% 0px' }
      );
      obs.observe(el);
      observers.push(obs);
    }
    return () => observers.forEach((o) => o.disconnect());
  }, []);

  // Advanced GSAP choreography scoped strictly to DominationSeriesHub
  useEffect(() => {
    if (!pageRef.current) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const ctx = gsap.context(() => {
      // 1. Continuous reading laser progress rail
      if (progressBarRef.current) {
        gsap.fromTo(
          progressBarRef.current,
          { scaleX: 0 },
          {
            scaleX: 1,
            ease: 'none',
            scrollTrigger: {
              trigger: pageRef.current,
              start: 'top top',
              end: 'bottom bottom',
              scrub: 0.25,
            },
          }
        );
      }

      // 2. Parallax depth drift on Hero backdrop banner
      if (bannerWrapRef.current) {
        gsap.fromTo(
          bannerWrapRef.current,
          { yPercent: 0, scale: 1 },
          {
            yPercent: 18,
            scale: 1.1,
            ease: 'none',
            scrollTrigger: {
              trigger: '#overview',
              start: 'top top',
              end: 'bottom top',
              scrub: true,
            },
          }
        );
      }

      // 3. Staggered Hero reveal on initial mount
      gsap.fromTo(
        '.ds-hero-stagger',
        { opacity: 0, y: 26, clipPath: 'inset(0% 0% 100% 0%)' },
        {
          opacity: 1,
          y: 0,
          clipPath: 'inset(0% 0% 0% 0%)',
          duration: 0.72,
          stagger: 0.09,
          ease: 'power3.out',
          clearProps: 'clipPath,transform',
        }
      );

      // 4. Slot progress fill animation
      if (slotBarRef.current) {
        gsap.fromTo(
          slotBarRef.current,
          { scaleX: 0 },
          {
            scaleX: 1,
            duration: 1.05,
            delay: 0.35,
            ease: 'power3.out',
          }
        );
      }

      // 5. Schedule stage bracket connector beam draw
      if (connectorBeamRef.current) {
        gsap.fromTo(
          connectorBeamRef.current,
          { scaleX: 0, opacity: 0.4 },
          {
            scaleX: 1,
            opacity: 1,
            duration: 0.9,
            ease: 'power3.out',
            scrollTrigger: {
              trigger: '#schedule',
              start: 'top 78%',
              once: true,
            },
          }
        );
      }

      // 6. Clip-path + 3D perspective cascades per chapter
      const sections = gsap.utils.toArray<HTMLElement>('.ds-reveal-group');
      sections.forEach((group) => {
        const items = group.querySelectorAll<HTMLElement>('.ds-reveal-card');
        if (items.length === 0) return;
        gsap.fromTo(
          items,
          {
            opacity: 0,
            y: 38,
            rotationX: 12,
            transformPerspective: 1000,
          },
          {
            opacity: 1,
            y: 0,
            rotationX: 0,
            duration: 0.68,
            stagger: 0.08,
            ease: 'power3.out',
            clearProps: 'transform',
            scrollTrigger: {
              trigger: group,
              start: 'top 84%',
              once: true,
            },
          }
        );
      });

      // 7. Animated scoring matrix bars inside Rules section
      const scoreBars = gsap.utils.toArray<HTMLElement>('.ds-score-bar');
      if (scoreBars.length > 0) {
        gsap.fromTo(
          scoreBars,
          { scaleX: 0 },
          {
            scaleX: 1,
            duration: 0.75,
            stagger: 0.06,
            ease: 'power3.out',
            scrollTrigger: {
              trigger: '#rules',
              start: 'top 78%',
              once: true,
            },
          }
        );
      }
    }, pageRef);

    return () => ctx.revert();
  }, [pct]);

  const maxPts = Math.max(12, ...DOMINATION_SCORING_MATRIX.map((m) => m.pts));

  return (
    <PageShell>
      <div ref={pageRef} className="relative">
        {/* TOP SERIES COMMAND NAVIGATOR + SCROLL PROGRESS LASER */}
        <div className="relative z-30 border-b border-[var(--sp-line)] bg-[#080607]/95 backdrop-blur-md">
          <div className="sp-container flex flex-wrap items-center justify-between gap-3 py-3">
            <div className="flex flex-1 items-center gap-2 overflow-x-auto pb-0.5">
              <Link
                href="/events"
                className="mr-2 inline-flex shrink-0 items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.03] px-3 py-1 text-[11px] font-bold uppercase tracking-[0.18em] text-[var(--sp-muted)] transition-colors hover:border-white/30 hover:text-white"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Events
              </Link>

              {SECTION_LINKS.map((sec) => {
                const isActive = activeSection === sec.id;
                return (
                  <a
                    key={sec.id}
                    href={`#${sec.id}`}
                    onClick={() => setActiveSection(sec.id)}
                    className={`shrink-0 rounded-full px-3.5 py-1 text-[11px] font-bold uppercase tracking-[0.16em] transition-all ${
                      isActive
                        ? 'border border-[var(--sp-red)] bg-[var(--sp-red)]/15 text-white shadow-[0_0_14px_rgba(255,40,70,0.3)]'
                        : 'border border-white/10 bg-white/[0.02] text-[var(--sp-muted)] hover:border-[var(--sp-red)]/60 hover:text-white'
                    }`}
                  >
                    {sec.label}
                  </a>
                );
              })}
            </div>

            <a
              href={registrationUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="sp-clay-pill hidden shrink-0 px-4 py-1.5 text-[10px] font-bold uppercase tracking-[0.2em] md:inline-flex"
            >
              Register Now
              <ArrowRight className="h-3.5 w-3.5" />
            </a>
          </div>

          {/* Continuous Scroll Progress Laser Rail */}
          <div className="h-[2px] w-full bg-white/[0.05]">
            <div
              ref={progressBarRef}
              className="h-full w-full origin-left bg-gradient-to-r from-[var(--sp-red)] via-[#ff6b8b] to-[#ffb020] shadow-[0_0_12px_rgba(255,40,70,0.85)]"
            />
          </div>
        </div>

        {/* SECTION 01: ORGANIZED TWO-COLUMN COMMAND HERO */}
        <section
          id="overview"
          className="relative overflow-hidden border-b border-[var(--sp-line)] py-12 md:py-16"
        >
          {/* Parallax Hero Backdrop */}
          <div
            ref={bannerWrapRef}
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
          >
            <Image
              src={event.bannerUrl || '/images/event-banner-1.jpg'}
              alt=""
              fill
              priority
              className="object-cover opacity-30"
            />
            <div className="absolute inset-0 bg-gradient-to-b from-[#080607]/80 via-[#080607]/85 to-[#080607]" />
          </div>

          <div className="sp-container relative z-10 grid items-center gap-8 lg:grid-cols-12">
            {/* Left: Clean Structured Headline, Spec Grid & CTAs */}
            <div className="lg:col-span-7">
              <div className="ds-hero-stagger flex flex-wrap items-center gap-2.5">
                <StatusBadge status={event.status} />
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#b80c24]/70 bg-[#2b0409]/90 px-3 py-0.5 text-[10px] font-bold uppercase tracking-[0.2em] text-[#ff4d63]">
                  <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#ff2846]" />
                  REGISTRATION CLOSES SOON
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#ffb020]/50 bg-[#ffb020]/10 px-3 py-0.5 text-[10px] font-bold uppercase tracking-[0.2em] text-[#ffb020]">
                  <Flame className="h-3 w-3" />
                  THIS WEEK &middot; SATURDAY &amp; SUNDAY
                </span>
                <span className="inline-flex items-center gap-1 rounded-full border border-[var(--sp-red)]/40 bg-[var(--sp-red)]/10 px-3 py-0.5 text-[10px] font-bold uppercase tracking-[0.2em] text-[var(--sp-red)]">
                  <Zap className="h-3 w-3" />
                  2 PTS / KILL
                </span>
              </div>

              <h1
                className="ds-hero-stagger mt-5 text-3xl font-extrabold uppercase leading-[1.06] tracking-[0.05em] text-[#f3dcdc] sm:text-4xl md:text-5xl"
                style={{ fontFamily: 'var(--font-heading)' }}
              >
                DOMINATION SERIES:
                <span className="mt-1 block text-[var(--sp-red)] drop-shadow-[0_0_24px_rgba(255,40,70,0.35)]">
                  EXTREME RULES EDITION
                </span>
              </h1>

              <p className="ds-hero-stagger mt-4 max-w-2xl text-sm leading-relaxed text-[var(--sp-muted)] md:text-base">
                {event.subtitle}
              </p>

              {/* 4-Card Key Tournament Specs Grid */}
              <div className="ds-hero-stagger mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div className="rounded border border-white/10 bg-[#0d080a]/85 p-3 backdrop-blur-sm">
                  <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#ffb020]">
                    Qualifiers
                  </p>
                  <p className="mt-1 flex items-center gap-1.5 text-xs font-bold text-white">
                    <Calendar className="h-3.5 w-3.5 shrink-0 text-[#ffb020]" />
                    Sat Dec 5
                  </p>
                </div>
                <div className="rounded border border-white/10 bg-[#0d080a]/85 p-3 backdrop-blur-sm">
                  <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[var(--sp-red)]">
                    Grand Finale
                  </p>
                  <p className="mt-1 flex items-center gap-1.5 text-xs font-bold text-white">
                    <Trophy className="h-3.5 w-3.5 shrink-0 text-[var(--sp-red)]" />
                    Sun Dec 6
                  </p>
                </div>
                <div className="rounded border border-white/10 bg-[#0d080a]/85 p-3 backdrop-blur-sm">
                  <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[var(--sp-muted)]">
                    Entry &amp; Pool
                  </p>
                  <p className="mt-1 truncate text-xs font-bold text-white">
                    {event.prizePool}
                  </p>
                </div>
                <div className="rounded border border-white/10 bg-[#0d080a]/85 p-3 backdrop-blur-sm">
                  <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[var(--sp-muted)]">
                    Registration Status
                  </p>
                  <p className="font-numeric mt-1 flex items-center gap-1.5 text-xs font-bold text-[#ffb020]">
                    <Users className="h-3.5 w-3.5 shrink-0 text-[#ffb020]" />
                    Slots Filling Fast
                  </p>
                </div>
              </div>

              <div className="ds-hero-stagger mt-7 flex flex-wrap items-center gap-3">
                <a
                  href={registrationUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="sp-btn-primary"
                >
                  Register Now
                  <ArrowRight className="h-4 w-4" />
                </a>
                <a href="#leaderboard" className="sp-btn-secondary">
                  Series Leaderboard
                </a>
                <a
                  href="/domination-series-extreme-rules-rulebook.pdf"
                  download="Domination-Series-Extreme-Rules-Rulebook.pdf"
                  className="sp-btn-secondary"
                >
                  <Download className="h-4 w-4 text-[#ffb020]" />
                  Download Rulebook
                </a>
              </div>
            </div>

            {/* Right: Interactive Spotlight Command Deck */}
            <div className="ds-hero-stagger lg:col-span-5">
              <div
                onMouseMove={(e) => {
                  const rect = e.currentTarget.getBoundingClientRect();
                  setSpotlight({
                    x: ((e.clientX - rect.left) / rect.width) * 100,
                    y: ((e.clientY - rect.top) / rect.height) * 100,
                    active: true,
                  });
                }}
                onMouseLeave={() => setSpotlight((s) => ({ ...s, active: false }))}
                className="sp-hud-glass relative overflow-hidden p-6 md:p-7"
              >
                {/* Dynamic Cursor Spotlight */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 transition-opacity duration-300"
                  style={{
                    opacity: spotlight.active ? 1 : 0,
                    background: `radial-gradient(320px circle at ${spotlight.x}% ${spotlight.y}%, rgba(255,40,70,0.16), transparent 70%)`,
                  }}
                />

                <div className="relative z-10">
                  <div className="flex items-center justify-between border-b border-white/10 pb-3">
                    <span className="inline-flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.24em] text-[#ffb020]">
                      <span className="sp-live-dot" />
                      Tournament Info
                    </span>
                    <span className="font-numeric text-[11px] font-bold text-white/70">
                      SEASON 01
                    </span>
                  </div>

                  {/* Live Series Kickoff Countdown */}
                  <div className="mt-5">
                    <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
                      <p
                        className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#d61830]"
                        style={{ fontFamily: 'var(--font-cinema)' }}
                      >
                        Saturday Qualifiers Kickoff
                      </p>
                      <span className="text-[9px] font-bold uppercase tracking-[0.18em] text-[#ff4d63]">
                        Registration Closes Soon
                      </span>
                    </div>
                    <LiveCountdown targetDate={DOMINATION_QUALIFIERS_ISO} label="" />
                  </div>

                  {/* Registration Slot Meter */}
                  <div className="mt-6 rounded border border-white/10 bg-[#080607]/80 p-4">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold uppercase tracking-[0.16em] text-white/80">
                        Registered Squads
                      </span>
                      <span className="font-numeric font-bold text-[#ffb020]">
                        {pct}% Filled
                      </span>
                    </div>
                    <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-white/10">
                      <div
                        ref={slotBarRef}
                        className="h-full origin-left bg-gradient-to-r from-[var(--sp-red)] via-[#ff6b8b] to-[#ffb020]"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-[10px] font-bold uppercase tracking-[0.16em]">
                      <span className="inline-flex items-center gap-1.5 text-[#ffb020]">
                        <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#ffb020]" />
                        Slots Filling Fast
                      </span>
                      <span className="text-[#ff4d63]">Registration Closes Soon</span>
                    </div>
                  </div>

                  {/* Quick Chapter Jump Index */}
                  <div className="mt-5 grid grid-cols-2 gap-2">
                    <a
                      href="#leaderboard"
                      className="flex items-center justify-between rounded border border-white/10 bg-white/[0.02] px-3 py-2 text-[11px] font-bold uppercase tracking-[0.14em] text-white/80 transition-colors hover:border-[var(--sp-red)]/60 hover:text-white"
                    >
                      <span>Leaderboard</span>
                      <ArrowRight className="h-3.5 w-3.5 text-[var(--sp-red)]" />
                    </a>
                    <a
                      href="#rules"
                      className="flex items-center justify-between rounded border border-white/10 bg-white/[0.02] px-3 py-2 text-[11px] font-bold uppercase tracking-[0.14em] text-white/80 transition-colors hover:border-[var(--sp-red)]/60 hover:text-white"
                    >
                      <span>Rulebook</span>
                      <ArrowRight className="h-3.5 w-3.5 text-[var(--sp-red)]" />
                    </a>
                    <a
                      href="#schedule"
                      className="flex items-center justify-between rounded border border-white/10 bg-white/[0.02] px-3 py-2 text-[11px] font-bold uppercase tracking-[0.14em] text-white/80 transition-colors hover:border-[var(--sp-red)]/60 hover:text-white"
                    >
                      <span>Schedule</span>
                      <ArrowRight className="h-3.5 w-3.5 text-[var(--sp-red)]" />
                    </a>
                    <a
                      href="#pools"
                      className="flex items-center justify-between rounded border border-white/10 bg-white/[0.02] px-3 py-2 text-[11px] font-bold uppercase tracking-[0.14em] text-white/80 transition-colors hover:border-[var(--sp-red)]/60 hover:text-white"
                    >
                      <span>Pools</span>
                      <ArrowRight className="h-3.5 w-3.5 text-[var(--sp-red)]" />
                    </a>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 02: DEDICATED SERIES LEADERBOARD (TOP PRIORITY BELOW HERO) */}
        <section id="leaderboard" className="ds-reveal-group border-b border-[var(--sp-line)] bg-[#0c0708]/75 py-16 md:py-20">
          <div className="sp-container">
            <div className="ds-reveal-card flex flex-wrap items-end justify-between gap-4">
              <div>
                <div className="sp-eyebrow text-[#ffb020]">
                  <span className="sp-live-dot" />
                  <span>Series Standings</span>
                </div>
                <h2
                  className="mt-2 text-3xl font-bold uppercase tracking-[0.08em] text-[#f3dcdc] md:text-4xl"
                  style={{ fontFamily: 'var(--font-heading)' }}
                >
                  DOMINATION <span className="text-[var(--sp-red)]">LEADERBOARD</span>
                </h2>
              </div>

              {leaderboardPublished && (
                <div className="flex flex-wrap items-center gap-2">
                  {(
                    [
                      { id: 'qualifiers', label: 'Saturday Qualifiers' },
                      { id: 'finale', label: 'Sunday Finale' },
                      { id: 'overall', label: 'Overall' },
                    ] as const
                  ).map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setLbScope(tab.id)}
                      className={`cursor-pointer rounded-full px-4 py-2 text-xs font-bold uppercase tracking-[0.16em] transition-all ${
                        lbScope === tab.id
                          ? 'sp-clay-pill'
                          : 'border border-[var(--sp-red)]/30 bg-white/[0.03] text-[var(--sp-muted)] hover:border-[var(--sp-red)] hover:text-white'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}

                  <button
                    type="button"
                    onClick={() => loadSeriesLeaderboard(lbScope)}
                    className="sp-btn-secondary !rounded-full !px-3.5 !py-2 !text-xs"
                  >
                    <RefreshCw className={`h-3.5 w-3.5 ${refreshingLb ? 'animate-spin' : ''}`} />
                    Sync
                  </button>
                </div>
              )}
            </div>

            <div className="ds-reveal-card mt-8">
              {!leaderboardPublished ? (
                <LockedLeaderboardView />
              ) : rows.length > 0 ? (
                <>
                  <TopThreePodium rows={rows} />
                  <div className="mt-6">
                    <LeaderboardTable rows={rows} searchable />
                  </div>
                  {topPlayers.length > 0 && (
                    <div className="mt-10">
                      <h3
                        className="text-xl font-bold uppercase tracking-[0.08em] text-white"
                        style={{ fontFamily: 'var(--font-heading)' }}
                      >
                        TOP <span className="text-[var(--sp-red)]">FRAGGERS</span>
                      </h3>
                      <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
                        {topPlayers.slice(0, 5).map((p, idx) => (
                          <Tilt3DCard key={p.playerId}>
                            <div className="sp-card sp-bracket-tl p-4">
                              <div className="flex items-center justify-between text-xs">
                                <span className="font-numeric font-bold text-[#ffb020]">
                                  #{idx + 1}
                                </span>
                                <span className="font-numeric text-[var(--sp-muted)]">
                                  [{p.teamTag}]
                                </span>
                              </div>
                              <p className="mt-2 truncate font-bold text-white">{p.ign}</p>
                              <div className="mt-3 flex items-center justify-between border-t border-white/10 pt-2 font-numeric text-xs">
                                <span className="font-bold text-[var(--sp-red)]">
                                  {p.kills} Kills
                                </span>
                                <span className="text-[var(--sp-muted)]">{p.damage} DMG</span>
                              </div>
                            </div>
                          </Tilt3DCard>
                        ))}
                      </div>
                    </div>
                  )}
                </>
              ) : (
                <div className="sp-hud-glass p-10 text-center text-sm text-[var(--sp-muted)]">
                  Leaderboard is live — awaiting first published match results.
                </div>
              )}
            </div>
          </div>
        </section>

        {/* SECTION 03: ORGANIZED RULEBOOK MODULES + VISUAL SCORING MATRIX + DOWNLOAD PDF */}
        <section
          id="rules"
          className="ds-reveal-group border-b border-[var(--sp-line)] py-16 md:py-20"
        >
          <div className="sp-container">
            <div className="ds-reveal-card flex flex-wrap items-end justify-between gap-4">
              <div>
                <span className="sp-eyebrow text-[#ffb020]">Official Rule Book</span>
                <h2
                  className="mt-2 text-3xl font-bold uppercase tracking-[0.08em] text-[#f3dcdc] md:text-4xl"
                  style={{ fontFamily: 'var(--font-heading)' }}
                >
                  EXTREME <span className="text-[var(--sp-red)]">RULES</span> &amp; POINTS
                  DISTRIBUTION
                </h2>
              </div>

              <a
                href="/domination-series-extreme-rules-rulebook.pdf"
                download="Domination-Series-Extreme-Rules-Rulebook.pdf"
                className="sp-clay-pill inline-flex shrink-0 items-center gap-2 px-5 py-2.5 text-xs font-bold uppercase tracking-[0.18em]"
              >
                <Download className="h-4 w-4" />
                Download Rulebook (PDF)
              </a>
            </div>

            <div className="mt-8 grid gap-6 lg:grid-cols-12">
              {/* 4 Structured Rule Book Modules */}
              <div className="grid gap-5 sm:grid-cols-2 lg:col-span-7">
                {DOMINATION_RULEBOOK_SECTIONS.map((sec) => (
                  <Tilt3DCard key={sec.code} className="ds-reveal-card h-full">
                    <div className="sp-card sp-bracket-tl flex h-full flex-col p-6">
                      <div className="flex items-center justify-between border-b border-white/10 pb-3">
                        <span className="font-numeric text-[10px] font-bold uppercase tracking-[0.22em] text-[#ffb020]">
                          {sec.code}
                        </span>
                        <ShieldAlert className="h-4 w-4 text-[var(--sp-red)]" />
                      </div>
                      <h3
                        className="mt-3.5 text-lg font-bold uppercase tracking-[0.08em] text-white"
                        style={{ fontFamily: 'var(--font-heading)' }}
                      >
                        {sec.title}
                      </h3>
                      <ul className="mt-3 flex-1 space-y-2.5 text-sm leading-relaxed text-[var(--sp-muted)]">
                        {sec.points.map((pt) => (
                          <li key={pt} className="flex items-start gap-2.5">
                            <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--sp-red)]" />
                            <span>{pt}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </Tilt3DCard>
                ))}
              </div>

              {/* Right Column: Visual Points Bar Matrix, Tie-Breakers & Maps */}
              <div className="ds-reveal-card lg:col-span-5">
                <div className="sp-hud-glass flex h-full flex-col justify-between p-6">
                  <div>
                    <div className="flex items-center justify-between">
                      <h3
                        className="text-lg font-bold uppercase tracking-[0.1em] text-[#ffb020]"
                        style={{ fontFamily: 'var(--font-heading)' }}
                      >
                        POINTS DISTRIBUTION
                      </h3>
                      <span className="rounded-full border border-[var(--sp-red)]/50 bg-[var(--sp-red)]/15 px-2.5 py-0.5 font-numeric text-[10px] font-bold uppercase tracking-wider text-[var(--sp-red)]">
                        2 PTS / KILL
                      </span>
                    </div>

                    <ul className="mt-4 space-y-2.5 text-sm">
                      {DOMINATION_SCORING_MATRIX.map((item) => {
                        const widthPct = Math.round((item.pts / maxPts) * 100);
                        return (
                          <li key={item.place} className="space-y-1">
                            <div className="flex items-center justify-between text-xs">
                              <span className="font-medium text-white/85">{item.place}</span>
                              <span className="font-numeric font-bold text-white">
                                {item.pts} {item.pts === 1 ? 'pt' : 'pts'}
                              </span>
                            </div>
                            <div className="h-1 w-full overflow-hidden rounded-full bg-white/[0.08]">
                              <div
                                className="ds-score-bar h-full origin-left bg-gradient-to-r from-[var(--sp-red)] to-[#ffb020]"
                                style={{ width: `${widthPct}%` }}
                              />
                            </div>
                          </li>
                        );
                      })}
                    </ul>

                    <div className="mt-5 rounded border border-[var(--sp-red)]/35 bg-[var(--sp-red)]/[0.08] px-3.5 py-2.5 text-xs">
                      <div className="flex items-center justify-between font-bold text-white">
                        <span>Elimination Bonus (Extreme Rules)</span>
                        <span className="font-numeric text-[var(--sp-red)]">2 pts / kill</span>
                      </div>
                    </div>

                    <div className="mt-5 border-t border-white/10 pt-4">
                      <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#ffb020]">
                        TIE-BREAKER ORDER
                      </p>
                      <ul className="mt-2 space-y-1.5 text-xs leading-relaxed text-[var(--sp-muted)]">
                        {DOMINATION_TIEBREAKERS.map((tb, idx) => (
                          <li key={tb} className="flex items-start gap-2">
                            <span className="font-numeric font-bold text-white/60">
                              {idx + 1}.
                            </span>
                            <span>{tb}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    {event.maps && event.maps.length > 0 && (
                      <div className="mt-5 border-t border-white/10 pt-4">
                        <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#ffb020]">
                          REQUIRED PRE-DOWNLOADED MAPS
                        </p>
                        <div className="mt-2.5 flex flex-wrap gap-2">
                          {event.maps.map((m) => (
                            <span
                              key={m}
                              className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-[#080607] px-3 py-1 text-xs font-semibold text-white"
                            >
                              <MapPin className="h-3 w-3 text-[var(--sp-red)]" />
                              {m}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="mt-5 border-t border-white/10 pt-4 text-xs leading-relaxed text-[var(--sp-muted)]">
                    <span className="font-bold uppercase tracking-wider text-white">
                      BIT Sindri Student Initiative:
                    </span>{' '}
                    Built on transparency, integrity, and equal opportunity — by us, for us.
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 04: SATURDAY QUALIFIERS & SUNDAY FINALE CONNECTED BRACKET TIMELINE */}
        <section id="schedule" className="ds-reveal-group border-b border-[var(--sp-line)] bg-[#0c0708]/75 py-16 md:py-20">
          <div className="sp-container">
            <div className="ds-reveal-card flex flex-wrap items-end justify-between gap-4">
              <div>
                <span className="sp-eyebrow text-[#ffb020]">Tournament Timeline</span>
                <h2
                  className="mt-2 text-3xl font-bold uppercase tracking-[0.08em] text-[#f3dcdc] md:text-4xl"
                  style={{ fontFamily: 'var(--font-heading)' }}
                >
                  SATURDAY QUALIFIERS &amp;{' '}
                  <span className="text-[var(--sp-red)]">SUNDAY FINALE</span>
                </h2>
              </div>

              <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.03] px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-[0.18em] text-[var(--sp-muted)]">
                <Sparkles className="h-3.5 w-3.5 text-[#ffb020]" />
                Top {FINALS_QUALIFIER_SLOTS} Squads Qualify for Sunday
              </span>
            </div>

            {/* Animated Progression Connector Strip (Desktop) */}
            <div className="mt-8 hidden items-center gap-4 px-2 lg:flex">
              <span className="font-numeric shrink-0 text-xs font-bold uppercase tracking-[0.2em] text-[var(--sp-red)]">
                SATURDAY QUALIFIERS
              </span>
              <div className="relative h-[2px] flex-1 overflow-hidden bg-white/10">
                <div
                  ref={connectorBeamRef}
                  className="h-full w-full origin-left bg-gradient-to-r from-[var(--sp-red)] via-[#ff6b8b] to-[#ffb020]"
                />
              </div>
              <span className="font-numeric shrink-0 rounded-full border border-[#ffb020]/50 bg-[#ffb020]/10 px-3 py-0.5 text-[10px] font-bold uppercase tracking-[0.2em] text-[#ffb020]">
                TOP {FINALS_QUALIFIER_SLOTS} ADVANCE
              </span>
              <div className="h-[2px] flex-1 bg-gradient-to-r from-[#ffb020]/60 to-[var(--sp-red)]/60" />
              <span className="font-numeric shrink-0 text-xs font-bold uppercase tracking-[0.2em] text-[#ffb020]">
                SUNDAY GRAND FINALE
              </span>
            </div>

            <div className="mt-6 grid gap-6 lg:grid-cols-2">
              {DOMINATION_SCHEDULE.map((stage, sIdx) => (
                <Tilt3DCard key={stage.id} className="ds-reveal-card h-full">
                  <div className="sp-card sp-bracket-tl relative flex h-full flex-col overflow-hidden p-6 md:p-8">
                    {/* Subtle Giant Stage Index Watermark */}
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute right-5 top-3 select-none font-numeric text-6xl font-extrabold text-white/[0.03]"
                    >
                      0{sIdx + 1}
                    </span>

                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="rounded-full border border-[#ffb020]/45 bg-[#ffb020]/10 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.2em] text-[#ffb020]">
                        {stage.dayLabel}
                      </span>
                      <span className="font-numeric text-xs font-bold uppercase tracking-widest text-[var(--sp-red)]">
                        {stage.badge}
                      </span>
                    </div>

                    <h3
                      className="mt-4 text-2xl font-bold uppercase tracking-[0.08em] text-white"
                      style={{ fontFamily: 'var(--font-heading)' }}
                    >
                      {stage.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-[var(--sp-muted)]">
                      {stage.summary}
                    </p>

                    <ul className="mt-5 space-y-2.5 border-t border-white/10 pt-5 text-sm text-white/90">
                      {stage.highlights.map((item) => (
                        <li key={item} className="flex items-start gap-2.5">
                          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[var(--sp-red)]" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </Tilt3DCard>
              ))}
            </div>
          </div>
        </section>

        {/* SECTION 05: DYNAMIC QUALIFIER POOLS */}
        <section
          id="pools"
          className="ds-reveal-group border-b border-[var(--sp-line)] py-16 md:py-20"
        >
          <div className="sp-container">
            <div className="ds-reveal-card flex flex-wrap items-end justify-between gap-4">
              <div>
                <span className="sp-eyebrow text-[#ffb020]">Group Allocation</span>
                <h2
                  className="mt-2 text-3xl font-bold uppercase tracking-[0.08em] text-[#f3dcdc] md:text-4xl"
                  style={{ fontFamily: 'var(--font-heading)' }}
                >
                  QUALIFIER <span className="text-[var(--sp-red)]">POOLS</span>
                </h2>
                <p className="mt-2 max-w-2xl text-sm text-[var(--sp-muted)]">
                  Pools scale automatically with registered squads (max{' '}
                  {event.maxTeamsPerPool || MAX_SQUADS_PER_POOL} squads per pool, 2 matches each) to
                  select {FINALS_QUALIFIER_SLOTS} teams for the Grand Finals.
                </p>
              </div>

              {!dbConnected && (
                <div className="sp-hud-glass flex flex-wrap items-center gap-4 px-4 py-3">
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#ffb020]">
                      REGISTERED SQUADS PREVIEW
                    </p>
                    <p className="font-numeric text-lg font-bold text-white">
                      {previewSquadCount} Squads &rarr; {pools.length}{' '}
                      {pools.length === 1 ? 'Pool' : 'Pools'}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      type="range"
                      min={12}
                      max={72}
                      step={1}
                      aria-label="Preview pool split by registered squad count"
                      value={previewSquadCount}
                      onChange={(e) => {
                        setPreviewSquadCount(Number(e.target.value));
                        setActivePoolId('all');
                      }}
                      className="w-28 cursor-pointer accent-[var(--sp-red)]"
                    />
                  </div>
                </div>
              )}
            </div>

            {pools.length > 0 && (
              <div className="ds-reveal-card mt-6 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setActivePoolId('all')}
                  className={`cursor-pointer rounded-full px-4 py-1.5 text-xs font-bold uppercase tracking-[0.18em] transition-all ${
                    activePoolId === 'all'
                      ? 'sp-clay-pill'
                      : 'border border-[var(--sp-red)]/30 bg-white/[0.03] text-[var(--sp-muted)] hover:border-[var(--sp-red)] hover:text-white'
                  }`}
                >
                  All Pools ({pools.length})
                </button>
                {pools.map((pool) => (
                  <button
                    key={pool.id}
                    type="button"
                    onClick={() => setActivePoolId(pool.id)}
                    className={`cursor-pointer rounded-full px-4 py-1.5 text-xs font-bold uppercase tracking-[0.18em] transition-all ${
                      activePoolId === pool.id
                        ? 'sp-clay-pill'
                        : 'border border-[var(--sp-red)]/30 bg-white/[0.03] text-[var(--sp-muted)] hover:border-[var(--sp-red)] hover:text-white'
                    }`}
                  >
                    {pool.name} ({pool.squadCount})
                  </button>
                ))}
              </div>
            )}

            {dbConnected && pools.length === 0 ? (
              <div className="sp-hud-glass ds-reveal-card mt-8 p-10 text-center">
                <Lock className="mx-auto h-7 w-7 text-[#ffb020]" />
                <h3 className="font-heading mt-3 text-xl text-white">
                  QUALIFIER POOLS AWAITING PUBLICATION
                </h3>
                <p className="mx-auto mt-2 max-w-xl text-sm text-[var(--sp-muted)]">
                  Group pools depend on verified squad registrations and will appear here as soon as
                  tournament admins finalize and publish the draw.
                </p>
              </div>
            ) : (
              <div className="mt-8 grid gap-6 md:grid-cols-2">
                {visiblePools.map((pool) => (
                  <Tilt3DCard key={pool.id} className="ds-reveal-card h-full">
                    <div className="sp-card sp-bracket-tl flex h-full flex-col p-6">
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-4">
                        <div className="flex items-center gap-2.5">
                          <Layers className="h-4 w-4 text-[var(--sp-red)]" />
                          <h3
                            className="text-xl font-bold uppercase tracking-[0.1em] text-white"
                            style={{ fontFamily: 'var(--font-heading)' }}
                          >
                            {pool.name}
                          </h3>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="rounded-full border border-[#ffb020]/45 bg-[#ffb020]/10 px-2.5 py-0.5 font-numeric text-[10px] font-bold uppercase tracking-wider text-[#ffb020]">
                            {pool.squadCount}/{event.maxTeamsPerPool || MAX_SQUADS_PER_POOL} Squads
                          </span>
                          <span className="rounded-full border border-[var(--sp-red)]/50 bg-[var(--sp-red)]/15 px-2.5 py-0.5 font-numeric text-[10px] font-bold uppercase tracking-wider text-[var(--sp-red)]">
                            Top {pool.advancingCount} Advance
                          </span>
                        </div>
                      </div>

                      <p className="mt-3 text-xs uppercase tracking-[0.16em] text-[var(--sp-muted)]">
                        {pool.matchesCount} Battle Royale Matches &middot; Bermuda &amp; Purgatory
                      </p>

                      <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
                        {pool.teams.map((t, idx) => (
                          <div
                            key={t.id}
                            className="flex items-center justify-between rounded border border-white/[0.08] bg-[#080607]/80 px-3 py-2 text-xs transition-colors hover:border-[var(--sp-red)]/40"
                          >
                            <div className="flex min-w-0 items-center gap-2">
                              <span className="font-numeric text-[10px] font-bold text-[#ffb020]">
                                #{String(idx + 1).padStart(2, '0')}
                              </span>
                              <span className="truncate font-semibold text-white">{t.name}</span>
                            </div>
                            <span className="font-numeric ml-2 shrink-0 text-[10px] font-bold text-[var(--sp-red)]">
                              [{t.tag}]
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </Tilt3DCard>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* SECTION 06: REGISTERED & PUBLISHED SQUADS */}
        <section id="squads" className="ds-reveal-group py-16 md:py-20">
          <div className="sp-container">
            <div className="ds-reveal-card flex flex-wrap items-end justify-between gap-4">
              <div>
                <span className="sp-eyebrow text-[#ffb020]">Competing Lineups</span>
                <h2
                  className="mt-2 text-3xl font-bold uppercase tracking-[0.08em] text-[#f3dcdc] md:text-4xl"
                  style={{ fontFamily: 'var(--font-heading)' }}
                >
                  SERIES <span className="text-[var(--sp-red)]">SQUADS</span>
                </h2>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                {teams.length > 0 && (
                  <label className="relative flex items-center">
                    <Search className="pointer-events-none absolute left-3 h-3.5 w-3.5 text-[var(--sp-muted)]" />
                    <input
                      type="search"
                      value={squadQuery}
                      onChange={(e) => setSquadQuery(e.target.value)}
                      placeholder="Filter squad or tag..."
                      className="rounded-full border border-white/15 bg-white/[0.03] py-2 pl-9 pr-4 text-xs text-white placeholder:text-[var(--sp-muted)] focus:border-[var(--sp-red)] focus:outline-none"
                    />
                  </label>
                )}

                <a
                  href={registrationUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="sp-clay-pill px-6 py-2.5 text-xs font-bold uppercase tracking-[0.2em]"
                >
                  Register Now
                  <ArrowRight className="h-4 w-4" />
                </a>
              </div>
            </div>

            {teams.length === 0 ? (
              <div className="ds-reveal-card mt-8">
                <LockedTeamsView />
              </div>
            ) : (
              <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {filteredTeams.map((team) => (
                  <Tilt3DCard key={team.id} className="ds-reveal-card">
                    <Link
                      href={`/teams/${team.slug}`}
                      className="sp-card sp-bracket-tl flex items-center justify-between p-5"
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
                              <span>{team.region}</span>
                            )}
                          </p>
                        </div>
                      </div>
                      <ArrowRight className="ml-2 h-4 w-4 shrink-0 text-[var(--sp-muted)]" />
                    </Link>
                  </Tilt3DCard>
                ))}
              </div>
            )}
          </div>
        </section>
      </div>
    </PageShell>
  );
}
