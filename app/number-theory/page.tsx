import Link from 'next/link';
import { ModuleLink } from '@/components/shared/ModuleLink';
import type { Metadata } from 'next';
import {
  NUMBER_THEORY_PAGES,
  
} from '@/lib/number-theory-config';
import { demoCount, getModule } from '@/lib/modules';
import { ModuleOverviewLayout } from '@/components/shared/ModuleOverviewLayout';
import { NumberTheoryIcon } from '@/components/shared/ModuleIcons';
import { moduleSearchTitle, moduleShareMetadata } from '@/lib/share/metadata';

export const metadata: Metadata = {
  title: moduleSearchTitle('number-theory'),
  description:
    'Run the Euclidean algorithm, calculate with remainders and plot the distribution of primes. See how continued fractions approximate irrational numbers.',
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
  const totalDemos = demoCount(getModule("number-theory"));

  return (
    <ModuleOverviewLayout
      name="Number Theory"
      route="/number-theory"
      accentColor="amber"
      icon={<NumberTheoryIcon size={64} />}
      pages={NUMBER_THEORY_PAGES}
    >
      <p className="text-lg text-foreground/80">
        {metadata.description}
        <strong className="mt-2 block text-base text-module">{totalDemos} interactive demos</strong>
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
        {' '}for the alternative completions of the rationals,{' '}
        <ModuleLink href="/fermats-last-theorem">
          Fermat’s Last Theorem
        </ModuleLink>
        {' '}for the most famous equation in the subject, and{' '}
        <Link href="/galois-theory" className="text-purple-600 dark:text-purple-400 hover:underline">
          Galois Theory
        </Link>
        {' '}for solvability of Diophantine and classical problems.
      </p>
    </ModuleOverviewLayout>
  );
}
