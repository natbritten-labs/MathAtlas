import { ModuleLink } from '@/components/shared/ModuleLink';
import type { Metadata } from 'next';
import { ModuleOverviewLayout } from '@/components/shared/ModuleOverviewLayout';
import { SkolemRoom } from '@/components/SkolemProblem/Room/SkolemRoom';
import { SkolemIcon } from '@/components/shared/ModuleIcons';
import { SKOLEM_PAGES } from '@/lib/skolem-problem-config';
import { demoCount, getModule } from '@/lib/modules';
import { moduleSearchTitle, moduleShareMetadata } from '@/lib/share/metadata';

export const metadata: Metadata = {
  title: moduleSearchTitle('skolem-problem'),
  description:
    'Choose a linear recurrence and search its terms for a zero. Explore how the roots of its characteristic polynomial shape the sequence.',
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
      room={<SkolemRoom />}
    >
      <p className="text-lg text-foreground/80">
        Start with a few whole numbers and a rule like “each new term is twice the last, minus four times the one before, plus
        four times the one before that”. The terms swing up and down, growing all the while. Does one of them ever equal zero?
        This is the Skolem problem, and for all its simplicity it resisted every attempt at an algorithm for ninety years. In 1934 Thoralf
        Skolem proved that the zeros form a finite set together with finitely many arithmetic progressions, but his proof gives
        no way to find the last isolated zero. Published methods settle the question for rules that look back at most
        four terms. In 2007 Terence Tao called it “faintly outrageous” that the general problem was still open. In December 2026 a proof written in Lean, where a
        computer checks every step, covered every order; it has passed an independent check and is not yet refereed. This module computes it all through{' '}
        <strong>{demoCount(getModule('skolem-problem'))} interactive demonstrations</strong>, in exact arithmetic: zero searches
        that prove there is nothing up to n, characteristic roots and closed forms, an exact test for degeneracy, the p-adic proof
        with Strassmann’s theorem, dominant roots, Baker’s bounds, the order-five wall, Berstel’s six zeros, positivity, matrix
        orbits, loop termination, certificates that a list of zeros is complete, and the bound in the December 2026 proof.
      </p>
      <p className="text-sm text-muted-foreground mt-3">
        See also:{' '}
        <ModuleLink href="/diophantine-approximation">
          Diophantine Approximation
        </ModuleLink>{' '}
        for Baker’s theorem, the subspace theorem and ineffective results,{' '}
        <ModuleLink href="/p-adic-numbers">
          p-adic Numbers
        </ModuleLink>{' '}
        for the numbers behind the proof,{' '}
        <ModuleLink href="/computational-complexity">
          Computational Complexity
        </ModuleLink>{' '}
        and{' '}
        <ModuleLink href="/logic">
          Logic
        </ModuleLink>{' '}
        for decidability and the halting problem,{' '}
        <ModuleLink href="/linear-algebra">
          Linear Algebra
        </ModuleLink>{' '}
        for eigenvalues and matrix powers,{' '}
        <ModuleLink href="/number-theory">
          Number Theory
        </ModuleLink>{' '}
        for the Fibonacci numbers, and{' '}
        <ModuleLink href="/abc-conjecture">
          abc Conjecture
        </ModuleLink>{' '}
        for the December 2026 announcement that also covers this problem.
      </p>
    </ModuleOverviewLayout>
  );
}
