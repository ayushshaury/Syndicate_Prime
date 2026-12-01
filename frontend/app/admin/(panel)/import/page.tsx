'use client';

import React from 'react';
import { AdminExcelExtractor } from '@/components/admin/AdminExcelExtractor';

export default function AdminImportPage() {
  return (
    <div className="space-y-8">
      <div>
        <span className="sp-eyebrow text-[#ffb020]">02 // Automatic Team Card Builder</span>
        <h1 className="font-heading mt-2 text-3xl text-[#f3dcdc] md:text-5xl">
          EXCEL <span className="text-[var(--sp-red)]">EXTRACTOR</span>
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-[var(--sp-muted)]">
          Upload Google Form Excel/CSV responses to automatically extract Team Name, Team Leader,
          and all 4 Members (Name + UID) into private Team Cards hidden from live users until published.
        </p>
      </div>

      <AdminExcelExtractor />
    </div>
  );
}
