import React from 'react';
import { SectionHeader } from '@/components/Algorithms/ui/Cards';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';

/** One idea of a lesson: a heading, a line on what to try, the demo, then the text that goes with it. */
export function DemoSection({ title, try: tryThis, demo, minHeight = 600, children }: { title: string; try: React.ReactNode; demo: React.ReactNode; minHeight?: number; children?: React.ReactNode }) {
  return (
    <section className="space-y-4">
      <SectionHeader title={title} theme="emerald" description={<p>{tryThis}</p>} />
      <ClientOnly minHeight={minHeight}>{demo}</ClientOnly>
      {children}
    </section>
  );
}

export function Prose({ children }: { children: React.ReactNode }) {
  return <p className="text-sm leading-relaxed text-muted-foreground">{children}</p>;
}

/** The class of a link in running text. */
export const LINK = 'text-module hover:underline';
