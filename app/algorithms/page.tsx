import Link from 'next/link';
import type { Metadata } from 'next';
import {
  ALGORITHMS_PAGES,
  getTotalAlgorithmsDemos,
} from '@/lib/algorithms-config';
import { ModuleOverviewLayout } from '@/components/shared/ModuleOverviewLayout';
import { AlgorithmsIcon } from '@/components/shared/ModuleIcons';

export const metadata: Metadata = {
  title: 'Data Structures & Algorithms | MathAtlas',
  description:
    'Explore the mathematical foundations of algorithms - from algebraic structures and combinatorics to information theory and probabilistic data structures.',
  keywords: [
    'algorithms',
    'data structures',
    'monoids',
    'catalan numbers',
    'master theorem',
    'amortized analysis',
    'fft',
    'bloom filter',
    'union find',
    'mathematics',
  ],
  openGraph: {
    title: 'Data Structures & Algorithms - Mathematical Foundations',
    description:
      'Learn algorithms through their mathematical foundations. Interactive demos for monoids, Catalan numbers, FFT, and more.',
    type: 'website',
    siteName: 'MathAtlas',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Data Structures & Algorithms - Mathematical Foundations',
    description:
      'Master algorithms through mathematics: algebraic structures, combinatorics, information theory, and probabilistic analysis.',
  },
};

export default function AlgorithmsOverview() {
  const totalDemos = getTotalAlgorithmsDemos();

  return (
    <ModuleOverviewLayout
      name="Data Structures & Algorithms"
      route="/algorithms"
      accentColor="indigo"
      icon={<AlgorithmsIcon size={64} />}
      pages={ALGORITHMS_PAGES}
    >
      <p className="text-lg text-foreground/80 mb-4">
        The mathematical foundations of computation. Discover the algebra,
        combinatorics, and analysis that power efficient algorithms through{' '}
        <strong>{totalDemos} interactive demonstrations</strong>.
      </p>
      <p className="text-sm text-muted-foreground">
        This is not interview prep &mdash; it&apos;s the deep mathematics behind why
        algorithms work: monoids, generating functions, information-theoretic bounds,
        and probabilistic analysis.
      </p>
      <p className="text-sm text-muted-foreground mt-3">
        See also:{' '}
        <Link href="/graph-theory" className="text-teal-600 dark:text-teal-400 hover:underline">
          Graph Theory
        </Link>
        {' '}for the graph problems many algorithms solve,{' '}
        <Link href="/combinatorics" className="text-orange-600 dark:text-orange-400 hover:underline">
          Combinatorics
        </Link>
        {' '}for the recurrences governing complexity, and{' '}
        <Link href="/optimization" className="text-amber-600 dark:text-amber-400 hover:underline">
          Optimization
        </Link>
        {' '}for the dynamic-programming and greedy strategies that find optima.
      </p>
    </ModuleOverviewLayout>
  );
}
