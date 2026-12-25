import React from 'react';
import Link from 'next/link';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { Theorem, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { DeepDive } from '@/components/shared/DeepDive';

export function Opening({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <PageHeader title={title} theme="orange">
      <p>{children}</p>
    </PageHeader>
  );
}

/** One idea of a lesson: a heading, a line on what to try, the demo, then the text that goes with it. */
export function DemoSection({ title, try: tryThis, demo, minHeight = 640, children }: { title: string; try: React.ReactNode; demo: React.ReactNode; minHeight?: number; children?: React.ReactNode }) {
  return (
    <section className="space-y-4">
      <SectionHeader title={title} theme="orange" description={<p>{tryThis}</p>} />
      <ClientOnly minHeight={minHeight}>{demo}</ClientOnly>
      {children}
    </section>
  );
}

export function Prose({ children }: { children: React.ReactNode }) {
  return <p className="text-sm leading-relaxed text-muted-foreground">{children}</p>;
}

/** A statement in a box; with `proof`, followed by its argument. */
export function Result({ kind = 'Theorem', name, proof, children }: { kind?: string; name?: React.ReactNode; proof?: React.ReactNode; children: React.ReactNode }) {
  return proof ? (
    <TheoremProof kind={kind} name={name} statement={children} accent="orange">
      {proof}
    </TheoremProof>
  ) : (
    <Theorem kind={kind} name={name} accent="orange">
      {children}
    </Theorem>
  );
}

export function Drawer({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <DeepDive title={title} accentColor="orange">
      <div className="space-y-3">{children}</div>
    </DeepDive>
  );
}

/** A link in running text to another lesson of this module. */
export function LessonLink({ slug, children }: { slug: string; children: React.ReactNode }) {
  return (
    <Link href={`/combinatorics/${slug}`} className="text-module hover:underline">
      {children}
    </Link>
  );
}

export function Closing({ points, children }: { points: readonly React.ReactNode[]; children: React.ReactNode }) {
  return (
    <SummaryCard title="Key Takeaways" theme="orange">
      <ul className="space-y-2 text-sm">
        {points.map((p, i) => (
          <li key={i}>{p}</li>
        ))}
      </ul>
      <p className="mt-3 text-sm text-muted-foreground">See also: {children}</p>
    </SummaryCard>
  );
}
