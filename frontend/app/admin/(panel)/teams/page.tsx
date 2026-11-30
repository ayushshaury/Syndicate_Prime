'use client';

import React, { useEffect, useState } from 'react';
import { Plus } from 'lucide-react';
import { apiFetch } from '@/lib/api';

interface AdminTeamItem {
  id: string;
  name: string;
  tag: string;
  region: string;
  groupNo?: number | null;
  seed?: number | null;
  roster: Array<{ ign: string; ffUid: string; role: string; isSub?: boolean }>;
}

export default function AdminTeamsPage() {
  const [teams, setTeams] = useState<AdminTeamItem[]>([]);
  const [teamName, setTeamName] = useState('');
  const [teamTag, setTeamTag] = useState('');
  const [groupNo, setGroupNo] = useState(1);
  const [leaderIgn, setLeaderIgn] = useState('');
  const [leaderUid, setLeaderUid] = useState('');
  const [saving, setSaving] = useState(false);

  const load = () => {
    apiFetch<{ teams: AdminTeamItem[] }>('/admin/teams')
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
          leaderName: leaderIgn,
          players: leaderIgn
            ? [{ ign: leaderIgn, ffUid: leaderUid, role: 'IGL' }]
            : [],
        }),
      });
      setTeamName('');
      setTeamTag('');
      setLeaderIgn('');
      setLeaderUid('');
      load();
    } finally {
      setSaving(false);
    }
  };

  // Group teams by Pool
  const pools = teams.reduce<Record<string, AdminTeamItem[]>>((acc, t) => {
    const g = t.groupNo || 1;
    const label = `Pool ${String.fromCharCode(64 + ((g - 1) % 26) + 1)}`;
    if (!acc[label]) acc[label] = [];
    acc[label].push(t);
    return acc;
  }, {});

  return (
    <div>
      <span className="sp-eyebrow">Manual Override &amp; Pools</span>
      <h1 className="font-display mt-2 text-4xl text-white">
        Teams &amp; Pools
      </h1>

      <form
        onSubmit={handleManualCreate}
        className="sp-card mt-8 grid gap-4 p-6 md:grid-cols-6"
      >
        <input
          required
          value={teamName}
          onChange={(e) => setTeamName(e.target.value)}
          placeholder="Team Name *"
          className="border border-[var(--sp-line)] bg-[var(--sp-black)] px-3 py-2 text-sm text-white md:col-span-2"
        />
        <input
          required
          maxLength={5}
          value={teamTag}
          onChange={(e) => setTeamTag(e.target.value.toUpperCase())}
          placeholder="Tag *"
          className="border border-[var(--sp-line)] bg-[var(--sp-black)] px-3 py-2 font-numeric text-sm uppercase text-white"
        />
        <input
          type="number"
          min={1}
          value={groupNo}
          onChange={(e) => setGroupNo(Number(e.target.value) || 1)}
          placeholder="Pool #"
          className="border border-[var(--sp-line)] bg-[var(--sp-black)] px-3 py-2 font-numeric text-sm text-white"
        />
        <input
          value={leaderIgn}
          onChange={(e) => setLeaderIgn(e.target.value)}
          placeholder="Leader IGN"
          className="border border-[var(--sp-line)] bg-[var(--sp-black)] px-3 py-2 text-sm text-white"
        />
        <input
          value={leaderUid}
          onChange={(e) => setLeaderUid(e.target.value)}
          placeholder="Leader UID"
          className="border border-[var(--sp-line)] bg-[var(--sp-black)] px-3 py-2 font-numeric text-sm text-white"
        />
        <button
          type="submit"
          disabled={saving}
          className="sp-btn-primary !py-2 md:col-span-6 sm:w-max"
        >
          <Plus className="h-4 w-4" />
          {saving ? 'Adding...' : 'Manually Add Team to Pool'}
        </button>
      </form>

      <div className="mt-10 space-y-8">
        {Object.entries(pools).map(([poolName, list]) => (
          <div key={poolName}>
            <div className="flex items-center justify-between border-b border-[var(--sp-line)] pb-2">
              <h2 className="font-heading text-2xl text-white">{poolName}</h2>
              <span className="font-numeric text-xs text-[var(--sp-red)]">
                {list.length} Teams
              </span>
            </div>

            <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {list.map((t) => (
                <div key={t.id} className="sp-card p-4">
                  <div className="flex items-center justify-between">
                    <span className="font-numeric text-xs font-bold text-[var(--sp-red)]">
                      [{t.tag}]
                    </span>
                    <span className="text-[11px] text-[var(--sp-muted)]">
                      {t.region}
                    </span>
                  </div>
                  <h3 className="font-heading mt-1 text-xl text-white">
                    {t.name}
                  </h3>
                  {t.roster?.length > 0 && (
                    <ul className="mt-3 space-y-1 border-t border-[var(--sp-line)] pt-2 text-xs text-[var(--sp-muted)]">
                      {t.roster.map((p, idx) => (
                        <li key={idx} className="flex justify-between">
                          <span className="text-white">{p.ign}</span>
                          <span className="font-numeric">{p.role} · {p.ffUid}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
