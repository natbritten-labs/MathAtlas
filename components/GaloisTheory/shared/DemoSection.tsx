import React from 'react';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { Proof, Theorem } from '@/components/ProofTechniques/shared/Proof';
import { withMath } from '@/components/shared/MathText';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';

/** One idea of a lesson: a heading, a line on what to try, the demo, then the text that goes with it. */
export function DemoSection({ title, try: tryThis, demo, minHeight = 640, children }: { title: string; try: React.ReactNode; demo: React.ReactNode; minHeight?: number; children?: React.ReactNode }) {
  return (
    <section className="space-y-4">
      <SectionHeader title={title} theme="purple" description={<p>{withMath(tryThis)}</p>} />
      <ClientOnly minHeight={minHeight}>{demo}</ClientOnly>
      {children}
    </section>
  );
}
export function Opening({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <PageHeader title={title} theme="purple">
      <p>{children}</p>
    </PageHeader>
  );
}
export function Prose({ children }: { children: React.ReactNode }) {
  return <p className="text-sm leading-relaxed text-muted-foreground">{children}</p>;
}
/** A theorem with its proof, or with a word on where the proof is. */
export function Result({ kind = 'Theorem', name, statement, label = 'Proof', children }: { kind?: string; name?: React.ReactNode; statement: React.ReactNode; label?: string; children?: React.ReactNode }) {
  return (
    <div className="space-y-3">
      <Theorem kind={kind} name={name} accent="purple">{statement}</Theorem>
      {children ? <Proof label={label} accent="purple">{children}</Proof> : null}
    </div>
  );
}
export function Drawer({ title, children }: { title: string; children: React.ReactNode }) {
  return <DeepDive title={title} accentColor="purple"><div className="space-y-3 text-sm leading-relaxed">{children}</div></DeepDive>;
}
export function Takeaways({ points, children }: { points: readonly React.ReactNode[]; children: React.ReactNode }) {
  return (
    <SummaryCard title="Key Takeaways" theme="purple">
      <ul className="space-y-2 text-sm">{points.map((p, i) => <li key={i}>{p}</li>)}</ul>
      <p className="mt-3 text-sm text-muted-foreground">See also: {children}</p>
    </SummaryCard>
  );
}
/** The class of a link in running text. */
export const LINK = 'text-module hover:underline';
