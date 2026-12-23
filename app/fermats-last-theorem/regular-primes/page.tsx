import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { FermatPageLayout } from '@/components/Fermat/FermatPageLayout';
import { LINK, Part, Prose } from '@/components/Fermat/shared/Part';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula, Theorem } from '@/components/ProofTechniques/shared/Proof';
import { BernoulliTable } from '@/components/Fermat/RegularPrimes/BernoulliTable';
import { RegularityTest } from '@/components/Fermat/RegularPrimes/RegularityTest';
import { IrregularShare } from '@/components/Fermat/RegularPrimes/IrregularShare';

export const metadata: Metadata = {
  title: 'Regular Primes | Fermat’s Last Theorem | MathAtlas',
  description: 'Kummer’s theorem settles every regular prime exponent. Compute Bernoulli numbers exactly, run his test on any prime up to 6000, and measure how often it fails.',
};

export default function RegularPrimesPage() {
  return (
    <FermatPageLayout slug="regular-primes">
      <PageHeader title="Regular Primes" theme="emerald">
        <p>
          Ernst Kummer knew that unique factorisation fails for most primes p. He also saw that it does not have to hold. It is enough that p does not divide the class number. He called such primes regular, proved
          Fermat’s Last Theorem for all of them, and found a test that needs nothing but a famous sequence of fractions.
        </p>
      </PageHeader>

      <Part
        title="The Bernoulli Numbers"
        intro="These fractions turn up in formulas for sums of powers such as 1² + 2² + … + n². Slide through them. A red numerator is divisible by a prime that it makes irregular."
        demo={<BernoulliTable />}
        minHeight={820}
      >
        <Theorem accent="emerald" name="Kummer, 1850">
          An odd prime p is regular exactly when it divides none of the numerators of B₂, B₄, …, B<sub>p−3</sub>. If p is regular, then xᵖ + yᵖ = zᵖ has no solutions in positive whole numbers.
        </Theorem>
        <Prose>
          The Bernoulli numbers begin 1/6, −1/30, 1/42, −1/30, 5/66, −691/2730. The first to spoil a prime below 100 is B₃₂, whose numerator is 37 times 208,360,028,141.
        </Prose>
      </Part>

      <Part
        title="Test a Prime"
        intro="Each cell is one Bernoulli number reduced modulo p. If none is 0, the prime is regular and its exponent is settled. Type a prime or step through them."
        demo={<RegularityTest />}
        minHeight={620}
      >
        <DeepDive title="Why regularity rescues the proof" accentColor="emerald">
          <p>
            Suppose xᵖ + yᵖ = zᵖ and p divides none of the three. The factors x + ζᵏy have no common factor, even among ideal numbers, and their product is the p-th power zᵖ. So each factor is the p-th power of
            an ideal number. If p does not divide the class number, that ideal number is an actual one, and
          </p>
          <Formula>x + ζy = unit · αᵖ</Formula>
          <p>
            for a cyclotomic integer α. Comparing the two sides modulo p then gives a contradiction after a short calculation. When p divides one of x, y, z the argument is a descent on powers of 1 − ζ, as it is for cubes, and it needs one more fact about
            regular primes: a unit that is a whole number modulo p is the p-th power of a unit. That fact is now called Kummer’s lemma.
          </p>
        </DeepDive>
        <DeepDive title="What an irregular pair knows" accentColor="emerald">
          <p>
            When p divides the numerator of B₂ₖ, the class number is divisible by p, and the index 2k says which part of the class group is responsible. Jacques Herbrand proved half of this in 1932. Kenneth Ribet proved the other
            half in 1976, by building the missing number field from a congruence between modular forms. Ten years later Ribet used congruences between modular forms again, in the step that ties{' '}
            <Link href="/fermats-last-theorem/the-frey-curve" className={LINK}>
              the Frey curve
            </Link>{' '}
            to Fermat’s Last Theorem.
          </p>
        </DeepDive>
      </Part>

      <Part
        title="How Many Primes Fail?"
        intro="Run the test on prime after prime. The red line is the share of irregular primes so far. The dashed line is a prediction from treating each divisibility as chance."
        demo={<IrregularShare />}
        minHeight={860}
      >
        <Prose>
          Something odd is going on here. Johan Jensen proved in 1915 that infinitely many primes are irregular. For regular primes, which seem to be the majority, no such proof exists. In principle there could be a last one. Carl
          Ludwig Siegel proposed the share 1/√e for regular primes in 1964, and it is still a conjecture as of December 2026. So Kummer’s theorem, for all its reach, is not known to settle infinitely many prime exponents.
        </Prose>
      </Part>

      <SummaryCard title="Key Takeaways" theme="emerald">
        <ul className="space-y-2 text-sm">
          <li>A prime p is regular if it does not divide the class number of the numbers built from p-th roots of 1.</li>
          <li>Kummer proved Fermat’s Last Theorem for every regular prime exponent.</li>
          <li>The test asks whether p divides the numerators of the Bernoulli numbers up to index p − 3.</li>
          <li>Below 100 only 37, 59 and 67 are irregular.</li>
          <li>About 39% of primes appear to be irregular. Infinitely many are, and the same is not known for regular primes.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/fermats-last-theorem/when-factoring-fails" className={LINK}>
            When Factoring Fails
          </Link>{' '}
          for class numbers, and <ModuleLink href="/riemann-hypothesis">The Riemann Hypothesis</ModuleLink> for the zeta function, whose values at even numbers are Bernoulli numbers times powers of π.
        </p>
      </SummaryCard>
    </FermatPageLayout>
  );
}
