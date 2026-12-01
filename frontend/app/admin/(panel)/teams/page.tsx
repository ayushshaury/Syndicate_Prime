'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Lock, Plus, Search } from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { Team } from '@/lib/types';
import { AdminTeamCard } from '@/components/admin/AdminTeamCard';

export default function AdminTeamsPage() {
  const [teams, setTeams] = useState<Team[]>([]);
  const [filter, setFilter] = useState<'all' | 'draft' | 'published'>('all');
  const [search, setSearch] = useState('');

  const [teamName, setTeamName] = useState('');
  const [teamTag, setTeamTag] = useState('');
  const [groupNo, setGroupNo] = useState(1);
  const [leaderName, setLeaderName] = useState('');
  const [saving, setSaving] = useState(false);

  const load = () => {
    apiFetch<{ teams: Team[] }>('/admin/teams')
      .then((res) => setTeams(res.teams || []))
      .catch(() => {});
  };

  useEffect(() => {
    load();
  }, []);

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
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="sp-eyebrow text-[#ffb020]">
            <Lock className="h-3.5 w-3.5" />
            Admin-Only Private Vault
          </span>
          <h1 className="font-heading mt-2 text-3xl text-[#f3dcdc] md:text-5xl">
            TEAMS <span className="text-[var(--sp-red)]">VAULT</span>
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-[var(--sp-muted)]">
            Live users only see cards marked <strong className="text-emerald-300">Live Public</strong>.
            Admin draft cards remain hidden until you publish them.
          </p>
        </div>

        <Link
          href="/admin/domination-series"
          className="sp-clay-pill px-5 py-2.5 text-[11px] font-bold uppercase tracking-[0.18em]"
        >
          Manage Domination Series Teams &amp; Pools
        </Link>
      </div>

      {/* Add Draft Team Card */}
      <form onSubmit={handleManualCreate} className="sp-hud-glass grid gap-3 p-6 md:grid-cols-12">
        <input
          required
          value={teamName}
          onChange={(e) => setTeamName(e.target.value)}
          placeholder="Team Name *"
          className="rounded-lg border border-white/15 bg-[#080607]/85 px-3.5 py-2.5 text-sm text-white md:col-span-4"
        />
        <input
          required
          maxLength={5}
          value={teamTag}
          onChange={(e) => setTeamTag(e.target.value.toUpperCase())}
          placeholder="Tag *"
          className="rounded-lg border border-white/15 bg-[#080607]/85 px-3.5 py-2.5 font-numeric text-sm uppercase text-white md:col-span-2"
        />
        <input
          value={leaderName}
          onChange={(e) => setLeaderName(e.target.value)}
          placeholder="Team Leader IGN"
          className="rounded-lg border border-white/15 bg-[#080607]/85 px-3.5 py-2.5 text-sm text-white md:col-span-3"
        />
        <input
          type="number"
          min={1}
          value={groupNo}
          onChange={(e) => setGroupNo(Number(e.target.value) || 1)}
          placeholder="Pool #"
          className="rounded-lg border border-white/15 bg-[#080607]/85 px-3.5 py-2.5 font-numeric text-sm text-white md:col-span-1"
        />
        <button
          type="submit"
          disabled={saving}
          className="sp-clay-pill px-4 py-2.5 text-[11px] font-bold uppercase tracking-[0.16em] cursor-pointer md:col-span-2 disabled:opacity-50"
        >
          <Plus className="h-4 w-4" />
          {saving ? 'Adding...' : 'Add Draft'}
        </button>
      </form>

      {/* Filter & Search Bar */}
      <div className="flex flex-col gap-4 border-b border-white/10 pb-5 md:flex-row md:items-center md:justify-between">
        <div className="flex flex-wrap gap-2">
          {(
            [
              { id: 'all', label: `All Teams (${teams.length})` },
              { id: 'draft', label: `Private Drafts (${draftCount})` },
              { id: 'published', label: `Live Public (${publishedCount})` },
            ] as const
          ).map((chip) => (
            <button
              key={chip.id}
              type="button"
              onClick={() => setFilter(chip.id)}
              className={`cursor-pointer rounded-full px-4 py-1.5 text-xs font-bold uppercase tracking-[0.16em] transition-all ${
                filter === chip.id
                  ? 'sp-clay-pill text-white'
                  : 'border border-white/15 bg-white/[0.03] text-[var(--sp-muted)] hover:border-[var(--sp-red)] hover:text-white'
              }`}
            >
              {chip.label}
            </button>
          ))}
        </div>

        <div className="relative w-full md:w-72">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--sp-muted)]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search team, leader, IGN or UID..."
            className="w-full rounded-full border border-[var(--sp-red)]/30 bg-[#080607]/85 py-2 pl-10 pr-4 text-xs text-white placeholder:text-[var(--sp-muted)]"
          />
        </div>
      </div>

      {visibleTeams.length === 0 ? (
        <div className="sp-card p-10 text-center text-sm text-[var(--sp-muted)]">
          No team cards match your filter.
        </div>
      ) : (
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {visibleTeams.map((team) => (
            <AdminTeamCard key={team.id} team={team} onUpdated={load} />
          ))}
        </div>
      )}
    </div>
  );
}
