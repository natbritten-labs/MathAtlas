import React from 'react';
import Link from 'next/link';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';

/** One section of a lesson: a heading with a short introduction, the demo, then whatever follows it. */
export function Part({ title, intro, demo, minHeight = 760, children }: { title: string; intro: React.ReactNode; demo: React.ReactNode; minHeight?: number; children?: React.ReactNode }) {
  return (
    <section className="space-y-4">
      <SectionHeader title={title} theme="orange" description={<p>{intro}</p>} />
      <ClientOnly minHeight={minHeight}>{demo}</ClientOnly>
      {children}
    </section>
  );
}

export function Prose({ children }: { children: React.ReactNode }) {
  return <p className="text-sm text-muted-foreground">{children}</p>;
}

export function Intro({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <PageHeader title={title} theme="orange">
      <p>{children}</p>
    </PageHeader>
  );
}

export function Takeaways({ points, children }: { points: readonly React.ReactNode[]; children?: React.ReactNode }) {
  return (
    <SummaryCard title="Key Takeaways" theme="orange">
      <ul className="space-y-2 text-sm">
        {points.map((p, k) => <li key={k}>{p}</li>)}
      </ul>
      {children && <p className="mt-3 text-sm text-muted-foreground">See also: {children}</p>}
    </SummaryCard>
  );
}

/** A link to another lesson of this module. */
export function LessonLink({ to, children }: { to: string; children: React.ReactNode }) {
  return (
    <Link href={`/complex-analysis/${to}`} className="text-module hover:underline">
      {children}
    </Link>
  );
}
