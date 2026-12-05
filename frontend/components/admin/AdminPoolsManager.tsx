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
      setManualPoolCount(
        Math.max(1, Math.ceil(Math.max(1, teams.length) / (Number(maxPerPool) || 12)))
      );
      setSwapSourceTeamId(null);
      setMessage(
        'Randomized all teams fairly across all pools and synced across the platform.'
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
      setMessage(`Divided teams into ${manualPoolCount} pools cleanly.`);
      onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to divide pools');
    } finally {
      setBusy(false);
    }
  };

  const moveTeamToPool = (teamId: string, nextGroupNo: number) => {
    setDraftAssignments((prev) => {
      const targetCount = prev.filter(
        (a) => a.groupNo === nextGroupNo && a.team.id !== teamId
      ).length;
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
      setMessage('Saved updated pool layout.');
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
          'Pools marked Live! Also publish Teams in the Teams & Excel tab so public users can see teams inside each pool.'
        );
      } else {
        setMessage(
          nextState
            ? 'Pools are now LIVE on the public event page.'
            : 'Pools hidden from public view.'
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
      <div className="sp-card !transform-none p-10 text-center">
        <p className="text-base font-bold text-white">No squads linked to this event yet</p>
        <p className="mt-1.5 text-xs text-[var(--sp-muted)]">
          Import squads via Excel in the <strong>Teams &amp; Excel</strong> tab first — pools link
          automatically to your imported squads.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Unified Pool Control Toolbar */}
      <div className="sp-hud-glass flex flex-wrap items-center justify-between gap-4 p-4 md:px-6">
        <div className="flex flex-wrap items-center gap-4">
          {/* Option 1: Randomize */}
          <div className="flex items-center gap-2">
            <label className="text-[10px] font-bold uppercase tracking-wider text-[var(--sp-muted)]">
              Max/Pool
            </label>
            <input
              type="number"
              min={2}
              max={24}
              value={maxPerPool}
              onChange={(e) => setMaxPerPool(Math.max(2, Number(e.target.value) || 12))}
              className="h-9 w-16 rounded-lg border border-white/15 bg-[#080607] px-2.5 text-center font-numeric text-xs text-white"
            />
            <button
              type="button"
              disabled={busy}
              onClick={handleRandomize}
              className="sp-clay-pill cursor-pointer px-4 py-2 text-[11px] font-bold uppercase tracking-wider disabled:opacity-50"
            >
              <Shuffle className="h-3.5 w-3.5" />
              Randomize All Teams
            </button>
          </div>

          <span className="hidden h-6 w-px bg-white/15 md:block" />

          {/* Option 2: Manual Split */}
          <div className="flex items-center gap-2">
            <label className="text-[10px] font-bold uppercase tracking-wider text-[var(--sp-muted)]">
              Pools
            </label>
            <input
              type="number"
              min={1}
              max={12}
              value={manualPoolCount}
              onChange={(e) => setManualPoolCount(Math.max(1, Number(e.target.value) || 1))}
              className="h-9 w-16 rounded-lg border border-white/15 bg-[#080607] px-2.5 text-center font-numeric text-xs text-white"
            />
            <button
              type="button"
              disabled={busy}
              onClick={handleManualSplit}
              className="sp-btn-secondary !rounded-lg !px-3.5 !py-2 !text-[10px] disabled:opacity-50"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              Manual Split
            </button>
          </div>
        </div>

        {/* Save & Public Gate */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={busy}
            onClick={handleSaveManual}
            className="sp-btn-secondary !rounded-lg !px-3.5 !py-2 !text-[10px] disabled:opacity-50"
          >
            <Save className="h-3.5 w-3.5 text-[#ffb020]" />
            Save Layout
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={togglePublishPools}
            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-3.5 py-2 text-[10px] font-bold uppercase tracking-wider transition-colors disabled:opacity-50 ${
              event.poolsPublished
                ? 'border-white/20 bg-white/[0.05] text-white hover:border-[#ffb020] hover:text-[#ffb020]'
                : 'border-emerald-500/45 bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25'
            }`}
          >
            {event.poolsPublished ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
            {event.poolsPublished ? 'Hide Pools' : 'Publish Pools'}
          </button>
        </div>
      </div>

      {swapSourceTeamId && (
        <div className="flex items-center justify-between rounded-lg border border-[#ffb020]/50 bg-[#ffb020]/10 px-4 py-2.5 text-xs font-semibold text-[#ffb020]">
          <span>
            Swap active: click the swap icon on another squad in any pool to exchange slots.
          </span>
          <button
            type="button"
            onClick={() => setSwapSourceTeamId(null)}
            className="cursor-pointer underline"
          >
            Cancel
          </button>
        </div>
      )}

      {error && (
        <div className="rounded-lg border border-[var(--sp-red)] bg-[var(--sp-red)]/10 px-4 py-2.5 text-xs font-semibold text-[var(--sp-red)]">
          {error}
        </div>
      )}
      {message && (
        <div className="flex items-center gap-2 rounded-lg border border-emerald-500/45 bg-emerald-500/10 px-4 py-2.5 text-xs font-semibold text-emerald-300">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{message}</span>
        </div>
      )}

      {/* Clean 2-Column Pool Allocation Tables */}
      <div className="grid gap-5 md:grid-cols-2">
        {groupedPools.map((pool) => (
          <div key={pool.groupNo} className="sp-card sp-bracket-tl !transform-none overflow-hidden">
            <div className="flex items-center justify-between border-b border-white/10 bg-[#080607]/60 px-5 py-3.5">
              <div className="flex items-center gap-2">
                <Layers className="h-4 w-4 text-[var(--sp-red)]" />
                <h4 className="font-heading text-base text-white">{pool.name}</h4>
              </div>
              <span
                className={`rounded-full px-2.5 py-0.5 font-numeric text-[10px] font-bold uppercase ${
                  pool.items.length > maxPerPool
                    ? 'border border-[var(--sp-red)] bg-[var(--sp-red)]/15 text-[var(--sp-red)]'
                    : 'border border-[#ffb020]/40 bg-[#ffb020]/10 text-[#ffb020]'
                }`}
              >
                {pool.items.length} / {maxPerPool} Squads
              </span>
            </div>

            {pool.items.length === 0 ? (
              <p className="px-5 py-8 text-center text-xs text-[var(--sp-muted)]">
                Empty pool — move teams here via any squad dropdown.
              </p>
            ) : (
              <div className="divide-y divide-white/[0.06]">
                {pool.items.map((item, idx) => {
                  const isSwapSelected = swapSourceTeamId === item.team.id;
                  return (
                    <div
                      key={item.team.id}
                      className={`flex items-center justify-between gap-2 px-4 py-2.5 text-xs ${
                        isSwapSelected ? 'bg-[#ffb020]/12' : 'hover:bg-white/[0.02]'
                      }`}
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <span className="w-6 shrink-0 font-numeric text-[10px] font-bold text-[#ffb020]">
                          #{String(idx + 1).padStart(2, '0')}
                        </span>
                        <span className="shrink-0 font-numeric text-[11px] font-bold text-[var(--sp-red)]">
                          [{item.team.tag}]
                        </span>
                        <span className="truncate font-semibold text-white">{item.team.name}</span>
                      </div>

                      <div className="flex shrink-0 items-center gap-1.5">
                        <select
                          aria-label={`Move ${item.team.name} to another pool`}
                          value={item.groupNo}
                          onChange={(e) => moveTeamToPool(item.team.id, Number(e.target.value))}
                          className="h-7 rounded border border-white/15 bg-[#080607] px-2 text-[10px] font-bold uppercase text-white"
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
                          title="Swap squad position"
                          className={`flex h-7 w-7 cursor-pointer items-center justify-center rounded border transition-colors ${
                            isSwapSelected
                              ? 'border-[#ffb020] bg-[#ffb020] text-black'
                              : 'border-white/15 bg-[#080607] text-[var(--sp-muted)] hover:border-[var(--sp-red)] hover:text-white'
                          }`}
                        >
                          <ArrowLeftRight className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
