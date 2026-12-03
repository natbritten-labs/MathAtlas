import Link from 'next/link';
import type { Metadata } from 'next';
import {
  COMBINATORICS_PAGES,
  getTotalCombinatoricsDemos,
} from '@/lib/combinatorics-config';
import { ModuleOverviewLayout } from '@/components/shared/ModuleOverviewLayout';
import { CombinatoricsIcon } from '@/components/shared/ModuleIcons';

export const metadata: Metadata = {
  title: 'Combinatorics & Counting | MathAtlas',
  description:
    'Interactive exploration of Combinatorics - permutations, combinations, Catalan numbers, integer partitions, generating functions, and combinatorial identities.',
  keywords: [
    'combinatorics',
    'counting',
    'permutations',
    'combinations',
    'Pascal triangle',
    'Catalan numbers',
    'partitions',
    'generating functions',
    'mathematics education',
  ],
  openGraph: {
    title: 'Combinatorics & Counting - Interactive Learning',
    description:
      'Explore Combinatorics through interactive demonstrations featuring Pascal\'s triangle, Catalan number bijections, and generating functions.',
    type: 'website',
    siteName: 'MathAtlas',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Combinatorics & Counting - Interactive Learning',
    description:
      'Master Combinatorics through stunning visualizations: Dyck paths, Ferrers diagrams, and inclusion-exclusion.',
  },
};

export default function CombinatoricsOverview() {
  const totalDemos = getTotalCombinatoricsDemos();

  return (
    <ModuleOverviewLayout
      name="Combinatorics &amp; Counting"
      route="/combinatorics"
      accentColor="orange"
      icon={<CombinatoricsIcon size={64} />}
      pages={COMBINATORICS_PAGES}
    >
      <p className="text-lg text-foreground/80">
        Master the art of counting through{' '}
        <strong>{totalDemos} interactive demonstrations</strong>. From basic
        counting principles and permutations to Catalan numbers, integer
        partitions, and generating functions.
      </p>
      <p className="text-sm text-muted-foreground mt-3">
        See also:{' '}
        <Link href="/graph-theory" className="text-teal-600 dark:text-teal-400 hover:underline">
          Graph Theory
        </Link>
        {' '}for counting problems on graphs and extremal combinatorics,{' '}
        <Link href="/probability" className="text-amber-600 dark:text-amber-400 hover:underline">
          Probability
        </Link>
        {' '}for the probabilistic method, and{' '}
        <Link href="/algorithms" className="text-indigo-600 dark:text-indigo-400 hover:underline">
          Algorithms
        </Link>
        {' '}for the recurrences and bounds powering algorithm analysis.
      </p>
    </ModuleOverviewLayout>
  );
}
