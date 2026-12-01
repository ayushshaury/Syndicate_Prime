'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  ChevronRight,
  ClipboardCheck,
  Crosshair,
  ExternalLink,
  FileSpreadsheet,
  Flame,
  History,
  LayoutDashboard,
  Lock,
  LogOut,
  Menu,
  Trophy,
  X,
} from 'lucide-react';
import { useAuth } from '@/components/AuthProvider';

import type { LucideIcon } from 'lucide-react';

interface AdminNavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  badge?: string;
}

interface AdminNavGroup {
  title: string;
  items: AdminNavItem[];
}

const NAV_GROUPS: AdminNavGroup[] = [
  {
    title: 'Overview',
    items: [
      { href: '/admin', label: 'Command Deck', icon: LayoutDashboard },
    ],
  },
  {
    title: 'Flagship Series',
    items: [
      {
        href: '/admin/domination-series',
        label: 'Domination Series',
        icon: Flame,
        badge: 'HUB',
      },
    ],
  },
  {
    title: 'Tournament Tools',
    items: [
      { href: '/admin/events', label: 'Events', icon: Trophy },
      { href: '/admin/teams', label: 'Teams Vault', icon: Lock },
      { href: '/admin/import', label: 'Excel Extractor', icon: FileSpreadsheet },
      { href: '/admin/matches', label: 'Match OCR', icon: Crosshair },
    ],
  },
  {
    title: 'Moderation',
    items: [
      { href: '/admin/registrations', label: 'Registrations', icon: ClipboardCheck },
      { href: '/admin/audit-log', label: 'Audit Log', icon: History },
    ],
  },
];

const ALL_NAV_ITEMS = NAV_GROUPS.flatMap((g) => g.items);

