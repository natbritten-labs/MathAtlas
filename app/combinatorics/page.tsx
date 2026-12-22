import Link from 'next/link';
import type { Metadata } from 'next';
import {
  COMBINATORICS_PAGES,
  getTotalCombinatoricsDemos,
} from '@/lib/combinatorics-config';
import { ModuleOverviewLayout } from '@/components/shared/ModuleOverviewLayout';
import { CombinatoricsIcon } from '@/components/shared/ModuleIcons';
import { moduleSearchTitle, moduleShareMetadata } from '@/lib/share/metadata';

export const metadata: Metadata = {
  title: moduleSearchTitle('combinatorics'),
  description:
    'Arrange objects, count subsets and trace the Catalan numbers through different puzzles. Explore permutations, combinations and generating functions.',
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
  ...moduleShareMetadata('combinatorics'),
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
        {metadata.description}
        <strong className="mt-2 block text-base text-module">{totalDemos} interactive demos</strong>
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
