import React from 'react';
import Link from 'next/link';
import { SectionHeader } from '@/components/Algorithms/ui/Cards';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';

/** One idea of a lesson: a heading, a line on what to try, the demo, then the text that goes with it. */
export function DemoSection({ title, try: tryThis, demo, minHeight = 700, children }: { title: string; try: React.ReactNode; demo: React.ReactNode; minHeight?: number; children?: React.ReactNode }) {
  return (
    <section className="space-y-4">
      <SectionHeader title={title} theme="violet" description={<p>{tryThis}</p>} />
      <ClientOnly minHeight={minHeight}>{demo}</ClientOnly>
      {children}
    </section>
  );
}

export function Prose({ children }: { children: React.ReactNode }) {
  return <p className="text-sm leading-relaxed text-muted-foreground">{children}</p>;
}

/** A link in running text to another lesson of this module. */
export function LessonLink({ slug, children }: { slug: string; children: React.ReactNode }) {
  return (
    <Link href={`/algebraic-geometry/${slug}`} className="text-module hover:underline">
      {children}
    </Link>
  );
}
