'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import {
  CheckCircle2,
  ExternalLink,
  Plus,
  ScanSearch,
  Upload,
} from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { TournamentEvent } from '@/lib/types';

interface RosterPlayer {
  id: string;
  ign: string;
  ffUid: string;
  role: string;
  isSub?: boolean;
  totalKills?: number;
  totalDamage?: number;
}

interface AdminTeam {
  id: string;
  name: string;
  tag: string;
  slug: string;
  region: string;
  groupNo: number;
  poolName?: string;
  roster: RosterPlayer[];
}

interface PlayerMatchStat {
  playerId: string | null;
  ign: string;
  detectedIgn?: string;
  ffUid: string;
  role?: string;
  kills: number;
  damage: number;
  matchedConfidence?: number;
  matchedSource?: 'name' | 'position' | 'detected' | 'unmatched';
}

interface MatchResultRecord {
  id: string;
  teamId: string;
  placement: number;
  kills: number;
  damage: number;
  placementPoints: number;
  killPoints: number;
  points: number;
  playerStats: PlayerMatchStat[];
}

interface AdminMatch {
  id: string;
  stage: string;
  day: number;
  matchNo: number;
  map: string;
  groupNo?: number | null;
  status: string;
  results: MatchResultRecord[];
}

interface EventMatchesResponse {
  event: TournamentEvent & {
    scoringConfig?: {
      killPoints?: number;
      placementPoints?: Record<string, number>;
    };
  };
  matches: AdminMatch[];
  teams: AdminTeam[];
}

interface OcrAnalysisResponse {
  placement: number;
  kills: number;
  damage: number;
  playerStats: PlayerMatchStat[];
  confidence: number;
  engine: string;
  rawText: string;
}

interface OcrEngineStatus {
  configured: boolean;
  engine: string;
  lang: string;
  message?: string;
}

interface AdminMatchScannerProps {
  fixedEventId?: string;
  onResultSaved?: () => void;
}

