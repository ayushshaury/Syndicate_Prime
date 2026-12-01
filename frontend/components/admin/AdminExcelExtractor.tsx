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
          publishImmediately: false, // Private Draft in Admin Vault until admin publishes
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
    <div className="space-y-6">
      {/* Options + Template bar */}
      <div className="sp-hud-glass grid gap-4 p-5 md:grid-cols-12 md:items-end">
        <div className="md:col-span-5">
          <label className="block text-[10px] font-bold uppercase tracking-[0.18em] text-[#ffb020]">
            Target Event
          </label>
          {fixedEventId ? (
            <div className="mt-1.5 rounded-lg border border-white/15 bg-[#080607]/85 px-3.5 py-2.5 text-sm font-semibold text-white">
              {fixedEventTitle || 'Selected Event'}
            </div>
          ) : (
            <select
              value={selectedEventId}
              onChange={(e) => setSelectedEventId(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-white/15 bg-[#080607]/85 px-3.5 py-2.5 text-sm text-white"
            >
              <option value="">No specific event (Private Vault only)</option>
              {events.map((ev) => (
                <option key={ev.id || ev._id} value={ev.id || ev._id}>
                  {ev.title}
                </option>
              ))}
            </select>
          )}
        </div>

        <div className="md:col-span-3">
          <label className="block text-[10px] font-bold uppercase tracking-[0.18em] text-[#ffb020]">
            Max Squads / Pool
          </label>
          <input
            type="number"
            min={2}
            max={48}
            value={teamsPerPool}
            onChange={(e) => handlePoolSizeChange(Number(e.target.value) || 12)}
            className="mt-1.5 w-full rounded-lg border border-white/15 bg-[#080607]/85 px-3.5 py-2 font-numeric text-sm text-white"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 md:col-span-4">
          <label className="flex cursor-pointer items-center gap-2 text-xs text-[var(--sp-muted)]">
            <input
              type="checkbox"
              checked={createPredictionPoll}
              onChange={(e) => setCreatePredictionPoll(e.target.checked)}
              className="accent-[var(--sp-red)]"
            />
            <span>Create Event Poll</span>
          </label>

          <button
            type="button"
            onClick={downloadTemplate}
            className="sp-btn-secondary !rounded-full !px-3.5 !py-2 !text-[10px]"
          >
            <Download className="h-3.5 w-3.5" />
            CSV Template
          </button>
        </div>
      </div>

      {/* Dropzone */}
      <label className="sp-card sp-bracket-tl flex cursor-pointer flex-col items-center justify-center border-dashed p-8 text-center">
        <FileSpreadsheet className="h-9 w-9 text-[var(--sp-red)]" />
        <p className="font-heading mt-3 text-xl text-white">
          {uploading ? 'Extracting Team Cards...' : 'Upload Google Form Excel (.xlsx / .xls / .csv)'}
        </p>
        <p className="mt-1.5 max-w-xl text-xs text-[var(--sp-muted)]">
          Automatically extracts only <strong className="text-white">Team Name</strong>,{' '}
          <strong className="text-[#ffb020]">Team Leader</strong>, and all{' '}
          <strong className="text-white">4 Members (Name + UID)</strong> into private Team Cards
          hidden from live users until published.
        </p>
        <input
          type="file"
          accept=".xlsx,.xls,.csv"
          onChange={handleFileUpload}
          className="hidden"
        />
      </label>

      {error && (
        <div className="rounded-lg border border-[var(--sp-red)] bg-[var(--sp-red)]/10 p-4 text-xs font-semibold text-[var(--sp-red)]">
          {error}
        </div>
      )}

      {commitResult && (
        <div className="sp-hud-glass flex items-center gap-3 border-emerald-500/40 p-5 text-emerald-300">
          <CheckCircle2 className="h-5 w-5 shrink-0" />
          <p className="text-sm font-semibold">
            Saved {commitResult.count} Team Cards to your Private Admin Vault (Draft mode — hidden from public until you publish).
          </p>
        </div>
      )}

      {detectedMapping && (
        <div className="sp-card p-4 text-xs">
          <p className="font-numeric text-[10px] font-bold uppercase tracking-[0.18em] text-[#ffb020]">
            Auto-Detected Columns
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            <span className="rounded-full border border-white/15 bg-[#080607] px-3 py-1 text-white">
              Team Name: <strong>{detectedMapping.teamNameColumn || 'Not matched'}</strong>
            </span>
            <span className="rounded-full border border-[#ffb020]/40 bg-[#ffb020]/10 px-3 py-1 text-[#ffb020]">
              Leader: <strong>{detectedMapping.leaderNameColumn || 'Player 1 fallback'}</strong>
            </span>
            {detectedMapping.memberColumns.map((mc) => (
              <span
                key={mc.memberNo}
                className="rounded-full border border-[var(--sp-red)]/35 bg-[#080607] px-3 py-1 text-[var(--sp-muted)]"
              >
                M{mc.memberNo}: {mc.nameColumn || '?'} / {mc.uidColumn || '?'}
              </span>
            ))}
          </div>
        </div>
      )}

      {warnings.length > 0 && (
        <div className="rounded-lg border border-[#ffb020]/45 bg-[#ffb020]/10 p-4">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#ffb020]">
            <AlertTriangle className="h-4 w-4" />
            <span>Extraction Notices ({warnings.length})</span>
          </div>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-xs text-[var(--sp-off-white)]">
            {warnings.slice(0, 8).map((w, i) => (
              <li key={i}>{w}</li>
            ))}
          </ul>
        </div>
      )}

      {teams.length > 0 && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h3 className="font-heading text-2xl text-white">
                EXTRACTED TEAM CARDS ({teams.length})
              </h3>
              <p className="flex items-center gap-1.5 text-xs text-[#ffb020]">
                <Lock className="h-3.5 w-3.5" />
                Commits as Private Admin Drafts — live users cannot see until published.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={addManualTeamRow}
                className="sp-btn-secondary !rounded-full !px-4 !py-2 !text-[10px]"
              >
                <Plus className="h-3.5 w-3.5" />
                Add Card
              </button>
              <button
                type="button"
                disabled={committing}
                onClick={handleCommit}
                className="sp-clay-pill px-5 py-2.5 text-[11px] font-bold uppercase tracking-[0.18em] cursor-pointer disabled:opacity-50"
              >
                <Upload className="h-3.5 w-3.5" />
                {committing ? 'Saving Draft Cards...' : `Save ${teams.length} Team Cards`}
              </button>
            </div>
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            {teams.map((team, tIdx) => (
              <div key={team.tempId} className="sp-card sp-bracket-tl space-y-3 p-5">
                <div className="flex items-center justify-between border-b border-white/10 pb-2.5">
                  <span className="rounded-full border border-[#ffb020]/40 bg-[#ffb020]/10 px-3 py-0.5 font-numeric text-[10px] font-bold text-[#ffb020]">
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

                <div className="grid gap-2.5 sm:grid-cols-3">
                  <div className="sm:col-span-2">
                    <label className="text-[10px] font-bold uppercase text-[#ffb020]">
                      Team Name
                    </label>
                    <input
                      value={team.teamName}
                      onChange={(e) => updateTeam(tIdx, { teamName: e.target.value })}
                      className="mt-1 w-full rounded border border-white/15 bg-[#080607]/85 px-2.5 py-1.5 text-xs font-semibold text-white"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-bold uppercase text-[#ffb020]">Tag</label>
                    <input
                      value={team.teamTag}
                      maxLength={5}
                      onChange={(e) => updateTeam(tIdx, { teamTag: e.target.value.toUpperCase() })}
                      className="mt-1 w-full rounded border border-white/15 bg-[#080607]/85 px-2.5 py-1.5 font-numeric text-xs uppercase text-white"
                    />
                  </div>
                </div>

                <div>
                  <label className="inline-flex items-center gap-1 text-[10px] font-bold uppercase text-[#ffb020]">
                    <Crown className="h-3 w-3" /> Team Leader
                  </label>
                  <input
                    value={team.leaderName}
                    onChange={(e) => updateTeam(tIdx, { leaderName: e.target.value })}
                    className="mt-1 w-full rounded border border-white/15 bg-[#080607]/85 px-2.5 py-1.5 text-xs text-white"
                  />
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
                        className="rounded border border-white/10 bg-[#080607]/85 p-2 space-y-1"
                      >
                        <p className="font-numeric text-[10px] font-bold text-[var(--sp-red)]">
                          Member #{pIdx + 1}
                        </p>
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
                          placeholder="IGN / Name"
                          className="w-full rounded border border-white/10 bg-[#140d0f] px-2 py-1 text-xs text-white"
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
                          placeholder="Free Fire UID"
                          className="w-full rounded border border-white/10 bg-[#140d0f] px-2 py-1 font-numeric text-[11px] text-white"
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
