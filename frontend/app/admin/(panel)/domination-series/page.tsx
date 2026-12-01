'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  CheckCircle2,
  Crosshair,
  ExternalLink,
  Eye,
  EyeOff,
  Flame,
  Layers,
  Lock,
  Plus,
  RefreshCw,
  Save,
  Search,
  Settings,
  Trophy,
  Users,
  Vote,
} from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { EventPool, LeaderboardRow, Team, TournamentEvent } from '@/lib/types';
import { StatusBadge } from '@/components/StatusBadge';
import { TopThreePodium } from '@/components/TopThreePodium';
import { LeaderboardTable } from '@/components/LeaderboardTable';
import { AdminTeamCard } from '@/components/admin/AdminTeamCard';
import { AdminExcelExtractor } from '@/components/admin/AdminExcelExtractor';
import { AdminPoolsManager } from '@/components/admin/AdminPoolsManager';
import { AdminMatchScanner } from '@/components/admin/AdminMatchScanner';

interface TopPlayer {
  playerId: string;
  ign: string;
  teamName: string;
  teamTag: string;
  kills: number;
  damage: number;
  matchesPlayed: number;
}

interface AdminPoll {
  id: string;
  question: string;
  type: string;
  endsAt: string;
  isClosed: boolean;
  pinned?: boolean;
  totalVotes: number;
  options: Array<{ id: string; label: string; votesCount: number; percentage: number }>;
}

interface WorkspaceResponse {
  event: TournamentEvent;
  teams: Team[];
  pools: EventPool[];
  matches: Array<{ id: string; status: string }>;
  snapshots: {
    overall: LeaderboardRow[];
    day1: LeaderboardRow[];
    day2: LeaderboardRow[];
  };
  topPlayers: TopPlayer[];
  polls: AdminPoll[];
}

type HubTab =
  | 'teams'
  | 'pools'
  | 'screenshots'
  | 'leaderboard'
  | 'config'
  | 'polls';

const TABS: Array<{ id: HubTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'teams', label: '1. Teams & Excel Vault', icon: Users },
  { id: 'pools', label: '2. Pools Manager', icon: Layers },
  { id: 'screenshots', label: '3. Match Screenshots (OCR)', icon: Crosshair },
  { id: 'leaderboard', label: '4. Live Leaderboard', icon: Trophy },
  { id: 'config', label: '5. Public Event Config', icon: Settings },
  { id: 'polls', label: '6. Event Polls', icon: Vote },
];

