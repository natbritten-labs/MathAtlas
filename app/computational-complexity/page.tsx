import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { COMPLEXITY_PAGES, getTotalComplexityDemos } from '@/lib/computational-complexity-config';
import { ModuleOverviewLayout } from '@/components/shared/ModuleOverviewLayout';
import { ComputationalComplexityIcon } from '@/components/shared/ModuleIcons';

export const metadata: Metadata = {
  title: 'Computational Complexity | MathAtlas',
  description:
    'Why some problems seem to need exponential time. Satisfiability, backtracking and random walks, reductions, P versus NP, the Exponential Time Hypothesis and its strong form, fine-grained lower bounds, and the claimed refutations of ETH posted in October 2026.',
  keywords: [
    'computational complexity',
    'Boolean satisfiability',
    '3-SAT',
    'SAT phase transition',
    'DPLL',
    'Schöning random walk',
    'PPSZ',
    'NP-completeness',
    'reductions',
    'P versus NP',
    'Exponential Time Hypothesis',
    'Strong Exponential Time Hypothesis',
    'sparsification lemma',
    'fine-grained complexity',
    'orthogonal vectors',
    'edit distance lower bound',
  ],
  openGraph: {
    title: 'Computational Complexity - How Hard Is Hard?',
    description:
      'SAT, smarter search, reductions, P vs NP, the Exponential Time Hypothesis, fine-grained complexity, and the 2026 claims that ETH is false.',
    type: 'website',
    siteName: 'MathAtlas',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Computational Complexity - How Hard Is Hard?',
    description: 'Every trick lowers the base of the exponential. Does anything remove it?',
  },
};

export default function ComputationalComplexityOverview() {
  const totalDemos = getTotalComplexityDemos();

  return (
    <ModuleOverviewLayout
      name="Computational Complexity"
      route="/computational-complexity"
      accentColor="fuchsia"
      icon={<ComputationalComplexityIcon size={64} />}
      pages={COMPLEXITY_PAGES}
    >
      <p className="text-lg text-foreground/80">
        Some problems get solved instantly however big they grow. Others seem to need time that doubles
        with every new variable. Complexity theory asks which is which, and why. This module builds that
        theory out of one puzzle &mdash; set some switches so that every clause is happy &mdash; across{' '}
        <strong>{totalDemos} interactive demonstrations</strong>. Watch random formulas fall off a
        cliff from easy to impossible. Race brute force against backtracking and a random walk. Turn a
        formula into a graph. Map P, NP and their neighbours. Follow the Exponential Time Hypothesis
        and its strong form down to lower bounds for edit distance. And weigh the two claims, made in October
        2026 and still under review, that ETH is false.
      </p>
      <p className="text-sm text-muted-foreground mt-3">
        See also:{' '}
        <Link href="/algorithms" className="text-indigo-600 dark:text-indigo-400 hover:underline">
          Algorithms
        </Link>
        {' '}for recurrences and running times,{' '}
        <Link href="/logic" className="text-blue-600 dark:text-blue-400 hover:underline">
          Mathematical Logic
        </Link>
        {' '}for normal forms and Gödel, and{' '}
        <Link href="/graph-theory" className="text-teal-600 dark:text-teal-400 hover:underline">
          Graph Theory
        </Link>
        {' '}for the colourings and cliques that reductions land in.
      </p>
    </ModuleOverviewLayout>
  );
}
