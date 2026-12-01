'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  LayoutDashboard,
  Trophy,
  Flame,
  ClipboardCheck,
  FileSpreadsheet,
  Lock,
  Crosshair,
  History,
  LogOut,
  ExternalLink,
  Menu,
  X,
} from 'lucide-react';
import { useAuth } from '@/components/AuthProvider';

const ADMIN_NAV = [
  { href: '/admin', label: 'Command Deck', icon: LayoutDashboard },
  {
    href: '/admin/domination-series',
    label: 'Domination Series',
    icon: Flame,
    badge: 'LIVE HUB',
  },
  { href: '/admin/events', label: 'All Events', icon: Trophy },
  { href: '/admin/teams', label: 'Teams Vault', icon: Lock },
  { href: '/admin/import', label: 'Excel Extractor', icon: FileSpreadsheet },
  { href: '/admin/matches', label: 'Match OCR', icon: Crosshair },
  { href: '/admin/registrations', label: 'Registrations', icon: ClipboardCheck },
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
          <p className="mt-2 text-xs text-[var(--sp-muted)]">Checking Syndicate Prime admin clearance...</p>
        </div>
      </div>
    );
  }

  const renderSidebarNav = (onNavigate?: () => void) => (
    <nav className="mt-6 flex-1 space-y-1.5">
      {ADMIN_NAV.map((item) => {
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
            className={`flex items-center justify-between rounded-full px-4 py-2.5 text-[11px] font-bold uppercase tracking-[0.18em] transition-all ${
              active
                ? 'sp-clay-pill text-white'
                : 'border border-transparent text-[var(--sp-muted)] hover:border-[var(--sp-red)]/30 hover:bg-white/[0.04] hover:text-white'
            }`}
          >
            <span className="flex items-center gap-3">
              <Icon className={`h-4 w-4 ${active ? 'text-white' : 'text-[var(--sp-red)]'}`} />
              <span>{item.label}</span>
            </span>
            {item.badge && !active && (
              <span className="rounded-full border border-[#ffb020]/45 bg-[#ffb020]/10 px-2 py-0.5 font-numeric text-[9px] font-bold text-[#ffb020]">
                {item.badge}
              </span>
            )}
          </Link>
        );
      })}
    </nav>
  );

  return (
    <div className="sp-circuit-bg relative flex min-h-screen overflow-hidden bg-[var(--sp-black)]">
      <div aria-hidden="true" className="sp-film-grain pointer-events-none fixed inset-0" />
      <div aria-hidden="true" className="sp-vignette pointer-events-none fixed inset-0" />

      {/* Desktop Glassmorphic Sidebar */}
      <aside className="relative z-20 hidden w-72 shrink-0 flex-col border-r border-[var(--sp-red)]/25 bg-[#0b0708]/88 p-5 backdrop-blur-xl md:flex">
        <Link href="/admin" className="group flex items-center gap-3 border-b border-white/10 pb-5">
          <span className="relative flex h-9 w-9 items-center justify-center">
            <span
              aria-hidden="true"
              className="absolute inset-0 rounded-full bg-[var(--sp-red)]/30 blur-md"
            />
            <svg viewBox="0 0 32 32" className="relative h-8 w-8 drop-shadow-[0_0_10px_rgba(255,40,70,0.85)]" fill="none">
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
          <div>
            <p className="font-heading text-sm font-bold tracking-[0.2em] text-white">
              SYNDICATE <span className="text-[var(--sp-red)]">OPS</span>
            </p>
            <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#ffb020]">
              {user.displayName}
            </p>
          </div>
        </Link>

        {renderSidebarNav()}

        <div className="mt-6 space-y-2 border-t border-white/10 pt-4">
          <Link
            href="/"
            className="flex items-center gap-2.5 rounded-full border border-white/10 bg-white/[0.03] px-4 py-2 text-[11px] font-bold uppercase tracking-[0.16em] text-[var(--sp-muted)] transition-colors hover:border-[var(--sp-red)]/50 hover:text-white"
          >
            <ExternalLink className="h-3.5 w-3.5 text-[#ffb020]" />
            Public Site
          </Link>
          <button
            type="button"
            onClick={() => {
              logout();
              router.push('/admin/login');
            }}
            className="flex w-full cursor-pointer items-center gap-2.5 rounded-full border border-transparent px-4 py-2 text-[11px] font-bold uppercase tracking-[0.16em] text-[var(--sp-muted)] transition-colors hover:border-[var(--sp-red)]/40 hover:bg-[var(--sp-red)]/10 hover:text-[var(--sp-red)]"
          >
            <LogOut className="h-3.5 w-3.5" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="relative z-10 flex min-w-0 flex-1 flex-col">
        {/* Top HUD Bar */}
        <header className="sticky top-0 z-30 flex items-center justify-between border-b border-white/10 bg-[#080607]/85 px-5 py-3.5 backdrop-blur-xl md:px-10">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label="Toggle admin menu"
              className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-[var(--sp-red)]/40 bg-white/[0.04] text-white md:hidden"
            >
              {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
            <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.2em] text-[#ffb020]">
              <span className="sp-live-dot" />
              <span>Admin Control Environment</span>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <Link
              href="/events/domination-series-extreme-rules"
              target="_blank"
              className="sp-clay-outline rounded-full px-3.5 py-1.5 text-[10px] font-bold uppercase tracking-[0.18em]"
            >
              View Live Event Hub
              <ExternalLink className="h-3 w-3 text-[#ffb020]" />
            </Link>
          </div>
        </header>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="border-b border-[var(--sp-red)]/30 bg-[#0b0708]/95 p-5 backdrop-blur-xl md:hidden">
            {renderSidebarNav(() => setMobileMenuOpen(false))}
            <div className="mt-4 flex items-center justify-between border-t border-white/10 pt-3">
              <Link
                href="/"
                className="text-xs font-bold uppercase tracking-wider text-[var(--sp-muted)] hover:text-white"
              >
                Public Site
              </Link>
              <button
                type="button"
                onClick={() => {
                  logout();
                  router.push('/admin/login');
                }}
                className="cursor-pointer text-xs font-bold uppercase tracking-wider text-[var(--sp-red)]"
              >
                Sign Out
              </button>
            </div>
          </div>
        )}

        <main className="mx-auto w-full max-w-[1440px] flex-1 p-5 md:p-10">{children}</main>
      </div>
    </div>
  );
}
