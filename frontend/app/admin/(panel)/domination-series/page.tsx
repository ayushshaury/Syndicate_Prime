'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import {
  CheckCircle2,
  Crosshair,
  ExternalLink,
  Eye,
  EyeOff,
  FileSpreadsheet,
  Flame,
  Layers,
  Lock,
  Pencil,
  Plus,
  RefreshCw,
  Save,
  Search,
  Settings,
  Trash2,
  Trophy,
  UserPlus,
  Users,
  Vote,
  X,
} from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { EventPool, LeaderboardRow, PoolLeaderboard, Team, TournamentEvent } from '@/lib/types';
import { StatusBadge } from '@/components/StatusBadge';
import { PoolLeaderboardView } from '@/components/PoolLeaderboardView';
import { AdminTeamCard } from '@/components/admin/AdminTeamCard';
import { AdminExcelExtractor } from '@/components/admin/AdminExcelExtractor';
import { AdminPoolsManager } from '@/components/admin/AdminPoolsManager';
import { AdminMatchScanner } from '@/components/admin/AdminMatchScanner';

interface TopPlayer {
  playerId: string;
  ign: string;
  realName?: string;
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
  poolSnapshots?: {
    overall: PoolLeaderboard[];
    day1: PoolLeaderboard[];
    day2: PoolLeaderboard[];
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

export default function DominationSeriesAdminPage() {
  const [workspace, setWorkspace] = useState<WorkspaceResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<HubTab>('teams');
  const [statusFeedback, setStatusFeedback] = useState('');
  const [busyAction, setBusyAction] = useState(false);

  // Teams Vault state
  const [showImporter, setShowImporter] = useState(false);
  const [showManualEntry, setShowManualEntry] = useState(false);
  const [manualError, setManualError] = useState('');
  const [manualTeam, setManualTeam] = useState({
    teamName: '',
    teamTag: '',
    leaderName: '',
    region: 'India',
    groupNo: 1,
    slotNo: 1,
    isPublished: false,
    players: [
      { ign: '', ffUid: '', role: 'IGL' },
      { ign: '', ffUid: '', role: 'Rusher' },
      { ign: '', ffUid: '', role: 'Sniper' },
      { ign: '', ffUid: '', role: 'Support' },
    ],
  });
  const [teamFilter, setTeamFilter] = useState<'all' | 'draft' | 'published'>('all');
  const [teamSearch, setTeamSearch] = useState('');

  // Leaderboard tab state
  const [lbScope, setLbScope] = useState<'overall' | 'day1' | 'day2'>('day2');
  const [lbPoolFilter, setLbPoolFilter] = useState<string>('all');

  // Event Config state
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

  // Poll creation & editing state
  const [pollQuestion, setPollQuestion] = useState('');
  const [pollOptionsText, setPollOptionsText] = useState('');
  const [editingPollId, setEditingPollId] = useState<string | null>(null);
  const [editPollQuestion, setEditPollQuestion] = useState('');
  const [editPollOptions, setEditPollOptions] = useState<Array<{ id?: string; label: string }>>([]);
  const [lastSyncedAt, setLastSyncedAt] = useState<string>('');
  const cfgInitializedRef = useRef(false);

  const loadWorkspace = useCallback(async (syncConfigFields = false) => {
    try {
      const data = await apiFetch<WorkspaceResponse>(
        '/admin/events/by-slug/domination-series-extreme-rules/workspace'
      );
      setWorkspace(data);
      setLastSyncedAt(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
      if ((data.teams || []).length === 0) {
        setShowImporter(true);
      }
      if (!cfgInitializedRef.current || syncConfigFields) {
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
        cfgInitializedRef.current = true;
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadWorkspace();
    const interval = setInterval(loadWorkspace, 15000);
    const onFocusOrShow = () => {
      if (!document.hidden) loadWorkspace();
    };
    window.addEventListener('focus', onFocusOrShow);
    document.addEventListener('visibilitychange', onFocusOrShow);
    return () => {
      clearInterval(interval);
      window.removeEventListener('focus', onFocusOrShow);
      document.removeEventListener('visibilitychange', onFocusOrShow);
    };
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
          ? 'All squad cards published live to public /teams and event hub.'
          : 'All squad cards moved back to Private Admin Draft.'
      );
    } finally {
      setBusyAction(false);
    }
  };

  const handleDeleteAllTeams = async () => {
    if (!event || teams.length === 0) return;
    if (
      typeof window !== 'undefined' &&
      !window.confirm(
        `Delete ALL ${teams.length} teams from "${event.title}"? This will also clear their match scores and leaderboard standings.`
      )
    ) {
      return;
    }
    setBusyAction(true);
    setStatusFeedback('');
    try {
      await apiFetch(`/admin/teams?eventId=${event.id}`, {
        method: 'DELETE',
      });
      await loadWorkspace();
      setStatusFeedback('Deleted all teams and synced pools & leaderboard.');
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
        next ? 'Qualifier pools published to the public hub.' : 'Pools hidden from public view.'
      );
    } finally {
      setBusyAction(false);
    }
  };


  const toggleLeaderboardPublish = async () => {
    if (!event) return;
    setBusyAction(true);
    setStatusFeedback('');
    try {
      const next = !event.leaderboardPublished;
      await apiFetch(`/admin/events/${event.id}/leaderboard/publish`, {
        method: 'POST',
        body: JSON.stringify({ leaderboardPublished: next }),
      });
      await loadWorkspace();
      setStatusFeedback(
        next
          ? 'Live leaderboard published across all public pages.'
          : 'Public leaderboards locked behind the Bloodbath overlay.'
      );
    } finally {
      setBusyAction(false);
    }
  };

  const handlePushGrandFinals = async () => {
    if (!event) return;
    setBusyAction(true);
    setStatusFeedback('');
    try {
      const res = await apiFetch<{ finalistCount: number }>(
        `/admin/events/${event.id}/finals/publish`,
        { method: 'POST' }
      );
      await loadWorkspace();
      setStatusFeedback(
        `Pushed ${res.finalistCount} Grand Finals teams (Top 4 per pool) live to Public /teams, /pools, and /leaderboard!`
      );
    } catch (err) {
      setStatusFeedback(
        err instanceof Error ? err.message : 'Failed to push Grand Finals teams to public.'
      );
    } finally {
      setBusyAction(false);
    }
  };


  const togglePollsPublish = async () => {
    if (!event) return;
    setBusyAction(true);
    try {
      const next = !event.pollsPublished;
      await apiFetch(`/admin/events/${event.id}/polls/publish`, {
        method: 'POST',
        body: JSON.stringify({ pollsPublished: next }),
      });
      await loadWorkspace();
      setStatusFeedback(
        next
          ? 'Event polls published live across /polls and home page.'
          : 'Public polls locked behind the Bloodbath overlay.'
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


  const handleManualSync = async (source = 'Platform') => {
    if (!event) return;
    setBusyAction(true);
    setStatusFeedback('');
    try {
      await apiFetch(`/admin/events/${event.id}/sync`, {
        method: 'POST',
      });
      await loadWorkspace(true);
      setStatusFeedback(
        `${source} manual sync completed — Teams, Pools, Leaderboard, and Polls are up to date.`
      );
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
      setStatusFeedback('Launched new event poll.');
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
          question: 'Domination Series: Which squad takes #1 Champion?',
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


  const handleCreateManualTeam = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!event) return;
    const cleanName = manualTeam.teamName.trim();
    const cleanTag = manualTeam.teamTag.trim().toUpperCase().slice(0, 5);
    if (!cleanName || !cleanTag) {
      setManualError('Team Name and Tag are required.');
      return;
    }
    const validPlayers = manualTeam.players
      .map((p) => ({
        ign: p.ign.trim(),
        ffUid: p.ffUid.trim(),
        role: p.role || 'Flex',
      }))
      .filter((p) => p.ign.length > 0);

    setManualError('');
    setBusyAction(true);
    try {
      await apiFetch('/admin/teams', {
        method: 'POST',
        body: JSON.stringify({
          eventId: event.id,
          teamName: cleanName,
          teamTag: cleanTag,
          region: manualTeam.region.trim() || 'India',
          leaderName: manualTeam.leaderName.trim() || validPlayers[0]?.ign || '',
          groupNo: Number(manualTeam.groupNo) || 1,
          slotNo: Number(manualTeam.slotNo) || teams.length + 1,
          players: validPlayers,
          isPublished: manualTeam.isPublished,
        }),
      });
      await loadWorkspace();
      setStatusFeedback(
        `Added team "${cleanName}" [${cleanTag}] as ${manualTeam.isPublished ? 'Live' : 'Draft'}.`
      );
      setShowManualEntry(false);
      setManualTeam({
        teamName: '',
        teamTag: '',
        leaderName: '',
        region: 'India',
        groupNo: manualTeam.groupNo,
        slotNo: teams.length + 2,
        isPublished: false,
        players: [
          { ign: '', ffUid: '', role: 'IGL' },
          { ign: '', ffUid: '', role: 'Rusher' },
          { ign: '', ffUid: '', role: 'Sniper' },
          { ign: '', ffUid: '', role: 'Support' },
        ],
      });
    } catch (err) {
      setManualError(err instanceof Error ? err.message : 'Failed to create team card.');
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


  const handleDeletePoll = async (pollId: string, question: string) => {
    if (
      typeof window !== 'undefined' &&
      !window.confirm(`Delete poll "${question}"? All votes on this poll will be removed.`)
    ) {
      return;
    }
    setBusyAction(true);
    setStatusFeedback('');
    try {
      await apiFetch(`/admin/polls/${pollId}`, {
        method: 'DELETE',
      });
      if (editingPollId === pollId) {
        setEditingPollId(null);
      }
      await loadWorkspace();
      setStatusFeedback(`Deleted poll "${question}".`);
    } finally {
      setBusyAction(false);
    }
  };


  const startEditPoll = (poll: AdminPoll) => {
    setEditingPollId(poll.id);
    setEditPollQuestion(poll.question);
    setEditPollOptions(poll.options.map((o) => ({ id: o.id, label: o.label })));
  };

  const cancelEditPoll = () => {
    setEditingPollId(null);
    setEditPollQuestion('');
    setEditPollOptions([]);
  };

  const handleSaveEditPoll = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingPollId) return;
    const cleanedOptions = editPollOptions
      .map((o) => ({ id: o.id, label: o.label.trim() }))
      .filter((o) => o.label.length > 0);
    if (!editPollQuestion.trim() || cleanedOptions.length < 2) return;

    setBusyAction(true);
    setStatusFeedback('');
    try {
      await apiFetch(`/admin/polls/${editingPollId}`, {
        method: 'PATCH',
        body: JSON.stringify({
          question: editPollQuestion.trim(),
          options: cleanedOptions,
        }),
      });
      setEditingPollId(null);
      await loadWorkspace();
      setStatusFeedback(`Updated poll "${editPollQuestion.trim()}".`);
    } finally {
      setBusyAction(false);
    }
  };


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

  const currentPoolLeaderboards = useMemo(() => {
    const poolsForScope =
      lbScope === 'day1'
        ? workspace?.poolSnapshots?.day1
        : lbScope === 'day2'
        ? workspace?.poolSnapshots?.day2
        : workspace?.poolSnapshots?.overall;
    return poolsForScope || [];
  }, [workspace, lbScope]);

  const finalsQualifiers = useMemo(() => {
    const qualPools =
      workspace?.poolSnapshots?.day1?.some((p) => p.rows.length > 0)
        ? workspace.poolSnapshots.day1
        : workspace?.poolSnapshots?.overall || [];
    return qualPools
      .flatMap((pl) =>
        pl.rows.slice(0, pl.advancingCount || 4).map((r) => ({
          ...r,
          sourcePool: pl.poolName,
        }))
      )
      .sort((a, b) =>
        b.totalPoints !== a.totalPoints ? b.totalPoints - a.totalPoints : b.kills - a.kills
      );
  }, [workspace]);

  const tabItems = [
    { id: 'teams' as HubTab, label: 'Teams & Excel', count: teams.length, icon: Users },
    { id: 'pools' as HubTab, label: 'Pools', count: pools.length, icon: Layers },
    { id: 'screenshots' as HubTab, label: 'Match Scanner', count: workspace?.matches.length ?? 0, icon: Crosshair },
    { id: 'leaderboard' as HubTab, label: 'Leaderboard', count: currentLbRows.length, icon: Trophy },
    { id: 'config' as HubTab, label: 'Settings & Rules', icon: Settings },
    { id: 'polls' as HubTab, label: 'Polls', count: workspace?.polls.length ?? 0, icon: Vote },
  ];

  if (loading) {
    return (
      <div className="sp-hud-glass p-10 text-center text-sm text-[var(--sp-muted)]">
        Loading Domination Series Control Center...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Structured Event Header + Publication Gates */}
      <div className="sp-hud-glass p-5 md:p-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              {event && <StatusBadge status={event.status} />}
              <span className="inline-flex items-center gap-1 rounded-full border border-[#ffb020]/45 bg-[#ffb020]/10 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.16em] text-[#ffb020]">
                <Flame className="h-3 w-3" />
                Saturday Qualifiers · Sunday Finale
              </span>
            </div>
            <h1 className="font-heading mt-2 text-2xl text-[#f3dcdc] md:text-3xl">
              DOMINATION SERIES:{' '}
              <span className="text-[var(--sp-red)]">EXTREME RULES EDITION</span>
            </h1>
          </div>

          {/* Right Visibility Controls */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={busyAction}
              onClick={handlePushGrandFinals}
              className="sp-clay-pill inline-flex cursor-pointer items-center gap-1.5 px-3.5 py-2 text-[11px] font-bold uppercase tracking-wider disabled:opacity-40"
            >
              <Trophy className="h-3.5 w-3.5" />
              Push Grand Finals (Top 12)
            </button>

            <button
              type="button"
              disabled={busyAction || teams.length === 0}
              onClick={() => toggleAllTeamsPublish(publishedCount === 0)}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-3.5 py-2 text-[11px] font-bold uppercase tracking-wider transition-colors disabled:opacity-40 ${
                publishedCount > 0
                  ? 'border-emerald-500/45 bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25'
                  : 'border-white/15 bg-[#080607]/85 text-[#ffb020] hover:border-[var(--sp-red)]'
              }`}
            >
              {publishedCount > 0 ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
              {publishedCount > 0 ? `Teams Live (${publishedCount})` : 'Publish All Teams'}
            </button>

            <button
              type="button"
              disabled={busyAction}
              onClick={togglePoolsPublish}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-3.5 py-2 text-[11px] font-bold uppercase tracking-wider transition-colors disabled:opacity-40 ${
                event?.poolsPublished
                  ? 'border-emerald-500/45 bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25'
                  : 'border-white/15 bg-[#080607]/85 text-[#ffb020] hover:border-[var(--sp-red)]'
              }`}
            >
              {event?.poolsPublished ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
              {event?.poolsPublished ? 'Pools Live' : 'Publish Pools'}
            </button>

            <button
              type="button"
              disabled={busyAction}
              onClick={toggleLeaderboardPublish}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-3.5 py-2 text-[11px] font-bold uppercase tracking-wider transition-colors disabled:opacity-40 ${
                event?.leaderboardPublished
                  ? 'border-emerald-500/45 bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25'
                  : 'border-white/15 bg-[#080607]/85 text-[#ffb020] hover:border-[var(--sp-red)]'
              }`}
            >
              {event?.leaderboardPublished ? <Eye className="h-3.5 w-3.5" /> : <Lock className="h-3.5 w-3.5" />}
              {event?.leaderboardPublished ? 'Leaderboard Live' : 'Publish Leaderboard'}
            </button>

            <button
              type="button"
              disabled={busyAction}
              onClick={togglePollsPublish}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-3.5 py-2 text-[11px] font-bold uppercase tracking-wider transition-colors disabled:opacity-40 ${
                event?.pollsPublished
                  ? 'border-emerald-500/45 bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25'
                  : 'border-white/15 bg-[#080607]/85 text-[#ffb020] hover:border-[var(--sp-red)]'
              }`}
            >
              {event?.pollsPublished ? <Eye className="h-3.5 w-3.5" /> : <Lock className="h-3.5 w-3.5" />}
              {event?.pollsPublished ? 'Polls Live' : 'Publish Polls'}
            </button>

            <span className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/35 bg-emerald-500/10 px-2.5 py-2 text-[10px] font-bold uppercase tracking-wider text-emerald-300">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" />
              Auto Sync{lastSyncedAt ? ` · ${lastSyncedAt}` : ''}
            </span>

            <button
              type="button"
              disabled={busyAction}
              onClick={() => handleManualSync('Platform')}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-white/15 bg-[#080607]/85 px-3.5 py-2 text-[11px] font-bold uppercase tracking-wider text-white/90 transition-colors hover:border-[var(--sp-red)] hover:text-white disabled:opacity-40"
            >
              <RefreshCw className={`h-3.5 w-3.5 text-[#ffb020] ${busyAction ? 'animate-spin' : ''}`} />
              Manual Sync
            </button>

            <Link
              href="/events/domination-series-extreme-rules"
              target="_blank"
              className="sp-clay-outline rounded-lg px-3.5 py-2 text-[11px] font-bold uppercase tracking-wider"
            >
              Public Hub
              <ExternalLink className="h-3.5 w-3.5 text-[#ffb020]" />
            </Link>
          </div>
        </div>

        {/* 4 Clean Compact Summary Metrics */}
        <div className="mt-5 grid grid-cols-2 gap-3 border-t border-white/10 pt-4 lg:grid-cols-4">
          <div className="rounded-lg border border-white/10 bg-[#080607]/70 px-4 py-3">
            <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--sp-muted)]">
              Registered Squads
            </p>
            <p className="font-numeric mt-1 text-xl font-bold text-white">
              {teams.length}{' '}
              <span className="text-xs font-normal text-[var(--sp-muted)]">/ {event?.slots || 48}</span>
            </p>
          </div>
          <div className="rounded-lg border border-white/10 bg-[#080607]/70 px-4 py-3">
            <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--sp-muted)]">
              Team Visibility
            </p>
            <p className="font-numeric mt-1 text-xl font-bold text-white">
              {publishedCount}{' '}
              <span className="text-xs font-normal text-[#ffb020]">Live · {draftCount} Draft</span>
            </p>
          </div>
          <div className="rounded-lg border border-white/10 bg-[#080607]/70 px-4 py-3">
            <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--sp-muted)]">
              Qualifier Pools
            </p>
            <p className="font-numeric mt-1 text-xl font-bold text-white">
              {pools.length}{' '}
              <span className="text-xs font-normal text-[var(--sp-muted)]">
                ({event?.poolsPublished ? 'Published' : 'Private'})
              </span>
            </p>
          </div>
          <div className="rounded-lg border border-white/10 bg-[#080607]/70 px-4 py-3">
            <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--sp-muted)]">
              Matches &amp; Scoring
            </p>
            <p className="font-numeric mt-1 text-xl font-bold text-white">
              {workspace?.matches.length ?? 0}{' '}
              <span className="text-xs font-normal text-[var(--sp-muted)]">
                ({event?.scoringConfig?.killPoints ?? 2} pts/kill)
              </span>
            </p>
          </div>
        </div>
      </div>

