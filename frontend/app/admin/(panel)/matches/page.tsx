'use client';

import React from 'react';
import Link from 'next/link';
import { ExternalLink } from 'lucide-react';
import { AdminMatchScanner } from '@/components/admin/AdminMatchScanner';

export default function AdminMatchesPage() {
  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="sp-eyebrow text-[#ffb020]">03 // PaddleOCR Scoreboard Extractor</span>
          <h1 className="font-heading mt-2 text-3xl text-[#f3dcdc] md:text-5xl">
            MATCH RESULTS &amp; <span className="text-[var(--sp-red)]">PADDLEOCR</span>
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-[var(--sp-muted)]">
            Upload each registered team&apos;s post-match screenshot to detect team standings, player
            names, kill counts, and damage values with PaddleOCR, automatically updating the leaderboard
            and player stats.
          </p>
        </div>

        <Link
          href="/leaderboard"
          target="_blank"
          className="sp-clay-outline rounded-full px-4 py-2 text-xs font-bold uppercase tracking-[0.18em]"
        >
          View Live Leaderboard
          <ExternalLink className="h-3.5 w-3.5 text-[#ffb020]" />
        </Link>
      </div>

      <AdminMatchScanner />
    </div>
  );
}
