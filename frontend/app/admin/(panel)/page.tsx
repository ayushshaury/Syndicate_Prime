'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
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
    <div>
      <span className="sp-eyebrow">Operations Overview</span>
      <h1 className="font-display mt-2 text-4xl text-white">Dashboard</h1>

      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: 'Active Events', value: kpis.activeEvents },
          { label: 'Pending Reviews', value: kpis.pendingRegistrations },
          { label: 'Total Teams', value: kpis.totalTeams },
          { label: 'Poll Votes', value: kpis.totalVotes },
        ].map((kpi) => (
          <div key={kpi.label} className="sp-card p-5">
            <p className="text-xs font-bold uppercase tracking-wider text-[var(--sp-muted)]">
              {kpi.label}
            </p>
            <p className="font-numeric mt-2 text-3xl font-bold text-white">
              {kpi.value}
            </p>
          </div>
        ))}
      </div>

      <div className="mt-10 grid gap-6 lg:grid-cols-2">
        <div className="sp-card p-6">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-2xl text-white">Pending Queue</h2>
            <Link
              href="/admin/registrations"
              className="text-xs font-bold uppercase tracking-wider text-[var(--sp-red)] hover:underline"
            >
              Review All &rarr;
            </Link>
          </div>
          {data?.pendingQueue?.length ? (
            <ul className="mt-4 divide-y divide-[var(--sp-line)] text-sm">
              {data.pendingQueue.map((item) => (
                <li key={item._id} className="flex items-center justify-between py-3">
                  <div>
                    <p className="font-semibold text-white">
                      {item.teamId?.name} [{item.teamId?.tag}]
                    </p>
                    <p className="text-xs text-[var(--sp-muted)]">
                      {item.eventId?.title}
                    </p>
                  </div>
                  <span className="text-xs uppercase text-[var(--sp-red)]">Pending</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-4 text-sm text-[var(--sp-muted)]">
              No pending registrations in the queue.
            </p>
          )}
        </div>

        <div className="sp-card p-6">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-2xl text-white">Recent Audit Activity</h2>
            <Link
              href="/admin/audit-log"
              className="text-xs font-bold uppercase tracking-wider text-[var(--sp-red)] hover:underline"
            >
              Full Log &rarr;
            </Link>
          </div>
          {data?.recentAudit?.length ? (
            <ul className="mt-4 divide-y divide-[var(--sp-line)] text-sm">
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
