'use client';

import React, { useState } from 'react';
import { Mail, MessageSquare, CheckCircle2 } from 'lucide-react';

export default function ContactPage() {
  const [sent, setSent] = useState(false);

  return (
    <div className="sp-container max-w-2xl py-16">
      <span className="sp-eyebrow">Support</span>
      <h1 className="font-display mt-2 text-5xl text-white md:text-6xl">
        Contact Syndicate Prime
      </h1>
      <p className="mt-2 text-sm text-[var(--sp-muted)]">
        Questions about tournament rules, roster changes, or sponsorships? Reach out below.
      </p>

      {sent ? (
        <div className="sp-card mt-8 p-8 text-center">
          <CheckCircle2 className="mx-auto h-10 w-10 text-[var(--sp-red)]" />
          <h2 className="font-display mt-3 text-3xl text-white">Message Received</h2>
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
          className="sp-card mt-8 space-y-4 p-6"
        >
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-[var(--sp-muted)]">
              Name / IGN
            </label>
            <input
              required
              className="mt-1.5 w-full border border-[var(--sp-line)] bg-[var(--sp-black)] px-3.5 py-2.5 text-sm text-white"
            />
          </div>
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-[var(--sp-muted)]">
              Email
            </label>
            <input
              required
              type="email"
              className="mt-1.5 w-full border border-[var(--sp-line)] bg-[var(--sp-black)] px-3.5 py-2.5 text-sm text-white"
            />
          </div>
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-[var(--sp-muted)]">
              Message
            </label>
            <textarea
              required
              rows={4}
              className="mt-1.5 w-full border border-[var(--sp-line)] bg-[var(--sp-black)] px-3.5 py-2.5 text-sm text-white"
            />
          </div>
          <button type="submit" className="sp-btn-primary">
            <MessageSquare className="h-4 w-4" />
            Send Message
          </button>
        </form>
      )}

      <div className="mt-8 flex items-center gap-2 text-xs text-[var(--sp-muted)]">
        <Mail className="h-4 w-4 text-[var(--sp-red)]" />
        <span>Operations: support@syndicateprime.gg</span>
      </div>
    </div>
  );
}
