'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Lock, Plus, Search, Trash2 } from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { Team } from '@/lib/types';
import { AdminTeamCard } from '@/components/admin/AdminTeamCard';

export default function AdminTeamsPage() {
  const [teams, setTeams] = useState<Team[]>([]);
  const [filter, setFilter] = useState<'all' | 'draft' | 'published'>('all');
  const [search, setSearch] = useState('');
  const [showAddForm, setShowAddForm] = useState(false);

  const [teamName, setTeamName] = useState('');
  const [teamTag, setTeamTag] = useState('');
  const [groupNo, setGroupNo] = useState(1);
  const [leaderName, setLeaderName] = useState('');
  const [saving, setSaving] = useState(false);
  const [deletingAll, setDeletingAll] = useState(false);

  const load = () => {
    apiFetch<{ teams: Team[] }>('/admin/teams')
      .then((res) => setTeams(res.teams || []))
      .catch(() => {});
  };

  useEffect(() => {
    load();
  }, []);

  const handleDeleteAllTeams = async () => {
    if (teams.length === 0) return;
    if (
      typeof window !== 'undefined' &&
      !window.confirm(
        `Delete ALL ${teams.length} teams from Teams Vault? This cannot be undone.`
      )
    ) {
      return;
    }
    setDeletingAll(true);
    try {
      await apiFetch('/admin/teams', { method: 'DELETE' });
      load();
    } finally {
      setDeletingAll(false);
    }
  };

  const handleManualCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await apiFetch('/admin/teams', {
        method: 'POST',
        body: JSON.stringify({
          teamName,
          teamTag,
          groupNo: Number(groupNo),
          leaderName,
          isPublished: false,
          players: leaderName ? [{ ign: leaderName, ffUid: '', role: 'IGL' }] : [],
        }),
      });
      setTeamName('');
      setTeamTag('');
      setLeaderName('');
      setShowAddForm(false);
      load();
    } finally {
      setSaving(false);
    }
  };

  const visibleTeams = teams.filter((t) => {
    if (filter === 'draft' && t.isPublished) return false;
    if (filter === 'published' && !t.isPublished) return false;
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      t.name.toLowerCase().includes(q) ||
      t.tag.toLowerCase().includes(q) ||
      (t.leaderName || '').toLowerCase().includes(q) ||
      (t.roster || []).some(
        (p) => p.ign.toLowerCase().includes(q) || p.ffUid.includes(search.trim())
      )
    );
  });

  const draftCount = teams.filter((t) => !t.isPublished).length;
  const publishedCount = teams.filter((t) => t.isPublished).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-white/10 pb-5">
        <div>
          <span className="sp-eyebrow text-[#ffb020]">
            <Lock className="h-3.5 w-3.5" />
            Private Squad Directory
          </span>
          <h1 className="font-heading mt-1.5 text-2xl text-[#f3dcdc] md:text-3xl">
            TEAMS <span className="text-[var(--sp-red)]">VAULT</span>
          </h1>
          <p className="mt-1 text-xs text-[var(--sp-muted)]">
            Live users only see cards marked <strong>Live</strong>. Draft cards stay private until
            published.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {teams.length > 0 && (
            <button
              type="button"
              disabled={deletingAll}
              onClick={handleDeleteAllTeams}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--sp-red)]/50 bg-[var(--sp-red)]/15 px-3.5 py-2 text-[11px] font-bold uppercase tracking-wider text-[#ff6b7f] transition-colors hover:border-[var(--sp-red)] hover:bg-[var(--sp-red)]/25 hover:text-white disabled:opacity-40"
            >
              <Trash2 className="h-3.5 w-3.5" />
              {deletingAll ? 'Deleting...' : `Delete All (${teams.length})`}
            </button>
          )}
          <button
            type="button"
            onClick={() => setShowAddForm((s) => !s)}
            className="sp-btn-secondary !rounded-lg !px-3.5 !py-2 !text-[11px]"
          >
            <Plus className="h-3.5 w-3.5" />
            {showAddForm ? 'Close' : 'Add Draft Squad'}
          </button>
          <Link
            href="/admin/domination-series"
            className="sp-clay-pill px-4 py-2 text-[11px] font-bold uppercase tracking-wider"
          >
            Domination Series Hub
          </Link>
        </div>
      </div>

      {showAddForm && (
        <form onSubmit={handleManualCreate} className="sp-hud-glass grid gap-3 p-5 md:grid-cols-12">
          <div className="md:col-span-4">
            <label className="text-[10px] font-bold uppercase text-[var(--sp-muted)]">
              Team Name *
            </label>
            <input
              required
              value={teamName}
              onChange={(e) => setTeamName(e.target.value)}
              placeholder="Squad Name"
              className="mt-1 h-9 w-full rounded-lg border border-white/15 bg-[#080607] px-3 text-xs text-white"
            />
          </div>
          <div className="md:col-span-2">
            <label className="text-[10px] font-bold uppercase text-[var(--sp-muted)]">Tag *</label>
            <input
              required
              maxLength={5}
              value={teamTag}
              onChange={(e) => setTeamTag(e.target.value.toUpperCase())}
              placeholder="TAG"
              className="mt-1 h-9 w-full rounded-lg border border-white/15 bg-[#080607] px-3 font-numeric text-xs uppercase text-white"
            />
          </div>
          <div className="md:col-span-3">
            <label className="text-[10px] font-bold uppercase text-[var(--sp-muted)]">
              Leader IGN
            </label>
            <input
              value={leaderName}
              onChange={(e) => setLeaderName(e.target.value)}
              placeholder="Leader IGN"
              className="mt-1 h-9 w-full rounded-lg border border-white/15 bg-[#080607] px-3 text-xs text-white"
            />
          </div>
          <div className="md:col-span-1">
            <label className="text-[10px] font-bold uppercase text-[var(--sp-muted)]">Pool</label>
            <input
              type="number"
              min={1}
              value={groupNo}
              onChange={(e) => setGroupNo(Number(e.target.value) || 1)}
              className="mt-1 h-9 w-full rounded-lg border border-white/15 bg-[#080607] px-3 font-numeric text-xs text-white"
            />
          </div>
          <div className="flex items-end md:col-span-2">
            <button
              type="submit"
              disabled={saving}
              className="sp-clay-pill h-9 w-full cursor-pointer text-[11px] font-bold uppercase tracking-wider disabled:opacity-50"
            >
              {saving ? 'Saving...' : 'Create'}
            </button>
          </div>
        </form>
      )}

      {/* Filter & Search Toolbar */}
      <div className="flex flex-col gap-3 rounded-lg border border-white/10 bg-[#0d080a]/90 p-4 md:flex-row md:items-center md:justify-between">
        <div className="inline-flex w-max rounded-lg border border-white/10 bg-[#080607] p-0.5">
          {(
            [
              { id: 'all', label: `All (${teams.length})` },
              { id: 'draft', label: `Drafts (${draftCount})` },
              { id: 'published', label: `Live (${publishedCount})` },
            ] as const
          ).map((chip) => (
            <button
              key={chip.id}
              type="button"
              onClick={() => setFilter(chip.id)}
              className={`cursor-pointer rounded-md px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-wider transition-colors ${
                filter === chip.id
                  ? 'bg-[var(--sp-red)] text-white'
                  : 'text-[var(--sp-muted)] hover:text-white'
              }`}
            >
              {chip.label}
            </button>
          ))}
        </div>

        <div className="relative w-full md:w-72">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--sp-muted)]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search team, leader, IGN or UID..."
            className="h-9 w-full rounded-lg border border-white/15 bg-[#080607] pl-9 pr-3 text-xs text-white placeholder:text-[var(--sp-muted)]"
          />
        </div>
      </div>

      {visibleTeams.length === 0 ? (
        <div className="sp-card !transform-none p-10 text-center text-sm text-[var(--sp-muted)]">
          No team cards match your filter.
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {visibleTeams.map((team) => (
            <AdminTeamCard key={team.id} team={team} onUpdated={load} />
          ))}
        </div>
      )}
    </div>
  );
}
