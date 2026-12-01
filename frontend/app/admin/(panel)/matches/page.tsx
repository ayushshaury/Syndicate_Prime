'use client';

import React from 'react';
import Link from 'next/link';
import { ExternalLink, ScanLine } from 'lucide-react';
import { AdminMatchScanner } from '@/components/admin/AdminMatchScanner';

export default function AdminMatchesPage() {
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-white/10 pb-5">
        <div>
          <span className="sp-eyebrow text-[#ffb020]">
            <ScanLine className="h-3.5 w-3.5" />
            PaddleOCR Scoreboard Extractor
          </span>
          <h1 className="font-heading mt-1.5 text-2xl text-[#f3dcdc] md:text-3xl">
            MATCH RESULTS &amp; <span className="text-[var(--sp-red)]">PADDLEOCR</span>
          </h1>
          <p className="mt-1 max-w-2xl text-xs text-[var(--sp-muted)]">
            Upload each registered team&apos;s post-match screenshot to detect team standings, player
            names, kill counts, and damage values with PaddleOCR, automatically updating the
            leaderboard and player stats.
          </p>
        </div>

        <Link
          href="/leaderboard"
          target="_blank"
          className="sp-btn-secondary !rounded-lg !px-3.5 !py-2 !text-[11px]"
        >
          Live Leaderboard
          <ExternalLink className="h-3.5 w-3.5 text-[#ffb020]" />
        </Link>
      </div>

      <AdminMatchScanner />
    </div>
  );
}
