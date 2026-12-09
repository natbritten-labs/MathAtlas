import { ModuleLink } from '@/components/shared/ModuleLink';
import type { Metadata } from 'next';
import { ModuleOverviewLayout } from '@/components/shared/ModuleOverviewLayout';
import { DiophantineIcon } from '@/components/shared/ModuleIcons';
import { DIOPHANTINE_PAGES } from '@/lib/diophantine-approximation-config';
import { demoCount, getModule } from '@/lib/modules';
import { moduleShareMetadata } from '@/lib/share/metadata';

export const metadata: Metadata = {
  title: 'Diophantine Approximation | MathAtlas',
  description:
    'How closely can fractions approach an irrational number? Computed live in exact arithmetic: Dirichlet’s theorem, continued fractions and best approximations, Farey sequences, Ford circles and the Stern–Brocot tree, Hurwitz and the Markov numbers, Liouville numbers, Thue–Siegel–Roth, ineffectivity, Thue equations, Baker’s linear forms in logarithms, the subspace theorem, irrationality measures, the metric theory, Littlewood’s conjecture and where the subject stands.',
  keywords: [
    'Diophantine approximation',
    'Dirichlet’s approximation theorem',
    'continued fractions',
    'best rational approximation',
    'convergents and semiconvergents',
    'Farey sequence',
    'Ford circles',
    'Stern–Brocot tree',
    'Hurwitz’s theorem',
    'Markov numbers',
    'Lagrange spectrum',
    'badly approximable numbers',
    'Liouville numbers',
    'transcendental numbers',
    'Thue–Siegel–Roth theorem',
    'Roth’s theorem',
    'ineffective results',
    'Thue equations',
    'Baker’s theorem',
    'linear forms in logarithms',
    'Schmidt subspace theorem',
    'LLL lattice reduction',
    'irrationality measure',
    'Apéry’s theorem',
    'Khintchine’s theorem',
    'Gauss–Kuzmin distribution',
    'Duffin–Schaeffer conjecture',
    'Littlewood conjecture',
  ],
  ...moduleShareMetadata('diophantine-approximation'),
};

export default function DiophantineApproximationOverview() {
  return (
    <ModuleOverviewLayout
      name="Diophantine Approximation"
      route="/diophantine-approximation"
      accentColor="teal"
      icon={<DiophantineIcon size={64} />}
      pages={DIOPHANTINE_PAGES}
    >
      <p className="text-lg text-foreground/80">
        355/113 agrees with π to six decimal places, though its denominator has only three digits. Some numbers have
        fractions that close in on them like that, and some do not: the golden ratio is the hardest number of all to
        approximate, and the cube root of 2 behaves like a typical number, though nobody knows whether the terms of its
        continued fraction stay bounded. Diophantine approximation asks how close p/q can come to a given α for the size of
        q, and finds that the answer tells you what kind of number α is. It produced the first transcendental numbers,
        the proof that x³ − 2y³ = m has only finitely many solutions, and two Fields Medals, and its central theorem,
        Roth’s, has a famous flaw: it says the exceptions are finite in number but gives no way to find the last one.
        This module computes it all through{' '}
        <strong>{demoCount(getModule('diophantine-approximation'))} interactive demonstrations</strong>, in exact
        arithmetic with constants to hundreds of certain digits: continued fractions and best approximations, Ford
        circles and the Stern–Brocot tree, the Markov numbers, the exponent race from Liouville to Roth, Thue
        equations solved completely, Baker’s method, lattice reduction, Apéry’s proof for ζ(3), random numbers against
        the metric theory, Littlewood’s conjecture, and the unverified claims of December 2026.
      </p>
      <p className="text-sm text-muted-foreground mt-3">
        See also:{' '}
        <ModuleLink href="/number-theory">
          Number Theory
        </ModuleLink>{' '}
        for Euclid’s algorithm and the basics of continued fractions,{' '}
        <ModuleLink href="/abc-conjecture">
          abc Conjecture
        </ModuleLink>{' '}
        for a conjecture that would make several of these results effective,{' '}
        <ModuleLink href="/p-adic-numbers">
          p-adic Numbers
        </ModuleLink>{' '}
        for the distances in Ridout’s theorem and the p-adic Littlewood conjecture,{' '}
        <ModuleLink href="/real-analysis">
          Real Analysis
        </ModuleLink>{' '}
        for limits, series and measure zero, and{' '}
        <ModuleLink href="/fractals">
          Fractals
        </ModuleLink>{' '}
        for sets of fractional dimension like the badly approximable numbers.
      </p>
    </ModuleOverviewLayout>
  );
}
