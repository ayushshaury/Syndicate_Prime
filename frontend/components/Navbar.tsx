'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  ArrowRight,
  LogOut,
  Menu,
  Search,
  Shield,
  User as UserIcon,
  X,
} from 'lucide-react';
import { HERO_CONFIG } from '@/lib/heroConfig';
import { useAuth } from './AuthProvider';

export function Navbar() {
  const pathname = usePathname();
  const { user, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);

  if (pathname === '/' || (pathname?.startsWith('/admin') && pathname !== '/admin/login')) {
    return null;
  }

  return (
    <header className="sticky top-0 z-50 border-b border-white/[0.06] bg-[#080607]/80 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-[1680px] items-center justify-between gap-4 px-5 md:px-10">
        {/* Left: Glowing Red X-style Logo + Wordmark */}
        <Link href="/" className="group flex items-center gap-3">
          <span className="relative flex h-8 w-8 items-center justify-center">
            <span
              aria-hidden="true"
              className="absolute inset-0 rounded-full bg-[var(--sp-red)]/25 blur-md transition-opacity group-hover:bg-[var(--sp-red)]/45"
            />
            <svg
              viewBox="0 0 32 32"
              className="relative h-7 w-7 drop-shadow-[0_0_10px_rgba(255,40,70,0.85)]"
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
          <span
            className="text-sm font-bold uppercase tracking-[0.22em] text-white md:text-base"
            style={{ fontFamily: 'var(--font-heading)' }}
          >
            {HERO_CONFIG.brand.name}
          </span>
        </Link>

        {/* Center Links with Dot Separators */}
        <nav
          aria-label="Main navigation"
          className="hidden items-center gap-3 lg:flex"
          style={{ fontFamily: 'var(--font-body)' }}
        >
          {HERO_CONFIG.nav.map((item, idx) => {
            const active =
              item.href === '/'
                ? pathname === '/'
                : pathname === item.href || pathname?.startsWith(`${item.href}/`);
            return (
              <React.Fragment key={item.label}>
                {idx > 0 && (
                  <span
                    aria-hidden="true"
                    className="h-1 w-1 rounded-full bg-[var(--sp-red)]/65"
                  />
                )}
                {item.href.startsWith('http') ? (
                  <a
                    href={item.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="relative px-1.5 py-1 text-[11px] font-semibold uppercase tracking-[0.26em] text-[var(--sp-muted)] transition-colors hover:text-white"
                  >
                    {item.label}
                  </a>
                ) : (
                  <Link
                    href={item.href}
                    className={`relative px-1.5 py-1 text-[11px] font-semibold uppercase tracking-[0.26em] transition-colors ${
                      active ? 'text-white' : 'text-[var(--sp-muted)] hover:text-white'
                    }`}
                  >
                    {item.label}
                    {active && (
                      <span className="absolute -bottom-1 left-0 right-0 h-[2px] bg-[var(--sp-red)] shadow-[0_0_10px_rgba(255,40,70,0.95)]" />
                    )}
                  </Link>
                )}
              </React.Fragment>
            );
          })}
        </nav>

        {/* Right: Auth / Search / Register Pill */}
        <div className="hidden items-center gap-3 md:flex">
          {user ? (
            <>
              {user.role === 'admin' && (
                <Link
                  href="/admin"
                  className="inline-flex items-center gap-1.5 rounded-full border border-[var(--sp-red)]/40 bg-white/[0.03] px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.18em] text-white hover:border-[var(--sp-red)]"
                >
                  <Shield className="h-3.5 w-3.5 text-[var(--sp-red)]" />
                  Admin
                </Link>
              )}
              <Link
                href="/account"
                className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.18em] text-[var(--sp-muted)] hover:text-white"
              >
                <UserIcon className="h-3.5 w-3.5 text-[var(--sp-amber)]" />
                {user.displayName}
              </Link>
              <button
                type="button"
                onClick={logout}
                aria-label="Sign out"
                className="cursor-pointer p-2 text-[var(--sp-muted)] hover:text-[var(--sp-red)]"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </>
          ) : (
            <Link
              href="/login"
              className="px-2 py-1 text-[11px] font-semibold uppercase tracking-[0.22em] text-[var(--sp-muted)] transition-colors hover:text-white"
            >
              SIGN IN
            </Link>
          )}

          <Link
            href="/events"
            aria-label="Search tournaments"
            className="flex h-9 w-9 items-center justify-center rounded-full border border-white/10 bg-white/[0.03] text-[var(--sp-muted)] transition-colors hover:border-[var(--sp-red)]/60 hover:text-white"
          >
            <Search className="h-4 w-4" />
          </Link>

          <a
            href={HERO_CONFIG.cta.navButtonHref}
            target="_blank"
            rel="noopener noreferrer"
            className="sp-clay-pill px-5 py-2 text-[11px] font-bold uppercase tracking-[0.2em]"
            style={{ fontFamily: 'var(--font-body)' }}
          >
            {HERO_CONFIG.cta.navButtonLabel}
            <ArrowRight className="h-3.5 w-3.5" />
          </a>
        </div>

        <button
          type="button"
          onClick={() => setMobileOpen((v) => !v)}
          aria-label="Toggle navigation"
          className="flex h-9 w-9 cursor-pointer items-center justify-center rounded border border-white/15 bg-white/[0.04] text-white lg:hidden"
        >
          {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
        </button>
      </div>

      {mobileOpen && (
        <div className="border-t border-[var(--sp-line)] bg-[#080607]/95 px-5 py-5 backdrop-blur-xl lg:hidden">
          <div className="flex flex-col gap-3">
            {HERO_CONFIG.nav.map((item) => {
              const active =
                item.href === '/'
                  ? pathname === '/'
                  : pathname === item.href || pathname?.startsWith(`${item.href}/`);
              return item.href.startsWith('http') ? (
                <a
                  key={item.label}
                  href={item.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => setMobileOpen(false)}
                  className="text-xs font-bold uppercase tracking-[0.24em] text-white/80"
                >
                  {item.label}
                </a>
              ) : (
                <Link
                  key={item.label}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className={`text-xs font-bold uppercase tracking-[0.24em] ${
                    active ? 'text-[var(--sp-red)]' : 'text-white/80'
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
            <div className="mt-2 flex flex-col gap-2 border-t border-white/10 pt-3">
              {user ? (
                <>
                  <Link
                    href="/account"
                    onClick={() => setMobileOpen(false)}
                    className="text-xs font-bold uppercase tracking-[0.2em] text-[var(--sp-amber)]"
                  >
                    Account ({user.displayName})
                  </Link>
                  <button
                    type="button"
                    onClick={() => {
                      logout();
                      setMobileOpen(false);
                    }}
                    className="text-left text-xs font-bold uppercase tracking-[0.2em] text-[var(--sp-muted)]"
                  >
                    Sign Out
                  </button>
                </>
              ) : (
                <Link
                  href="/login"
                  onClick={() => setMobileOpen(false)}
                  className="text-xs font-bold uppercase tracking-[0.2em] text-white/80"
                >
                  Sign In
                </Link>
              )}
              <a
                href={HERO_CONFIG.cta.navButtonHref}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => setMobileOpen(false)}
                className="sp-clay-pill mt-1 w-full py-2.5 text-xs font-bold uppercase tracking-[0.2em]"
              >
                {HERO_CONFIG.cta.navButtonLabel}
                <ArrowRight className="h-3.5 w-3.5" />
              </a>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
