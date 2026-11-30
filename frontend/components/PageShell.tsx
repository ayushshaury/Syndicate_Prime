import React from 'react';

export function PageShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="sp-circuit-bg relative min-h-[calc(100vh-4rem)] overflow-hidden">
      <div aria-hidden="true" className="sp-film-grain pointer-events-none absolute inset-0" />
      <div aria-hidden="true" className="sp-vignette pointer-events-none absolute inset-0" />
      <div className="relative z-10">{children}</div>
    </div>
  );
}
