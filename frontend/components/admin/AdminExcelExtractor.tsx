'use client';

import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Crown,
  Download,
  FileSpreadsheet,
  Lock,
  Plus,
  Trash2,
  Upload,
} from 'lucide-react';
import { apiFetch } from '@/lib/api';

interface ParsedPlayer {
  ign: string;
  ffUid: string;
  role: 'IGL' | 'Rusher' | 'Support' | 'Sniper' | 'Flex';
  isSub?: boolean;
}

interface ParsedTeam {
  tempId: string;
  teamName: string;
  teamTag: string;
  region: string;
  leaderName: string;
  groupNo: number;
  slotNo: number;
  poolName: string;
  players: ParsedPlayer[];
  rowWarnings: string[];
}

interface DetectedMapping {
  teamNameColumn: string | null;
  leaderNameColumn: string | null;
  memberColumns: Array<{ memberNo: number; nameColumn: string | null; uidColumn: string | null }>;
}

interface AdminEventOption {
  id: string;
  _id?: string;
  title: string;
}

const API_BASE =
  process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:5000/api';

interface AdminExcelExtractorProps {
  fixedEventId?: string;
  fixedEventTitle?: string;
  onCommitted?: () => void;
}

export function AdminExcelExtractor({
  fixedEventId,
  fixedEventTitle,
  onCommitted,
}: AdminExcelExtractorProps) {
  const [events, setEvents] = useState<AdminEventOption[]>([]);
  const [selectedEventId, setSelectedEventId] = useState(fixedEventId || '');
  const [teamsPerPool, setTeamsPerPool] = useState(12);
  const [createPredictionPoll, setCreatePredictionPoll] = useState(false);

  const [uploading, setUploading] = useState(false);
  const [committing, setCommitting] = useState(false);
  const [error, setError] = useState('');
  const [warnings, setWarnings] = useState<string[]>([]);
  const [detectedMapping, setDetectedMapping] = useState<DetectedMapping | null>(null);
  const [teams, setTeams] = useState<ParsedTeam[]>([]);
  const [commitResult, setCommitResult] = useState<{ count: number } | null>(null);

  useEffect(() => {
    if (fixedEventId) {
      setSelectedEventId(fixedEventId);
      return;
    }
    apiFetch<{ events: AdminEventOption[] }>('/admin/events')
      .then((res) => {
        const list = res.events || [];
        setEvents(list);
        if (list[0]) setSelectedEventId(list[0].id || list[0]._id || '');
      })
      .catch(() => {});
  }, [fixedEventId]);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setError('');
    setCommitResult(null);
    setUploading(true);

    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('teamsPerPool', String(teamsPerPool));

      const res = await fetch(`${API_BASE}/admin/forms/import`, {
        method: 'POST',
        credentials: 'include',
        body: formData,
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to parse Excel sheet');

      setTeams(data.teams || []);
      setWarnings(data.warnings || []);
      setDetectedMapping(data.mapping || null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const rePoolTeams = (list: ParsedTeam[], size: number) =>
    list.map((t, idx) => {
      const groupNo = Math.floor(idx / Math.max(2, size)) + 1;
      const slotNo = (idx % Math.max(2, size)) + 1;
      const letter = String.fromCharCode(64 + ((groupNo - 1) % 26) + 1);
      return { ...t, groupNo, slotNo, poolName: `Pool ${letter}` };
    });

  const handlePoolSizeChange = (newSize: number) => {
    setTeamsPerPool(newSize);
    setTeams((prev) => rePoolTeams(prev, newSize));
  };

  const updateTeam = (idx: number, patch: Partial<ParsedTeam>) => {
    setTeams((prev) => prev.map((t, i) => (i === idx ? { ...t, ...patch } : t)));
  };

  const updatePlayer = (teamIdx: number, playerIdx: number, patch: Partial<ParsedPlayer>) => {
    setTeams((prev) =>
      prev.map((t, i) =>
        i === teamIdx
          ? {
              ...t,
              players: t.players.map((p, pi) => (pi === playerIdx ? { ...p, ...patch } : p)),
            }
          : t
      )
    );
  };

  const removeTeam = (idx: number) => {
    setTeams((prev) => rePoolTeams(prev.filter((_, i) => i !== idx), teamsPerPool));
  };

  const addManualTeamRow = () => {
    setTeams((prev) =>
      rePoolTeams(
        [
          ...prev,
          {
            tempId: `manual-${Date.now()}`,
            teamName: `New Squad ${prev.length + 1}`,
            teamTag: `SQ${prev.length + 1}`.slice(0, 4),
            region: 'India',
            leaderName: '',
            groupNo: 1,
            slotNo: prev.length + 1,
            poolName: 'Pool A',
            players: [
              { ign: '', ffUid: '', role: 'IGL' },
              { ign: '', ffUid: '', role: 'Rusher' },
              { ign: '', ffUid: '', role: 'Support' },
              { ign: '', ffUid: '', role: 'Sniper' },
            ],
            rowWarnings: [],
          },
        ],
        teamsPerPool
      )
    );
  };

  const handleCommit = async () => {
    if (!teams.length) return;
    setCommitting(true);
    setError('');
    try {
      const res = await apiFetch<{ created: unknown[] }>('/admin/forms/import/commit', {
        method: 'POST',
        body: JSON.stringify({
          eventId: selectedEventId || null,
          teams,
          createPredictionPoll,
          publishImmediately: false,
        }),
      });

      setCommitResult({ count: res.created?.length || teams.length });
      setTeams([]);
      setWarnings([]);
      setDetectedMapping(null);
      onCommitted?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Commit failed');
    } finally {
      setCommitting(false);
    }
  };

  const downloadTemplate = () => {
    const csv = [
      'Team Name,Team Leader,Player 1 Name,Player 1 UID,Player 2 Name,Player 2 UID,Player 3 Name,Player 3 UID,Player 4 Name,Player 4 UID',
      'Crimson Vipers,CVP_Alpha,CVP_Alpha,100200301,CVP_Blaze,100200302,CVP_Ghost,100200303,CVP_Vex,100200304',
      'Apex Reapers,APR_Zero,APR_Zero,200300401,APR_Nova,200300402,APR_Raze,200300403,APR_Kage,200300404',
    ].join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'syndicate-prime-4player-template.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="sp-hud-glass space-y-5 p-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
        <div>
          <span className="font-numeric text-[10px] font-bold uppercase tracking-[0.18em] text-[#ffb020]">
            Excel Team Card Extractor
          </span>
          <p className="mt-1 text-xs text-[var(--sp-muted)]">
            Extracts <strong className="text-white">Team Name</strong>,{' '}
            <strong className="text-[#ffb020]">Team Leader</strong>, and{' '}
            <strong className="text-white">4 Members (IGN + UID)</strong> into private draft cards.
          </p>
        </div>

        <button
          type="button"
          onClick={downloadTemplate}
          className="sp-btn-secondary !rounded-lg !px-3.5 !py-2 !text-[10px]"
        >
          <Download className="h-3.5 w-3.5" />
          Download CSV Template
        </button>
      </div>

      {/* Step 1 + 2: Configuration & File Upload Row */}
      <div className="grid gap-4 lg:grid-cols-12">
        <div className="grid gap-3 rounded-lg border border-white/10 bg-[#080607]/60 p-4 sm:grid-cols-2 lg:col-span-6">
          <div className="sm:col-span-2">
            <label className="block text-[10px] font-bold uppercase tracking-wider text-[var(--sp-muted)]">
              Target Event
            </label>
            {fixedEventId ? (
              <div className="mt-1 flex h-9 items-center rounded-lg border border-white/15 bg-[#080607] px-3 text-xs font-semibold text-white">
                {fixedEventTitle || 'Selected Event'}
              </div>
            ) : (
              <select
                value={selectedEventId}
                onChange={(e) => setSelectedEventId(e.target.value)}
                className="mt-1 h-9 w-full rounded-lg border border-white/15 bg-[#080607] px-3 text-xs text-white"
              >
                <option value="">Private Vault only</option>
                {events.map((ev) => (
                  <option key={ev.id || ev._id} value={ev.id || ev._id}>
                    {ev.title}
                  </option>
                ))}
              </select>
            )}
          </div>

          <div>
            <label className="block text-[10px] font-bold uppercase tracking-wider text-[var(--sp-muted)]">
              Max Squads / Pool
            </label>
            <input
              type="number"
              min={2}
              max={48}
              value={teamsPerPool}
              onChange={(e) => handlePoolSizeChange(Number(e.target.value) || 12)}
              className="mt-1 h-9 w-full rounded-lg border border-white/15 bg-[#080607] px-3 font-numeric text-xs text-white"
            />
          </div>

          <div className="flex items-end pb-1">
            <label className="flex cursor-pointer items-center gap-2 text-xs text-[var(--sp-muted)]">
              <input
                type="checkbox"
                checked={createPredictionPoll}
                onChange={(e) => setCreatePredictionPoll(e.target.checked)}
                className="accent-[var(--sp-red)]"
              />
              <span>Auto-create event poll</span>
            </label>
          </div>
        </div>

        <label className="flex cursor-pointer flex-col items-center justify-center rounded-lg border border-dashed border-[var(--sp-red)]/50 bg-[#080607]/60 p-5 text-center transition-colors hover:border-[var(--sp-red)] hover:bg-[var(--sp-red)]/5 lg:col-span-6">
          <FileSpreadsheet className="h-7 w-7 text-[var(--sp-red)]" />
          <p className="mt-2 text-sm font-bold text-white">
            {uploading ? 'Extracting Team Cards...' : 'Select or Drop Excel / CSV Sheet'}
          </p>
          <p className="mt-0.5 text-[11px] text-[var(--sp-muted)]">
            Supports .xlsx, .xls, and .csv exports from Google Forms
          </p>
          <input
            type="file"
            accept=".xlsx,.xls,.csv"
            onChange={handleFileUpload}
            className="hidden"
          />
        </label>
      </div>

      {error && (
        <div className="rounded-lg border border-[var(--sp-red)] bg-[var(--sp-red)]/10 px-4 py-2.5 text-xs font-semibold text-[var(--sp-red)]">
          {error}
        </div>
      )}

      {commitResult && (
        <div className="flex items-center gap-2.5 rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-4 py-3 text-xs font-semibold text-emerald-300">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>
            Saved {commitResult.count} team cards to your Private Admin Vault (Draft status).
          </span>
        </div>
      )}

      {detectedMapping && (
        <div className="flex flex-wrap items-center gap-2 rounded-lg border border-white/10 bg-[#080607]/65 px-4 py-2.5 text-[11px]">
          <span className="font-bold uppercase tracking-wider text-[#ffb020]">Detected:</span>
          <span className="rounded border border-white/15 px-2 py-0.5 text-white">
            Team: {detectedMapping.teamNameColumn || 'Unmatched'}
          </span>
          <span className="rounded border border-[#ffb020]/35 px-2 py-0.5 text-[#ffb020]">
            Leader: {detectedMapping.leaderNameColumn || 'Player 1'}
          </span>
          {detectedMapping.memberColumns.map((mc) => (
            <span
              key={mc.memberNo}
              className="rounded border border-white/10 px-2 py-0.5 text-[var(--sp-muted)]"
            >
              P{mc.memberNo}: {mc.nameColumn || '?'} / {mc.uidColumn || '?'}
            </span>
          ))}
        </div>
      )}

      {warnings.length > 0 && (
        <div className="rounded-lg border border-[#ffb020]/40 bg-[#ffb020]/10 p-3.5 text-xs">
          <div className="flex items-center gap-2 font-bold uppercase tracking-wider text-[#ffb020]">
            <AlertTriangle className="h-3.5 w-3.5" />
            <span>Warnings ({warnings.length})</span>
          </div>
          <ul className="mt-1.5 list-disc space-y-0.5 pl-5 text-[var(--sp-off-white)]">
            {warnings.slice(0, 6).map((w, i) => (
              <li key={i}>{w}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Step 3: Preview & Edit Before Saving */}
      {teams.length > 0 && (
        <div className="space-y-4 border-t border-white/10 pt-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-bold text-white">
                Extracted Preview ({teams.length} Teams)
              </h3>
              <p className="flex items-center gap-1.5 text-xs text-[#ffb020]">
                <Lock className="h-3 w-3" />
                Saved privately in Draft mode until you explicitly publish them.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={addManualTeamRow}
                className="sp-btn-secondary !rounded-lg !px-3.5 !py-2 !text-[10px]"
              >
                <Plus className="h-3.5 w-3.5" />
                Add Row
              </button>
              <button
                type="button"
                disabled={committing}
                onClick={handleCommit}
                className="sp-clay-pill cursor-pointer px-4 py-2 text-[11px] font-bold uppercase tracking-wider disabled:opacity-50"
              >
                <Upload className="h-3.5 w-3.5" />
                {committing ? 'Saving...' : `Commit ${teams.length} Draft Cards`}
              </button>
            </div>
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            {teams.map((team, tIdx) => (
              <div
                key={team.tempId}
                className="sp-card sp-bracket-tl !transform-none space-y-3 p-4"
              >
                <div className="flex items-center justify-between border-b border-white/10 pb-2">
                  <span className="rounded border border-[#ffb020]/40 bg-[#ffb020]/10 px-2 py-0.5 font-numeric text-[10px] font-bold text-[#ffb020]">
                    {team.poolName} · Slot #{team.slotNo}
                  </span>
                  <button
                    type="button"
                    onClick={() => removeTeam(tIdx)}
                    className="inline-flex cursor-pointer items-center gap-1 text-[11px] text-[var(--sp-muted)] hover:text-[var(--sp-red)]"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Remove
                  </button>
                </div>

                <div className="grid grid-cols-12 gap-2.5">
                  <div className="col-span-5">
                    <label className="text-[10px] font-bold uppercase text-[var(--sp-muted)]">
                      Team Name
                    </label>
                    <input
                      value={team.teamName}
                      onChange={(e) => updateTeam(tIdx, { teamName: e.target.value })}
                      className="mt-1 h-8 w-full rounded border border-white/15 bg-[#080607] px-2.5 text-xs font-semibold text-white"
                    />
                  </div>
                  <div className="col-span-3">
                    <label className="text-[10px] font-bold uppercase text-[var(--sp-muted)]">
                      Tag
                    </label>
                    <input
                      value={team.teamTag}
                      maxLength={5}
                      onChange={(e) => updateTeam(tIdx, { teamTag: e.target.value.toUpperCase() })}
                      className="mt-1 h-8 w-full rounded border border-white/15 bg-[#080607] px-2.5 font-numeric text-xs uppercase text-white"
                    />
                  </div>
                  <div className="col-span-4">
                    <label className="inline-flex items-center gap-1 text-[10px] font-bold uppercase text-[#ffb020]">
                      <Crown className="h-3 w-3" /> Leader
                    </label>
                    <input
                      value={team.leaderName}
                      onChange={(e) => updateTeam(tIdx, { leaderName: e.target.value })}
                      className="mt-1 h-8 w-full rounded border border-white/15 bg-[#080607] px-2.5 text-xs text-white"
                    />
                  </div>
                </div>

                <div className="grid gap-2 sm:grid-cols-2">
                  {[0, 1, 2, 3].map((pIdx) => {
                    const p = team.players[pIdx] || {
                      ign: '',
                      ffUid: '',
                      role: pIdx === 0 ? 'IGL' : 'Flex',
                    };
                    return (
                      <div
                        key={pIdx}
                        className="grid grid-cols-12 gap-1.5 rounded border border-white/10 bg-[#080607]/85 p-2"
                      >
                        <span className="col-span-2 flex items-center font-numeric text-[10px] font-bold text-[var(--sp-red)]">
                          P{pIdx + 1}
                        </span>
                        <input
                          value={p.ign}
                          onChange={(e) => {
                            if (!team.players[pIdx]) {
                              const next = [...team.players];
                              while (next.length <= pIdx) {
                                next.push({ ign: '', ffUid: '', role: 'Flex' });
                              }
                              next[pIdx] = { ...p, ign: e.target.value };
                              updateTeam(tIdx, { players: next });
                            } else {
                              updatePlayer(tIdx, pIdx, { ign: e.target.value });
                            }
                          }}
                          placeholder="IGN"
                          className="col-span-5 h-7 rounded border border-white/10 bg-[#140d0f] px-2 text-xs text-white"
                        />
                        <input
                          value={p.ffUid}
                          onChange={(e) => {
                            if (!team.players[pIdx]) {
                              const next = [...team.players];
                              while (next.length <= pIdx) {
                                next.push({ ign: '', ffUid: '', role: 'Flex' });
                              }
                              next[pIdx] = { ...p, ffUid: e.target.value };
                              updateTeam(tIdx, { players: next });
                            } else {
                              updatePlayer(tIdx, pIdx, { ffUid: e.target.value });
                            }
                          }}
                          placeholder="UID"
                          className="col-span-5 h-7 rounded border border-white/10 bg-[#140d0f] px-2 font-numeric text-[11px] text-white"
                        />
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
