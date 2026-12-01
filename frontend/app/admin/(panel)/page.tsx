'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  ClipboardCheck,
  Crosshair,
  FileSpreadsheet,
  Flame,
  Trophy,
  Users,
  Vote,
} from 'lucide-react';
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
    <div className="space-y-6">
      {/* Page Title Bar */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-white/10 pb-5">
        <div>
          <span className="sp-eyebrow text-[#ffb020]">00 // Operations Overview</span>
          <h1 className="font-heading mt-1.5 text-2xl text-[#f3dcdc] md:text-3xl">
            COMMAND <span className="text-[var(--sp-red)]">DECK</span>
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            href="/admin/import"
            className="sp-btn-secondary !rounded-lg !px-4 !py-2 !text-[11px]"
          >
            <FileSpreadsheet className="h-3.5 w-3.5" />
            Import Excel
          </Link>
          <Link
            href="/admin/matches"
            className="sp-btn-secondary !rounded-lg !px-4 !py-2 !text-[11px]"
          >
            <Crosshair className="h-3.5 w-3.5" />
            Match OCR
          </Link>
          <Link
            href="/admin/domination-series"
            className="sp-clay-pill px-4 py-2 text-[11px] font-bold uppercase tracking-[0.16em]"
          >
            Domination Series
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>

      {/* 4 Uniform KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: 'Active Events', value: kpis.activeEvents, icon: Trophy, sub: `${kpis.totalEvents} total` },
          { label: 'Pending Reviews', value: kpis.pendingRegistrations, icon: ClipboardCheck, sub: 'Awaiting decision' },
          { label: 'Registered Squads', value: kpis.totalTeams, icon: Users, sub: 'In team vault' },
          { label: 'Community Votes', value: kpis.totalVotes, icon: Vote, sub: 'Across all polls' },
        ].map((kpi) => {
          const Icon = kpi.icon;
          return (
            <div key={kpi.label} className="sp-card sp-bracket-tl !transform-none p-5">
              <div className="flex items-center justify-between">
                <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#ffb020]">
                  {kpi.label}
                </p>
                <Icon className="h-4 w-4 text-[var(--sp-red)]" />
              </div>
              <p className="font-numeric mt-2 text-3xl font-bold text-white">{kpi.value}</p>
              <p className="mt-1 text-xs text-[var(--sp-muted)]">{kpi.sub}</p>
            </div>
          );
        })}
      </div>

      {/* Flagship Event Banner */}
      <div className="sp-hud-glass flex flex-col justify-between gap-5 p-6 md:flex-row md:items-center">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#ffb020]/45 bg-[#ffb020]/10 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.18em] text-[#ffb020]">
            <Flame className="h-3 w-3" />
            ACTIVE FLAGSHIP TOURNAMENT
          </span>
          <h2 className="font-heading mt-2.5 text-xl text-white md:text-2xl">
            DOMINATION SERIES: <span className="text-[var(--sp-red)]">EXTREME RULES EDITION</span>
          </h2>
          <p className="mt-1 max-w-2xl text-xs leading-relaxed text-[var(--sp-muted)] md:text-sm">
            Manage private draft rosters from Google Form Excel sheets, randomize or fine-tune
            qualifier pools, scan post-match screenshots with PaddleOCR, and publish live updates.
          </p>
        </div>

        <Link
          href="/admin/domination-series"
          className="sp-clay-pill shrink-0 px-5 py-2.5 text-xs font-bold uppercase tracking-[0.18em]"
        >
          Manage Series
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>

      {/* 2-Column Structured Activity Tables */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="sp-card !transform-none overflow-hidden">
          <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
            <h2 className="font-heading text-sm tracking-wider text-white">
              PENDING REGISTRATIONS
            </h2>
            <Link
              href="/admin/registrations"
              className="text-[11px] font-bold uppercase tracking-wider text-[#ffb020] hover:text-white"
            >
              View All &rarr;
            </Link>
          </div>
          {data?.pendingQueue?.length ? (
            <div className="divide-y divide-white/[0.06]">
              {data.pendingQueue.map((item) => (
                <div
                  key={item._id}
                  className="flex items-center justify-between px-5 py-3 text-sm"
                >
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-white">
                      {item.teamId?.name}{' '}
                      <span className="font-numeric text-xs text-[var(--sp-red)]">
                        [{item.teamId?.tag}]
                      </span>
                    </p>
                    <p className="truncate text-xs text-[var(--sp-muted)]">
                      {item.eventId?.title}
                    </p>
                  </div>
                  <span className="ml-3 shrink-0 rounded-full border border-[#ffb020]/40 bg-[#ffb020]/10 px-2.5 py-0.5 text-[10px] font-bold uppercase text-[#ffb020]">
                    Pending
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p className="px-5 py-8 text-center text-xs text-[var(--sp-muted)]">
              No pending registrations in the queue.
            </p>
          )}
        </div>

        <div className="sp-card !transform-none overflow-hidden">
          <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
            <h2 className="font-heading text-sm tracking-wider text-white">RECENT AUDIT LOG</h2>
            <Link
              href="/admin/audit-log"
              className="text-[11px] font-bold uppercase tracking-wider text-[#ffb020] hover:text-white"
            >
              Full Ledger &rarr;
            </Link>
          </div>
          {data?.recentAudit?.length ? (
            <div className="divide-y divide-white/[0.06]">
              {data.recentAudit.map((log) => (
                <div
                  key={log._id}
                  className="flex items-center justify-between px-5 py-3 text-sm"
                >
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-white">{log.action}</p>
                    <p className="truncate text-xs text-[var(--sp-muted)]">
                      {log.actorId?.displayName || 'Admin'} · {log.entity}
                    </p>
                  </div>
                  <span className="font-numeric ml-3 shrink-0 text-xs text-[var(--sp-muted)]">
                    {new Date(log.createdAt).toLocaleTimeString()}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p className="px-5 py-8 text-center text-xs text-[var(--sp-muted)]">
              No audit entries recorded yet.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