export default function DominationSeriesAdminPage() {
  const [workspace, setWorkspace] = useState<WorkspaceResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<HubTab>('teams');
  const [statusFeedback, setStatusFeedback] = useState('');
  const [busyAction, setBusyAction] = useState(false);

  // Teams Vault filter state
  const [teamFilter, setTeamFilter] = useState<'all' | 'draft' | 'published'>('all');
  const [teamSearch, setTeamSearch] = useState('');

  // Leaderboard tab state
  const [lbScope, setLbScope] = useState<'overall' | 'day1' | 'day2'>('overall');
  const [lbPoolFilter, setLbPoolFilter] = useState<string>('all');

  // Event Config form state
  const [cfgTitle, setCfgTitle] = useState('');
  const [cfgSubtitle, setCfgSubtitle] = useState('');
  const [cfgStatus, setCfgStatus] = useState<TournamentEvent['status']>('registration_open');
  const [cfgPrizePool, setCfgPrizePool] = useState('');
  const [cfgSlots, setCfgSlots] = useState(48);
  const [cfgRegistrationUrl, setCfgRegistrationUrl] = useState('');
  const [cfgStreamUrl, setCfgStreamUrl] = useState('');
  const [cfgMaps, setCfgMaps] = useState('Bermuda, Purgatory');
  const [cfgKillPoints, setCfgKillPoints] = useState(2);
  const [cfgRules, setCfgRules] = useState('');

  // Quick Poll creation state
  const [pollQuestion, setPollQuestion] = useState('');
  const [pollOptionsText, setPollOptionsText] = useState('');

  const loadWorkspace = useCallback(async () => {
    try {
      const data = await apiFetch<WorkspaceResponse>(
        '/admin/events/by-slug/domination-series-extreme-rules/workspace'
      );
      setWorkspace(data);
      const ev = data.event;
      setCfgTitle(ev.title || '');
      setCfgSubtitle(ev.subtitle || '');
      setCfgStatus(ev.status || 'registration_open');
      setCfgPrizePool(ev.prizePool || '');
      setCfgSlots(ev.slots || 48);
      setCfgRegistrationUrl(ev.registrationUrl || '');
      setCfgStreamUrl(ev.streamUrl || '');
      setCfgMaps((ev.maps || ['Bermuda', 'Purgatory']).join(', '));
      setCfgKillPoints(ev.scoringConfig?.killPoints ?? 2);
      setCfgRules(ev.rules || '');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadWorkspace();
  }, [loadWorkspace]);

  const event = workspace?.event;
  const teams = useMemo(() => workspace?.teams || [], [workspace?.teams]);
  const pools = useMemo(() => workspace?.pools || [], [workspace?.pools]);

  const publishedCount = teams.filter((t) => t.isPublished).length;
  const draftCount = teams.length - publishedCount;

  const filteredTeams = useMemo(() => {
    return teams.filter((t) => {
      if (teamFilter === 'draft' && t.isPublished) return false;
      if (teamFilter === 'published' && !t.isPublished) return false;
      if (!teamSearch.trim()) return true;
      const q = teamSearch.toLowerCase();
      return (
        t.name.toLowerCase().includes(q) ||
        t.tag.toLowerCase().includes(q) ||
        (t.leaderName || '').toLowerCase().includes(q) ||
        (t.roster || []).some(
          (p) => p.ign.toLowerCase().includes(q) || p.ffUid.includes(teamSearch.trim())
        )
      );
    });
  }, [teams, teamFilter, teamSearch]);

  const toggleAllTeamsPublish = async (isPublished: boolean) => {
    if (!event) return;
    setBusyAction(true);
    setStatusFeedback('');
    try {
      await apiFetch(`/admin/events/${event.id}/teams/publish`, {
        method: 'POST',
        body: JSON.stringify({ isPublished }),
      });
      await loadWorkspace();
      setStatusFeedback(
        isPublished
          ? 'All event team cards are now LIVE on public /teams and Domination Series.'
          : 'All event team cards moved back to Private Admin Draft.'
      );
    } finally {
      setBusyAction(false);
    }
  };

  const togglePoolsPublish = async () => {
    if (!event) return;
    setBusyAction(true);
    setStatusFeedback('');
    try {
      const next = !event.poolsPublished;
      await apiFetch(`/admin/events/${event.id}/pools/publish`, {
        method: 'POST',
        body: JSON.stringify({ poolsPublished: next }),
      });
      await loadWorkspace();
      setStatusFeedback(
        next ? 'Pools are now LIVE on the public site.' : 'Pools hidden from public view.'
      );
    } finally {
      setBusyAction(false);
    }
  };

  const handleSaveConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!event) return;
    setBusyAction(true);
    setStatusFeedback('');
    try {
      await apiFetch(`/admin/events/${event.id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          title: cfgTitle,
          subtitle: cfgSubtitle,
          status: cfgStatus,
          prizePool: cfgPrizePool,
          slots: Number(cfgSlots) || 48,
          registrationUrl: cfgRegistrationUrl,
          streamUrl: cfgStreamUrl,
          maps: cfgMaps
            .split(',')
            .map((m) => m.trim())
            .filter(Boolean),
          rules: cfgRules,
          scoringConfig: {
            ...(event.scoringConfig || {}),
            killPoints: Number(cfgKillPoints) || 2,
          },
        }),
      });
      await loadWorkspace();
      setStatusFeedback('Updated public event configuration & scoring rules.');
    } finally {
      setBusyAction(false);
    }
  };

  const handleRecomputeLeaderboard = async () => {
    if (!event) return;
    setBusyAction(true);
    try {
      await apiFetch(`/admin/events/${event.id}/leaderboard/recompute`, {
        method: 'POST',
      });
      await loadWorkspace();
      setStatusFeedback('Recalculated Overall, Day 1, and Day 2 standings.');
    } finally {
      setBusyAction(false);
    }
  };

  const handleCreatePoll = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!event) return;
    const options = pollOptionsText
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);
    if (options.length < 2) return;
    setBusyAction(true);
    try {
      await apiFetch('/admin/polls', {
        method: 'POST',
        body: JSON.stringify({
          eventId: event.id,
          type: 'prediction',
          question: pollQuestion,
          endsAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
          resultVisibility: 'live',
          pinned: true,
          options,
        }),
      });
      setPollQuestion('');
      setPollOptionsText('');
      await loadWorkspace();
      setStatusFeedback('Created new event poll.');
    } finally {
      setBusyAction(false);
    }
  };

  const handleGenerateTeamPoll = async () => {
    if (!event || teams.length < 2) return;
    setBusyAction(true);
    try {
      await apiFetch('/admin/polls', {
        method: 'POST',
        body: JSON.stringify({
          eventId: event.id,
          type: 'prediction',
          question: `Domination Series: Which squad takes #1 Champion?`,
          endsAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
          resultVisibility: 'live',
          pinned: true,
          options: teams.slice(0, 24).map((t) => `${t.name} (${t.tag})`),
        }),
      });
      await loadWorkspace();
      setStatusFeedback('Generated prediction poll from registered squads.');
    } finally {
      setBusyAction(false);
    }
  };

  const togglePollClose = async (poll: AdminPoll) => {
    setBusyAction(true);
    try {
      await apiFetch(`/admin/polls/${poll.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ closedEarly: !poll.isClosed }),
      });
      await loadWorkspace();
    } finally {
      setBusyAction(false);
    }
  };

  // Filtered Leaderboard Rows by scope + optional pool
  const currentLbRows = useMemo(() => {
    const base =
      lbScope === 'day1'
        ? workspace?.snapshots.day1 || []
        : lbScope === 'day2'
        ? workspace?.snapshots.day2 || []
        : workspace?.snapshots.overall || [];
    if (lbPoolFilter === 'all') return base;
    const poolTeamIds = new Set(
      teams.filter((t) => String(t.groupNo || 1) === lbPoolFilter).map((t) => t.id)
    );
    return base
      .filter((r) => poolTeamIds.has(r.teamId))
      .map((r, i) => ({ ...r, rank: i + 1 }));
  }, [workspace, lbScope, lbPoolFilter, teams]);

  if (loading) {
    return (
      <div className="sp-hud-glass p-10 text-center text-sm text-[var(--sp-muted)]">
        Loading Domination Series Control Center...
      </div>
    );
  }

  return (
    <div className="space-y-7">
      {/* Top Flagship Event Control Header */}
      <div className="sp-hud-glass p-6 md:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              {event && <StatusBadge status={event.status} />}
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#ffb020]/50 bg-[#ffb020]/10 px-3 py-0.5 text-[10px] font-bold uppercase tracking-[0.2em] text-[#ffb020]">
                <Flame className="h-3 w-3" />
                EVENT CONTROL CENTER
              </span>
            </div>
            <h1 className="font-heading mt-3 text-2xl text-[#f3dcdc] md:text-4xl">
              DOMINATION SERIES:{' '}
              <span className="text-[var(--sp-red)]">EXTREME RULES EDITION</span>
            </h1>
            <p className="mt-1.5 text-xs text-[var(--sp-muted)] md:text-sm">
              Private team vault, Google Form Excel extractor, randomize/manual pools, PaddleOCR
              match scoreboard extraction, live leaderboard, and public hub controls.
            </p>
          </div>

          <Link
            href="/events/domination-series-extreme-rules"
            target="_blank"
            className="sp-clay-outline rounded-full px-4 py-2 text-[11px] font-bold uppercase tracking-[0.18em]"
          >
            Open Live Public Page
            <ExternalLink className="h-3.5 w-3.5 text-[#ffb020]" />
          </Link>
        </div>

        {/* Live Public Gate Toggles & KPIs */}
        <div className="mt-6 grid gap-3 border-t border-white/10 pt-5 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-lg border border-white/10 bg-[#080607]/85 p-3.5">
            <p className="text-[10px] font-bold uppercase tracking-wider text-[#ffb020]">
              Registered Squads
            </p>
            <p className="font-numeric mt-1 text-2xl font-bold text-white">
              {teams.length}{' '}
              <span className="text-xs font-normal text-[var(--sp-muted)]">
                ({publishedCount} Public · {draftCount} Draft)
              </span>
            </p>
          </div>

          <div className="rounded-lg border border-white/10 bg-[#080607]/85 p-3.5">
            <p className="text-[10px] font-bold uppercase tracking-wider text-[#ffb020]">
              Pools &amp; Matches
            </p>
            <p className="font-numeric mt-1 text-2xl font-bold text-white">
              {pools.length} Pools · {workspace?.matches.length ?? 0} Matches
            </p>
          </div>

          <div className="flex items-center justify-between gap-2 rounded-lg border border-white/10 bg-[#080607]/85 p-3.5">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-[#ffb020]">
                Public Teams
              </p>
              <p className="mt-0.5 text-xs font-bold text-white">
                {publishedCount > 0 ? 'VISIBLE LIVE' : 'PRIVATE DRAFT'}
              </p>
            </div>
            <button
              type="button"
              disabled={busyAction || teams.length === 0}
              onClick={() => toggleAllTeamsPublish(publishedCount === 0)}
              className="sp-clay-pill cursor-pointer px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider disabled:opacity-40"
            >
              {publishedCount > 0 ? <EyeOff className="h-3 w-3" /> : <Eye className="h-3 w-3" />}
              {publishedCount > 0 ? 'Hide All' : 'Publish All'}
            </button>
          </div>

          <div className="flex items-center justify-between gap-2 rounded-lg border border-white/10 bg-[#080607]/85 p-3.5">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-[#ffb020]">
                Public Pools
              </p>
              <p className="mt-0.5 text-xs font-bold text-white">
                {event?.poolsPublished ? 'VISIBLE LIVE' : 'HIDDEN'}
              </p>
            </div>
            <button
              type="button"
              disabled={busyAction}
              onClick={togglePoolsPublish}
              className="sp-btn-secondary !rounded-full !px-3 !py-1.5 !text-[10px] disabled:opacity-40"
            >
              {event?.poolsPublished ? <EyeOff className="h-3 w-3" /> : <Eye className="h-3 w-3" />}
              {event?.poolsPublished ? 'Hide' : 'Publish'}
            </button>
          </div>
        </div>
      </div>

      {statusFeedback && (
        <div className="flex items-center gap-2 rounded-lg border border-emerald-500/45 bg-emerald-500/10 px-4 py-3 text-xs font-semibold text-emerald-300">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{statusFeedback}</span>
        </div>
      )}

      {/* Section Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-white/10 pb-4">
        {TABS.map((t) => {
          const Icon = t.icon;
          const active = activeTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id)}
              className={`inline-flex cursor-pointer items-center gap-2 rounded-full px-4 py-2 text-[11px] font-bold uppercase tracking-[0.16em] transition-all ${
                active
                  ? 'sp-clay-pill text-white'
                  : 'border border-white/15 bg-white/[0.03] text-[var(--sp-muted)] hover:border-[var(--sp-red)] hover:text-white'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {t.label}
            </button>
          );
        })}
      </div>

      {/* TAB 1: TEAMS & EXCEL IMPORT */}
      {activeTab === 'teams' && event && (
        <div className="space-y-8">
          <AdminExcelExtractor
            fixedEventId={event.id}
            fixedEventTitle={event.title}
            onCommitted={loadWorkspace}
          />

          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-4">
              <div>
                <h2 className="font-heading flex items-center gap-2 text-2xl text-white">
                  <Lock className="h-5 w-5 text-[#ffb020]" />
                  EVENT TEAM CARDS ({teams.length})
                </h2>
                <p className="text-xs text-[var(--sp-muted)]">
                  No live user can see teams marked Admin Draft. Publish when verified.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {(
                  [
                    { id: 'all', label: `All (${teams.length})` },
                    { id: 'draft', label: `Drafts (${draftCount})` },
                    { id: 'published', label: `Live (${publishedCount})` },
                  ] as const
                ).map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setTeamFilter(f.id)}
                    className={`cursor-pointer rounded-full px-3.5 py-1.5 text-[10px] font-bold uppercase tracking-wider ${
                      teamFilter === f.id
                        ? 'sp-clay-pill text-white'
                        : 'border border-white/15 bg-white/[0.03] text-[var(--sp-muted)]'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}

                <div className="relative">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--sp-muted)]" />
                  <input
                    value={teamSearch}
                    onChange={(e) => setTeamSearch(e.target.value)}
                    placeholder="Search squad, leader or UID..."
                    className="rounded-full border border-white/15 bg-[#080607]/85 py-1.5 pl-8 pr-3 text-xs text-white"
                  />
                </div>
              </div>
            </div>

            {filteredTeams.length === 0 ? (
              <div className="sp-card p-8 text-center text-sm text-[var(--sp-muted)]">
                No team cards found. Upload your Google Form Excel sheet above to create private Team Cards.
              </div>
            ) : (
              <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
                {filteredTeams.map((team) => (
                  <AdminTeamCard
                    key={team.id}
                    team={team}
                    eventId={event.id}
                    onUpdated={loadWorkspace}
                  />
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: POOLS MANAGER */}
      {activeTab === 'pools' && event && (
        <AdminPoolsManager
          event={event}
          teams={teams}
          pools={pools}
          onRefresh={loadWorkspace}
        />
      )}

      {/* TAB 3: MATCH SCREENSHOTS OCR */}
      {activeTab === 'screenshots' && event && (
        <AdminMatchScanner fixedEventId={event.id} onResultSaved={loadWorkspace} />
      )}

      {/* TAB 4: LIVE LEADERBOARD */}
      {activeTab === 'leaderboard' && (
        <div className="space-y-6">
          <div className="sp-hud-glass flex flex-wrap items-center justify-between gap-4 p-5">
            <div className="flex flex-wrap items-center gap-2">
              {(
                [
                  { id: 'overall', label: 'Overall Standings' },
                  { id: 'day1', label: 'Friday Qualifiers' },
                  { id: 'day2', label: 'Sunday Finale' },
                ] as const
              ).map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setLbScope(s.id)}
                  className={`cursor-pointer rounded-full px-4 py-1.5 text-xs font-bold uppercase tracking-wider ${
                    lbScope === s.id
                      ? 'sp-clay-pill text-white'
                      : 'border border-white/15 bg-white/[0.03] text-[var(--sp-muted)]'
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <select
                value={lbPoolFilter}
                onChange={(e) => setLbPoolFilter(e.target.value)}
                className="rounded-full border border-[#ffb020]/40 bg-[#080607] px-3.5 py-1.5 text-xs font-bold uppercase text-[#ffb020]"
              >
                <option value="all">All Pools Combined</option>
                {pools.map((p) => (
                  <option key={p.id} value={String(p.groupNo || 1)}>
                    {p.name} Standings
                  </option>
                ))}
              </select>

              <button
                type="button"
                disabled={busyAction}
                onClick={handleRecomputeLeaderboard}
                className="sp-btn-secondary !rounded-full !px-4 !py-1.5 !text-[10px]"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${busyAction ? 'animate-spin' : ''}`} />
                Recompute Standings
              </button>
            </div>
          </div>

          {currentLbRows.length === 0 ? (
            <div className="sp-card p-10 text-center text-sm text-[var(--sp-muted)]">
              No match results recorded for this view yet. Upload team post-match screenshots in Tab
              3 (Match Screenshots OCR) to populate rankings automatically.
            </div>
          ) : (
            <>
              <TopThreePodium rows={currentLbRows} />
              <LeaderboardTable rows={currentLbRows} searchable />
            </>
          )}

          {(workspace?.topPlayers || []).length > 0 && (
            <div className="space-y-3 pt-4">
              <h3 className="font-heading text-xl text-white">
                TOP <span className="text-[var(--sp-red)]">FRAGGERS</span>
              </h3>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
                {(workspace?.topPlayers || []).slice(0, 5).map((p, idx) => (
                  <div key={p.playerId} className="sp-card sp-bracket-tl p-4">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-numeric font-bold text-[#ffb020]">#{idx + 1}</span>
                      <span className="font-numeric text-[var(--sp-muted)]">[{p.teamTag}]</span>
                    </div>
                    <p className="mt-2 truncate font-bold text-white">{p.ign}</p>
                    <div className="mt-3 flex items-center justify-between border-t border-white/10 pt-2 font-numeric text-xs">
                      <span className="font-bold text-[var(--sp-red)]">{p.kills} Kills</span>
                      <span className="text-[var(--sp-muted)]">{p.damage} DMG</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 5: PUBLIC EVENT CONFIG & RULES */}
      {activeTab === 'config' && (
        <form onSubmit={handleSaveConfig} className="sp-hud-glass space-y-5 p-6 md:p-8">
          <h2 className="font-heading text-2xl text-white">PUBLIC HUB SETTINGS &amp; RULES</h2>
          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <label className="text-[10px] font-bold uppercase text-[#ffb020]">Title</label>
              <input
                value={cfgTitle}
                onChange={(e) => setCfgTitle(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-white/15 bg-[#080607]/85 px-3.5 py-2.5 text-sm text-white"
              />
            </div>
            <div>
              <label className="text-[10px] font-bold uppercase text-[#ffb020]">Status</label>
              <select
                value={cfgStatus}
                onChange={(e) => setCfgStatus(e.target.value as TournamentEvent['status'])}
                className="mt-1.5 w-full rounded-lg border border-white/15 bg-[#080607]/85 px-3.5 py-2.5 text-sm text-white"
              >
                <option value="draft">Draft (Hidden)</option>
                <option value="registration_open">Registration Open</option>
                <option value="registration_closed">Registration Closed</option>
                <option value="live">Live</option>
                <option value="completed">Completed</option>
              </select>
            </div>
          </div>

          <div>
            <label className="text-[10px] font-bold uppercase text-[#ffb020]">Subtitle</label>
            <input
              value={cfgSubtitle}
              onChange={(e) => setCfgSubtitle(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-white/15 bg-[#080607]/85 px-3.5 py-2.5 text-sm text-white"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-4">
            <div>
              <label className="text-[10px] font-bold uppercase text-[#ffb020]">Prize Pool</label>
              <input
                value={cfgPrizePool}
                onChange={(e) => setCfgPrizePool(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-white/15 bg-[#080607]/85 px-3.5 py-2.5 text-sm text-white"
              />
            </div>
            <div>
              <label className="text-[10px] font-bold uppercase text-[#ffb020]">Total Slots</label>
              <input
                type="number"
                value={cfgSlots}
                onChange={(e) => setCfgSlots(Number(e.target.value))}
                className="mt-1.5 w-full rounded-lg border border-white/15 bg-[#080607]/85 px-3.5 py-2.5 font-numeric text-sm text-white"
              />
            </div>
            <div>
              <label className="text-[10px] font-bold uppercase text-[#ffb020]">
                Pts Per Kill
              </label>
              <input
                type="number"
                min={0}
                value={cfgKillPoints}
                onChange={(e) => setCfgKillPoints(Number(e.target.value))}
                className="mt-1.5 w-full rounded-lg border border-white/15 bg-[#080607]/85 px-3.5 py-2.5 font-numeric text-sm text-white"
              />
            </div>
            <div>
              <label className="text-[10px] font-bold uppercase text-[#ffb020]">Maps</label>
              <input
                value={cfgMaps}
                onChange={(e) => setCfgMaps(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-white/15 bg-[#080607]/85 px-3.5 py-2.5 text-sm text-white"
              />
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <label className="text-[10px] font-bold uppercase text-[#ffb020]">
                Google Form Registration URL
              </label>
              <input
                value={cfgRegistrationUrl}
                onChange={(e) => setCfgRegistrationUrl(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-white/15 bg-[#080607]/85 px-3.5 py-2.5 text-xs text-white"
              />
            </div>
            <div>
              <label className="text-[10px] font-bold uppercase text-[#ffb020]">
                YouTube Stream URL
              </label>
              <input
                value={cfgStreamUrl}
                onChange={(e) => setCfgStreamUrl(e.target.value)}
                placeholder="https://www.youtube.com/@SyndiactePrime"
                className="mt-1.5 w-full rounded-lg border border-white/15 bg-[#080607]/85 px-3.5 py-2.5 text-xs text-white"
              />
            </div>
          </div>

          <div>
            <label className="text-[10px] font-bold uppercase text-[#ffb020]">
              Official Rule Summary
            </label>
            <textarea
              rows={5}
              value={cfgRules}
              onChange={(e) => setCfgRules(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-white/15 bg-[#080607]/85 p-3.5 text-xs leading-relaxed text-white"
            />
          </div>

          <button
            type="submit"
            disabled={busyAction}
            className="sp-clay-pill cursor-pointer px-6 py-2.5 text-xs font-bold uppercase tracking-[0.18em] disabled:opacity-50"
          >
            <Save className="h-4 w-4" />
            Save Event Configuration
          </button>
        </form>
      )}

      {/* TAB 6: EVENT POLLS */}
      {activeTab === 'polls' && (
        <div className="grid gap-6 lg:grid-cols-12">
          <form onSubmit={handleCreatePoll} className="sp-hud-glass space-y-4 p-6 lg:col-span-5">
            <h2 className="font-heading text-xl text-white">CREATE EVENT POLL</h2>
            <button
              type="button"
              disabled={busyAction || teams.length < 2}
              onClick={handleGenerateTeamPoll}
              className="sp-btn-secondary w-full !rounded-full !py-2 !text-[10px] disabled:opacity-40"
            >
              <Plus className="h-3.5 w-3.5" />
              Auto-Generate Winner Poll ({teams.length} Teams)
            </button>

            <div className="border-t border-white/10 pt-4 space-y-3">
              <div>
                <label className="text-[10px] font-bold uppercase text-[#ffb020]">Question</label>
                <input
                  required
                  value={pollQuestion}
                  onChange={(e) => setPollQuestion(e.target.value)}
                  placeholder="Who dominates Friday Qualifiers?"
                  className="mt-1 w-full rounded-lg border border-white/15 bg-[#080607]/85 px-3 py-2 text-xs text-white"
                />
              </div>
              <div>
                <label className="text-[10px] font-bold uppercase text-[#ffb020]">
                  Options (one per line)
                </label>
                <textarea
                  required
                  rows={4}
                  value={pollOptionsText}
                  onChange={(e) => setPollOptionsText(e.target.value)}
                  placeholder={'Pool A\nPool B\nPool C'}
                  className="mt-1 w-full rounded-lg border border-white/15 bg-[#080607]/85 p-3 text-xs text-white"
                />
              </div>
              <button
                type="submit"
                disabled={busyAction}
                className="sp-clay-pill w-full cursor-pointer py-2.5 text-[11px] font-bold uppercase tracking-[0.18em]"
              >
                Launch Poll
              </button>
            </div>
          </form>

          <div className="space-y-4 lg:col-span-7">
            {(workspace?.polls || []).map((poll) => (
              <div key={poll.id} className="sp-card sp-bracket-tl p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-numeric text-[10px] font-bold uppercase text-[#ffb020]">
                    {poll.totalVotes} Total Votes · {poll.isClosed ? 'Closed' : 'Active'}
                  </span>
                  <button
                    type="button"
                    onClick={() => togglePollClose(poll)}
                    className="cursor-pointer rounded-full border border-white/15 px-3 py-1 text-[10px] font-bold uppercase text-white/80 hover:border-[var(--sp-red)]"
                  >
                    {poll.isClosed ? 'Reopen' : 'Close Poll'}
                  </button>
                </div>
                <h3 className="font-heading mt-2 text-lg text-white">{poll.question}</h3>
                <div className="mt-3 space-y-2">
                  {poll.options.map((opt) => (
                    <div key={opt.id} className="space-y-1 text-xs">
                      <div className="flex justify-between text-white">
                        <span>{opt.label}</span>
                        <span className="font-numeric text-[#ffb020]">
                          {opt.votesCount} ({opt.percentage}%)
                        </span>
                      </div>
                      <div className="h-1.5 overflow-hidden rounded-full bg-white/10">
                        <div
                          className="h-full bg-[var(--sp-red)]"
                          style={{ width: `${opt.percentage}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
            {(workspace?.polls || []).length === 0 && (
              <div className="sp-card p-8 text-center text-sm text-[var(--sp-muted)]">
                No polls attached to Domination Series yet.
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
