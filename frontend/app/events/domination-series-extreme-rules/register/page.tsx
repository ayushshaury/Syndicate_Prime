import React from 'react';
import Link from 'next/link';
import { ArrowLeft, ExternalLink, Flame } from 'lucide-react';
import {
  DOMINATION_REGISTRATION_URL,
  DOMINATION_SERIES_SLUG,
} from '@/lib/dominationSeries';
import { PageShell } from '@/components/PageShell';

export default function DominationRegisterPage() {
  return (
    <PageShell>
      <div className="sp-container max-w-2xl py-20">
        <Link
          href={`/events/${DOMINATION_SERIES_SLUG}`}
          className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.2em] text-[#ffb020] hover:text-white"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Series Hub
        </Link>

        <div className="sp-hud-glass mt-6 p-8 md:p-10">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--sp-red)] bg-[var(--sp-red)]/15 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.2em] text-[var(--sp-red)]">
            <Flame className="h-3.5 w-3.5" />
            OFFICIAL REGISTRATION FORM
          </span>

          <h1
            className="mt-4 text-3xl font-extrabold uppercase tracking-[0.06em] text-[#f3dcdc] md:text-4xl"
            style={{ fontFamily: 'var(--font-heading)' }}
          >
            DOMINATION SERIES:{' '}
            <span className="text-[var(--sp-red)]">EXTREME RULES EDITION</span>
          </h1>

          <p className="mt-3 text-sm leading-relaxed text-[var(--sp-muted)] md:text-base">
            Submit your 4-player full squad (mandatory) with valid student/identity numbers
            via the official Google Form. Team Leaders will be added to the official WhatsApp
            group for updates, room codes, and schedules.
          </p>

          <div className="mt-7 flex flex-wrap gap-3">
            <a
              href={DOMINATION_REGISTRATION_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="sp-clay-pill px-7 py-3.5 text-xs font-bold uppercase tracking-[0.2em]"
            >
              Open Registration Form — Register Now
              <ExternalLink className="h-4 w-4" />
            </a>
            <Link
              href={`/events/${DOMINATION_SERIES_SLUG}`}
              className="sp-btn-secondary"
            >
              View Series Hub
            </Link>
          </div>
        </div>
      </div>
    </PageShell>
  );
}
