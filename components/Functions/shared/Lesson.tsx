import React from 'react';
import Link from 'next/link';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { DeepDive } from '@/components/shared/DeepDive';
import { Theorem } from '@/components/ProofTechniques/shared/Proof';
import { getModule } from '@/lib/modules';
import { FunctionsPageLayout } from '../FunctionsPageLayout';

/** The parts every Functions lesson page is made of, in the module's orange. */
export function Lesson({ slug, intro, children }: { slug: string; intro: React.ReactNode; children: React.ReactNode }) {
  const page = getModule('functions').pages.find((p) => p.slug === slug);
  return (
    <FunctionsPageLayout slug={slug}>
      <PageHeader title={page?.title ?? ''} theme="orange">
        {intro}
      </PageHeader>
      {children}
    </FunctionsPageLayout>
  );
}

/** One demo under its heading, with any explanation after it. `minHeight` holds its place until it loads. */
export function DemoSection({ title, lead, demo, minHeight = 560, children }: { title: string; lead: React.ReactNode; demo: React.ReactNode; minHeight?: number; children?: React.ReactNode }) {
  return (
    <section className="space-y-4">
      <SectionHeader title={title} theme="orange" description={<p>{lead}</p>} />
      <ClientOnly minHeight={minHeight}>{demo}</ClientOnly>
      {children}
    </section>
  );
}

export const Prose = ({ children }: { children: React.ReactNode }) => <p className="text-sm leading-relaxed text-muted-foreground">{children}</p>;

export const Deeper = ({ title, children }: { title: string; children: React.ReactNode }) => (
  <DeepDive title={title} accentColor="orange">
    {children}
  </DeepDive>
);

export const Result = ({ kind = 'Key fact', name, children }: { kind?: string; name?: React.ReactNode; children: React.ReactNode }) => (
  <Theorem kind={kind} name={name} accent="orange">
    {children}
  </Theorem>
);

/** A link to another lesson of this module. */
export const LessonLink = ({ to, children }: { to: string; children: React.ReactNode }) => (
  <Link href={`/functions/${to}`} className="text-module hover:underline">
    {children}
  </Link>
);

export function Takeaways({ points, see }: { points: readonly React.ReactNode[]; see: React.ReactNode }) {
  return (
    <SummaryCard title="Key Takeaways" theme="orange">
      <ul className="space-y-2 text-sm">
        {points.map((p, i) => (
          <li key={i}>{p}</li>
        ))}
      </ul>
      <p className="mt-3 text-sm text-muted-foreground">See also: {see}</p>
    </SummaryCard>
  );
}
