'use client';

import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  FileSpreadsheet,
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
  leaderContact?: string;
  groupNo: number;
  slotNo: number;
  poolName: string;
  players: ParsedPlayer[];
  rowWarnings: string[];
}

interface AdminEvent {
  _id: string;
  title: string;
}

const API_BASE =
  process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:5000/api';

export default function AdminImportPage() {
  const [events, setEvents] = useState<AdminEvent[]>([]);
  const [selectedEventId, setSelectedEventId] = useState('');
  const [teamsPerPool, setTeamsPerPool] = useState(12);
  const [createPredictionPoll, setCreatePredictionPoll] = useState(true);

  const [uploading, setUploading] = useState(false);
  const [committing, setCommitting] = useState(false);
  const [error, setError] = useState('');
  const [warnings, setWarnings] = useState<string[]>([]);
  const [detectedFormat, setDetectedFormat] = useState('');
  const [teams, setTeams] = useState<ParsedTeam[]>([]);
  const [commitResult, setCommitResult] = useState<{
    count: number;
    pollQuestion?: string;
  } | null>(null);

  useEffect(() => {
    apiFetch<{ events: AdminEvent[] }>('/admin/events')
      .then((res) => {
        setEvents(res.events || []);
        if (res.events?.[0]?._id) setSelectedEventId(res.events[0]._id);
      })
      .catch(() => {});
  }, []);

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
      if (!res.ok) throw new Error(data.error || 'Failed to parse file');

      setTeams(data.teams || []);
      setWarnings(data.warnings || []);
      setDetectedFormat(data.detectedFormat || 'wide');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed');
    } finally {
      setUploading(false);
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

  const updatePlayer = (
    teamIdx: number,
    playerIdx: number,
    patch: Partial<ParsedPlayer>
  ) => {
    setTeams((prev) =>
      prev.map((t, i) =>
        i === teamIdx
          ? {
              ...t,
              players: t.players.map((p, pi) =>
                pi === playerIdx ? { ...p, ...patch } : p
              ),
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
      const res = await apiFetch<{
        created: unknown[];
        createdPoll?: { question: string } | null;
      }>('/admin/forms/import/commit', {
        method: 'POST',
        body: JSON.stringify({
          eventId: selectedEventId || null,
          teams,
          createPredictionPoll,
        }),
      });

      setCommitResult({
        count: res.created?.length || teams.length,
        pollQuestion: res.createdPoll?.question,
      });
      setTeams([]);
      setWarnings([]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Commit failed');
    } finally {
      setCommitting(false);
    }
  };

  const downloadTemplate = () => {
    const csv = [
      'Team Name,Team Tag,Group Leader,Region,Player 1,UID 1,Player 2,UID 2,Player 3,UID 3,Player 4,UID 4',
      'Crimson Vipers,CVP,CVP_Alpha,India,CVP_Alpha,100200301,CVP_Blaze,100200302,CVP_Ghost,100200303,CVP_Vex,100200304',
      'Apex Reapers,APR,APR_Zero,India,APR_Zero,200300401,APR_Nova,200300402,APR_Raze,200300403,APR_Kage,200300404',
    ].join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'syndicate-prime-teams-template.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="sp-eyebrow">Auto-Detection &amp; Pools</span>
          <h1 className="font-display mt-2 text-4xl text-white">
            Excel / CSV Team Import
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-[var(--sp-muted)]">
            Upload an Excel (.xlsx / .xls) or CSV sheet. Syndicate Prime
            automatically detects Team Names, Tags, Group Leaders, Players, and
            Free Fire UIDs, splits teams into Pools (e.g. 12 per pool), and lets
            you manually edit anything before saving.
          </p>
        </div>

        <button
          type="button"
          onClick={downloadTemplate}
          className="sp-btn-secondary !py-2 !px-4 !text-xs"
        >
          <Download className="h-3.5 w-3.5" />
          Sample CSV Template
        </button>
      </div>

      {/* Controls */}
      <div className="sp-card mt-8 grid gap-5 p-6 md:grid-cols-3">
        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-[var(--sp-muted)]">
            Target Event (Optional)
          </label>
          <select
            value={selectedEventId}
            onChange={(e) => setSelectedEventId(e.target.value)}
            className="mt-1.5 w-full border border-[var(--sp-line)] bg-[var(--sp-black)] px-3 py-2.5 text-sm text-white"
          >
            <option value="">No specific event (Teams only)</option>
            {events.map((ev) => (
              <option key={ev._id} value={ev._id}>
                {ev.title}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-[var(--sp-muted)]">
            Teams Per Pool / Group
          </label>
          <input
            type="number"
            min={2}
            max={48}
            value={teamsPerPool}
            onChange={(e) => handlePoolSizeChange(Number(e.target.value) || 12)}
            className="font-numeric mt-1.5 w-full border border-[var(--sp-line)] bg-[var(--sp-black)] px-3 py-2.5 text-sm text-white"
          />
        </div>

        <div className="flex items-end pb-2">
          <label className="flex items-center gap-2.5 text-sm text-white cursor-pointer">
            <input
              type="checkbox"
              checked={createPredictionPoll}
              onChange={(e) => setCreatePredictionPoll(e.target.checked)}
              className="accent-[var(--sp-red)]"
            />
            <span>Auto-create Prediction Poll from imported teams</span>
          </label>
        </div>
      </div>

      {/* Upload Dropzone */}
      <label className="mt-6 flex cursor-pointer flex-col items-center justify-center border-2 border-dashed border-[var(--sp-line)] bg-[var(--sp-deep-black)] p-10 text-center transition-colors hover:border-[var(--sp-red)]">
        <FileSpreadsheet className="h-10 w-10 text-[var(--sp-red)]" />
        <p className="font-heading mt-3 text-2xl text-white">
          {uploading ? 'Parsing Excel Sheet...' : 'Drop or Select Excel / CSV File'}
        </p>
        <p className="mt-1 text-xs text-[var(--sp-muted)]">
          Supports .xlsx, .xls, and .csv (up to 5 MB)
        </p>
        <input
          type="file"
          accept=".xlsx,.xls,.csv"
          onChange={handleFileUpload}
          className="hidden"
        />
      </label>

      {error && (
        <div className="mt-6 border border-[var(--sp-red)] bg-[var(--sp-red)]/10 p-4 text-sm text-[var(--sp-red)]">
          {error}
        </div>
      )}

      {commitResult && (
        <div className="sp-card mt-6 border-[var(--sp-red)] p-6">
          <div className="flex items-center gap-3 text-white">
            <CheckCircle2 className="h-6 w-6 text-[var(--sp-red)]" />
            <div>
              <h2 className="font-heading text-2xl">
                Imported {commitResult.count} Teams &amp; Pools Successfully
              </h2>
              {commitResult.pollQuestion && (
                <p className="mt-1 text-xs text-[var(--sp-muted)]">
                  Auto-created Poll: &ldquo;{commitResult.pollQuestion}&rdquo;
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Warnings */}
      {warnings.length > 0 && (
        <div className="mt-6 border border-[var(--sp-red)]/60 bg-[var(--sp-panel)] p-4">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[var(--sp-red)]">
            <AlertTriangle className="h-4 w-4" />
            <span>Auto-Detection Warnings ({warnings.length}) — Review Below</span>
          </div>
          <ul className="mt-2 list-disc pl-5 text-xs text-[var(--sp-muted)]">
            {warnings.slice(0, 8).map((w, i) => (
              <li key={i}>{w}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Preview & Manual Edit Queue */}
      {teams.length > 0 && (
        <div className="mt-8 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="font-heading text-3xl text-white">
                Preview &amp; Manual Review ({teams.length} Teams)
              </h2>
              <p className="text-xs text-[var(--sp-muted)]">
                Detected layout: <strong className="uppercase text-white">{detectedFormat}</strong> · Edit any field manually before committing.
              </p>
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={addManualTeamRow}
                className="sp-btn-secondary !py-2 !px-4 !text-xs"
              >
                <Plus className="h-3.5 w-3.5" />
                Add Team Row
              </button>
              <button
                type="button"
                disabled={committing}
                onClick={handleCommit}
                className="sp-btn-primary !py-2.5 !px-5 !text-xs disabled:opacity-50"
              >
                <Upload className="h-3.5 w-3.5" />
                {committing ? 'Saving...' : `Commit ${teams.length} Teams`}
              </button>
            </div>
          </div>

          {teams.map((team, tIdx) => (
            <div key={team.tempId} className="sp-card p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--sp-line)] pb-3">
                <div className="flex items-center gap-3">
                  <span className="bg-[var(--sp-red)] px-2.5 py-1 font-numeric text-xs font-bold text-white">
                    {team.poolName} · Slot #{team.slotNo}
                  </span>
                  <span className="font-numeric text-xs text-[var(--sp-muted)]">
                    {team.players.length} Players
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => removeTeam(tIdx)}
                  className="inline-flex items-center gap-1 text-xs text-[var(--sp-muted)] hover:text-[var(--sp-red)] cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Remove
                </button>
              </div>

              <div className="grid gap-3 sm:grid-cols-5">
                <div className="sm:col-span-2">
                  <label className="text-[10px] font-bold uppercase tracking-wider text-[var(--sp-muted)]">
                    Team Name
                  </label>
                  <input
                    value={team.teamName}
                    onChange={(e) => updateTeam(tIdx, { teamName: e.target.value })}
                    className="mt-1 w-full border border-[var(--sp-line)] bg-[var(--sp-black)] px-3 py-2 text-sm text-white"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-bold uppercase tracking-wider text-[var(--sp-muted)]">
                    Tag
                  </label>
                  <input
                    value={team.teamTag}
                    maxLength={5}
                    onChange={(e) =>
                      updateTeam(tIdx, { teamTag: e.target.value.toUpperCase() })
                    }
                    className="mt-1 w-full border border-[var(--sp-line)] bg-[var(--sp-black)] px-3 py-2 font-numeric text-sm uppercase text-white"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-bold uppercase tracking-wider text-[var(--sp-muted)]">
                    Group Leader
                  </label>
                  <input
                    value={team.leaderName}
                    onChange={(e) => updateTeam(tIdx, { leaderName: e.target.value })}
                    className="mt-1 w-full border border-[var(--sp-line)] bg-[var(--sp-black)] px-3 py-2 text-sm text-white"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-bold uppercase tracking-wider text-[var(--sp-muted)]">
                    Pool #
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={team.groupNo}
                    onChange={(e) => {
                      const g = Number(e.target.value) || 1;
                      updateTeam(tIdx, {
                        groupNo: g,
                        poolName: `Pool ${String.fromCharCode(64 + ((g - 1) % 26) + 1)}`,
                      });
                    }}
                    className="mt-1 w-full border border-[var(--sp-line)] bg-[var(--sp-black)] px-3 py-2 font-numeric text-sm text-white"
                  />
                </div>
              </div>

              <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
                {team.players.map((p, pIdx) => (
                  <div
                    key={pIdx}
                    className="border border-[var(--sp-line)] bg-[var(--sp-black)] p-2.5 space-y-1.5"
                  >
                    <div className="flex items-center justify-between text-[10px] font-bold uppercase text-[var(--sp-red)]">
                      <span>Player {pIdx + 1}</span>
                      <select
                        value={p.role}
                        onChange={(e) =>
                          updatePlayer(tIdx, pIdx, {
                            role: e.target.value as ParsedPlayer['role'],
                          })
                        }
                        className="bg-transparent text-white"
                      >
                        <option value="IGL">IGL</option>
                        <option value="Rusher">Rusher</option>
                        <option value="Support">Support</option>
                        <option value="Sniper">Sniper</option>
                        <option value="Flex">Flex</option>
                      </select>
                    </div>
                    <input
                      value={p.ign}
                      onChange={(e) =>
                        updatePlayer(tIdx, pIdx, { ign: e.target.value })
                      }
                      placeholder="IGN"
                      className="w-full border border-[var(--sp-line)] bg-[var(--sp-panel)] px-2 py-1 text-xs text-white"
                    />
                    <input
                      value={p.ffUid}
                      onChange={(e) =>
                        updatePlayer(tIdx, pIdx, { ffUid: e.target.value })
                      }
                      placeholder="FF UID"
                      className="w-full border border-[var(--sp-line)] bg-[var(--sp-panel)] px-2 py-1 font-numeric text-xs text-white"
                    />
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
