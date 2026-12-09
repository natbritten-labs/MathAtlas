import Link from 'next/link';
import type { Metadata } from 'next';
import { ModuleOverviewLayout } from '@/components/shared/ModuleOverviewLayout';
import { SkolemIcon } from '@/components/shared/ModuleIcons';
import { SKOLEM_PAGES } from '@/lib/skolem-problem-config';
import { demoCount, getModule } from '@/lib/modules';
import { moduleShareMetadata } from '@/lib/share/metadata';

export const metadata: Metadata = {
  title: 'The Skolem Problem | MathAtlas',
  description:
    'Does an integer linear recurrence ever hit zero? Computed live in exact arithmetic: zero searches, characteristic roots and closed forms, the Skolem–Mahler–Lech theorem and its p-adic proof, Strassmann’s theorem, dominant roots, Baker’s theorem and orders up to four, the order-five wall, counting zeros, positivity, matrix orbits, loop termination, certificates and where the problem stands.',
  keywords: [
    'Skolem problem',
    'linear recurrence sequences',
    'Skolem–Mahler–Lech theorem',
    'zeros of linear recurrences',
    'characteristic polynomial',
    'Binet formula',
    'companion matrix',
    'degenerate recurrence',
    'p-adic analysis',
    'Strassmann’s theorem',
    'dominant root',
    'Baker’s theorem',
    'linear forms in logarithms',
    'Berstel sequence',
    'zero multiplicity',
    'subspace theorem',
    'positivity problem',
    'ultimate positivity',
    'orbit problem',
    'matrix mortality',
    'termination of linear loops',
    'Skolem conjecture',
    'exponential local-global principle',
    'continuous Skolem problem',
    'decidability',
  ],
  ...moduleShareMetadata('skolem-problem'),
};

export default function SkolemProblemOverview() {
  return (
    <ModuleOverviewLayout
      name="The Skolem Problem"
      route="/skolem-problem"
      accentColor="amber"
      icon={<SkolemIcon size={64} />}
      pages={SKOLEM_PAGES}
    >
      <p className="text-lg text-foreground/80">
        Start with a few whole numbers and a rule like “each new term is twice the last, minus four times the one before, plus
        four times the one before that”. The terms swing up and down, growing all the while. Does one of them ever equal zero?
        This is the Skolem problem, and for all its simplicity nobody knows an algorithm that always answers it. In 1934 Thoralf
        Skolem proved that the zeros form a finite set together with finitely many arithmetic progressions, but his proof gives
        no way to find the last isolated zero. The question is settled for rules that look back at most four terms, and open
        from five. Terence Tao called it “faintly outrageous” that it is still open. This module computes it all through{' '}
        <strong>{demoCount(getModule('skolem-problem'))} interactive demonstrations</strong>, in exact arithmetic: zero searches
        that prove there is nothing up to n, characteristic roots and closed forms, an exact test for degeneracy, the p-adic proof
        with Strassmann’s theorem, dominant roots, Baker’s bounds, the order-five wall, Berstel’s six zeros, positivity, matrix
        orbits, loop termination, certificates that a list of zeros is complete, and the unverified claim of December 2026.
      </p>
      <p className="text-sm text-muted-foreground mt-3">
        See also:{' '}
        <Link href="/diophantine-approximation" className="text-module hover:underline">
          Diophantine Approximation
        </Link>{' '}
        for Baker’s theorem, the subspace theorem and ineffective results,{' '}
        <Link href="/p-adic-numbers" className="text-module hover:underline">
          p-adic Numbers
        </Link>{' '}
        for the numbers behind the proof,{' '}
        <Link href="/computational-complexity" className="text-module hover:underline">
          Computational Complexity
        </Link>{' '}
        and{' '}
        <Link href="/logic" className="text-module hover:underline">
          Logic
        </Link>{' '}
        for decidability and the halting problem,{' '}
        <Link href="/linear-algebra" className="text-module hover:underline">
          Linear Algebra
        </Link>{' '}
        for eigenvalues and matrix powers,{' '}
        <Link href="/number-theory" className="text-module hover:underline">
          Number Theory
        </Link>{' '}
        for the Fibonacci numbers, and{' '}
        <Link href="/abc-conjecture" className="text-module hover:underline">
          abc Conjecture
        </Link>{' '}
        for the December 2026 announcement that also covers this problem.
      </p>
    </ModuleOverviewLayout>
  );
}
