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
    <div>
      <span className="sp-eyebrow">Security</span>
      <h1 className="font-display mt-2 text-4xl text-white">Audit Log</h1>

      <div className="mt-8 overflow-x-auto border border-[var(--sp-line)] bg-[var(--sp-panel)]">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-[var(--sp-line)] bg-[var(--sp-deep-black)] text-xs uppercase tracking-wider text-[var(--sp-muted)]">
              <th className="px-4 py-3">Action</th>
              <th className="px-4 py-3">Entity</th>
              <th className="px-4 py-3">Actor</th>
              <th className="px-4 py-3">Timestamp</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--sp-line)]">
            {logs.map((log) => (
              <tr key={log._id}>
                <td className="px-4 py-3 font-semibold text-white">{log.action}</td>
                <td className="px-4 py-3 text-[var(--sp-muted)]">{log.entity}</td>
                <td className="px-4 py-3 text-[var(--sp-muted)]">
                  {log.actorId?.displayName || log.actorId?.email || 'System'}
                </td>
                <td className="font-numeric px-4 py-3 text-xs text-[var(--sp-muted)]">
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
