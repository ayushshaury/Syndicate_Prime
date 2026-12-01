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

  if (editing) {
    return (
      <form onSubmit={handleSave} className="sp-hud-glass space-y-4 p-5">
        <div className="flex items-center justify-between border-b border-white/10 pb-3">
          <span className="font-numeric text-[10px] font-bold uppercase tracking-[0.2em] text-[#ffb020]">
            EDITING TEAM CARD
          </span>
          <button
            type="button"
            onClick={() => setEditing(false)}
            className="cursor-pointer rounded-full border border-white/15 p-1 text-[var(--sp-muted)] hover:text-white"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="grid gap-3 sm:grid-cols-4">
          <div className="sm:col-span-2">
            <label className="text-[10px] font-bold uppercase text-[#ffb020]">Team Name</label>
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="mt-1 w-full rounded-lg border border-white/15 bg-[#080607]/85 px-3 py-1.5 text-xs text-white"
            />
          </div>
          <div>
            <label className="text-[10px] font-bold uppercase text-[#ffb020]">Tag</label>
            <input
              required
              maxLength={5}
              value={tag}
              onChange={(e) => setTag(e.target.value.toUpperCase())}
              className="mt-1 w-full rounded-lg border border-white/15 bg-[#080607]/85 px-3 py-1.5 font-numeric text-xs uppercase text-white"
            />
          </div>
          <div>
            <label className="text-[10px] font-bold uppercase text-[#ffb020]">Pool #</label>
            <input
              type="number"
              min={1}
              value={groupNo}
              onChange={(e) => setGroupNo(Number(e.target.value) || 1)}
              className="mt-1 w-full rounded-lg border border-white/15 bg-[#080607]/85 px-3 py-1.5 font-numeric text-xs text-white"
            />
          </div>
        </div>

        <div>
          <label className="text-[10px] font-bold uppercase text-[#ffb020]">Team Leader</label>
          <input
            value={leaderName}
            onChange={(e) => setLeaderName(e.target.value)}
            placeholder="Leader Name / IGN"
            className="mt-1 w-full rounded-lg border border-white/15 bg-[#080607]/85 px-3 py-1.5 text-xs text-white"
          />
        </div>

        <div className="space-y-2">
          <p className="text-[10px] font-bold uppercase tracking-wider text-white/80">
            4 Squad Members (Name + UID)
          </p>
          <div className="grid gap-2 sm:grid-cols-2">
            {rosterDraft.map((p, idx) => (
              <div key={idx} className="rounded-lg border border-white/10 bg-[#080607]/80 p-2.5 space-y-1.5">
                <p className="font-numeric text-[10px] font-bold uppercase text-[var(--sp-red)]">
                  Member #{idx + 1}
                </p>
                <input
                  value={p.ign}
                  onChange={(e) =>
                    setRosterDraft((prev) =>
                      prev.map((row, i) => (i === idx ? { ...row, ign: e.target.value } : row))
                    )
                  }
                  placeholder={`Player ${idx + 1} Name`}
                  className="w-full rounded border border-white/10 bg-[#140d0f] px-2.5 py-1 text-xs text-white"
                />
                <input
                  value={p.ffUid}
                  onChange={(e) =>
                    setRosterDraft((prev) =>
                      prev.map((row, i) => (i === idx ? { ...row, ffUid: e.target.value } : row))
                    )
                  }
                  placeholder="Free Fire UID"
                  className="w-full rounded border border-white/10 bg-[#140d0f] px-2.5 py-1 font-numeric text-xs text-white"
                />
              </div>
            ))}
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 pt-1">
          <button
            type="button"
            onClick={() => setEditing(false)}
            className="sp-btn-secondary !rounded-full !px-3.5 !py-1.5 !text-[10px]"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="sp-clay-pill px-4 py-1.5 text-[10px] font-bold uppercase tracking-[0.18em] cursor-pointer disabled:opacity-50"
          >
            <Check className="h-3.5 w-3.5" />
            {saving ? 'Saving...' : 'Save Team Card'}
          </button>
        </div>
      </form>
    );
  }

  return (
    <div className="sp-card sp-bracket-tl flex flex-col justify-between p-5">
      <div>
        {/* Card Header: Tag + Publish Status + Pool */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="inline-flex rounded border border-[var(--sp-red)]/50 bg-[#080607] px-2.5 py-0.5 font-numeric text-[11px] font-bold text-[var(--sp-red)]">
              [{team.tag}]
            </span>
            <span className="rounded-full border border-[#ffb020]/40 bg-[#ffb020]/10 px-2.5 py-0.5 font-numeric text-[10px] font-bold uppercase text-[#ffb020]">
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
            {team.isPublished ? 'Live Public' : 'Admin Draft'}
          </span>
        </div>

        {/* Team Name & Leader */}
        <h3 className="font-heading mt-3 text-xl font-bold uppercase tracking-[0.06em] text-white">
          {team.name}
        </h3>
        <div className="mt-1.5 inline-flex items-center gap-1.5 text-xs text-[#ffb020]">
          <Crown className="h-3.5 w-3.5" />
          <span>Leader:</span>
          <strong className="text-white">{team.leaderName || team.roster?.[0]?.ign || 'TBD'}</strong>
        </div>

        {/* 4 Members Name & UID */}
        <div className="mt-4 grid grid-cols-1 gap-2 border-t border-white/10 pt-3 sm:grid-cols-2">
          {(team.roster || []).slice(0, 4).map((p, idx) => (
            <div
              key={p.id || `${p.ign}-${idx}`}
              className="rounded border border-white/10 bg-[#080607]/85 px-3 py-2 text-xs"
            >
              <div className="flex items-center justify-between gap-1">
                <span className="font-numeric text-[10px] font-bold text-[var(--sp-red)]">
                  P{idx + 1}
                </span>
                {typeof p.totalKills === 'number' && p.totalKills > 0 && (
                  <span className="font-numeric text-[10px] font-bold text-[#ffb020]">
                    {p.totalKills}K
                  </span>
                )}
              </div>
              <p className="mt-0.5 truncate font-semibold text-white">{p.ign}</p>
              <p className="font-numeric truncate text-[10px] text-[var(--sp-muted)]">
                UID: {p.ffUid || '—'}
              </p>
            </div>
          ))}
          {(!team.roster || team.roster.length === 0) && (
            <p className="col-span-2 text-xs text-[var(--sp-muted)]">
              No roster players linked yet.
            </p>
          )}
        </div>
      </div>

      {/* Card Actions */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-3">
        <button
          type="button"
          disabled={saving}
          onClick={togglePublish}
          className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.16em] transition-colors ${
            team.isPublished
              ? 'border border-white/20 bg-white/[0.04] text-white hover:border-[#ffb020] hover:text-[#ffb020]'
              : 'border border-emerald-500/45 bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25'
          }`}
        >
          {team.isPublished ? <EyeOff className="h-3 w-3" /> : <Eye className="h-3 w-3" />}
          {team.isPublished ? 'Hide from Public' : 'Publish to Public'}
        </button>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={startEdit}
            className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-white/15 px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-white/80 hover:border-[var(--sp-red)] hover:text-white"
          >
            <Edit3 className="h-3 w-3" />
            Edit
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={handleDelete}
            className="inline-flex cursor-pointer items-center rounded-full border border-white/10 p-1.5 text-[var(--sp-muted)] hover:border-[var(--sp-red)] hover:text-[var(--sp-red)]"
            title="Remove team"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
