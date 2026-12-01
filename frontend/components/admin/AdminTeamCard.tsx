'use client';

import React, { useState } from 'react';
import {
  Check,
  Crown,
  Edit3,
  Eye,
  EyeOff,
  Trash2,
  X,
} from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { Player, Team } from '@/lib/types';

interface AdminTeamCardProps {
  team: Team;
  eventId?: string;
  onUpdated: () => void;
}

type RosterDraftItem = {
  id?: string;
  ign: string;
  ffUid: string;
  role: Player['role'];
};

function buildRosterDraft(roster?: Player[]): RosterDraftItem[] {
  const draft: RosterDraftItem[] = (roster || []).slice(0, 4).map((p) => ({
    id: p.id,
    ign: p.ign,
    ffUid: p.ffUid,
    role: p.role || 'Flex',
  }));
  while (draft.length < 4) {
    draft.push({
      ign: '',
      ffUid: '',
      role: draft.length === 0 ? 'IGL' : 'Flex',
    });
  }
  return draft;
}

export function AdminTeamCard({ team, eventId, onUpdated }: AdminTeamCardProps) {
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [name, setName] = useState(team.name);
  const [tag, setTag] = useState(team.tag);
  const [leaderName, setLeaderName] = useState(team.leaderName || '');
  const [groupNo, setGroupNo] = useState(team.groupNo || 1);
  const [rosterDraft, setRosterDraft] = useState<RosterDraftItem[]>(() =>
    buildRosterDraft(team.roster)
  );

  const startEdit = () => {
    setName(team.name);
    setTag(team.tag);
    setLeaderName(team.leaderName || '');
    setGroupNo(team.groupNo || 1);
    setRosterDraft(buildRosterDraft(team.roster));
    setEditing(true);
  };

  const togglePublish = async () => {
    setSaving(true);
    try {
      await apiFetch(`/admin/teams/${team.id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          eventId,
          isPublished: !team.isPublished,
        }),
      });
      onUpdated();
    } finally {
      setSaving(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await apiFetch(`/admin/teams/${team.id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          eventId,
          name,
          tag,
          leaderName,
          groupNo: Number(groupNo) || 1,
          roster: rosterDraft.filter((p) => p.ign.trim() || p.ffUid.trim()),
        }),
      });
      setEditing(false);
      onUpdated();
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    setSaving(true);
    try {
      const qs = eventId ? `?eventId=${eventId}` : '';
      await apiFetch(`/admin/teams/${team.id}${qs}`, { method: 'DELETE' });
      onUpdated();
    } finally {
      setSaving(false);
    }
  };

  const poolLabel =
    team.poolName || `Pool ${String.fromCharCode(64 + (((team.groupNo || 1) - 1) % 26) + 1)}`;
  const normalizedSlots = [0, 1, 2, 3].map((idx) => (team.roster || [])[idx] || null);

  if (editing) {
    return (
      <form onSubmit={handleSave} className="sp-hud-glass flex h-full flex-col justify-between space-y-4 p-5">
        <div className="space-y-3">
          <div className="flex items-center justify-between border-b border-white/10 pb-2.5">
            <span className="font-numeric text-[10px] font-bold uppercase tracking-[0.18em] text-[#ffb020]">
              Edit Squad Card
            </span>
            <button
              type="button"
              onClick={() => setEditing(false)}
              className="cursor-pointer rounded border border-white/15 p-1 text-[var(--sp-muted)] hover:text-white"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-4 gap-2.5">
            <div className="col-span-2">
              <label className="text-[10px] font-bold uppercase text-[var(--sp-muted)]">
                Team Name
              </label>
              <input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="mt-1 h-9 w-full rounded-lg border border-white/15 bg-[#080607]/85 px-2.5 text-xs text-white"
              />
            </div>
            <div>
              <label className="text-[10px] font-bold uppercase text-[var(--sp-muted)]">Tag</label>
              <input
                required
                maxLength={5}
                value={tag}
                onChange={(e) => setTag(e.target.value.toUpperCase())}
                className="mt-1 h-9 w-full rounded-lg border border-white/15 bg-[#080607]/85 px-2.5 font-numeric text-xs uppercase text-white"
              />
            </div>
            <div>
              <label className="text-[10px] font-bold uppercase text-[var(--sp-muted)]">
                Pool #
              </label>
              <input
                type="number"
                min={1}
                value={groupNo}
                onChange={(e) => setGroupNo(Number(e.target.value) || 1)}
                className="mt-1 h-9 w-full rounded-lg border border-white/15 bg-[#080607]/85 px-2.5 font-numeric text-xs text-white"
              />
            </div>
          </div>

          <div>
            <label className="text-[10px] font-bold uppercase text-[var(--sp-muted)]">
              Team Leader
            </label>
            <input
              value={leaderName}
              onChange={(e) => setLeaderName(e.target.value)}
              placeholder="Leader Name / IGN"
              className="mt-1 h-9 w-full rounded-lg border border-white/15 bg-[#080607]/85 px-2.5 text-xs text-white"
            />
          </div>

          <div className="space-y-1.5 pt-1">
            <p className="text-[10px] font-bold uppercase tracking-wider text-[#ffb020]">
              4 Squad Members (IGN · UID)
            </p>
            {rosterDraft.map((p, idx) => (
              <div key={idx} className="grid grid-cols-12 gap-2">
                <span className="col-span-1 flex items-center font-numeric text-[10px] font-bold text-[var(--sp-red)]">
                  P{idx + 1}
                </span>
                <input
                  value={p.ign}
                  onChange={(e) =>
                    setRosterDraft((prev) =>
                      prev.map((row, i) => (i === idx ? { ...row, ign: e.target.value } : row))
                    )
                  }
                  placeholder={`Player ${idx + 1} IGN`}
                  className="col-span-6 h-8 rounded border border-white/10 bg-[#080607]/85 px-2.5 text-xs text-white"
                />
                <input
                  value={p.ffUid}
                  onChange={(e) =>
                    setRosterDraft((prev) =>
                      prev.map((row, i) => (i === idx ? { ...row, ffUid: e.target.value } : row))
                    )
                  }
                  placeholder="Free Fire UID"
                  className="col-span-5 h-8 rounded border border-white/10 bg-[#080607]/85 px-2.5 font-numeric text-xs text-white"
                />
              </div>
            ))}
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-white/10 pt-3">
          <button
            type="button"
            onClick={() => setEditing(false)}
            className="sp-btn-secondary !rounded-lg !px-3 !py-1.5 !text-[10px]"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="sp-clay-pill cursor-pointer px-4 py-1.5 text-[10px] font-bold uppercase tracking-wider disabled:opacity-50"
          >
            <Check className="h-3.5 w-3.5" />
            {saving ? 'Saving...' : 'Save Changes'}
          </button>
        </div>
      </form>
    );
  }

  return (
    <div className="sp-card sp-bracket-tl !transform-none flex h-full flex-col justify-between p-5">
      <div>
        {/* Top Row: Tag + Status */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="rounded border border-[var(--sp-red)]/50 bg-[#080607] px-2 py-0.5 font-numeric text-[11px] font-bold text-[var(--sp-red)]">
              [{team.tag}]
            </span>
            <span className="rounded border border-white/10 bg-[#080607] px-2 py-0.5 font-numeric text-[10px] font-semibold text-[#ffb020]">
              {poolLabel}
              {team.slotNo ? ` · #${team.slotNo}` : ''}
            </span>
          </div>

          <span
            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
              team.isPublished
                ? 'border border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                : 'border border-white/15 bg-white/[0.06] text-[#ffb020]'
            }`}
          >
            {team.isPublished ? <Eye className="h-3 w-3" /> : <EyeOff className="h-3 w-3" />}
            {team.isPublished ? 'Live' : 'Draft'}
          </span>
        </div>

        {/* Squad Title & Leader */}
        <div className="mt-3 border-b border-white/10 pb-3">
          <h3 className="truncate text-base font-bold text-white">{team.name}</h3>
          <p className="mt-1 flex items-center gap-1.5 text-xs text-[var(--sp-muted)]">
            <Crown className="h-3.5 w-3.5 shrink-0 text-[#ffb020]" />
            <span>Leader:</span>
            <span className="truncate font-semibold text-white">
              {team.leaderName || team.roster?.[0]?.ign || 'TBD'}
            </span>
          </p>
        </div>

        {/* Aligned 4-Row Roster Table */}
        <div className="mt-3 divide-y divide-white/[0.06] rounded-lg border border-white/10 bg-[#080607]/75">
          {normalizedSlots.map((p, idx) => (
            <div
              key={p?.id || `slot-${idx}`}
              className="flex items-center justify-between gap-2 px-3 py-2 text-xs"
            >
              <div className="flex min-w-0 items-center gap-2">
                <span className="w-5 shrink-0 font-numeric text-[10px] font-bold text-[var(--sp-red)]">
                  #{idx + 1}
                </span>
                <span className={`truncate ${p ? 'font-medium text-white' : 'text-[var(--sp-muted)]/50'}`}>
                  {p ? p.ign : 'Unassigned'}
                </span>
              </div>
              <span className="shrink-0 font-numeric text-[11px] text-[var(--sp-muted)]">
                {p?.ffUid || '—'}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Footer Actions */}
      <div className="mt-4 flex items-center justify-between border-t border-white/10 pt-3">
        <button
          type="button"
          disabled={saving}
          onClick={togglePublish}
          className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider transition-colors ${
            team.isPublished
              ? 'border-white/15 bg-white/[0.04] text-white hover:border-[#ffb020] hover:text-[#ffb020]'
              : 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25'
          }`}
        >
          {team.isPublished ? <EyeOff className="h-3 w-3" /> : <Eye className="h-3 w-3" />}
          {team.isPublished ? 'Unpublish' : 'Publish'}
        </button>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={startEdit}
            className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-white/15 bg-white/[0.03] px-2.5 py-1.5 text-[10px] font-bold uppercase tracking-wider text-white/85 hover:border-[var(--sp-red)] hover:text-white"
          >
            <Edit3 className="h-3 w-3" />
            Edit
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={handleDelete}
            className="inline-flex cursor-pointer items-center rounded-lg border border-white/10 p-1.5 text-[var(--sp-muted)] hover:border-[var(--sp-red)] hover:text-[var(--sp-red)]"
            title="Delete team card"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