export default function AdminPanelLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user, loading, logout } = useAuth();
  const pathname = usePathname();
  const router = useRouter();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    if (!loading && (!user || user.role !== 'admin')) {
      router.replace('/admin/login');
    }
  }, [loading, user, router]);

  if (loading || !user || user.role !== 'admin') {
    return (
      <div className="sp-circuit-bg flex min-h-screen items-center justify-center px-6">
        <div className="sp-hud-glass px-8 py-6 text-center">
          <div className="sp-eyebrow text-[#ffb020]">
            <span className="sp-live-dot" />
            <span>Verifying Operator Session</span>
          </div>
          <p className="mt-2 text-xs text-[var(--sp-muted)]">
            Checking Syndicate Prime admin clearance...
          </p>
        </div>
      </div>
    );
  }

  const currentSection =
    ALL_NAV_ITEMS.find((item) =>
      item.href === '/admin'
        ? pathname === '/admin'
        : pathname === item.href || pathname?.startsWith(`${item.href}/`)
    ) || ALL_NAV_ITEMS[0];

  const renderSidebarNav = (onNavigate?: () => void) => (
    <nav className="mt-5 flex-1 space-y-5 overflow-y-auto pr-1">
      {NAV_GROUPS.map((group) => (
        <div key={group.title}>
          <p className="px-3 text-[10px] font-bold uppercase tracking-[0.2em] text-[var(--sp-muted)]/80">
            {group.title}
          </p>
          <div className="mt-2 space-y-1">
            {group.items.map((item) => {
              const Icon = item.icon;
              const active =
                item.href === '/admin'
                  ? pathname === '/admin'
                  : pathname === item.href || pathname?.startsWith(`${item.href}/`);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={onNavigate}
                  className={`flex items-center justify-between rounded-lg border-l-2 px-3 py-2 text-xs font-semibold tracking-wide transition-colors ${
                    active
                      ? 'border-[var(--sp-red)] bg-[var(--sp-red)]/12 text-white'
                      : 'border-transparent text-[var(--sp-muted)] hover:bg-white/[0.04] hover:text-white'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <Icon
                      className={`h-4 w-4 shrink-0 ${
                        active ? 'text-[var(--sp-red)]' : 'text-[var(--sp-muted)]'
                      }`}
                    />
                    <span>{item.label}</span>
                  </span>
                  {item.badge && (
                    <span className="rounded border border-[#ffb020]/40 bg-[#ffb020]/10 px-1.5 py-0.5 font-numeric text-[9px] font-bold text-[#ffb020]">
                      {item.badge}
                    </span>
                  )}
                </Link>
              );
            })}
          </div>
        </div>
      ))}
    </nav>
  );

  return (
    <div className="sp-circuit-bg relative flex min-h-screen bg-[var(--sp-black)]">
      <div aria-hidden="true" className="sp-film-grain pointer-events-none fixed inset-0" />
      <div aria-hidden="true" className="sp-vignette pointer-events-none fixed inset-0" />

      {/* Sticky Compact Desktop Sidebar */}
      <aside className="relative z-20 hidden w-64 shrink-0 flex-col border-r border-white/10 bg-[#0b0708]/92 px-4 py-5 backdrop-blur-xl md:sticky md:top-0 md:flex md:h-screen">
        <Link href="/admin" className="flex items-center gap-3 border-b border-white/10 px-2 pb-4">
          <span className="relative flex h-8 w-8 shrink-0 items-center justify-center">
            <svg
              viewBox="0 0 32 32"
              className="h-7 w-7 drop-shadow-[0_0_8px_rgba(255,40,70,0.8)]"
              fill="none"
            >
              <path
                d="M5 5L14 16L5 27M27 5L18 16L27 27"
                stroke="#ff2846"
                strokeWidth="3.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M11 5L16 11L21 5M11 27L16 21L21 27"
                stroke="#ffb020"
                strokeWidth="1.6"
                strokeLinecap="round"
                opacity="0.85"
              />
            </svg>
          </span>
          <div className="min-w-0">
            <p className="font-heading truncate text-sm font-bold tracking-[0.16em] text-white">
              SYNDICATE <span className="text-[var(--sp-red)]">OPS</span>
            </p>
            <p className="truncate text-[10px] font-semibold uppercase tracking-[0.14em] text-[#ffb020]">
              Admin Workspace
            </p>
          </div>
        </Link>

        {renderSidebarNav()}

        {/* Operator Footer */}
        <div className="mt-4 space-y-2 border-t border-white/10 pt-4">
          <div className="rounded-lg border border-white/10 bg-white/[0.02] px-3 py-2">
            <p className="text-[10px] uppercase tracking-wider text-[var(--sp-muted)]">
              Signed in as
            </p>
            <p className="truncate text-xs font-semibold text-white">{user.displayName}</p>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <Link
              href="/"
              className="flex items-center justify-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.03] px-2.5 py-2 text-[10px] font-bold uppercase tracking-wider text-[var(--sp-muted)] transition-colors hover:border-white/25 hover:text-white"
            >
              <ExternalLink className="h-3 w-3 text-[#ffb020]" />
              Public
            </Link>
            <button
              type="button"
              onClick={() => {
                logout();
                router.push('/admin/login');
              }}
              className="flex cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.03] px-2.5 py-2 text-[10px] font-bold uppercase tracking-wider text-[var(--sp-muted)] transition-colors hover:border-[var(--sp-red)]/50 hover:text-[var(--sp-red)]"
            >
              <LogOut className="h-3 w-3" />
              Exit
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="relative z-10 flex min-w-0 flex-1 flex-col">
        {/* Top Breadcrumb Bar */}
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-white/10 bg-[#080607]/90 px-5 backdrop-blur-xl md:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label="Toggle admin menu"
              className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-white/15 bg-white/[0.04] text-white md:hidden"
            >
              {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>

            <div className="flex items-center gap-1.5 text-xs">
              <Link
                href="/admin"
                className="font-semibold uppercase tracking-wider text-[var(--sp-muted)] hover:text-white"
              >
                Admin
              </Link>
              <ChevronRight className="h-3.5 w-3.5 text-[var(--sp-muted)]" />
              <span className="font-bold uppercase tracking-wider text-white">
                {currentSection.label}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Link
              href="/events/domination-series-extreme-rules"
              target="_blank"
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/[0.03] px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-white/90 transition-colors hover:border-[var(--sp-red)]/60 hover:text-white"
            >
              Live Event Page
              <ExternalLink className="h-3 w-3 text-[#ffb020]" />
            </Link>
          </div>
        </header>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="border-b border-white/15 bg-[#0b0708]/95 px-5 py-4 backdrop-blur-xl md:hidden">
            {renderSidebarNav(() => setMobileMenuOpen(false))}
            <div className="mt-4 flex items-center justify-between border-t border-white/10 pt-3">
              <Link
                href="/"
                className="text-xs font-semibold uppercase tracking-wider text-[var(--sp-muted)] hover:text-white"
              >
                Public Site
              </Link>
              <button
                type="button"
                onClick={() => {
                  logout();
                  router.push('/admin/login');
                }}
                className="cursor-pointer text-xs font-semibold uppercase tracking-wider text-[var(--sp-red)]"
              >
                Sign Out
              </button>
            </div>
          </div>
        )}

        <main className="mx-auto w-full max-w-[1400px] flex-1 p-5 md:p-8">{children}</main>
      </div>
    </div>
  );
}
