import React from 'react';
import { EventStatus } from '@/lib/types';

const STATUS_MAP: Record<EventStatus, { label: string; className: string; live?: boolean }> = {
  live: {
    label: 'Live Now',
    className: 'bg-[var(--sp-red)] text-white border-[var(--sp-red)]',
    live: true,
  },
  registration_open: {
    label: 'Registration Open',
    className: 'bg-[#181818] text-white border-[var(--sp-red)]',
  },
  registration_closed: {
    label: 'Reg Closed',
    className: 'bg-[#242424] text-[var(--sp-muted)] border-[var(--sp-line)]',
  },
  completed: {
    label: 'Completed',
    className: 'bg-[#181818] text-[var(--sp-muted)] border-[var(--sp-line)]',
  },
  draft: {
    label: 'Draft',
    className: 'bg-[#181818] text-[var(--sp-muted)] border-[var(--sp-line)]',
  },
  archived: {
    label: 'Archived',
    className: 'bg-[#181818] text-[var(--sp-muted)] border-[var(--sp-line)]',
  },
};

export function StatusBadge({ status }: { status: EventStatus }) {
  const cfg = STATUS_MAP[status] || STATUS_MAP.draft;
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider ${cfg.className}`}
    >
      {cfg.live && (
        <span className="h-1.5 w-1.5 rounded-full bg-white animate-pulse" />
      )}
      {cfg.label}
    </span>
  );
}
