'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  CheckCircle2,
  Cpu,
  ExternalLink,
  Plus,
  ScanSearch,
  Sparkles,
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
  ffUid: string;
  role?: string;
  kills: number;
  damage: number;
  matchedConfidence?: number;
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
  device?: string;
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

  const [newStage, setNewStage] = useState('Qualifiers');
  const [newDay, setNewDay] = useState(1);
  const [newMatchNo, setNewMatchNo] = useState(1);
  const [newMap, setNewMap] = useState('Bermuda');
  const [newGroupNo, setNewGroupNo] = useState<string>('');
  const [creatingMatch, setCreatingMatch] = useState(false);

  const [previewUrl, setPreviewUrl] = useState('');
  const [analyzing, setAnalyzing] = useState(false);
  const [ocrEngine, setOcrEngine] = useState('');
  const [ocrConfidence, setOcrConfidence] = useState<number | null>(null);
  const [rawOcrText, setRawOcrText] = useState('');
  const [showRawText, setShowRawText] = useState(false);

  const [ocrStatus, setOcrStatus] = useState<OcrEngineStatus | null>(null);

  useEffect(() => {
    apiFetch<OcrEngineStatus>('/admin/matches/ocr-status')
      .then((st) => setOcrStatus(st))
      .catch(() => {});
  }, []);

  const [placement, setPlacement] = useState(1);
  const [teamKills, setTeamKills] = useState(0);
  const [teamDamage, setTeamDamage] = useState(0);
  const [playerStats, setPlayerStats] = useState<PlayerMatchStat[]>([]);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState('');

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

  const loadEventMatches = useCallback(async (eventId: string) => {
    if (!eventId) return;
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
      }
      if (data.teams.length > 0) {
        setSelectedTeamId((prev) =>
          data.teams.some((t) => t.id === prev) ? prev : data.teams[0].id
        );
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load matches');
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

    setFeedback('');
    setError('');
    setOcrEngine('');
    setOcrConfidence(null);
    setRawOcrText('');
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
    setPreviewUrl(url);
    setAnalyzing(true);
    setError('');
    setFeedback('');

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

      setPlacement(res.placement);
      setTeamKills(res.kills);
      setTeamDamage(res.damage);
      if (res.playerStats && res.playerStats.length > 0) {
        setPlayerStats(res.playerStats);
      }
      setOcrEngine(res.engine);
      setOcrConfidence(res.confidence);
      setRawOcrText(res.rawText || '');
      setFeedback(
        `Detected via ${res.engine}: #${res.placement} placement, ${res.kills} kills. Review & click Save to update leaderboard + player stats.`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Screenshot analysis failed');
    } finally {
      setAnalyzing(false);
    }
  };

  const updatePlayerStat = (idx: number, field: 'kills' | 'damage', value: number) => {
    const safeVal = Math.max(0, Number(value) || 0);
    setPlayerStats((prev) => {
      const next = prev.map((p, i) => (i === idx ? { ...p, [field]: safeVal } : p));
      if (field === 'kills') {
        setTeamKills(next.reduce((sum, p) => sum + p.kills, 0));
      } else {
        setTeamDamage(next.reduce((sum, p) => sum + p.damage, 0));
      }
      return next;
    });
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
      await apiFetch(`/admin/matches/${currentMatch.id}/team-result`, {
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

      await loadEventMatches(selectedEventId);
      onResultSaved?.();
      setFeedback(
        `Saved [${currentTeam.tag}] ${currentTeam.name} (#${placement}, ${teamKills} kills, ${previewTotalPts} pts) & updated Leaderboard.`
      );

      if (advanceToNext) {
        const nextPending = filteredTeams.find(
          (t) =>
            t.id !== currentTeam.id &&
            !currentMatch.results.some((r) => r.teamId === t.id)
        );
        if (nextPending) setSelectedTeamId(nextPending.id);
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
    <div className="space-y-6">
      {/* Event / Match Creation Bar */}
      <div className="sp-hud-glass grid gap-6 p-6 lg:grid-cols-12">
        <div className="lg:col-span-5">
          {!fixedEventId ? (
            <>
              <label className="block text-[10px] font-bold uppercase tracking-[0.18em] text-[#ffb020]">
                1. Tournament
              </label>
              <select
                value={selectedEventId}
                onChange={(e) => setSelectedEventId(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-white/15 bg-[#080607]/85 px-3.5 py-2.5 text-sm text-white"
              >
                {events.map((ev) => (
                  <option key={ev.id} value={ev.id}>
                    {ev.title} ({ev.status})
                  </option>
                ))}
              </select>
            </>
          ) : (
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#ffb020]">
                1. Select Match Lobby ({eventData?.matches.length ?? 0})
              </span>
              <Link
                href="/leaderboard"
                target="_blank"
                className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-white/80 hover:text-[var(--sp-red)]"
              >
                Live Page <ExternalLink className="h-3 w-3" />
              </Link>
            </div>
          )}

          <div className={fixedEventId ? 'mt-3 flex flex-wrap gap-2' : 'mt-4 flex flex-wrap gap-2'}>
            {(eventData?.matches || []).map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => {
                  setSelectedMatchId(m.id);
                  if (m.groupNo) setPoolFilter(String(m.groupNo));
                }}
                className={`cursor-pointer rounded-full px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-wider transition-all ${
                  m.id === selectedMatchId
                    ? 'sp-clay-pill text-white'
                    : 'border border-white/15 bg-[#080607]/85 text-[var(--sp-muted)] hover:border-[var(--sp-red)] hover:text-white'
                }`}
              >
                D{m.day} · M{m.matchNo} ({m.map}) · {m.results.length}/{totalTeams}
              </button>
            ))}
          </div>
        </div>

        <form
          onSubmit={handleCreateMatch}
          className="border-t border-white/10 pt-4 lg:col-span-7 lg:border-l lg:border-t-0 lg:pl-6 lg:pt-0"
        >
          <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#ffb020]">
            2. Create / Open Match Lobby
          </p>
          <div className="mt-2 grid gap-2.5 sm:grid-cols-5">
            <input
              value={newStage}
              onChange={(e) => setNewStage(e.target.value)}
              placeholder="Stage (Qualifiers)"
              className="rounded-lg border border-white/15 bg-[#080607]/85 px-3 py-2 text-xs text-white sm:col-span-2"
            />
            <input
              type="number"
              min={1}
              value={newDay}
              onChange={(e) => setNewDay(Number(e.target.value))}
              placeholder="Day"
              className="rounded-lg border border-white/15 bg-[#080607]/85 px-3 py-2 font-numeric text-xs text-white"
            />
            <input
              type="number"
              min={1}
              value={newMatchNo}
              onChange={(e) => setNewMatchNo(Number(e.target.value))}
              placeholder="Match #"
              className="rounded-lg border border-white/15 bg-[#080607]/85 px-3 py-2 font-numeric text-xs text-white"
            />
            <select
              value={newMap}
              onChange={(e) => setNewMap(e.target.value)}
              className="rounded-lg border border-white/15 bg-[#080607]/85 px-3 py-2 text-xs text-white"
            >
              <option value="Bermuda">Bermuda</option>
              <option value="Purgatory">Purgatory</option>
              <option value="Kalahari">Kalahari</option>
              <option value="Alpine">Alpine</option>
            </select>
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <select
              value={newGroupNo}
              onChange={(e) => setNewGroupNo(e.target.value)}
              className="rounded-full border border-white/15 bg-[#080607]/85 px-3.5 py-1.5 text-xs text-white"
            >
              <option value="">All Pools / Finale</option>
              {availablePools.map((g) => (
                <option key={g} value={String(g)}>
                  Pool {String.fromCharCode(64 + ((g - 1) % 26) + 1)} Only
                </option>
              ))}
            </select>
            <button
              type="submit"
              disabled={creatingMatch || !selectedEventId}
              className="sp-btn-secondary !rounded-full !px-4 !py-1.5 !text-[10px]"
            >
              <Plus className="h-3.5 w-3.5" />
              {creatingMatch ? 'Creating...' : 'Create Match Lobby'}
            </button>
          </div>
        </form>
      </div>

      {!currentMatch ? (
        <div className="sp-card sp-bracket-tl p-10 text-center text-sm text-[var(--sp-muted)]">
          Create or select a match above to upload registered teams&apos; post-match screenshots.
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Registered Teams Queue */}
          <div className="sp-card sp-bracket-tl p-5 lg:col-span-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3">
              <div>
                <h2 className="font-heading text-base text-white">
                  REGISTERED TEAMS ({savedCount}/{totalTeams})
                </h2>
                <p className="text-[11px] text-[var(--sp-muted)]">
                  D{currentMatch.day} · M{currentMatch.matchNo} · {currentMatch.map}
                </p>
              </div>
              <select
                value={poolFilter}
                onChange={(e) => setPoolFilter(e.target.value)}
                className="rounded-full border border-[#ffb020]/40 bg-[#080607] px-2.5 py-1 text-[10px] font-bold uppercase text-[#ffb020]"
              >
                <option value="all">All Pools</option>
                {availablePools.map((g) => (
                  <option key={g} value={String(g)}>
                    Pool {String.fromCharCode(64 + ((g - 1) % 26) + 1)}
                  </option>
                ))}
              </select>
            </div>

            <div className="mt-3 max-h-[540px] space-y-2 overflow-y-auto pr-1">
              {filteredTeams.map((t) => {
                const res = currentMatch.results.find((r) => r.teamId === t.id);
                const active = currentTeam?.id === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setSelectedTeamId(t.id)}
                    className={`flex w-full cursor-pointer items-center justify-between rounded-lg border p-3 text-left transition-all ${
                      active
                        ? 'border-[var(--sp-red)] bg-[var(--sp-red)]/15'
                        : 'border-white/10 bg-[#080607]/75 hover:border-white/30'
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-white">
                        <span className="font-numeric text-[var(--sp-red)]">[{t.tag}]</span>{' '}
                        {t.name}
                      </p>
                      <p className="text-[11px] text-[var(--sp-muted)]">
                        {t.roster.length} players · Pool {String.fromCharCode(64 + (t.groupNo || 1))}
                      </p>
                    </div>
                    {res ? (
                      <span className="ml-2 inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-0.5 font-numeric text-[10px] font-bold text-emerald-300">
                        <CheckCircle2 className="h-3 w-3" />#{res.placement} · {res.points}p
                      </span>
                    ) : (
                      <span className="ml-2 shrink-0 rounded-full border border-[#ffb020]/40 bg-[#ffb020]/10 px-2.5 py-0.5 text-[10px] font-bold uppercase text-[#ffb020]">
                        Needs SS
                      </span>
                    )}
                  </button>
                );
              })}
              {filteredTeams.length === 0 && (
                <p className="py-6 text-center text-xs text-[var(--sp-muted)]">
                  No teams in this pool filter yet.
                </p>
              )}
            </div>
          </div>

          {/* Screenshot OCR & Score Editor */}
          <div className="sp-hud-glass p-6 lg:col-span-8">
            {currentTeam ? (
              <div className="space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-4">
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#ffb020]">
                      MATCH {currentMatch.matchNo} SCREENSHOT SCANNER
                    </span>
                    <h2 className="font-heading mt-1 text-2xl text-white">
                      [{currentTeam.tag}] {currentTeam.name}
                    </h2>
                  </div>

                  <div className="rounded-lg border border-[var(--sp-red)]/45 bg-[#080607]/85 px-4 py-2 text-right">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--sp-muted)]">
                      EXTREME SCORE ({killMultiplier} pt/kill)
                    </p>
                    <p className="font-numeric text-lg font-bold text-white">
                      {previewPlacePts} + {previewKillPts} ={' '}
                      <span className="text-[var(--sp-red)]">{previewTotalPts} PTS</span>
                    </p>
                  </div>
                </div>

                <div className="grid gap-4 md:grid-cols-2">
                  <label className="flex cursor-pointer flex-col items-center justify-center rounded-lg border border-dashed border-[var(--sp-red)]/55 bg-[#080607]/80 p-6 text-center transition-colors hover:border-[var(--sp-red)] hover:bg-[var(--sp-red)]/5">
                    {analyzing ? (
                      <>
                        <ScanSearch className="h-8 w-8 animate-pulse text-[#ffb020]" />
                        <p className="mt-2 text-sm font-bold text-white">
                          Running PaddleOCR Text Detection...
                        </p>
                      </>
                    ) : (
                      <>
                        <Upload className="h-8 w-8 text-[var(--sp-red)]" />
                        <p className="mt-2 text-sm font-bold text-white">
                          Upload Post-Match Screenshot
                        </p>
                        <p className="mt-1 text-xs text-[var(--sp-muted)]">
                          PaddleOCR detects Team Standings, Player Names, Kills &amp; Damage
                        </p>
                      </>
                    )}
                    <input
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
                    <div className="relative aspect-video overflow-hidden rounded-lg border border-white/15 bg-black">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={previewUrl}
                        alt="Match screenshot preview"
                        className="h-full w-full object-contain"
                      />
                    </div>
                  ) : (
                    <div className="flex flex-col justify-between rounded-lg border border-white/10 bg-[#080607]/70 p-4 text-xs text-[var(--sp-muted)]">
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="flex items-center gap-2 font-bold text-white">
                            <Cpu className="h-4 w-4 text-[#ffb020]" />
                            PaddleOCR Scoreboard Engine
                          </span>
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                              ocrStatus?.configured !== false
                                ? 'bg-emerald-500/15 text-emerald-300'
                                : 'bg-[#ffb020]/15 text-[#ffb020]'
                            }`}
                          >
                            {ocrStatus?.configured === false ? 'Setup Needed' : 'PaddleOCR Ready'}
                          </span>
                        </div>
                        <p className="mt-2 leading-relaxed">
                          Powered by Python <strong className="text-white">PaddleOCR</strong>{' '}
                          ({ocrStatus?.lang || 'en'}) directly inside your backend — extracts{' '}
                          <strong className="text-white">
                            Team Position, Player Names, Kill Counts, and Damage
                          </strong>{' '}
                          with zero external paid APIs.
                        </p>
                      </div>

                      {ocrStatus?.message && !ocrStatus.configured && (
                        <p className="mt-2 text-[11px] text-[#ffb020]">{ocrStatus.message}</p>
                      )}
                    </div>
                  )}
                </div>

                {ocrEngine && (
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#ffb020]/30 bg-[#ffb020]/5 px-4 py-2.5 text-xs">
                    <span className="flex items-center gap-2 text-[#ffb020]">
                      <Sparkles className="h-3.5 w-3.5" />
                      Engine: <strong>{ocrEngine}</strong>
                      {ocrConfidence !== null && ` · ${Math.round(ocrConfidence * 100)}% confidence`}
                    </span>
                    {rawOcrText && (
                      <button
                        type="button"
                        onClick={() => setShowRawText((s) => !s)}
                        className="cursor-pointer font-bold uppercase tracking-wider text-white/80 underline"
                      >
                        {showRawText ? 'Hide OCR Text' : 'Inspect OCR Text'}
                      </button>
                    )}
                  </div>
                )}

                {showRawText && rawOcrText && (
                  <pre className="max-h-36 overflow-auto rounded-lg border border-white/10 bg-[#080607] p-3 text-[11px] text-[var(--sp-muted)]">
                    {rawOcrText}
                  </pre>
                )}

                <div className="grid gap-4 sm:grid-cols-3">
                  <div>
                    <label className="block text-[10px] font-bold uppercase tracking-wider text-[#ffb020]">
                      Match Position (#1–#12)
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={24}
                      value={placement}
                      onChange={(e) => setPlacement(Math.max(1, Number(e.target.value)))}
                      className="mt-1.5 w-full rounded-lg border border-white/15 bg-[#080607]/85 px-3.5 py-2 font-numeric text-base font-bold text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold uppercase tracking-wider text-[#ffb020]">
                      Total Team Kills
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={teamKills}
                      onChange={(e) => setTeamKills(Math.max(0, Number(e.target.value)))}
                      className="mt-1.5 w-full rounded-lg border border-white/15 bg-[#080607]/85 px-3.5 py-2 font-numeric text-base font-bold text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold uppercase tracking-wider text-[#ffb020]">
                      Total Team Damage
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={teamDamage}
                      onChange={(e) => setTeamDamage(Math.max(0, Number(e.target.value)))}
                      className="mt-1.5 w-full rounded-lg border border-white/15 bg-[#080607]/85 px-3.5 py-2 font-numeric text-base font-bold text-white"
                    />
                  </div>
                </div>

                <div>
                  <h3 className="text-xs font-bold uppercase tracking-[0.18em] text-white">
                    Per-Player Kills &amp; Damage Breakdown
                  </h3>
                  {playerStats.length === 0 ? (
                    <p className="mt-2 text-xs text-[var(--sp-muted)]">
                      No roster players linked to this team yet; team totals above will still update standings.
                    </p>
                  ) : (
                    <div className="mt-3 space-y-2">
                      {playerStats.map((ps, idx) => (
                        <div
                          key={ps.playerId || `${ps.ign}-${idx}`}
                          className="grid items-center gap-3 rounded-lg border border-white/10 bg-[#080607]/80 p-3 sm:grid-cols-12"
                        >
                          <div className="sm:col-span-6">
                            <p className="text-sm font-bold text-white">{ps.ign}</p>
                            <p className="font-numeric text-[11px] text-[var(--sp-muted)]">
                              {ps.role || 'Player'} {ps.ffUid ? `· UID ${ps.ffUid}` : ''}
                            </p>
                          </div>
                          <div className="sm:col-span-3">
                            <label className="block text-[10px] font-bold uppercase text-[var(--sp-muted)]">
                              Kills
                            </label>
                            <input
                              type="number"
                              min={0}
                              value={ps.kills}
                              onChange={(e) => updatePlayerStat(idx, 'kills', Number(e.target.value))}
                              className="mt-1 w-full rounded border border-white/15 bg-[#140d0f] px-2.5 py-1.5 font-numeric text-sm font-bold text-[var(--sp-red)]"
                            />
                          </div>
                          <div className="sm:col-span-3">
                            <label className="block text-[10px] font-bold uppercase text-[var(--sp-muted)]">
                              Damage
                            </label>
                            <input
                              type="number"
                              min={0}
                              value={ps.damage}
                              onChange={(e) =>
                                updatePlayerStat(idx, 'damage', Number(e.target.value))
                              }
                              className="mt-1 w-full rounded border border-white/15 bg-[#140d0f] px-2.5 py-1.5 font-numeric text-sm text-white"
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {error && (
                  <div className="rounded-lg border border-[var(--sp-red)] bg-[var(--sp-red)]/10 p-3 text-xs text-[var(--sp-red)]">
                    {error}
                  </div>
                )}

                {feedback && (
                  <div className="rounded-lg border border-emerald-500/50 bg-emerald-500/10 p-3 text-xs text-emerald-300">
                    {feedback}
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => handleSaveTeamResult(true)}
                    className="sp-clay-pill px-5 py-2.5 text-xs font-bold uppercase tracking-[0.18em] cursor-pointer disabled:opacity-50"
                  >
                    {saving ? 'Saving & Updating Leaderboard...' : 'Save Result & Next Team'}
                  </button>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => handleSaveTeamResult(false)}
                    className="sp-btn-secondary !rounded-full !px-5 !py-2.5 !text-xs disabled:opacity-50"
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
