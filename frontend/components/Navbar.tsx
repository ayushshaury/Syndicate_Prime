'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Menu, X, Shield, User as UserIcon, LogOut } from 'lucide-react';
import { useAuth } from './AuthProvider';

const NAV_LINKS = [
  { href: '/events', label: 'Events' },
  { href: '/leaderboard', label: 'Leaderboard' },
  { href: '/teams', label: 'Teams' },
  { href: '/polls', label: 'Polls' },
  { href: '/about', label: 'About' },
];

export function Navbar() {
  const pathname = usePathname();
  const { user, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);

  if (pathname === '/' || (pathname?.startsWith('/admin') && pathname !== '/admin/login')) {
    return null;
  }

  return (
    <header className="sticky top-0 z-50 border-b border-[var(--sp-line)] bg-[var(--sp-black)]/95">
      <div className="sp-container flex h-16 items-center justify-between gap-4">
        <Link href="/" className="flex items-center gap-2.5 group">
          <span className="inline-flex h-8 w-8 items-center justify-center bg-[var(--sp-red)] font-display text-lg text-white">
            SP
          </span>
          <span className="font-display text-xl tracking-wider text-white">
            SYNDICATE <span className="text-[var(--sp-red)]">PRIME</span>
          </span>
        </Link>

        <nav className="hidden items-center gap-7 md:flex" aria-label="Main navigation">
          {NAV_LINKS.map((item) => {
            const active = pathname === item.href || pathname?.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`text-xs font-bold uppercase tracking-[0.12em] transition-colors ${
                  active
                    ? 'text-[var(--sp-red)]'
                    : 'text-[var(--sp-muted)] hover:text-white'
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="hidden items-center gap-3 md:flex">
          {user ? (
            <>
              {user.role === 'admin' && (
                <Link
                  href="/admin"
                  className="inline-flex items-center gap-1.5 border border-[var(--sp-line)] px-3 py-1.5 text-xs font-semibold uppercase tracking-wider text-white hover:border-[var(--sp-red)]"
                >
                  <Shield className="h-3.5 w-3.5 text-[var(--sp-red)]" />
                  Admin
                </Link>
              )}
              <Link
                href="/account"
                className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[var(--sp-muted)] hover:text-white"
              >
                <UserIcon className="h-3.5 w-3.5" />
                {user.displayName}
              </Link>
              <button
                type="button"
                onClick={logout}
                aria-label="Sign out"
                className="p-2 text-[var(--sp-muted)] hover:text-[var(--sp-red)] cursor-pointer"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </>
          ) : (
            <Link
              href="/login"
              className="text-xs font-bold uppercase tracking-[0.1em] text-[var(--sp-muted)] hover:text-white"
            >
              Sign In
            </Link>
          )}
          <Link href="/events" className="sp-btn-primary !py-2 !px-4 !text-xs">
            Register
          </Link>
        </div>

        <button
          type="button"
          className="p-2 text-white md:hidden"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
        >
          {mobileOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
        </button>
      </div>

      {mobileOpen && (
        <div className="border-t border-[var(--sp-line)] bg-[var(--sp-deep-black)] px-5 py-4 md:hidden">
          <div className="flex flex-col gap-3">
            {NAV_LINKS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className="py-1.5 text-sm font-bold uppercase tracking-widest text-white hover:text-[var(--sp-red)]"
              >
                {item.label}
              </Link>
            ))}
            <div className="mt-2 flex flex-col gap-2 border-t border-[var(--sp-line)] pt-3">
              {user ? (
                <Link
                  href="/account"
                  onClick={() => setMobileOpen(false)}
                  className="sp-btn-secondary w-full"
                >
                  My Account ({user.displayName})
                </Link>
              ) : (
                <Link
                  href="/login"
                  onClick={() => setMobileOpen(false)}
                  className="sp-btn-secondary w-full"
                >
                  Sign In
                </Link>
              )}
              <Link
                href="/events"
                onClick={() => setMobileOpen(false)}
                className="sp-btn-primary w-full"
              >
                Register Team
              </Link>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
