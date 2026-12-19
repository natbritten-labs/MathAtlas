import React from 'react';
import Link from 'next/link';
import { SectionHeader } from '@/components/Algorithms/ui/Cards';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { YANG_MILLS_PAGES } from '@/lib/yang-mills-config';

/** One section of a lesson: a heading, what to do, the demo, then the explanation. */
export function Section({
  title,
  intro,
  demo,
  minHeight = 620,
  children,
}: {
  title: string;
  intro: React.ReactNode;
  demo: React.ReactNode;
  minHeight?: number;
  children?: React.ReactNode;
}) {
  return (
    <section className="space-y-4">
      <SectionHeader title={title} theme="orange" description={<p>{intro}</p>} />
      <ClientOnly minHeight={minHeight}>{demo}</ClientOnly>
      {children}
    </section>
  );
}

/** Body text between the demos. */
export function Prose({ children }: { children: React.ReactNode }) {
  return <p className="text-sm leading-relaxed text-muted-foreground">{children}</p>;
}

/** A link to another lesson of this module, by its title unless other text is given. */
export function Lesson({ slug, children }: { slug: string; children?: React.ReactNode }) {
  return (
    <Link href={`/yang-mills/${slug}`} className="text-module hover:underline">
      {children ?? YANG_MILLS_PAGES.find((p) => p.slug === slug)?.title}
    </Link>
  );
}
