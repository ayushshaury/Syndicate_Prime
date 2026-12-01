'use client';

import React from 'react';
import Link from 'next/link';
import { FileSpreadsheet } from 'lucide-react';
import { AdminExcelExtractor } from '@/components/admin/AdminExcelExtractor';

export default function AdminImportPage() {
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-white/10 pb-5">
        <div>
          <span className="sp-eyebrow text-[#ffb020]">
            <FileSpreadsheet className="h-3.5 w-3.5" />
            Automatic Team Card Builder
          </span>
          <h1 className="font-heading mt-1.5 text-2xl text-[#f3dcdc] md:text-3xl">
            EXCEL <span className="text-[var(--sp-red)]">EXTRACTOR</span>
          </h1>
          <p className="mt-1 max-w-2xl text-xs text-[var(--sp-muted)]">
            Upload Google Form Excel/CSV responses to automatically extract Team Name, Team Leader,
            and all 4 Members (Name + UID) into private Team Cards hidden from live users until
            published.
          </p>
        </div>

        <Link
          href="/admin/teams"
          className="sp-btn-secondary !rounded-lg !px-3.5 !py-2 !text-[11px]"
        >
          Teams Vault
        </Link>
      </div>

      <AdminExcelExtractor />
    </div>
  );
}
