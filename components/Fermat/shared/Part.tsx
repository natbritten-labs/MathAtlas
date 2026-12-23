import React from 'react';
import { SectionHeader } from '@/components/Algorithms/ui/Cards';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';

export const LINK = 'text-module hover:underline';

/** One section of a lesson: a heading with a short introduction, the demo, then whatever follows it. */
export function Part({ title, intro, demo, minHeight = 640, children }: { title: string; intro: React.ReactNode; demo: React.ReactNode; minHeight?: number; children?: React.ReactNode }) {
  return (
    <section className="space-y-4">
      <SectionHeader title={title} theme="emerald" description={<p>{intro}</p>} />
      <ClientOnly minHeight={minHeight}>{demo}</ClientOnly>
      {children}
    </section>
  );
}

export function Prose({ children }: { children: React.ReactNode }) {
  return <p className="text-sm text-muted-foreground">{children}</p>;
}
