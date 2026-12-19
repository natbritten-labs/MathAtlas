import React from 'react';
import Link from 'next/link';
import { SectionHeader } from '@/components/Algorithms/ui/Cards';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';

/** One demo of a lesson: its heading and what to try, the demo itself, then the explanation. */
export function DemoSection({
  title, intro, demo, minHeight = 620, children,
}: {
  title: string;
  intro: React.ReactNode;
  demo: React.ReactNode;
  /** Space to hold while the demo waits to load, so the page does not jump. */
  minHeight?: number;
  children?: React.ReactNode;
}) {
  return (
    <section className="mt-12 space-y-4 first:mt-0">
      <SectionHeader title={title} theme="purple" description={<p>{intro}</p>} />
      <ClientOnly minHeight={minHeight}>{demo}</ClientOnly>
      {children}
    </section>
  );
}

/** Body text under a demo. */
export function Prose({ children }: { children: React.ReactNode }) {
  return <p className="text-sm leading-relaxed text-muted-foreground">{children}</p>;
}

/** A link to another lesson of this module, by slug. */
export function LessonLink({ to, children }: { to: string; children: React.ReactNode }) {
  return (
    <Link href={`/finance/${to}`} className="text-module hover:underline">
      {children}
    </Link>
  );
}
