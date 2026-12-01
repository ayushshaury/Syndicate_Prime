'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Flame } from 'lucide-react';
import { apiFetch } from '@/lib/api';

interface DashboardData {
  kpis: {
    totalEvents: number;
    activeEvents: number;
    totalTeams: number;
    pendingRegistrations: number;
    totalVotes: number;
  };
  pendingQueue: Array<{
    _id: string;
    submittedAt: string;
    eventId?: { title: string };
    teamId?: { name: string; tag: string; region: string };
  }>;
  recentAudit: Array<{
    _id: string;
    action: string;
    entity: string;
    createdAt: string;
    actorId?: { displayName: string };
  }>;
}

export default function AdminDashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);

  useEffect(() => {
    apiFetch<DashboardData>('/admin/dashboard')
      .then(setData)
      .catch(() => {});
  }, []);

  const kpis = data?.kpis || {
    totalEvents: 0,
    activeEvents: 0,
    totalTeams: 0,
    pendingRegistrations: 0,
    totalVotes: 0,
  };

  return (
    <div className="space-y-8">
      <div>
        <div className="sp-eyebrow text-[#ffb020]">
          <span className="sp-live-dot" />
          <span>00 // Operations Overview</span>
        </div>
        <h1 className="font-heading mt-2 text-3xl text-[#f3dcdc] md:text-5xl">
          COMMAND <span className="text-[var(--sp-red)]">DECK</span>
        </h1>
      </div>

      {/* Flagship Event Quick Launch HUD */}
      <div className="sp-hud-glass flex flex-col justify-between gap-6 p-6 md:flex-row md:items-center md:p-8">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#ffb020]/50 bg-[#ffb020]/10 px-3 py-0.5 text-[10px] font-bold uppercase tracking-[0.2em] text-[#ffb020]">
            <Flame className="h-3 w-3" />
            FLAGSHIP SERIES CONTROL CENTER
          </span>
          <h2 className="font-heading mt-3 text-2xl text-white md:text-3xl">
            DOMINATION SERIES: <span className="text-[var(--sp-red)]">EXTREME RULES EDITION</span>
          </h2>
          <p className="mt-2 max-w-2xl text-xs leading-relaxed text-[var(--sp-muted)] md:text-sm">
            Extract registered squad cards from Excel into your private admin vault, randomize or
            manually organize pools, publish to the public site, and scan match screenshots to update leaderboard &amp; player stats.
          </p>
        </div>

        <Link
          href="/admin/domination-series"
          className="sp-clay-pill shrink-0 px-6 py-3 text-xs font-bold uppercase tracking-[0.2em]"
        >
          Open Event Controls
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: 'Active Events', value: kpis.activeEvents },
          { label: 'Pending Reviews', value: kpis.pendingRegistrations },
          { label: 'Total Squads', value: kpis.totalTeams },
          { label: 'Poll Votes', value: kpis.totalVotes },
        ].map((kpi) => (
          <div key={kpi.label} className="sp-card sp-bracket-tl p-5">
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#ffb020]">
              {kpi.label}
            </p>
            <p className="font-numeric mt-2 text-3xl font-bold text-white">{kpi.value}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="sp-card sp-bracket-tl p-6">
          <div className="flex items-center justify-between border-b border-white/10 pb-3">
            <h2 className="font-heading text-lg text-white">PENDING QUEUE</h2>
            <Link
              href="/admin/registrations"
              className="text-[11px] font-bold uppercase tracking-wider text-[#ffb020] hover:text-white"
            >
              Review All &rarr;
            </Link>
          </div>
          {data?.pendingQueue?.length ? (
            <ul className="mt-3 divide-y divide-white/10 text-sm">
              {data.pendingQueue.map((item) => (
                <li key={item._id} className="flex items-center justify-between py-3">
                  <div>
                    <p className="font-semibold text-white">
                      {item.teamId?.name} [{item.teamId?.tag}]
                    </p>
                    <p className="text-xs text-[var(--sp-muted)]">{item.eventId?.title}</p>
                  </div>
                  <span className="rounded-full border border-[#ffb020]/40 bg-[#ffb020]/10 px-2.5 py-0.5 text-[10px] font-bold uppercase text-[#ffb020]">
                    Pending
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-4 text-sm text-[var(--sp-muted)]">
              No pending registrations in the queue.
            </p>
          )}
        </div>

        <div className="sp-card sp-bracket-tl p-6">
          <div className="flex items-center justify-between border-b border-white/10 pb-3">
            <h2 className="font-heading text-lg text-white">RECENT AUDIT ACTIVITY</h2>
            <Link
              href="/admin/audit-log"
              className="text-[11px] font-bold uppercase tracking-wider text-[#ffb020] hover:text-white"
            >
              Full Log &rarr;
            </Link>
          </div>
          {data?.recentAudit?.length ? (
            <ul className="mt-3 divide-y divide-white/10 text-sm">
              {data.recentAudit.map((log) => (
                <li key={log._id} className="flex items-center justify-between py-3">
                  <div>
                    <p className="font-semibold text-white">{log.action}</p>
                    <p className="text-xs text-[var(--sp-muted)]">
                      {log.actorId?.displayName || 'Admin'} · {log.entity}
                    </p>
                  </div>
                  <span className="font-numeric text-xs text-[var(--sp-muted)]">
                    {new Date(log.createdAt).toLocaleTimeString()}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-4 text-sm text-[var(--sp-muted)]">
              No audit entries recorded yet.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
