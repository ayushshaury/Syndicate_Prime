'use client';

import React, { useState } from 'react';
import { Mail, MessageSquare, CheckCircle2 } from 'lucide-react';
import { PageShell } from '@/components/PageShell';
import { Scroll3DReveal } from '@/components/Scroll3D';

export default function ContactPage() {
  const [sent, setSent] = useState(false);

  return (
    <PageShell>
      <div className="sp-container max-w-2xl py-16">
        <Scroll3DReveal>
          <span className="sp-eyebrow text-[#ffb020]">06 // Support</span>
          <h1 className="font-heading mt-2 text-4xl text-[#f3dcdc] md:text-6xl">
            CONTACT <span className="text-[var(--sp-red)]">OPS</span>
          </h1>
          <p className="mt-2 text-sm text-[var(--sp-muted)]">
            Questions about tournament rules, roster changes, or sponsorships? Reach out below.
          </p>
        </Scroll3DReveal>

        <Scroll3DReveal delay={0.08}>
          {sent ? (
            <div className="sp-hud-glass mt-8 p-8 text-center">
              <CheckCircle2 className="mx-auto h-10 w-10 text-[var(--sp-red)]" />
              <h2 className="font-heading mt-3 text-2xl text-white">Message Received</h2>
              <p className="mt-2 text-sm text-[var(--sp-muted)]">
                Our tournament operations team will review your inquiry shortly.
              </p>
            </div>
          ) : (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                setSent(true);
              }}
              className="sp-hud-glass mt-8 space-y-4 p-6 md:p-8"
            >
              <div>
                <label className="block text-xs font-bold uppercase tracking-[0.18em] text-[#ffb020]">
                  Name / IGN
                </label>
                <input
                  required
                  className="mt-1.5 w-full rounded border border-white/15 bg-[#080607]/85 px-3.5 py-2.5 text-sm text-white focus:border-[var(--sp-red)]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase tracking-[0.18em] text-[#ffb020]">
                  Email
                </label>
                <input
                  required
                  type="email"
                  className="mt-1.5 w-full rounded border border-white/15 bg-[#080607]/85 px-3.5 py-2.5 text-sm text-white focus:border-[var(--sp-red)]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase tracking-[0.18em] text-[#ffb020]">
                  Message
                </label>
                <textarea
                  required
                  rows={4}
                  className="mt-1.5 w-full rounded border border-white/15 bg-[#080607]/85 px-3.5 py-2.5 text-sm text-white focus:border-[var(--sp-red)]"
                />
              </div>
              <button type="submit" className="sp-btn-primary">
                <MessageSquare className="h-4 w-4" />
                Send Message
              </button>
            </form>
          )}
        </Scroll3DReveal>

        <div className="mt-8 flex items-center gap-2 text-xs text-[var(--sp-muted)]">
          <Mail className="h-4 w-4 text-[var(--sp-red)]" />
          <span>Operations: support@syndicateprime.gg</span>
        </div>
      </div>
    </PageShell>
  );
}