export function AdminMatchScanner({
  fixedEventId,
  onResultSaved,
}: AdminMatchScannerProps) {
  const [events, setEvents] = useState<TournamentEvent[]>([]);
  const [selectedEventId, setSelectedEventId] = useState(fixedEventId || '');
  const [eventData, setEventData] = useState<EventMatchesResponse | null>(null);
  const [selectedMatchId, setSelectedMatchId] = useState('');
  const [selectedTeamId, setSelectedTeamId] = useState('');
  const [poolFilter, setPoolFilter] = useState<string>('all');
  const [showNewMatchForm, setShowNewMatchForm] = useState(false);

  const [newStage, setNewStage] = useState('Qualifiers');
  const [newDay, setNewDay] = useState(1);
  const [newMatchNo, setNewMatchNo] = useState(1);
  const [newMap, setNewMap] = useState('Bermuda');
  const [newGroupNo, setNewGroupNo] = useState<string>('');
  const [creatingMatch, setCreatingMatch] = useState(false);

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [analyzing, setAnalyzing] = useState(false);
  const [ocrProgress, setOcrProgress] = useState(0);
  const [ocrStage, setOcrStage] = useState('');
  const [ocrConfidence, setOcrConfidence] = useState<number | null>(null);
  const [ocrStatus, setOcrStatus] = useState<OcrEngineStatus | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [placement, setPlacement] = useState(1);
  const [teamKills, setTeamKills] = useState(0);
  const [teamDamage, setTeamDamage] = useState(0);
  const [playerStats, setPlayerStats] = useState<PlayerMatchStat[]>([]);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState('');
  const preserveFeedbackRef = useRef(false);

  useEffect(() => {
    apiFetch<OcrEngineStatus>('/admin/matches/ocr-status')
      .then((st) => setOcrStatus(st))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (fixedEventId) {
      setSelectedEventId(fixedEventId);
      return;
    }
    apiFetch<{ events: TournamentEvent[] }>('/admin/events')
      .then((res) => {
        const list = res.events || [];
        setEvents(list);
        if (list.length > 0) {
          const dom = list.find((e) => e.slug === 'domination-series-extreme-rules');
          setSelectedEventId((dom || list[0]).id);
        }
      })
      .catch(() => {});
  }, [fixedEventId]);

  const loadEventMatches = useCallback(async (eventId: string): Promise<EventMatchesResponse | null> => {
    if (!eventId) return null;
    try {
      const data = await apiFetch<EventMatchesResponse>(`/admin/events/${eventId}/matches`);
      setEventData(data);
      if (data.matches.length > 0) {
        setSelectedMatchId((prev) =>
          data.matches.some((m) => m.id === prev) ? prev : data.matches[0].id
        );
        const maxNo = data.matches.reduce((mx, m) => Math.max(mx, m.matchNo), 0);
        setNewMatchNo(maxNo + 1);
      } else {
        setSelectedMatchId('');
        setNewMatchNo(1);
        setShowNewMatchForm(true);
      }
      if (data.teams.length > 0) {
        setSelectedTeamId((prev) =>
          data.teams.some((t) => t.id === prev) ? prev : data.teams[0].id
        );
      }
      return data;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load matches');
      return null;
    }
  }, []);

  useEffect(() => {
    loadEventMatches(selectedEventId);
  }, [selectedEventId, loadEventMatches]);

  const currentMatch = useMemo(
    () => eventData?.matches.find((m) => m.id === selectedMatchId) || null,
    [eventData, selectedMatchId]
  );

  const availablePools = useMemo(() => {
    const groups = new Set<number>();
    (eventData?.teams || []).forEach((t) => groups.add(t.groupNo || 1));
    return Array.from(groups).sort((a, b) => a - b);
  }, [eventData]);

  const filteredTeams = useMemo(() => {
    const list = eventData?.teams || [];
    if (poolFilter === 'all') return list;
    return list.filter((t) => String(t.groupNo || 1) === poolFilter);
  }, [eventData, poolFilter]);

  const currentTeam = useMemo(
    () =>
      filteredTeams.find((t) => t.id === selectedTeamId) ||
      eventData?.teams.find((t) => t.id === selectedTeamId) ||
      filteredTeams[0] ||
      null,
    [filteredTeams, eventData, selectedTeamId]
  );

  useEffect(() => {
    if (!currentTeam) return;
    const existing = currentMatch?.results.find((r) => r.teamId === currentTeam.id);

    if (preserveFeedbackRef.current) {
      preserveFeedbackRef.current = false;
    } else {
      setFeedback('');
    }
    setError('');
    setSelectedFile(null);
    setOcrProgress(0);
    setOcrStage('');
    setOcrConfidence(null);
    setPreviewUrl('');

    if (existing) {
      setPlacement(existing.placement);
      setTeamKills(existing.kills);
      setTeamDamage(existing.damage || 0);
      if (existing.playerStats && existing.playerStats.length > 0) {
        setPlayerStats(existing.playerStats);
      } else {
        setPlayerStats(
          currentTeam.roster.map((p) => ({
            playerId: p.id,
            ign: p.ign,
            ffUid: p.ffUid,
            role: p.role,
            kills: 0,
            damage: 0,
          }))
        );
      }
    } else {
      setPlacement(1);
      setTeamKills(0);
      setTeamDamage(0);
      setPlayerStats(
        currentTeam.roster.map((p) => ({
          playerId: p.id,
          ign: p.ign,
          ffUid: p.ffUid,
          role: p.role,
          kills: 0,
          damage: 0,
        }))
      );
    }
  }, [currentTeam, currentMatch]);

  const handleCreateMatch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedEventId) return;
    setCreatingMatch(true);
    setError('');
    try {
      const res = await apiFetch<{ match: AdminMatch }>('/admin/matches', {
        method: 'POST',
        body: JSON.stringify({
          eventId: selectedEventId,
          stage: newStage,
          day: Number(newDay),
          matchNo: Number(newMatchNo),
          map: newMap,
          groupNo: newGroupNo ? Number(newGroupNo) : null,
        }),
      });
      await loadEventMatches(selectedEventId);
      setSelectedMatchId(res.match.id);
      setShowNewMatchForm(false);
      if (newGroupNo) setPoolFilter(newGroupNo);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create match');
    } finally {
      setCreatingMatch(false);
    }
  };

  const handleScreenshotUpload = async (file: File) => {
    if (!currentTeam) return;
    const url = URL.createObjectURL(file);
    setSelectedFile(file);
    setPreviewUrl(url);
    setAnalyzing(true);
    setOcrProgress(18);
    setOcrStage('Uploading screenshot...');
    setError('');
    setFeedback('');

    const progressTimer = setInterval(() => {
      setOcrProgress((prev) => {
        if (prev >= 90) return prev;
        const next = prev < 45 ? prev + 14 : prev < 75 ? prev + 9 : prev + 3;
        if (next >= 70) {
          setOcrStage('Matching saved roster & kills...');
        } else if (next >= 40) {
          setOcrStage('Detecting standing, kills & damage...');
        }
        return Math.min(90, next);
      });
    }, 650);

    try {
      const fd = new FormData();
      fd.append('screenshot', file);
      fd.append('teamId', currentTeam.id);
      fd.append('teamName', currentTeam.name);
      fd.append('teamTag', currentTeam.tag);

      const res = await apiFetch<OcrAnalysisResponse>('/admin/matches/analyze-screenshot', {
        method: 'POST',
        body: fd,
      });

      clearInterval(progressTimer);
      setOcrProgress(100);
      setOcrStage('Extraction complete');

      const statsList = res.playerStats || [];
      const sumKills = statsList.reduce((sum, p) => sum + (Number(p.kills) || 0), 0);
      const sumDamage = statsList.reduce((sum, p) => sum + (Number(p.damage) || 0), 0);
      const finalKills = statsList.length > 0 ? Math.max(Number(res.kills || 0), sumKills) : Number(res.kills || 0);
      const finalDamage = statsList.length > 0 ? Math.max(Number(res.damage || 0), sumDamage) : Number(res.damage || 0);

      setPlacement(res.placement);
      setTeamKills(finalKills);
      setTeamDamage(finalDamage);
      if (statsList.length > 0) {
        setPlayerStats(statsList);
      }
      setOcrConfidence(res.confidence);
      const matchedCount = statsList.filter((p) => (p.matchedConfidence || 0) >= 0.35).length;
      setFeedback(
        `Extracted #${res.placement} standing · ${finalKills} team kills · ${finalDamage} team damage (${matchedCount}/${statsList.length} players matched). Review and click Save to update the live leaderboard.`
      );
    } catch (err) {
      clearInterval(progressTimer);
      setOcrProgress(0);
      setOcrStage('');
      setError(err instanceof Error ? err.message : 'Screenshot analysis failed');
    } finally {
      clearInterval(progressTimer);
      setAnalyzing(false);
    }
  };

  const syncTotalsFromPlayers = (list: PlayerMatchStat[] = playerStats) => {
    setTeamKills(list.reduce((sum, p) => sum + (Number(p.kills) || 0), 0));
    setTeamDamage(list.reduce((sum, p) => sum + (Number(p.damage) || 0), 0));
  };

  const updatePlayerStat = (idx: number, field: 'kills' | 'damage' | 'ign', value: number | string) => {
    const next = playerStats.map((p, i) => {
      if (i !== idx) return p;
      if (field === 'ign') return { ...p, ign: String(value) };
      return { ...p, [field]: Math.max(0, Number(value) || 0) };
    });
    setPlayerStats(next);
    if (field === 'kills' || field === 'damage') {
      syncTotalsFromPlayers(next);
    }
  };

  const killMultiplier = eventData?.event?.scoringConfig?.killPoints ?? 1;
  const placementTable = eventData?.event?.scoringConfig?.placementPoints || {};
  const previewPlacePts = Number(placementTable[String(placement)] ?? 0);
  const previewKillPts = Number(teamKills) * Number(killMultiplier);
  const previewTotalPts = previewPlacePts + previewKillPts;

  const handleSaveTeamResult = async (advanceToNext = true) => {
    if (!currentMatch || !currentTeam) return;
    setSaving(true);
    setError('');
    setFeedback('');

    try {
      const saveRes = await apiFetch<{
        leaderboardRows?: number;
        teamStanding?: {
          rank: number;
          totalPoints: number;
          kills: number;
          totalDamage: number;
        } | null;
      }>(`/admin/matches/${currentMatch.id}/team-result`, {
        method: 'POST',
        body: JSON.stringify({
          teamId: currentTeam.id,
          placement: Number(placement),
          kills: Number(teamKills),
          damage: Number(teamDamage),
          playerStats,
          autoPublish: true,
        }),
      });

      const refreshed = await loadEventMatches(selectedEventId);
      onResultSaved?.();

      const standingNote = saveRes.teamStanding
        ? ` — Leaderboard updated: Rank #${saveRes.teamStanding.rank} (${saveRes.teamStanding.totalPoints} PTS, ${saveRes.teamStanding.kills} Kills)`
        : ' — Live leaderboard updated';
      const savedBanner = `Saved [${currentTeam.tag}] ${currentTeam.name} (#${placement}, ${teamKills} K, ${teamDamage} DMG, ${previewTotalPts} PTS)${standingNote}.`;
      setFeedback(savedBanner);

      if (advanceToNext) {
        const refreshedMatch =
          refreshed?.matches.find((m) => m.id === currentMatch.id) || currentMatch;
        const nextPending = (refreshed?.teams || filteredTeams).find(
          (t) =>
            (poolFilter === 'all' || String(t.groupNo || 1) === poolFilter) &&
            t.id !== currentTeam.id &&
            !refreshedMatch.results.some((r) => r.teamId === t.id)
        );
        if (nextPending) {
          preserveFeedbackRef.current = true;
          setSelectedTeamId(nextPending.id);
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save result');
    } finally {
      setSaving(false);
    }
  };

  const savedCount = currentMatch?.results.length ?? 0;
  const totalTeams = eventData?.teams.length ?? 0;

  return (
    <div className="space-y-5">
      {/* Compact Match Selector & Collapsible New Lobby Toolbar */}
      <div className="sp-hud-glass p-4 md:px-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            {!fixedEventId && (
              <select
                value={selectedEventId}
                onChange={(e) => setSelectedEventId(e.target.value)}
                className="h-9 rounded-lg border border-white/15 bg-[#080607] px-3 text-xs font-semibold text-white"
              >
                {events.map((ev) => (
                  <option key={ev.id} value={ev.id}>
                    {ev.title}
                  </option>
                ))}
              </select>
            )}

            <div className="flex flex-wrap items-center gap-1.5">
              {(eventData?.matches || []).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => {
                    setSelectedMatchId(m.id);
                    if (m.groupNo) setPoolFilter(String(m.groupNo));
                  }}
                  className={`cursor-pointer rounded-lg border px-3 py-1.5 text-[11px] font-bold uppercase tracking-wider transition-colors ${
                    m.id === selectedMatchId
                      ? 'border-[var(--sp-red)] bg-[var(--sp-red)]/15 text-white'
                      : 'border-white/10 bg-[#080607]/80 text-[var(--sp-muted)] hover:border-white/25 hover:text-white'
                  }`}
                >
                  D{m.day} · M{m.matchNo} ({m.map})
                  <span className="ml-1.5 font-numeric text-[10px] text-[#ffb020]">
                    {m.results.length}/{totalTeams}
                  </span>
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowNewMatchForm((s) => !s)}
              className="sp-btn-secondary !rounded-lg !px-3.5 !py-2 !text-[10px]"
            >
              <Plus className="h-3.5 w-3.5" />
              {showNewMatchForm ? 'Close' : 'New Match'}
            </button>
            <Link
              href={
                eventData?.event?.slug
                  ? `/leaderboard?event=${encodeURIComponent(eventData.event.slug)}`
                  : '/leaderboard'
              }
              target="_blank"
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-[#080607] px-3 py-2 text-[10px] font-bold uppercase tracking-wider text-white/85 hover:border-[var(--sp-red)]"
            >
              Leaderboard <ExternalLink className="h-3 w-3 text-[#ffb020]" />
            </Link>
          </div>
        </div>

        {showNewMatchForm && (
          <form
            onSubmit={handleCreateMatch}
            className="mt-4 grid gap-3 border-t border-white/10 pt-4 sm:grid-cols-6 sm:items-end"
          >
            <div>
              <label className="text-[10px] font-bold uppercase text-[var(--sp-muted)]">Stage</label>
              <input
                value={newStage}
                onChange={(e) => setNewStage(e.target.value)}
                className="mt-1 h-9 w-full rounded-lg border border-white/15 bg-[#080607] px-3 text-xs text-white"
              />
            </div>
            <div>
              <label className="text-[10px] font-bold uppercase text-[var(--sp-muted)]">Day</label>
              <input
                type="number"
                min={1}
                value={newDay}
                onChange={(e) => setNewDay(Number(e.target.value))}
                className="mt-1 h-9 w-full rounded-lg border border-white/15 bg-[#080607] px-3 font-numeric text-xs text-white"
              />
            </div>
            <div>
              <label className="text-[10px] font-bold uppercase text-[var(--sp-muted)]">Match #</label>
              <input
                type="number"
                min={1}
                value={newMatchNo}
                onChange={(e) => setNewMatchNo(Number(e.target.value))}
                className="mt-1 h-9 w-full rounded-lg border border-white/15 bg-[#080607] px-3 font-numeric text-xs text-white"
              />
            </div>
            <div>
              <label className="text-[10px] font-bold uppercase text-[var(--sp-muted)]">Map</label>
              <select
                value={newMap}
                onChange={(e) => setNewMap(e.target.value)}
                className="mt-1 h-9 w-full rounded-lg border border-white/15 bg-[#080607] px-3 text-xs text-white"
              >
                <option value="Bermuda">Bermuda</option>
                <option value="Purgatory">Purgatory</option>
                <option value="Kalahari">Kalahari</option>
                <option value="Alpine">Alpine</option>
              </select>
            </div>
            <div>
              <label className="text-[10px] font-bold uppercase text-[var(--sp-muted)]">Pool</label>
              <select
                value={newGroupNo}
                onChange={(e) => setNewGroupNo(e.target.value)}
                className="mt-1 h-9 w-full rounded-lg border border-white/15 bg-[#080607] px-3 text-xs text-white"
              >
                <option value="">All / Finale</option>
                {availablePools.map((g) => (
                  <option key={g} value={String(g)}>
                    Pool {String.fromCharCode(64 + ((g - 1) % 26) + 1)}
                  </option>
                ))}
              </select>
            </div>
            <button
              type="submit"
              disabled={creatingMatch || !selectedEventId}
              className="sp-clay-pill h-9 cursor-pointer px-4 text-[10px] font-bold uppercase tracking-wider disabled:opacity-50"
            >
              {creatingMatch ? 'Creating...' : 'Create Lobby'}
            </button>
          </form>
        )}
      </div>

      {!currentMatch ? (
        <div className="sp-card !transform-none p-10 text-center text-sm text-[var(--sp-muted)]">
          Create or select a match lobby above to upload team post-match screenshots.
        </div>
      ) : (
        <div className="grid gap-5 lg:grid-cols-12">
          {/* Left Queue: Registered Squads */}
          <div className="sp-card sp-bracket-tl !transform-none flex flex-col overflow-hidden lg:col-span-4">
            <div className="flex items-center justify-between gap-2 border-b border-white/10 bg-[#080607]/60 px-4 py-3.5">
              <div>
                <h2 className="font-heading text-sm text-white">
                  SQUAD QUEUE ({savedCount}/{totalTeams})
                </h2>
                <p className="text-[11px] text-[var(--sp-muted)]">
                  D{currentMatch.day} · Match {currentMatch.matchNo} · {currentMatch.map}
                </p>
              </div>
              <select
                value={poolFilter}
                onChange={(e) => setPoolFilter(e.target.value)}
                className="h-7 rounded border border-white/15 bg-[#080607] px-2 text-[10px] font-bold uppercase text-[#ffb020]"
              >
                <option value="all">All Pools</option>
                {availablePools.map((g) => (
                  <option key={g} value={String(g)}>
                    Pool {String.fromCharCode(64 + ((g - 1) % 26) + 1)}
                  </option>
                ))}
              </select>
            </div>

            <div className="max-h-[580px] divide-y divide-white/[0.06] overflow-y-auto">
              {filteredTeams.map((t) => {
                const res = currentMatch.results.find((r) => r.teamId === t.id);
                const active = currentTeam?.id === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setSelectedTeamId(t.id)}
                    className={`flex w-full cursor-pointer items-center justify-between border-l-2 px-4 py-3 text-left transition-colors ${
                      active
                        ? 'border-[var(--sp-red)] bg-[var(--sp-red)]/12'
                        : 'border-transparent hover:bg-white/[0.03]'
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="truncate text-xs font-bold text-white">
                        <span className="font-numeric text-[var(--sp-red)]">[{t.tag}]</span>{' '}
                        {t.name}
                      </p>
                      <p className="mt-0.5 text-[11px] text-[var(--sp-muted)]">
                        {t.roster.length} players · Pool {String.fromCharCode(64 + (t.groupNo || 1))}
                      </p>
                    </div>
                    {res ? (
                      <span className="ml-2 inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-0.5 font-numeric text-[10px] font-bold text-emerald-300">
                        <CheckCircle2 className="h-3 w-3" />#{res.placement} · {res.points}p
                      </span>
                    ) : (
                      <span className="ml-2 shrink-0 rounded-full border border-[#ffb020]/35 bg-[#ffb020]/10 px-2 py-0.5 text-[10px] font-bold uppercase text-[#ffb020]">
                        Pending
                      </span>
                    )}
                  </button>
                );
              })}
              {filteredTeams.length === 0 && (
                <p className="px-4 py-8 text-center text-xs text-[var(--sp-muted)]">
                  No squads in this pool filter.
                </p>
              )}
            </div>
          </div>

          {/* Right Panel: Screenshot OCR & Score Sheet */}
          <div className="sp-hud-glass p-6 lg:col-span-8">
            {currentTeam ? (
              <div className="space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-4">
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#ffb020]">
                      Match {currentMatch.matchNo} Score Sheet
                    </span>
                    <h2 className="font-heading mt-1 text-xl text-white">
                      [{currentTeam.tag}] {currentTeam.name}
                    </h2>
                  </div>

                  <div className="rounded-lg border border-[var(--sp-red)]/40 bg-[#080607]/85 px-4 py-2 text-right">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--sp-muted)]">
                      Calculated Points ({killMultiplier} pt/kill)
                    </p>
                    <p className="font-numeric text-base font-bold text-white">
                      {previewPlacePts} + {previewKillPts} ={' '}
                      <span className="text-[var(--sp-red)]">{previewTotalPts} PTS</span>
                    </p>
                  </div>
                </div>

                {/* Screenshot Dropzone + Preview / Match Progress Row */}
                <div className="grid gap-4 md:grid-cols-2">
                  <label className="flex h-44 cursor-pointer flex-col items-center justify-center rounded-lg border border-dashed border-[var(--sp-red)]/50 bg-[#080607]/75 p-5 text-center transition-colors hover:border-[var(--sp-red)] hover:bg-[var(--sp-red)]/5">
                    {analyzing ? (
                      <>
                        <ScanSearch className="h-7 w-7 animate-pulse text-[#ffb020]" />
                        <p className="mt-2 text-xs font-bold text-white">
                          {ocrStage || 'Scanning Screenshot...'}
                        </p>
                        <p className="mt-1 font-numeric text-[11px] font-bold text-[#ffb020]">
                          {ocrProgress}%
                        </p>
                      </>
                    ) : (
                      <>
                        <Upload className="h-7 w-7 text-[var(--sp-red)]" />
                        <p className="mt-2 text-xs font-bold text-white">
                          {selectedFile ? selectedFile.name : 'Upload Post-Match Screenshot'}
                        </p>
                        <p className="mt-1 text-[11px] text-[var(--sp-muted)]">
                          Extracts standing, player names, kills &amp; damage
                        </p>
                      </>
                    )}
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) handleScreenshotUpload(file);
                      }}
                    />
                  </label>

                  {previewUrl ? (
                    <div className="h-44 overflow-hidden rounded-lg border border-white/15 bg-black">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={previewUrl}
                        alt="Uploaded match screenshot"
                        className="h-full w-full object-contain"
                      />
                    </div>
                  ) : (
                    <div className="flex h-44 flex-col justify-between rounded-lg border border-white/10 bg-[#080607]/65 p-4 text-xs text-[var(--sp-muted)]">
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-bold text-white">Match Extraction Progress</span>
                          <span className="font-numeric text-[11px] font-bold text-[#ffb020]">
                            {totalTeams > 0 ? Math.round((savedCount / totalTeams) * 100) : 0}%
                          </span>
                        </div>
                        <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-white/10">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-[var(--sp-red)] to-[#ffb020] transition-all duration-300"
                            style={{
                              width: `${totalTeams > 0 ? Math.round((savedCount / totalTeams) * 100) : 0}%`,
                            }}
                          />
                        </div>
                        <p className="mt-2.5 leading-relaxed">
                          <strong className="text-white">{savedCount}</strong> of{' '}
                          <strong className="text-white">{totalTeams}</strong> squads scored in
                          Match {currentMatch.matchNo}. Saving updates player kills, damage, and the
                          live leaderboard immediately.
                        </p>
                      </div>
                      {ocrStatus?.message && !ocrStatus.configured && (
                        <p className="text-[11px] text-[#ffb020]">{ocrStatus.message}</p>
                      )}
                    </div>
                  )}
                </div>

                {/* Live OCR Progress Bar & Dedicated Fetch Kills Button */}
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-white/10 bg-[#080607]/75 px-4 py-3">
                  <div className="min-w-[200px] flex-1 space-y-1.5">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-semibold text-white">
                        {analyzing
                          ? ocrStage || 'Scanning screenshot...'
                          : ocrProgress === 100
                          ? `Scan complete${ocrConfidence !== null ? ` · ${Math.round(ocrConfidence * 100)}% accuracy` : ''}`
                          : selectedFile
                          ? `Ready to extract: ${selectedFile.name}`
                          : 'Upload a screenshot or click Fetch Kills & Stats'}
                      </span>
                      <span className="font-numeric font-bold text-[#ffb020]">
                        {analyzing ? `${ocrProgress}%` : ocrProgress === 100 ? '100%' : '0%'}
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-white/10">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${
                          ocrProgress === 100
                            ? 'bg-emerald-400'
                            : 'bg-gradient-to-r from-[var(--sp-red)] to-[#ffb020]'
                        }`}
                        style={{ width: `${ocrProgress}%` }}
                      />
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={analyzing}
                    onClick={() => {
                      if (selectedFile) {
                        handleScreenshotUpload(selectedFile);
                      } else {
                        fileInputRef.current?.click();
                      }
                    }}
                    className="sp-clay-pill shrink-0 cursor-pointer px-4 py-2 text-[11px] font-bold uppercase tracking-wider disabled:opacity-50"
                  >
                    <ScanSearch className="h-3.5 w-3.5" />
                    {analyzing
                      ? 'Fetching Kills...'
                      : selectedFile
                      ? 'Re-Fetch Kills & Stats'
                      : 'Fetch Kills & Stats'}
                  </button>
                </div>

                {/* Team Position, Kills & Damage Inputs */}
                <div className="grid gap-3 sm:grid-cols-3">
                  <div>
                    <label className="block text-[10px] font-bold uppercase tracking-wider text-[var(--sp-muted)]">
                      Match Position (#1–#12)
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={24}
                      value={placement}
                      onChange={(e) => setPlacement(Math.max(1, Number(e.target.value)))}
                      className="mt-1 h-10 w-full rounded-lg border border-white/15 bg-[#080607] px-3 font-numeric text-sm font-bold text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold uppercase tracking-wider text-[var(--sp-muted)]">
                      Total Team Kills
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={teamKills}
                      onChange={(e) => setTeamKills(Math.max(0, Number(e.target.value)))}
                      className="mt-1 h-10 w-full rounded-lg border border-white/15 bg-[#080607] px-3 font-numeric text-sm font-bold text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold uppercase tracking-wider text-[var(--sp-muted)]">
                      Total Team Damage
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={teamDamage}
                      onChange={(e) => setTeamDamage(Math.max(0, Number(e.target.value)))}
                      className="mt-1 h-10 w-full rounded-lg border border-white/15 bg-[#080607] px-3 font-numeric text-sm font-bold text-white"
                    />
                  </div>
                </div>

                {/* Clean Player Stats Table */}
                <div className="overflow-hidden rounded-lg border border-white/10 bg-[#080607]/65">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 px-4 py-2.5">
                    <h3 className="text-[11px] font-bold uppercase tracking-wider text-white">
                      Player Kills &amp; Damage Breakdown
                    </h3>
                    {playerStats.length > 0 && (
                      <button
                        type="button"
                        onClick={() => syncTotalsFromPlayers()}
                        className="cursor-pointer rounded border border-white/15 bg-white/[0.03] px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-[#ffb020] hover:border-[#ffb020]/50"
                      >
                        Sync Totals ({playerStats.reduce((s, p) => s + p.kills, 0)} K ·{' '}
                        {playerStats.reduce((s, p) => s + p.damage, 0)} DMG)
                      </button>
                    )}
                  </div>

                  {playerStats.length === 0 ? (
                    <p className="p-4 text-xs text-[var(--sp-muted)]">
                      No roster players linked to this team; upload a screenshot to auto-detect all
                      4 players or enter team totals above.
                    </p>
                  ) : (
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr className="border-b border-white/10 bg-white/[0.02] text-[10px] uppercase tracking-wider text-[var(--sp-muted)]">
                          <th className="px-4 py-2">Saved / Detected Player</th>
                          <th className="px-4 py-2">UID</th>
                          <th className="w-24 px-4 py-2">Kills</th>
                          <th className="w-28 px-4 py-2">Damage</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/[0.06]">
                        {playerStats.map((ps, idx) => (
                          <tr key={ps.playerId || `${ps.ign}-${idx}`}>
                            <td className="px-4 py-2">
                              {ps.playerId ? (
                                <span className="font-semibold text-white">{ps.ign}</span>
                              ) : (
                                <input
                                  value={ps.ign}
                                  onChange={(e) => updatePlayerStat(idx, 'ign', e.target.value)}
                                  className="h-7 w-full max-w-[180px] rounded border border-white/15 bg-[#140d0f] px-2 text-xs font-semibold text-white"
                                />
                              )}
                              {ps.detectedIgn && (
                                <p className="mt-0.5 text-[10px] text-[var(--sp-muted)]">
                                  {ps.matchedSource === 'name' ? (
                                    <span className="text-emerald-400">
                                      OCR matched: {ps.detectedIgn}
                                    </span>
                                  ) : ps.matchedSource === 'position' ? (
                                    <span className="text-[#ffb020]">
                                      Row mapped: {ps.detectedIgn}
                                    </span>
                                  ) : (
                                    <span>OCR detected</span>
                                  )}
                                </p>
                              )}
                            </td>
                            <td className="px-4 py-2 font-numeric text-[11px] text-[var(--sp-muted)]">
                              {ps.ffUid || 'Extra row'}
                            </td>
                            <td className="px-4 py-2">
                              <input
                                type="number"
                                min={0}
                                value={ps.kills}
                                onFocus={(e) => e.target.select()}
                                onChange={(e) =>
                                  updatePlayerStat(idx, 'kills', Number(e.target.value))
                                }
                                className="h-8 w-full rounded border border-white/15 bg-[#140d0f] px-2.5 font-numeric text-xs font-bold text-[var(--sp-red)]"
                              />
                            </td>
                            <td className="px-4 py-2">
                              <input
                                type="number"
                                min={0}
                                value={ps.damage}
                                onFocus={(e) => e.target.select()}
                                onChange={(e) =>
                                  updatePlayerStat(idx, 'damage', Number(e.target.value))
                                }
                                className="h-8 w-full rounded border border-white/15 bg-[#140d0f] px-2.5 font-numeric text-xs text-white"
                              />
                            </td>
                          </tr>
                        ))}
                      </tbody>
                      <tfoot>
                        <tr className="border-t border-white/15 bg-[#080607] font-numeric text-xs font-bold">
                          <td colSpan={2} className="px-4 py-2.5 text-[11px] uppercase tracking-wider text-[#ffb020]">
                            Whole Team Sum ({playerStats.length} players)
                          </td>
                          <td className="px-4 py-2.5 text-[var(--sp-red)]">
                            {playerStats.reduce((s, p) => s + (Number(p.kills) || 0), 0)} K
                          </td>
                          <td className="px-4 py-2.5 text-white">
                            {playerStats.reduce((s, p) => s + (Number(p.damage) || 0), 0)} DMG
                          </td>
                        </tr>
                      </tfoot>
                    </table>
                  )}
                </div>

                {error && (
                  <div className="rounded-lg border border-[var(--sp-red)] bg-[var(--sp-red)]/10 px-4 py-2.5 text-xs text-[var(--sp-red)]">
                    {error}
                  </div>
                )}

                {feedback && (
                  <div className="rounded-lg border border-emerald-500/45 bg-emerald-500/10 px-4 py-2.5 text-xs text-emerald-300">
                    {feedback}
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-3 border-t border-white/10 pt-4">
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => handleSaveTeamResult(true)}
                    className="sp-clay-pill cursor-pointer px-5 py-2.5 text-[11px] font-bold uppercase tracking-wider disabled:opacity-50"
                  >
                    {saving ? 'Saving & Updating Leaderboard...' : 'Save Result & Next Team'}
                  </button>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => handleSaveTeamResult(false)}
                    className="sp-btn-secondary !rounded-lg !px-4 !py-2.5 !text-[11px] disabled:opacity-50"
                  >
                    Save Only
                  </button>
                </div>
              </div>
            ) : (
              <p className="text-sm text-[var(--sp-muted)]">Select a team from the queue.</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
