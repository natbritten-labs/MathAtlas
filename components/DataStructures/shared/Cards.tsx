import React from 'react';

/** The lesson's opening card. */
export function PageHeader({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="prose dark:prose-invert max-w-none">
      <div className="rounded-lg border border-l-4 border-l-cyan-500 bg-card p-6 sm:p-8 dark:border-l-cyan-400">
        <h1 className="mb-4 text-3xl font-bold text-module">{title}</h1>
        <div className="space-y-4 leading-relaxed text-foreground/80">{children}</div>
      </div>
    </section>
  );
}

/** A heading and short introduction above a demo. */
export function SectionHeader({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <div className="mb-4">
      <h2 className="mb-2 text-xl font-semibold text-module">{title}</h2>
      {children && <div className="space-y-2 text-sm text-muted-foreground">{children}</div>}
    </div>
  );
}

/** Key takeaways at the end of a lesson. */
export function SummaryCard({ children }: { children: React.ReactNode }) {
  return (
    <section>
      <div className="rounded-lg border border-l-4 border-l-emerald-500 bg-card p-6 sm:p-8 dark:border-l-emerald-400">
        <h2 className="mb-4 text-2xl font-semibold text-emerald-700 dark:text-emerald-300">Key Takeaways</h2>
        <div className="space-y-3 text-foreground/80">{children}</div>
      </div>
    </section>
  );
}

/** Body text between demos. */
export function Prose({ children }: { children: React.ReactNode }) {
  return <div className="space-y-3 text-sm leading-relaxed text-muted-foreground">{children}</div>;
}

export const LINK = 'text-module hover:underline';
