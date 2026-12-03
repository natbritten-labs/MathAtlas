import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import {
  RAMSEY_THEORY_PAGES,
  getTotalRamseyTheoryDemos,
} from '@/lib/ramsey-theory-config';
import { ModuleOverviewLayout } from '@/components/shared/ModuleOverviewLayout';
import { RamseyTheoryIcon } from '@/components/shared/ModuleIcons';

export const metadata: Metadata = {
  title: 'Ramsey Theory | MathAtlas',
  description:
    'Interactive exploration of Ramsey theory — the party problem, Ramsey numbers, the probabilistic method, the Clebsch graph, Schur and van der Waerden numbers, and the 2023–2026 results that moved bounds untouched since 1935.',
  keywords: [
    'Ramsey theory',
    'Ramsey number',
    'party problem',
    'probabilistic method',
    'Erdos',
    'Clebsch graph',
    'Paley graph',
    'Schur number',
    'van der Waerden',
    'graph colouring',
    'mathematics education',
  ],
  openGraph: {
    title: 'Ramsey Theory - Interactive Learning',
    description:
      'Complete disorder is impossible. Colour the edges of a graph, fail to avoid a monochromatic triangle, and follow the bounds from 1930 to a machine-checked proof in 2026.',
    type: 'website',
    siteName: 'MathAtlas',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Ramsey Theory - Interactive Learning',
    description:
      'Complete disorder is impossible. Colour the edges of a graph, fail to avoid a monochromatic triangle, and follow the bounds from 1930 to a machine-checked proof in 2026.',
  },
};

export default function RamseyTheoryOverview() {
  const totalDemos = getTotalRamseyTheoryDemos();

  return (
    <ModuleOverviewLayout
      name="Ramsey Theory"
      route="/ramsey-theory"
      accentColor="rose"
      icon={<RamseyTheoryIcon size={64} />}
      pages={RAMSEY_THEORY_PAGES}
    >
      <p className="text-lg text-foreground/80">
        Invite six people to a party and three of them are guaranteed to be
        mutual friends or mutual strangers — no matter who you invite. That
        is the smallest case of a theorem saying complete disorder is
        impossible: any structure large enough must contain the pattern you
        were trying to avoid. Across{' '}
        <strong>{totalDemos} interactive demonstrations</strong>, try and
        fail to two-colour six vertices, split sixteen vertices three ways
        with an exceptional graph, and follow bounds that did not move
        between 1935 and 2023.
      </p>
      <p className="text-sm text-muted-foreground mt-3">
        See also:{' '}
        <Link href="/graph-theory" className="text-teal-600 dark:text-teal-400 hover:underline">
          Graph Theory
        </Link>
        {' '}for colouring and cliques,{' '}
        <Link href="/probability" className="text-amber-600 dark:text-amber-400 hover:underline">
          Probability
        </Link>
        {' '}for the method Erdős invented here, and{' '}
        <Link href="/sphere-packing" className="text-violet-600 dark:text-violet-400 hover:underline">
          Sphere Packing
        </Link>
        {' '}for another problem where a human and a machine moved decades-old bounds a year apart.
      </p>
    </ModuleOverviewLayout>
  );
}
