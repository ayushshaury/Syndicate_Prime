'use client';

import React, { useEffect, useState } from 'react';
import { apiFetch } from '@/lib/api';

interface AuditItem {
  _id: string;
  action: string;
  entity: string;
  entityId: string;
  createdAt: string;
  actorId?: { displayName: string; email: string };
}

export default function AdminAuditLogPage() {
  const [logs, setLogs] = useState<AuditItem[]>([]);

  useEffect(() => {
    apiFetch<{ logs: AuditItem[] }>('/admin/audit-log')
      .then((res) => setLogs(res.logs || []))
      .catch(() => {});
  }, []);

  return (
    <div className="space-y-8">
      <div>
        <span className="sp-eyebrow text-[#ffb020]">05 // Security Ledger</span>
        <h1 className="font-heading mt-2 text-3xl text-[#f3dcdc] md:text-5xl">
          AUDIT <span className="text-[var(--sp-red)]">LOG</span>
        </h1>
      </div>

      <div className="sp-hud-glass overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-white/10 bg-[#080607]/90 text-[11px] font-bold uppercase tracking-[0.18em] text-[#ffb020]">
              <th className="px-5 py-3.5">Action</th>
              <th className="px-5 py-3.5">Entity</th>
              <th className="px-5 py-3.5">Operator</th>
              <th className="px-5 py-3.5">Timestamp</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/10">
            {logs.map((log) => (
              <tr key={log._id} className="hover:bg-white/[0.03]">
                <td className="px-5 py-3.5 font-semibold text-white">{log.action}</td>
                <td className="px-5 py-3.5 text-[var(--sp-muted)]">{log.entity}</td>
                <td className="px-5 py-3.5 text-[var(--sp-muted)]">
                  {log.actorId?.displayName || log.actorId?.email || 'System'}
                </td>
                <td className="font-numeric px-5 py-3.5 text-xs text-[var(--sp-muted)]">
                  {new Date(log.createdAt).toLocaleString()}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
