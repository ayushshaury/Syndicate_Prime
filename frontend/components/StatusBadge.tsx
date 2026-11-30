import React from 'react';
import { EventStatus } from '@/lib/types';

const STATUS_MAP: Record<EventStatus, { label: string; className: string; live?: boolean }> = {
  live: {
    label: 'Live Now',
    className: 'bg-[var(--sp-red)] text-white border-[var(--sp-red)] shadow-[0_0_14px_rgba(255,40,70,0.65)]',
    live: true,
  },
  registration_open: {
    label: 'Registration Open',
    className: 'bg-[#080607]/85 text-[#ffb020] border-[#ffb020]/60 backdrop-blur-md',
  },
  registration_closed: {
    label: 'Reg Closed',
    className: 'bg-[#080607]/85 text-[var(--sp-muted)] border-[var(--sp-line)] backdrop-blur-md',
  },
  completed: {
    label: 'Completed',
    className: 'bg-[#080607]/85 text-[var(--sp-muted)] border-[var(--sp-line)] backdrop-blur-md',
  },
  draft: {
    label: 'Draft',
    className: 'bg-[#080607]/85 text-[var(--sp-muted)] border-[var(--sp-line)]',
  },
  archived: {
    label: 'Archived',
    className: 'bg-[#080607]/85 text-[var(--sp-muted)] border-[var(--sp-line)]',
  },
};

export function StatusBadge({ status }: { status: EventStatus }) {
  const cfg = STATUS_MAP[status] || STATUS_MAP.draft;
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.18em] ${cfg.className}`}
    >
      {cfg.live && (
        <span className="h-1.5 w-1.5 rounded-full bg-white animate-pulse" />
      )}
      {cfg.label}
    </span>
  );
}
