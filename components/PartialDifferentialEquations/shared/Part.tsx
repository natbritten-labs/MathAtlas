import React from 'react';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { DeepDive } from '@/components/shared/DeepDive';
import { Theorem } from '@/components/ProofTechniques/shared/Proof';

export { Formula } from '@/components/ProofTechniques/shared/Proof';

export function Opening({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <PageHeader title={title} theme="indigo">
      <p>{children}</p>
    </PageHeader>
  );
}

/** One section of a lesson: a heading, a line on what to try, the demo, then the text that goes with it. */
export function Part({ title, intro, demo, minHeight = 800, children }: { title: string; intro: React.ReactNode; demo: React.ReactNode; minHeight?: number; children?: React.ReactNode }) {
  return (
    <section className="space-y-4">
      <SectionHeader title={title} theme="indigo" description={<p>{intro}</p>} />
      <ClientOnly minHeight={minHeight}>{demo}</ClientOnly>
      {children}
    </section>
  );
}

export function Prose({ children }: { children: React.ReactNode }) {
  return <p className="text-sm leading-relaxed text-muted-foreground">{children}</p>;
}

export function Drawer({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <DeepDive title={title} accentColor="indigo">
      {children}
    </DeepDive>
  );
}

/** A result with its hypotheses. */
export function Fact({ kind, name, children }: { kind?: string; name?: React.ReactNode; children: React.ReactNode }) {
  return (
    <Theorem accent="indigo" kind={kind} name={name}>
      {children}
    </Theorem>
  );
}

export function Closing({ points, children }: { points: readonly React.ReactNode[]; children: React.ReactNode }) {
  return (
    <SummaryCard title="Key Takeaways" theme="indigo">
      <ul className="space-y-2 text-sm">
        {points.map((p, i) => (
          <li key={i}>{p}</li>
        ))}
      </ul>
      <p className="mt-3 text-sm text-muted-foreground">See also: {children}</p>
    </SummaryCard>
  );
}
/** The class of a link in running text. */
export const LINK = 'text-module hover:underline';
