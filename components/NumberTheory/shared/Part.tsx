import React from 'react';
import Link from 'next/link';
import { PageHeader as Header, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { DeepDive } from '@/components/shared/DeepDive';
import { Theorem } from '@/components/ProofTechniques/shared/Proof';

/** A link in running text to another lesson of this module. */
export function LessonLink({ slug, children }: { slug: string; children: React.ReactNode }) {
  return <Link href={`/number-theory/${slug}`} className="text-module hover:underline">{children}</Link>;
}

export function Opening({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <Header title={title} theme="amber">
      <p>{children}</p>
    </Header>
  );
}

/** One section of a lesson: a heading with a short introduction, the demo, then whatever follows it. */
export function Part({ title, intro, demo, minHeight = 640, children }: { title: string; intro: React.ReactNode; demo: React.ReactNode; minHeight?: number; children?: React.ReactNode }) {
  return (
    <section className="space-y-4">
      <SectionHeader title={title} theme="amber" description={<p>{intro}</p>} />
      <ClientOnly minHeight={minHeight}>{demo}</ClientOnly>
      {children}
    </section>
  );
}

export function Prose({ children }: { children: React.ReactNode }) {
  return <p className="text-sm text-muted-foreground">{children}</p>;
}

export function Drawer({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <DeepDive title={title} accentColor="amber">
      {children}
    </DeepDive>
  );
}

export function Fact({ kind, name, children }: { kind?: string; name?: React.ReactNode; children: React.ReactNode }) {
  return (
    <Theorem accent="amber" kind={kind} name={name}>
      {children}
    </Theorem>
  );
}

export function Closing({ points, children }: { points: readonly React.ReactNode[]; children: React.ReactNode }) {
  return (
    <SummaryCard title="Key Takeaways" theme="amber">
      <ul className="space-y-2 text-sm">
        {points.map((p, i) => (
          <li key={i}>{p}</li>
        ))}
      </ul>
      <p className="mt-3 text-sm text-muted-foreground">See also: {children}</p>
    </SummaryCard>
  );
}
