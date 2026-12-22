import Link from 'next/link';
import type { Metadata } from 'next';
import { MEASURE_THEORY_PAGES, getTotalMeasureTheoryDemos } from '@/lib/measure-theory-config';
import { ModuleOverviewLayout } from '@/components/shared/ModuleOverviewLayout';
import { MeasureTheoryIcon } from '@/components/shared/ModuleIcons';
import { moduleSearchTitle, moduleShareMetadata } from '@/lib/share/metadata';

export const metadata: Metadata = {
  title: moduleSearchTitle('measure-theory'),
  description:
    'Construct the Cantor set, measure its length and compare ways to integrate a function. See how Lebesgue integration groups points by value.',
  keywords: [
    'measure theory',
    'lebesgue integration',
    'sigma algebra',
    'cantor set',
    'convergence theorems',
    'lp spaces',
    'mathematics education',
  ],
  ...moduleShareMetadata('measure-theory'),
};

export default function MeasureTheoryOverview() {
  const totalDemos = getTotalMeasureTheoryDemos();

  return (
    <ModuleOverviewLayout
      name="Measure Theory & Lebesgue Integration"
      route="/measure-theory"
      accentColor="rose"
      icon={<MeasureTheoryIcon size={64} />}
      pages={MEASURE_THEORY_PAGES}
    >
      <p className="text-lg text-foreground/80">
        {metadata.description}
        <strong className="mt-2 block text-base text-module">{totalDemos} interactive demos</strong>
      </p>
      <p className="text-sm text-muted-foreground mt-3">
        See also:{' '}
        <Link href="/real-analysis" className="text-emerald-600 dark:text-emerald-400 hover:underline">
          Real Analysis
        </Link>
        {' '}for the Riemann integral that Lebesgue measure extends,{' '}
        <Link href="/probability" className="text-amber-600 dark:text-amber-400 hover:underline">
          Probability
        </Link>
        {' '}for probability as integration against a measure, and{' '}
        <Link href="/fourier" className="text-purple-600 dark:text-purple-400 hover:underline">
          Fourier Analysis
        </Link>
        {' '}for L² spaces and Plancherel&apos;s theorem.
      </p>
    </ModuleOverviewLayout>
  );
}
