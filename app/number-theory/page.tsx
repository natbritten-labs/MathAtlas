import Link from 'next/link';
import { ModuleLink } from '@/components/shared/ModuleLink';
import type { Metadata } from 'next';
import { moduleCountsText } from '@/lib/modules';
import {
  NUMBER_THEORY_PAGES,
  getTotalNumberTheoryDemos,
} from '@/lib/number-theory-config';
import { ModuleOverviewLayout } from '@/components/shared/ModuleOverviewLayout';
import { NumberTheoryIcon } from '@/components/shared/ModuleIcons';
import { moduleShareMetadata } from '@/lib/share/metadata';

export const metadata: Metadata = {
  title: 'Number Theory | MathAtlas',
  description:
    'Interactive exploration of Number Theory - from prime numbers and modular arithmetic to the Riemann Zeta Function. Learn through hands-on visualizations and demos.',
  keywords: [
    'number theory',
    'prime numbers',
    'modular arithmetic',
    'riemann zeta function',
    'quadratic reciprocity',
    'continued fractions',
    'mathematics education',
  ],
  ...moduleShareMetadata('number-theory'),
};

export default function NumberTheoryOverview() {
  const totalDemos = getTotalNumberTheoryDemos();

  return (
    <ModuleOverviewLayout
      name="Number Theory"
      route="/number-theory"
      accentColor="amber"
      icon={<NumberTheoryIcon size={64} />}
      pages={NUMBER_THEORY_PAGES}
    >
      <p className="text-lg text-foreground/80">
        The queen of mathematics. Explore primes, congruences, and deep
        patterns through{' '}
        <strong>{totalDemos} interactive demonstrations</strong>.
      </p>
      <p className="text-sm text-muted-foreground mt-3">
        See also:{' '}
        <Link href="/rings-and-fields" className="text-emerald-600 dark:text-emerald-400 hover:underline">
          Rings &amp; Fields
        </Link>
        {' '}for algebraic number rings and unique factorization domains,{' '}
        <ModuleLink href="/p-adic-numbers">
          p-adic Numbers
        </ModuleLink>
        {' '}for the alternative completions of the rationals, and{' '}
        <Link href="/galois-theory" className="text-purple-600 dark:text-purple-400 hover:underline">
          Galois Theory
        </Link>
        {' '}for solvability of Diophantine and classical problems.
      </p>
    </ModuleOverviewLayout>
  );
}