      {statusFeedback && (
        <div className="flex items-center gap-2 rounded-lg border border-emerald-500/45 bg-emerald-500/10 px-4 py-2.5 text-xs font-semibold text-emerald-300">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{statusFeedback}</span>
        </div>
      )}

      {/* Docked Horizontal Underline Navigation */}
      <nav aria-label="Domination Series sections" className="flex gap-1 overflow-x-auto border-b border-white/10">
        {tabItems.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex shrink-0 cursor-pointer items-center gap-2 border-b-2 px-4 py-3 text-xs font-bold uppercase tracking-wider transition-colors ${
                active
                  ? 'border-[var(--sp-red)] bg-white/[0.04] text-white'
                  : 'border-transparent text-[var(--sp-muted)] hover:text-white'
              }`}
            >
              <Icon className={`h-3.5 w-3.5 ${active ? 'text-[var(--sp-red)]' : ''}`} />
              <span>{tab.label}</span>
              {typeof tab.count === 'number' && (
                <span
                  className={`rounded-full px-1.5 py-0.5 font-numeric text-[10px] ${
                    active ? 'bg-[var(--sp-red)]/20 text-white' : 'bg-white/[0.06] text-[var(--sp-muted)]'
                  }`}
                >
                  {tab.count}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* TAB 1: TEAMS VAULT & EXCEL EXTRACTOR */}
      {activeTab === 'teams' && event && (
        <div className="space-y-5">
          {/* Organized Toolbar */}
          <div className="flex flex-col gap-3 rounded-lg border border-white/10 bg-[#0d080a]/90 p-4 md:flex-row md:items-center md:justify-between">
            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex rounded-lg border border-white/10 bg-[#080607] p-0.5">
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
                    className={`cursor-pointer rounded-md px-3 py-1.5 text-[11px] font-bold uppercase tracking-wider transition-colors ${
                      teamFilter === f.id
                        ? 'bg-[var(--sp-red)] text-white'
                        : 'text-[var(--sp-muted)] hover:text-white'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>

              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--sp-muted)]" />
                <input
                  value={teamSearch}
                  onChange={(e) => setTeamSearch(e.target.value)}
                  placeholder="Search team, leader or UID..."
                  className="h-9 w-56 rounded-lg border border-white/15 bg-[#080607] pl-8 pr-3 text-xs text-white placeholder:text-[var(--sp-muted)]"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setShowManualEntry((s) => {
                    const next = !s;
                    if (next) {
                      setShowImporter(false);
                      setManualError('');
                      setManualTeam((prev) => ({ ...prev, slotNo: teams.length + 1 }));
                    }
                    return next;
                  });
                }}
                className={
                  showManualEntry
                    ? 'sp-btn-secondary !rounded-lg !px-3.5 !py-2 !text-[11px]'
                    : 'inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#ffb020]/50 bg-[#ffb020]/10 px-3.5 py-2 text-[11px] font-bold uppercase tracking-wider text-[#ffb020] transition-colors hover:bg-[#ffb020]/20'
                }
              >
                <UserPlus className="h-3.5 w-3.5" />
                {showManualEntry ? 'Hide Manual Entry' : 'Manual Entry'}
              </button>

              <button
                type="button"
                onClick={() => {
                  setShowImporter((s) => {
                    const next = !s;
                    if (next) setShowManualEntry(false);
                    return next;
                  });
                }}
                className={
                  showImporter
                    ? 'sp-btn-secondary !rounded-lg !px-3.5 !py-2 !text-[11px]'
                    : 'sp-clay-pill cursor-pointer px-4 py-2 text-[11px] font-bold uppercase tracking-wider'
                }
              >
                <FileSpreadsheet className="h-3.5 w-3.5" />
                {showImporter ? 'Hide Excel Importer' : 'Import / Update Excel'}
              </button>

              {draftCount > 0 && (
                <button
                  type="button"
                  disabled={busyAction}
                  onClick={() => toggleAllTeamsPublish(true)}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-emerald-500/45 bg-emerald-500/15 px-3.5 py-2 text-[11px] font-bold uppercase tracking-wider text-emerald-300 hover:bg-emerald-500/25"
                >
                  <Eye className="h-3.5 w-3.5" />
                  Publish All ({teams.length})
                </button>
              )}

              {publishedCount > 0 && (
                <button
                  type="button"
                  disabled={busyAction}
                  onClick={() => toggleAllTeamsPublish(false)}
                  className="sp-btn-secondary !rounded-lg !px-3.5 !py-2 !text-[11px]"
                >
                  <EyeOff className="h-3.5 w-3.5" />
                  Set All Private
                </button>
              )}

              <button
                type="button"
                disabled={busyAction}
                onClick={() => handleManualSync('Teams')}
                className="sp-btn-secondary !rounded-lg !px-3.5 !py-2 !text-[11px]"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${busyAction ? 'animate-spin' : ''}`} />
                Sync Teams
              </button>

              {teams.length > 0 && (
                <button
                  type="button"
                  disabled={busyAction}
                  onClick={handleDeleteAllTeams}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--sp-red)]/50 bg-[var(--sp-red)]/15 px-3.5 py-2 text-[11px] font-bold uppercase tracking-wider text-[#ff6b7f] transition-colors hover:border-[var(--sp-red)] hover:bg-[var(--sp-red)]/25 hover:text-white disabled:opacity-40"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Delete All ({teams.length})
                </button>
              )}
            </div>
          </div>

          {showManualEntry && (
            <form
              onSubmit={handleCreateManualTeam}
              className="sp-hud-glass space-y-5 p-5 md:p-6"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#ffb020]">
                    Manual Squad Entry
                  </span>
                  <h3 className="font-heading mt-0.5 text-lg text-white">
                    CREATE PRIVATE OR LIVE TEAM CARD
                  </h3>
                </div>
                <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-white/85">
                  <input
                    type="checkbox"
                    checked={manualTeam.isPublished}
                    onChange={(e) =>
                      setManualTeam((prev) => ({ ...prev, isPublished: e.target.checked }))
                    }
                    className="h-4 w-4 accent-[var(--sp-red)]"
                  />
                  <span>Publish immediately</span>
                </label>
              </div>

              {manualError && (
                <div className="rounded-lg border border-[var(--sp-red)]/60 bg-[var(--sp-red)]/10 px-3.5 py-2 text-xs font-medium text-[#ff6b80]">
                  {manualError}
                </div>
              )}

              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
                <div className="lg:col-span-2">
                  <label className="text-[10px] font-bold uppercase tracking-wider text-[var(--sp-muted)]">
                    Team Name *
                  </label>
                  <input
                    required
                    value={manualTeam.teamName}
                    onChange={(e) =>
                      setManualTeam((prev) => ({ ...prev, teamName: e.target.value }))
                    }
                    placeholder="e.g. Crimson Vipers"
                    className="mt-1 h-9 w-full rounded-lg border border-white/15 bg-[#080607] px-3 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-bold uppercase tracking-wider text-[var(--sp-muted)]">
                    Tag (max 5) *
                  </label>
                  <input
                    required
                    maxLength={5}
                    value={manualTeam.teamTag}
                    onChange={(e) =>
                      setManualTeam((prev) => ({
                        ...prev,
                        teamTag: e.target.value.toUpperCase(),
                      }))
                    }
                    placeholder="CVP"
                    className="mt-1 h-9 w-full rounded-lg border border-white/15 bg-[#080607] px-3 font-numeric text-xs uppercase text-white"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-bold uppercase tracking-wider text-[var(--sp-muted)]">
                    Team Leader
                  </label>
                  <input
                    value={manualTeam.leaderName}
                    onChange={(e) =>
                      setManualTeam((prev) => ({ ...prev, leaderName: e.target.value }))
                    }
                    placeholder="Optional (defaults to P1)"
                    className="mt-1 h-9 w-full rounded-lg border border-white/15 bg-[#080607] px-3 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-bold uppercase tracking-wider text-[var(--sp-muted)]">
                    Pool #
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={12}
                    value={manualTeam.groupNo}
                    onChange={(e) =>
                      setManualTeam((prev) => ({
                        ...prev,
                        groupNo: Math.max(1, Number(e.target.value) || 1),
                      }))
                    }
                    className="mt-1 h-9 w-full rounded-lg border border-white/15 bg-[#080607] px-3 font-numeric text-xs text-white"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-bold uppercase tracking-wider text-[var(--sp-muted)]">
                    Region
                  </label>
                  <input
                    value={manualTeam.region}
                    onChange={(e) =>
                      setManualTeam((prev) => ({ ...prev, region: e.target.value }))
                    }
                    placeholder="India"
                    className="mt-1 h-9 w-full rounded-lg border border-white/15 bg-[#080607] px-3 text-xs text-white"
                  />
                </div>
              </div>

              <div>
                <p className="mb-2 text-[10px] font-bold uppercase tracking-wider text-[var(--sp-muted)]">
                  4-Player Squad Roster (Optional UIDs auto-generate if left blank)
                </p>
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  {manualTeam.players.map((player, idx) => (
                    <div
                      key={idx}
                      className="space-y-2 rounded-lg border border-white/10 bg-[#080607]/85 p-3"
                    >
                      <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-[#ffb020]">
                        <span>Player {idx + 1}</span>
                        <select
                          value={player.role}
                          onChange={(e) =>
                            setManualTeam((prev) => ({
                              ...prev,
                              players: prev.players.map((pl, pIdx) =>
                                pIdx === idx ? { ...pl, role: e.target.value } : pl
                              ),
                            }))
                          }
                          className="rounded border border-white/15 bg-[#120a0c] px-1.5 py-0.5 text-[10px] text-white"
                        >
                          {['IGL', 'Rusher', 'Sniper', 'Support', 'Flex'].map((r) => (
                            <option key={r} value={r}>
                              {r}
                            </option>
                          ))}
                        </select>
                      </div>
                      <input
                        value={player.ign}
                        onChange={(e) =>
                          setManualTeam((prev) => ({
                            ...prev,
                            players: prev.players.map((pl, pIdx) =>
                              pIdx === idx ? { ...pl, ign: e.target.value } : pl
                            ),
                          }))
                        }
                        placeholder={`Player ${idx + 1} IGN`}
                        className="h-8 w-full rounded border border-white/15 bg-[#0e080a] px-2.5 text-xs text-white"
                      />
                      <input
                        value={player.ffUid}
                        onChange={(e) =>
                          setManualTeam((prev) => ({
                            ...prev,
                            players: prev.players.map((pl, pIdx) =>
                              pIdx === idx ? { ...pl, ffUid: e.target.value } : pl
                            ),
                          }))
                        }
                        placeholder="Free Fire UID"
                        className="h-8 w-full rounded border border-white/15 bg-[#0e080a] px-2.5 font-numeric text-xs text-white"
                      />
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-end gap-2 border-t border-white/10 pt-3">
                <button
                  type="button"
                  onClick={() => setShowManualEntry(false)}
                  className="sp-btn-secondary !rounded-lg !px-4 !py-2 !text-[11px]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={busyAction}
                  className="sp-clay-pill inline-flex cursor-pointer items-center gap-1.5 px-5 py-2 text-[11px] font-bold uppercase tracking-wider disabled:opacity-45"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Save Team Card
                </button>
              </div>
            </form>
          )}

          {showImporter && (
            <AdminExcelExtractor
              fixedEventId={event.id}
              fixedEventTitle={event.title}
              onCommitted={() => {
                loadWorkspace();
                setShowImporter(false);
              }}
            />
          )}

          {finalsQualifiers.length > 0 && (
            <div className="rounded-xl border border-[var(--sp-red)]/45 bg-[#0c0507]/90 p-5">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-3">
                <div className="flex items-center gap-2.5">
                  <Trophy className="h-4 w-4 text-[var(--sp-red)]" />
                  <h2 className="font-heading text-sm uppercase tracking-wider text-white">
                    GRAND FINALS <span className="text-[var(--sp-red)]">TEAMS</span> ({finalsQualifiers.length}/12)
                  </h2>
                </div>
                <button
                  type="button"
                  disabled={busyAction}
                  onClick={handlePushGrandFinals}
                  className="sp-clay-pill cursor-pointer px-3.5 py-1.5 text-[10px] font-bold uppercase tracking-wider disabled:opacity-40"
                >
                  Push Finals Teams to Public
                </button>
              </div>
              <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {finalsQualifiers.map((f, idx) => (
                  <div
                    key={`admin-finals-team-${f.teamId}`}
                    className="sp-qualify-row flex items-center justify-between rounded-lg border border-[var(--sp-red)]/35 px-3 py-2.5 text-xs"
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span className="font-numeric shrink-0 rounded bg-black/70 px-2 py-0.5 text-[10px] font-bold text-[var(--sp-red)]">
                        #{String(idx + 1).padStart(2, '0')}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-white">{f.teamName}</p>
                        <p className="text-[10px] uppercase tracking-wider text-[var(--sp-muted)]">
                          {f.sourcePool} #{f.rank} &middot; [{f.teamTag}]
                        </p>
                      </div>
                    </div>
                    <span className="font-numeric ml-2 shrink-0 text-[11px] font-bold text-white">
                      {f.totalPoints} pts
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {filteredTeams.length === 0 ? (
            <div className="sp-card !transform-none p-10 text-center">
              <Lock className="mx-auto h-6 w-6 text-[#ffb020]" />
              <p className="mt-2 text-sm font-semibold text-white">No team cards found</p>
              <p className="mt-1 text-xs text-[var(--sp-muted)]">
                Upload a Google Form Excel sheet or use Manual Entry above to create private Team
                Cards. Live users cannot see Draft teams until published.
              </p>
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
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
      )}

      {/* TAB 2: POOLS MANAGER */}
      {activeTab === 'pools' && event && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-white/10 bg-[#0d080a]/90 px-4 py-3">
            <span className="text-xs font-semibold text-[var(--sp-muted)]">
              Auto-sync active · Push latest team &amp; pool changes across all sections
            </span>
            <button
              type="button"
              disabled={busyAction}
              onClick={() => handleManualSync('Pools')}
              className="sp-btn-secondary !rounded-lg !px-3.5 !py-2 !text-[11px]"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${busyAction ? 'animate-spin' : ''}`} />
              Sync Pools
            </button>
          </div>
          {finalsQualifiers.length > 0 && (
            <div className="rounded-xl border border-[var(--sp-red)]/45 bg-[#0c0507]/90 p-5">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-3">
                <div className="flex items-center gap-2.5">
                  <Trophy className="h-4 w-4 text-[var(--sp-red)]" />
                  <div>
                    <h2 className="font-heading text-sm uppercase tracking-wider text-white">
                      GRAND FINALS <span className="text-[var(--sp-red)]">POOL</span> ({finalsQualifiers.length}/12)
                    </h2>
                    <p className="text-[11px] text-[var(--sp-muted)]">
                      Single Finals lobby of 12 qualified teams across 6 maps
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={busyAction}
                  onClick={handlePushGrandFinals}
                  className="sp-clay-pill cursor-pointer px-3.5 py-1.5 text-[10px] font-bold uppercase tracking-wider disabled:opacity-40"
                >
                  Push Finals Pool to Public
                </button>
              </div>
              <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                {finalsQualifiers.map((f, idx) => (
                  <div
                    key={`admin-finals-pool-${f.teamId}`}
                    className="sp-qualify-row flex items-center justify-between rounded-lg border border-[var(--sp-red)]/35 px-3.5 py-2.5 text-xs"
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span className="font-numeric shrink-0 rounded border border-[var(--sp-red)]/45 bg-black/70 px-2 py-0.5 text-[10px] font-bold text-[var(--sp-red)]">
                        SLOT {String(idx + 1).padStart(2, '0')}
                      </span>
                      <span className="truncate font-semibold text-white">{f.teamName}</span>
                    </div>
                    <span className="font-numeric ml-2 shrink-0 text-[11px] font-bold text-white/75">
                      [{f.teamTag}]
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          <AdminPoolsManager
            event={event}
            teams={teams}
            pools={pools}
            onRefresh={loadWorkspace}
          />
        </div>
      )}

      {/* TAB 3: MATCH SCREENSHOTS (PADDLEOCR) */}
      {activeTab === 'screenshots' && event && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-white/10 bg-[#0d080a]/90 px-4 py-3">
            <span className="text-xs font-semibold text-[var(--sp-muted)]">
              Auto-sync active · Sync latest teams &amp; match results with leaderboard
            </span>
            <button
              type="button"
              disabled={busyAction}
              onClick={() => handleManualSync('Match Scanner')}
              className="sp-btn-secondary !rounded-lg !px-3.5 !py-2 !text-[11px]"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${busyAction ? 'animate-spin' : ''}`} />
              Sync Scanner
            </button>
          </div>
          <AdminMatchScanner fixedEventId={event.id} onResultSaved={loadWorkspace} />
        </div>
      )}

      {/* TAB 4: LIVE LEADERBOARD */}
      {activeTab === 'leaderboard' && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-white/10 bg-[#0d080a]/90 p-4">
            <div className="inline-flex rounded-lg border border-white/10 bg-[#080607] p-0.5">
              {(
                [
                  { id: 'overall', label: 'Overall' },
                  { id: 'day1', label: 'Saturday Qualifiers' },
                  { id: 'day2', label: 'Sunday Finale' },
                ] as const
              ).map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setLbScope(s.id)}
                  className={`cursor-pointer rounded-md px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-wider ${
                    lbScope === s.id
                      ? 'bg-[var(--sp-red)] text-white'
                      : 'text-[var(--sp-muted)] hover:text-white'
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <select
                value={lbPoolFilter}
                onChange={(e) => setLbPoolFilter(e.target.value)}
                className="h-9 rounded-lg border border-white/15 bg-[#080607] px-3 text-xs font-semibold uppercase text-[#ffb020]"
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
                className="sp-btn-secondary !rounded-lg !px-3.5 !py-2 !text-[11px]"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${busyAction ? 'animate-spin' : ''}`} />
                Recompute
              </button>

              <button
                type="button"
                disabled={busyAction}
                onClick={() => handleManualSync('Leaderboard')}
                className="sp-btn-secondary !rounded-lg !px-3.5 !py-2 !text-[11px]"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${busyAction ? 'animate-spin' : ''}`} />
                Sync Leaderboard
              </button>

              <button
                type="button"
                disabled={busyAction}
                onClick={handlePushGrandFinals}
                className="sp-clay-pill inline-flex cursor-pointer items-center gap-1.5 px-4 py-2 text-[11px] font-bold uppercase tracking-wider disabled:opacity-40"
              >
                <Trophy className="h-3.5 w-3.5" />
                Push Grand Finals (Top 12) to Public
              </button>

              <button
                type="button"
                disabled={busyAction}
                onClick={toggleLeaderboardPublish}
                className={
                  event?.leaderboardPublished
                    ? 'inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-emerald-500/45 bg-emerald-500/15 px-4 py-2 text-[11px] font-bold uppercase tracking-wider text-emerald-300 transition-colors hover:bg-emerald-500/25 disabled:opacity-40'
                    : 'sp-clay-pill inline-flex cursor-pointer items-center gap-1.5 px-4 py-2 text-[11px] font-bold uppercase tracking-wider disabled:opacity-40'
                }
              >
                {event?.leaderboardPublished ? (
                  <>
                    <Eye className="h-3.5 w-3.5" />
                    Leaderboard Live · Lock Public
                  </>
                ) : (
                  <>
                    <Lock className="h-3.5 w-3.5" />
                    Publish Leaderboard Publicly
                  </>
                )}
              </button>
            </div>
          </div>

          <PoolLeaderboardView
            poolLeaderboards={currentPoolLeaderboards}
            rows={currentLbRows}
            searchable
          />

          {(workspace?.topPlayers || []).length > 0 && (
            <div className="sp-card !transform-none overflow-hidden">
              <div className="border-b border-white/10 px-5 py-3.5">
                <h3 className="font-heading text-sm text-white">
                  TOP <span className="text-[var(--sp-red)]">FRAGGERS</span>
                </h3>
              </div>
              <div className="grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-5">
                {(workspace?.topPlayers || []).slice(0, 5).map((p, idx) => (
                  <div
                    key={p.playerId}
                    className="rounded-lg border border-white/10 bg-[#080607]/85 p-3.5"
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span
                        className={`font-numeric font-bold ${
                          idx === 0 ? 'text-[var(--sp-red)]' : 'text-white'
                        }`}
                      >
                        #{idx + 1}
                      </span>
                      <span className="font-numeric text-[var(--sp-muted)]">[{p.teamTag}]</span>
                    </div>
                    <p className="mt-1.5 truncate font-semibold text-white">{p.ign}</p>
                    {p.realName && p.realName.toLowerCase() !== p.ign.toLowerCase() && (
                      <p className="truncate text-[10px] text-[var(--sp-muted)]">{p.realName}</p>
                    )}
                    <div className="mt-2.5 flex items-center justify-between border-t border-white/10 pt-2 font-numeric text-xs">
                      <span className="font-bold text-[var(--sp-red)]">{p.kills} K</span>
                      <span className="text-[var(--sp-muted)]">{p.damage} DMG</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 5: EVENT SETTINGS & RULES */}
      {activeTab === 'config' && (
        <form onSubmit={handleSaveConfig} className="sp-hud-glass space-y-6 p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-3">
            <div>
              <h2 className="font-heading text-lg text-white">Public Event Details &amp; Rules</h2>
              <p className="mt-0.5 text-xs text-[var(--sp-muted)]">
                Changes saved here immediately update the public Domination Series hub.
              </p>
            </div>
            <button
              type="button"
              disabled={busyAction}
              onClick={() => handleManualSync('Settings & Rules')}
              className="sp-btn-secondary !rounded-lg !px-3.5 !py-2 !text-[11px]"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${busyAction ? 'animate-spin' : ''}`} />
              Sync Settings
            </button>
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            <div className="md:col-span-2">
              <label className="text-[10px] font-bold uppercase tracking-wider text-[var(--sp-muted)]">
                Event Title
              </label>
              <input
                value={cfgTitle}
                onChange={(e) => setCfgTitle(e.target.value)}
                className="mt-1 h-10 w-full rounded-lg border border-white/15 bg-[#080607] px-3 text-sm text-white"
              />
            </div>
            <div>
              <label className="text-[10px] font-bold uppercase tracking-wider text-[var(--sp-muted)]">
                Lifecycle Status
              </label>
              <select
                value={cfgStatus}
                onChange={(e) => setCfgStatus(e.target.value as TournamentEvent['status'])}
                className="mt-1 h-10 w-full rounded-lg border border-white/15 bg-[#080607] px-3 text-sm text-white"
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
            <label className="text-[10px] font-bold uppercase tracking-wider text-[var(--sp-muted)]">
              Subtitle
            </label>
            <input
              value={cfgSubtitle}
              onChange={(e) => setCfgSubtitle(e.target.value)}
              className="mt-1 h-10 w-full rounded-lg border border-white/15 bg-[#080607] px-3 text-sm text-white"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-4">
            <div>
              <label className="text-[10px] font-bold uppercase tracking-wider text-[var(--sp-muted)]">
                Prize / Entry Label
              </label>
              <input
                value={cfgPrizePool}
                onChange={(e) => setCfgPrizePool(e.target.value)}
                className="mt-1 h-10 w-full rounded-lg border border-white/15 bg-[#080607] px-3 text-sm text-white"
              />
            </div>
            <div>
              <label className="text-[10px] font-bold uppercase tracking-wider text-[var(--sp-muted)]">
                Total Slots
              </label>
              <input
                type="number"
                value={cfgSlots}
                onChange={(e) => setCfgSlots(Number(e.target.value))}
                className="mt-1 h-10 w-full rounded-lg border border-white/15 bg-[#080607] px-3 font-numeric text-sm text-white"
              />
            </div>
            <div>
              <label className="text-[10px] font-bold uppercase tracking-wider text-[var(--sp-muted)]">
                Points / Kill
              </label>
              <input
                type="number"
                min={0}
                value={cfgKillPoints}
                onChange={(e) => setCfgKillPoints(Number(e.target.value))}
                className="mt-1 h-10 w-full rounded-lg border border-white/15 bg-[#080607] px-3 font-numeric text-sm text-white"
              />
            </div>
            <div>
              <label className="text-[10px] font-bold uppercase tracking-wider text-[var(--sp-muted)]">
                Required Maps
              </label>
              <input
                value={cfgMaps}
                onChange={(e) => setCfgMaps(e.target.value)}
                className="mt-1 h-10 w-full rounded-lg border border-white/15 bg-[#080607] px-3 text-sm text-white"
              />
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <label className="text-[10px] font-bold uppercase tracking-wider text-[var(--sp-muted)]">
                Google Form Registration URL
              </label>
              <input
                value={cfgRegistrationUrl}
                onChange={(e) => setCfgRegistrationUrl(e.target.value)}
                className="mt-1 h-10 w-full rounded-lg border border-white/15 bg-[#080607] px-3 text-xs text-white"
              />
            </div>
            <div>
              <label className="text-[10px] font-bold uppercase tracking-wider text-[var(--sp-muted)]">
                YouTube Stream URL
              </label>
              <input
                value={cfgStreamUrl}
                onChange={(e) => setCfgStreamUrl(e.target.value)}
                placeholder="https://www.youtube.com/@SyndicatePrimeOG"
                className="mt-1 h-10 w-full rounded-lg border border-white/15 bg-[#080607] px-3 text-xs text-white"
              />
            </div>
          </div>

          <div>
            <label className="text-[10px] font-bold uppercase tracking-wider text-[var(--sp-muted)]">
              Rulebook Summary
            </label>
            <textarea
              rows={5}
              value={cfgRules}
              onChange={(e) => setCfgRules(e.target.value)}
              className="mt-1 w-full rounded-lg border border-white/15 bg-[#080607] p-3 text-xs leading-relaxed text-white"
            />
          </div>

          <div className="flex justify-end border-t border-white/10 pt-4">
            <button
              type="submit"
              disabled={busyAction}
              className="sp-clay-pill cursor-pointer px-6 py-2.5 text-xs font-bold uppercase tracking-wider disabled:opacity-50"
            >
              <Save className="h-4 w-4" />
              Save Configuration
            </button>
          </div>
        </form>
      )}

      {/* TAB 6: EVENT POLLS */}
      {activeTab === 'polls' && (
        <div className="space-y-4">
          <div className="sp-hud-glass flex flex-wrap items-center justify-between gap-3 p-4">
            <div>
              <p className="font-heading text-sm text-white">Public Poll Visibility</p>
              <p className="text-xs text-[var(--sp-muted)]">
                {event?.pollsPublished
                  ? 'Polls are currently live and visible on /polls and the Home page.'
                  : 'Polls are currently locked behind the horror seal across public pages.'}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                disabled={busyAction}
                onClick={() => handleManualSync('Polls')}
                className="sp-btn-secondary !rounded-lg !px-3.5 !py-2 !text-[11px]"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${busyAction ? 'animate-spin' : ''}`} />
                Sync Polls
              </button>
              <button
                type="button"
                disabled={busyAction}
                onClick={togglePollsPublish}
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-4 py-2 text-xs font-bold uppercase tracking-wider transition-colors disabled:opacity-40 ${
                  event?.pollsPublished
                    ? 'border-emerald-500/45 bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25'
                    : 'sp-clay-pill'
                }`}
              >
                {event?.pollsPublished ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                {event?.pollsPublished ? 'Unpublish Polls' : 'Publish Polls Live'}
              </button>
            </div>
          </div>

          <div className="grid gap-5 lg:grid-cols-12">
          <form onSubmit={handleCreatePoll} className="sp-hud-glass space-y-4 p-5 lg:col-span-5">
            <div className="border-b border-white/10 pb-3">
              <h2 className="font-heading text-base text-white">Create Event Poll</h2>
            </div>

            <button
              type="button"
              disabled={busyAction || teams.length < 2}
              onClick={handleGenerateTeamPoll}
              className="sp-btn-secondary w-full !rounded-lg !py-2 !text-[11px] disabled:opacity-40"
            >
              <Plus className="h-3.5 w-3.5" />
              Auto-Generate Winner Poll ({teams.length} Teams)
            </button>

            <div className="space-y-3 border-t border-white/10 pt-4">
              <div>
                <label className="text-[10px] font-bold uppercase tracking-wider text-[var(--sp-muted)]">
                  Question
                </label>
                <input
                  required
                  value={pollQuestion}
                  onChange={(e) => setPollQuestion(e.target.value)}
                  placeholder="Who dominates Saturday Qualifiers?"
                  className="mt-1 h-9 w-full rounded-lg border border-white/15 bg-[#080607] px-3 text-xs text-white"
                />
              </div>
              <div>
                <label className="text-[10px] font-bold uppercase tracking-wider text-[var(--sp-muted)]">
                  Options (one per line)
                </label>
                <textarea
                  required
                  rows={4}
                  value={pollOptionsText}
                  onChange={(e) => setPollOptionsText(e.target.value)}
                  placeholder={'Pool A\nPool B\nPool C'}
                  className="mt-1 w-full rounded-lg border border-white/15 bg-[#080607] p-3 text-xs text-white"
                />
              </div>
              <button
                type="submit"
                disabled={busyAction}
                className="sp-clay-pill w-full cursor-pointer py-2.5 text-[11px] font-bold uppercase tracking-wider"
              >
                Launch Poll
              </button>
            </div>
          </form>

          <div className="space-y-4 lg:col-span-7">
            {(workspace?.polls || []).map((poll) => (
              <div key={poll.id} className="sp-card sp-bracket-tl !transform-none p-5">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-2.5">
                  <span className="font-numeric text-[10px] font-bold uppercase text-[#ffb020]">
                    {poll.totalVotes} Votes · {poll.isClosed ? 'Closed' : 'Active'}
                  </span>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={busyAction}
                      onClick={() =>
                        editingPollId === poll.id ? cancelEditPoll() : startEditPoll(poll)
                      }
                      className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-white/15 bg-[#080607] px-2.5 py-1 text-[10px] font-bold uppercase text-[#ffb020] hover:border-[#ffb020] disabled:opacity-40"
                    >
                      {editingPollId === poll.id ? (
                        <>
                          <X className="h-3 w-3" />
                          Cancel
                        </>
                      ) : (
                        <>
                          <Pencil className="h-3 w-3" />
                          Edit
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      disabled={busyAction}
                      onClick={() => togglePollClose(poll)}
                      className="cursor-pointer rounded-lg border border-white/15 bg-[#080607] px-2.5 py-1 text-[10px] font-bold uppercase text-white/85 hover:border-[var(--sp-red)] disabled:opacity-40"
                    >
                      {poll.isClosed ? 'Reopen' : 'Close Poll'}
                    </button>
                    <button
                      type="button"
                      disabled={busyAction}
                      onClick={() => handleDeletePoll(poll.id, poll.question)}
                      aria-label={`Delete poll ${poll.question}`}
                      className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-[var(--sp-red)]/35 bg-[var(--sp-red)]/10 px-2.5 py-1 text-[10px] font-bold uppercase text-[#ff6b7f] transition-colors hover:border-[var(--sp-red)] hover:bg-[var(--sp-red)]/20 hover:text-white disabled:opacity-40"
                    >
                      <Trash2 className="h-3 w-3" />
                      Delete
                    </button>
                  </div>
                </div>
                {editingPollId === poll.id ? (
                  <form onSubmit={handleSaveEditPoll} className="mt-3 space-y-3">
                    <div>
                      <label className="text-[10px] font-bold uppercase tracking-wider text-[var(--sp-muted)]">
                        Question
                      </label>
                      <input
                        required
                        value={editPollQuestion}
                        onChange={(e) => setEditPollQuestion(e.target.value)}
                        className="mt-1 h-9 w-full rounded-lg border border-white/15 bg-[#080607] px-3 text-xs text-white"
                      />
                    </div>
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <label className="text-[10px] font-bold uppercase tracking-wider text-[var(--sp-muted)]">
                          Options
                        </label>
                        <button
                          type="button"
                          onClick={() =>
                            setEditPollOptions((prev) => [...prev, { label: '' }])
                          }
                          className="inline-flex cursor-pointer items-center gap-1 text-[10px] font-bold uppercase text-[#ffb020] hover:text-white"
                        >
                          <Plus className="h-3 w-3" />
                          Add Option
                        </button>
                      </div>
                      {editPollOptions.map((opt, idx) => (
                        <div key={opt.id || idx} className="flex items-center gap-2">
                          <input
                            required
                            value={opt.label}
                            onChange={(e) =>
                              setEditPollOptions((prev) =>
                                prev.map((item, i) =>
                                  i === idx ? { ...item, label: e.target.value } : item
                                )
                              )
                            }
                            placeholder={`Option ${idx + 1}`}
                            className="h-8 flex-1 rounded-lg border border-white/15 bg-[#080607] px-3 text-xs text-white"
                          />
                          {editPollOptions.length > 2 && (
                            <button
                              type="button"
                              onClick={() =>
                                setEditPollOptions((prev) => prev.filter((_, i) => i !== idx))
                              }
                              aria-label="Remove option"
                              className="cursor-pointer rounded-lg border border-white/15 bg-[#080607] p-1.5 text-[var(--sp-muted)] hover:border-[var(--sp-red)] hover:text-white"
                            >
                              <X className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                    <div className="flex justify-end gap-2 pt-1">
                      <button
                        type="button"
                        onClick={cancelEditPoll}
                        className="cursor-pointer rounded-lg border border-white/15 bg-[#080607] px-3 py-1.5 text-[11px] font-bold uppercase text-white/80 hover:border-white/30"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        disabled={busyAction}
                        className="sp-clay-pill cursor-pointer px-4 py-1.5 text-[11px] font-bold uppercase tracking-wider disabled:opacity-40"
                      >
                        <Save className="h-3.5 w-3.5" />
                        Save Poll
                      </button>
                    </div>
                  </form>
                ) : (
                  <>
                    <h3 className="mt-3 text-sm font-bold text-white">{poll.question}</h3>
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
                  </>
                )}
              </div>
            ))}
            {(workspace?.polls || []).length === 0 && (
              <div className="sp-card !transform-none p-8 text-center text-sm text-[var(--sp-muted)]">
                No polls attached to Domination Series yet.
              </div>
            )}
          </div>
          </div>
        </div>
      )}
    </div>
  );
}
