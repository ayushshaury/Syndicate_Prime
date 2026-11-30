'use client';

import React, { useEffect } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  LayoutDashboard,
  Trophy,
  ClipboardCheck,
  FileSpreadsheet,
  Users,
  History,
  LogOut,
  ExternalLink,
} from 'lucide-react';
import { useAuth } from '@/components/AuthProvider';

const ADMIN_NAV = [
  { href: '/admin', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/admin/events', label: 'Events', icon: Trophy },
  { href: '/admin/registrations', label: 'Registrations', icon: ClipboardCheck },
  { href: '/admin/import', label: 'Excel Import', icon: FileSpreadsheet },
  { href: '/admin/teams', label: 'Teams & Pools', icon: Users },
  { href: '/admin/audit-log', label: 'Audit Log', icon: History },
];

export default function AdminPanelLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user, loading, logout } = useAuth();
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    if (!loading && (!user || user.role !== 'admin')) {
      router.replace('/admin/login');
    }
  }, [loading, user, router]);

  if (loading || !user || user.role !== 'admin') {
    return (
      <div className="sp-container py-20 text-center text-sm text-[var(--sp-muted)]">
        Verifying admin session...
      </div>
    );
  }

  return (
    <div className="flex min-h-screen bg-[var(--sp-black)]">
      <aside className="hidden w-64 shrink-0 flex-col border-r border-[var(--sp-line)] bg-[var(--sp-deep-black)] p-5 md:flex">
        <div className="flex items-center gap-2.5 border-b border-[var(--sp-line)] pb-4">
          <span className="inline-flex h-8 w-8 items-center justify-center bg-[var(--sp-red)] font-display text-lg text-white">
            SP
          </span>
          <div>
            <p className="font-display text-lg leading-none text-white">ADMIN PANEL</p>
            <p className="text-[11px] text-[var(--sp-muted)]">{user.displayName}</p>
          </div>
        </div>

        <nav className="mt-6 flex-1 space-y-1.5">
          {ADMIN_NAV.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 px-3.5 py-2.5 text-xs font-bold uppercase tracking-wider transition-colors ${
                  active
                    ? 'bg-[var(--sp-red)] text-white'
                    : 'text-[var(--sp-muted)] hover:bg-[var(--sp-panel)] hover:text-white'
                }`}
              >
                <Icon className="h-4 w-4" />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="space-y-2 border-t border-[var(--sp-line)] pt-4">
          <Link
            href="/"
            className="flex items-center gap-2 px-3 py-2 text-xs text-[var(--sp-muted)] hover:text-white"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            Public Site
          </Link>
          <button
            type="button"
            onClick={() => {
              logout();
              router.push('/admin/login');
            }}
            className="flex w-full items-center gap-2 px-3 py-2 text-xs text-[var(--sp-muted)] hover:text-[var(--sp-red)] cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5" />
            Sign Out
          </button>
        </div>
      </aside>

      <div className="flex-1 p-6 md:p-10">{children}</div>
    </div>
  );
}
