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
    <div className="space-y-6">
      <div className="border-b border-white/10 pb-5">
        <span className="sp-eyebrow text-[#ffb020]">05 // Security Ledger</span>
        <h1 className="font-heading mt-1.5 text-2xl text-[#f3dcdc] md:text-3xl">
          AUDIT <span className="text-[var(--sp-red)]">LOG</span>
        </h1>
      </div>

      <div className="sp-card !transform-none overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-white/10 bg-[#080607]/85 text-[10px] font-bold uppercase tracking-wider text-[#ffb020]">
              <th className="px-5 py-3.5">Action</th>
              <th className="px-5 py-3.5">Entity</th>
              <th className="px-5 py-3.5">Operator</th>
              <th className="px-5 py-3.5 text-right">Timestamp</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/[0.06]">
            {logs.map((log) => (
              <tr key={log._id} className="hover:bg-white/[0.02]">
                <td className="px-5 py-3.5 font-semibold text-white">{log.action}</td>
                <td className="px-5 py-3.5 text-[var(--sp-muted)]">{log.entity}</td>
                <td className="px-5 py-3.5 text-[var(--sp-muted)]">
                  {log.actorId?.displayName || log.actorId?.email || 'System'}
                </td>
                <td className="px-5 py-3.5 text-right font-numeric text-[11px] text-[var(--sp-muted)]">
                  {new Date(log.createdAt).toLocaleString()}
                </td>
              </tr>
            ))}
            {logs.length === 0 && (
              <tr>
                <td colSpan={4} className="px-5 py-8 text-center text-[var(--sp-muted)]">
                  No audit activity recorded yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
