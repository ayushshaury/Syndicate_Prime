'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  CheckCircle2,
  Eye,
  EyeOff,
  Layers,
  Save,
  Shuffle,
  SlidersHorizontal,
} from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { EventPool, Team, TournamentEvent } from '@/lib/types';

interface AdminPoolsManagerProps {
  event: TournamentEvent;
  teams: Team[];
  pools: EventPool[];
  onRefresh: () => void;
}

export function AdminPoolsManager({
  event,
  teams,
  onRefresh,
}: AdminPoolsManagerProps) {
  const [maxPerPool, setMaxPerPool] = useState(event.maxTeamsPerPool || 12);
  const [manualPoolCount, setManualPoolCount] = useState(
    Math.max(1, Math.ceil(Math.max(1, teams.length) / (event.maxTeamsPerPool || 12)))
  );
  const [draftAssignments, setDraftAssignments] = useState<
    Array<{ team: Team; groupNo: number; slotNo: number }>
  >([]);
  const [swapSourceTeamId, setSwapSourceTeamId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    setDraftAssignments(
      teams.map((t, idx) => ({
        team: t,
        groupNo: Math.max(1, t.groupNo || 1),
        slotNo: t.slotNo || idx + 1,
      }))
    );
  }, [teams]);

  const poolCount = useMemo(() => {
    const highest = draftAssignments.reduce((mx, a) => Math.max(mx, a.groupNo), 1);
    return Math.max(highest, manualPoolCount);
  }, [draftAssignments, manualPoolCount]);

  const groupedPools = useMemo(() => {
    const list: Array<{ groupNo: number; name: string; items: typeof draftAssignments }> = [];
    for (let g = 1; g <= poolCount; g += 1) {
      const letter = String.fromCharCode(64 + ((g - 1) % 26) + 1);
      const items = draftAssignments
        .filter((a) => a.groupNo === g)
        .sort((a, b) => a.slotNo - b.slotNo);
      list.push({ groupNo: g, name: `Pool ${letter}`, items });
    }
    return list;
  }, [draftAssignments, poolCount]);

  const handleRandomize = async () => {
    setBusy(true);
    setError('');
    setMessage('');
    try {
      await apiFetch(`/admin/events/${event.id}/pools/allocate`, {
        method: 'POST',
        body: JSON.stringify({
          mode: 'randomize',
          teamsPerPool: Number(maxPerPool) || 12,
        }),
      });
      setSwapSourceTeamId(null);
      setMessage(
        'Pools randomized across all teams. You can still move or swap any team below and click Save Pool Layout.'
      );
      onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to randomize pools');
    } finally {
      setBusy(false);
    }
  };

  const handleManualSplit = async () => {
    setBusy(true);
    setError('');
    setMessage('');
    try {
      await apiFetch(`/admin/events/${event.id}/pools/allocate`, {
        method: 'POST',
        body: JSON.stringify({
          mode: 'manual',
          poolCount: Math.max(1, Number(manualPoolCount) || 1),
          teamsPerPool: Number(maxPerPool) || 12,
        }),
      });
      setSwapSourceTeamId(null);
      setMessage(
        `Divided teams sequentially across ${manualPoolCount} pools. Reassign any team manually below.`
      );
      onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to divide pools');
    } finally {
      setBusy(false);
    }
  };

  const moveTeamToPool = (teamId: string, nextGroupNo: number) => {
    setDraftAssignments((prev) => {
      const targetCount = prev.filter((a) => a.groupNo === nextGroupNo && a.team.id !== teamId).length;
      return prev.map((a) =>
        a.team.id === teamId
          ? { ...a, groupNo: nextGroupNo, slotNo: targetCount + 1 }
          : a
      );
    });
  };

  const handleSwapClick = (teamId: string) => {
    if (!swapSourceTeamId) {
      setSwapSourceTeamId(teamId);
      return;
    }
    if (swapSourceTeamId === teamId) {
      setSwapSourceTeamId(null);
      return;
    }
    setDraftAssignments((prev) => {
      const first = prev.find((a) => a.team.id === swapSourceTeamId);
      const second = prev.find((a) => a.team.id === teamId);
      if (!first || !second) return prev;
      return prev.map((a) => {
        if (a.team.id === first.team.id) {
          return { ...a, groupNo: second.groupNo, slotNo: second.slotNo };
        }
        if (a.team.id === second.team.id) {
          return { ...a, groupNo: first.groupNo, slotNo: first.slotNo };
        }
        return a;
      });
    });
    setSwapSourceTeamId(null);
  };

  const handleSaveManual = async () => {
    setBusy(true);
    setError('');
    setMessage('');
    try {
      await apiFetch(`/admin/events/${event.id}/pools/allocate`, {
        method: 'POST',
        body: JSON.stringify({
          mode: 'manual',
          assignments: draftAssignments.map((a) => ({
            teamId: a.team.id,
            groupNo: a.groupNo,
            slotNo: a.slotNo,
          })),
        }),
      });
      setMessage('Saved updated pool assignments.');
      onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save pool layout');
    } finally {
      setBusy(false);
    }
  };

  const togglePublishPools = async () => {
    setBusy(true);
    setError('');
    setMessage('');
    try {
      const nextState = !event.poolsPublished;
      await apiFetch(`/admin/events/${event.id}/pools/publish`, {
        method: 'POST',
        body: JSON.stringify({ poolsPublished: nextState }),
      });
      if (nextState && !event.teamsPublished) {
        setMessage(
          'Pools marked Live! Remember to also publish your Teams in Tab 1 so public users see the teams inside each pool.'
        );
      } else {
        setMessage(
          nextState
            ? 'Pools are now LIVE on the public Domination Series page.'
            : 'Pools hidden from the public site (Admin draft only).'
        );
      }
      onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update pool visibility');
    } finally {
      setBusy(false);
    }
  };

  if (teams.length === 0) {
    return (
      <div className="sp-hud-glass p-10 text-center">
        <p className="font-heading text-xl text-white">NO EVENT TEAMS LINKED YET</p>
        <p className="mt-2 text-sm text-[var(--sp-muted)]">
          Upload your registration Excel sheet or add squads in Tab 1 (Teams &amp; Excel Import)
          first — pools link automatically to all registered squads.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Option 1 (Randomize) vs Option 2 (Manual Divide) + Publish Controls */}
      <div className="grid gap-5 lg:grid-cols-12">
        <div className="sp-hud-glass flex flex-col justify-between p-6 lg:col-span-5">
          <div>
            <span className="font-numeric text-[10px] font-bold uppercase tracking-[0.2em] text-[#ffb020]">
              Option 01 // Random Shuffle
            </span>
            <h3 className="font-heading mt-1.5 text-xl text-white">RANDOMIZE POOLS FOR ALL</h3>
            <p className="mt-1.5 text-xs leading-relaxed text-[var(--sp-muted)]">
              Randomly shuffles all {teams.length} registered squads across pools (max {maxPerPool}{' '}
              per pool). You can freely swap or move any team afterwards.
            </p>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-3">
            <div>
              <label className="block text-[10px] font-bold uppercase text-[var(--sp-muted)]">
                Max / Pool
              </label>
              <input
                type="number"
                min={2}
                max={24}
                value={maxPerPool}
                onChange={(e) => setMaxPerPool(Math.max(2, Number(e.target.value) || 12))}
                className="mt-1 w-20 rounded-lg border border-white/15 bg-[#080607]/85 px-3 py-2 font-numeric text-xs text-white"
              />
            </div>

            <button
              type="button"
              disabled={busy}
              onClick={handleRandomize}
              className="sp-clay-pill mt-4 cursor-pointer px-5 py-2.5 text-[11px] font-bold uppercase tracking-[0.18em] disabled:opacity-50"
            >
              <Shuffle className="h-3.5 w-3.5" />
              Randomize Pools
            </button>
          </div>
        </div>

        <div className="sp-hud-glass flex flex-col justify-between p-6 lg:col-span-4">
          <div>
            <span className="font-numeric text-[10px] font-bold uppercase tracking-[0.2em] text-[#ffb020]">
              Option 02 // Manual Split
            </span>
            <h3 className="font-heading mt-1.5 text-xl text-white">MANUAL POOL DIVISION</h3>
            <p className="mt-1.5 text-xs leading-relaxed text-[var(--sp-muted)]">
              Pick the exact number of pools, split without shuffling, or reassign teams individually
              on the pool cards below.
            </p>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-3">
            <div>
              <label className="block text-[10px] font-bold uppercase text-[var(--sp-muted)]">
                Total Pools
              </label>
              <input
                type="number"
                min={1}
                max={12}
                value={manualPoolCount}
                onChange={(e) => setManualPoolCount(Math.max(1, Number(e.target.value) || 1))}
                className="mt-1 w-20 rounded-lg border border-white/15 bg-[#080607]/85 px-3 py-2 font-numeric text-xs text-white"
              />
            </div>

            <button
              type="button"
              disabled={busy}
              onClick={handleManualSplit}
              className="sp-btn-secondary mt-4 !rounded-full !px-4 !py-2.5 !text-[10px] disabled:opacity-50"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              Divide Into {manualPoolCount} Pools
            </button>
          </div>
        </div>

        <div className="sp-card sp-bracket-tl flex flex-col justify-between p-6 lg:col-span-3">
          <div>
            <span className="font-numeric text-[10px] font-bold uppercase tracking-[0.2em] text-[#ffb020]">
              Public Visibility
            </span>
            <h3 className="font-heading mt-1.5 text-lg text-white">
              {event.poolsPublished ? 'POOLS ARE LIVE' : 'POOLS HIDDEN'}
            </h3>
            <p className="mt-1.5 text-xs text-[var(--sp-muted)]">
              Save edits first, then toggle public visibility when pools are finalized.
            </p>
          </div>

          <div className="mt-4 flex flex-col gap-2">
            <button
              type="button"
              disabled={busy}
              onClick={handleSaveManual}
              className="sp-clay-pill w-full cursor-pointer py-2 text-[10px] font-bold uppercase tracking-[0.18em] disabled:opacity-50"
            >
              <Save className="h-3.5 w-3.5" />
              Save Pool Layout
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={togglePublishPools}
              className="sp-btn-secondary w-full !rounded-full !py-2 !text-[10px] disabled:opacity-50"
            >
              {event.poolsPublished ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
              {event.poolsPublished ? 'Hide Pools from Public' : 'Publish Pools to Public'}
            </button>
          </div>
        </div>
      </div>

      {swapSourceTeamId && (
        <div className="flex items-center justify-between rounded-lg border border-[#ffb020] bg-[#ffb020]/10 px-4 py-2.5 text-xs font-semibold text-[#ffb020]">
          <span>
            Swap mode active: click another team&apos;s swap button in any pool to swap places.
          </span>
          <button
            type="button"
            onClick={() => setSwapSourceTeamId(null)}
            className="cursor-pointer underline"
          >
            Cancel Swap
          </button>
        </div>
      )}

      {error && (
        <div className="rounded-lg border border-[var(--sp-red)] bg-[var(--sp-red)]/10 p-3.5 text-xs font-semibold text-[var(--sp-red)]">
          {error}
        </div>
      )}
      {message && (
        <div className="flex items-center gap-2 rounded-lg border border-emerald-500/45 bg-emerald-500/10 p-3.5 text-xs font-semibold text-emerald-300">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{message}</span>
        </div>
      )}

      {/* Editable Pool Cards */}
      <div className="grid gap-5 md:grid-cols-2">
        {groupedPools.map((pool) => (
          <div key={pool.groupNo} className="sp-card sp-bracket-tl p-5">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div className="flex items-center gap-2">
                <Layers className="h-4 w-4 text-[var(--sp-red)]" />
                <h4 className="font-heading text-xl text-white">{pool.name}</h4>
              </div>
              <span
                className={`rounded-full px-3 py-0.5 font-numeric text-[10px] font-bold uppercase ${
                  pool.items.length > maxPerPool
                    ? 'border border-[var(--sp-red)] bg-[var(--sp-red)]/15 text-[var(--sp-red)]'
                    : 'border border-[#ffb020]/45 bg-[#ffb020]/10 text-[#ffb020]'
                }`}
              >
                {pool.items.length}/{maxPerPool} Squads
              </span>
            </div>

            <div className="mt-4 space-y-2">
              {pool.items.map((item, idx) => {
                const isSwapSelected = swapSourceTeamId === item.team.id;
                return (
                  <div
                    key={item.team.id}
                    className={`flex flex-wrap items-center justify-between gap-2 rounded-lg border px-3 py-2 text-xs transition-all ${
                      isSwapSelected
                        ? 'border-[#ffb020] bg-[#ffb020]/15'
                        : 'border-white/10 bg-[#080607]/85'
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-2">
                      <span className="font-numeric text-[10px] font-bold text-[#ffb020]">
                        #{String(idx + 1).padStart(2, '0')}
                      </span>
                      <span className="font-numeric text-[11px] font-bold text-[var(--sp-red)]">
                        [{item.team.tag}]
                      </span>
                      <span className="truncate font-semibold text-white">{item.team.name}</span>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <select
                        aria-label={`Move ${item.team.name} to another pool`}
                        value={item.groupNo}
                        onChange={(e) => moveTeamToPool(item.team.id, Number(e.target.value))}
                        className="rounded border border-white/15 bg-[#140d0f] px-2 py-1 text-[10px] font-bold uppercase text-white"
                      >
                        {Array.from({ length: poolCount }, (_, i) => i + 1).map((g) => (
                          <option key={g} value={g}>
                            Pool {String.fromCharCode(64 + ((g - 1) % 26) + 1)}
                          </option>
                        ))}
                      </select>

                      <button
                        type="button"
                        onClick={() => handleSwapClick(item.team.id)}
                        title="Swap with another team"
                        className={`cursor-pointer rounded border p-1 transition-colors ${
                          isSwapSelected
                            ? 'border-[#ffb020] bg-[#ffb020] text-black'
                            : 'border-white/15 text-[var(--sp-muted)] hover:border-[var(--sp-red)] hover:text-white'
                        }`}
                      >
                        <ArrowLeftRight className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}

              {pool.items.length === 0 && (
                <p className="py-6 text-center text-xs text-[var(--sp-muted)]">
                  Empty pool — move a team here using any pool dropdown.
                </p>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
