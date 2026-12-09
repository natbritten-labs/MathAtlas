import { ModuleLink } from '@/components/shared/ModuleLink';
import type { Metadata } from 'next';
import { ModuleOverviewLayout } from '@/components/shared/ModuleOverviewLayout';
import { AbcIcon } from '@/components/shared/ModuleIcons';
import { ABC_PAGES } from '@/lib/abc-conjecture-config';
import { demoCount, getModule } from '@/lib/modules';
import { moduleShareMetadata } from '@/lib/share/metadata';

export const metadata: Metadata = {
  title: 'abc Conjecture | MathAtlas',
  description:
    'The abc conjecture computed live: the radical, quality and hits, every hit up to two million, the record triples recomputed, Mason–Stothers for polynomials, Fermat’s Last Theorem and Fermat–Catalan, perfect powers, the Frey curve and Szpiro’s conjecture, Wieferich primes, the proved bounds, the search, the exceptional set, inter-universal Teichmüller theory and where the problem stands.',
  keywords: [
    'abc conjecture',
    'radical of an integer',
    'abc triples',
    'abc hits',
    'quality of an abc triple',
    'Oesterlé–Masser conjecture',
    'Mason–Stothers theorem',
    'Fermat’s Last Theorem',
    'Fermat–Catalan conjecture',
    'Catalan’s conjecture',
    'Mihăilescu',
    'Hall’s conjecture',
    'powerful numbers',
    'Frey curve',
    'Szpiro’s conjecture',
    'conductor of an elliptic curve',
    'Tate’s algorithm',
    'Wieferich primes',
    'Stewart–Yu',
    'ABC@Home',
    'exceptional set',
    'inter-universal Teichmüller theory',
    'Mochizuki',
    'Scholze–Stix',
  ],
  ...moduleShareMetadata('abc-conjecture'),
};

export default function AbcConjectureOverview() {
  return (
    <ModuleOverviewLayout
      name="abc Conjecture"
      route="/abc-conjecture"
      accentColor="violet"
      icon={<AbcIcon size={64} />}
      pages={ABC_PAGES}
    >
      <p className="text-lg text-foreground/80">
        Take two whole numbers with no common factor and add them: 2 + 6,436,341 = 6,436,343. Adding is easy, and
        there is no reason for the prime factors of the sum to have anything to do with the prime factors of the parts.
        Yet the second number is 3¹⁰ · 109 and the sum is 23⁵, so the three numbers between them use only the primes
        2, 3, 23 and 109, whose product is far smaller than the sum. The abc conjecture, stated by Joseph Oesterlé and
        David Masser in 1985, says this can only happen to a limited degree: for every ε &gt; 0, c is less than
        rad(abc)<sup>1+ε</sup> for all but finitely many triples. It would give short proofs of Fermat’s Last Theorem for
        large exponents, of Mordell’s conjecture and of dozens of other results, and it is still open. This module
        computes it through <strong>{demoCount(getModule('abc-conjecture'))} interactive demonstrations</strong>: factor
        sums with every prime in colour, find every hit up to two million and recompute the records, prove the
        polynomial version, build the Frey curve of a triple, search for Wieferich primes, set the proved bounds against
        the data, count the exceptional triples against the newest theorems, and see where the problem stood at the end
        of 2026.
      </p>
      <p className="text-sm text-muted-foreground mt-3">
        See also:{' '}
        <ModuleLink href="/number-theory">
          Number Theory
        </ModuleLink>{' '}
        for primes, factoring and modular arithmetic,{' '}
        <ModuleLink href="/p-adic-numbers">
          p-adic Numbers
        </ModuleLink>{' '}
        for measuring divisibility one prime at a time,{' '}
        <ModuleLink href="/birch-swinnerton-dyer">
          Birch and Swinnerton-Dyer
        </ModuleLink>{' '}
        for elliptic curves, conductors and bad primes,{' '}
        <ModuleLink href="/langlands-program">
          Langlands Program
        </ModuleLink>{' '}
        for modularity and the actual proof of Fermat’s Last Theorem, and{' '}
        <ModuleLink href="/riemann-hypothesis">
          Riemann Hypothesis
        </ModuleLink>{' '}
        for a problem about primes whose proof was released in Lean and certified in November 2026.
      </p>
    </ModuleOverviewLayout>
  );
}
