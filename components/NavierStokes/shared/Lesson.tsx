import React from 'react';
import Link from 'next/link';
import { SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { NAVIER_STOKES_PAGES } from '@/lib/navier-stokes-config';

/** Small pieces every Navier–Stokes lesson page is built from. */

/** A link to another lesson of this module, by slug; the text defaults to the lesson's title. */
export function LessonLink({ slug, children }: { slug: string; children?: React.ReactNode }) {
  return (
    <Link href={`/navier-stokes/${slug}`} className="text-module hover:underline">
      {children ?? NAVIER_STOKES_PAGES.find((p) => p.slug === slug)?.title}
    </Link>
  );
}

/** A titled section: an introduction, one client-only demo, and whatever explains it. */
export function DemoSection({
  title,
  intro,
  demo,
  minHeight = 600,
  children,
}: {
  title: string;
  intro: React.ReactNode;
  demo: React.ReactNode;
  /** Height reserved before the demo mounts. */
  minHeight?: number;
  children?: React.ReactNode;
}) {
  return (
    <section className="space-y-4">
      <SectionHeader title={title} theme="violet" description={<p>{intro}</p>} />
      <ClientOnly minHeight={minHeight}>{demo}</ClientOnly>
      {children}
    </section>
  );
}

export function Prose({ children }: { children: React.ReactNode }) {
  return <p className="text-sm leading-relaxed text-muted-foreground">{children}</p>;
}

export function Takeaways({ points, seeAlso }: { points: readonly React.ReactNode[]; seeAlso: React.ReactNode }) {
  return (
    <SummaryCard title="Key Takeaways" theme="violet">
      <ul className="space-y-2 text-sm">
        {points.map((p, i) => (
          <li key={i}>{p}</li>
        ))}
      </ul>
      <p className="mt-3 text-sm text-muted-foreground">See also: {seeAlso}</p>
    </SummaryCard>
  );
}
