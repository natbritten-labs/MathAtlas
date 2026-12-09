import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { DiophantineApproximationPageLayout } from '@/components/DiophantineApproximation/DiophantineApproximationPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { FractionSweep } from '@/components/DiophantineApproximation/Closeness/FractionSweep';
import { OneDenominator } from '@/components/DiophantineApproximation/Closeness/OneDenominator';
import { Pigeonhole } from '@/components/DiophantineApproximation/Closeness/Pigeonhole';

export const metadata: Metadata = {
  title: 'How Close Can a Fraction Get? | Diophantine Approximation | MathAtlas',
  description:
    'Sweep the denominators q and watch |α − p/q| against 1/q² for π, √2, φ, e and ∛2, one denominator at a time and all at once, then run Dirichlet’s pigeonhole argument that guarantees infinitely many fractions inside 1/q².',
};

const link = 'text-module hover:underline';

export default function HowCloseCanAFractionGetPage() {
  return (
    <DiophantineApproximationPageLayout slug="how-close-can-a-fraction-get">
      <PageHeader title="How Close Can a Fraction Get?" theme="teal">
        <p>
          Every real number can be approximated by fractions as closely as you like: chop its decimal expansion and 3.14159 = 314159/100000. But that
          fraction pays for its accuracy with a huge denominator. The real question is how close p/q can get for the size of q. With denominator q the
          fractions are spaced 1/q apart, so some p/q is always within 1/(2q). Diophantine approximation is about doing much better than that, and about
          which numbers allow it.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="One Denominator at a Time"
          theme="teal"
          description={
            <p>
              Pick a number and a denominator. The upper strip shows the fractions k/q around it; the lower strip magnifies the picture q times, so the
              rose band, Dirichlet’s target of 1/q², stays the same size.
            </p>
          }
        />
        <ClientOnly minHeight={430}>
          <OneDenominator />
        </ClientOnly>
        <DeepDive title="What a typical denominator gives" accentColor="teal">
          <p>
            For a single q, the distance from qα to the nearest whole number, written ‖qα‖, can be anything from 0 to ½. For an irrational α the values
            ‖qα‖ are spread evenly over [0, ½] as q varies (Weyl’s equidistribution theorem, 1916), so on average ‖qα‖ is about ¼ and the nearest
            fraction is about 1/(4q) away. In units of 1/q² that is q/4, which is why most denominators miss the band by a wider and wider margin.
          </p>
          <p>
            To land in the band, q needs ‖qα‖ &lt; 1/q, an event of probability about 2/q for a randomly chosen α. The sum of 2/q diverges, which
            suggests infinitely many hits for a typical α. Dirichlet’s theorem shows there are infinitely many for every irrational α, with no
            probability involved.
          </p>
        </DeepDive>
      </section>

      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Every Denominator at Once"
          theme="teal"
          description={
            <p>
              Now take every q up to Q and plot q²·|α − p/q| for the nearest fraction, on a log scale. Dots below the rose line beat 1/q². The teal
              dots are the records: each comes closer to α, relative to q, than every smaller denominator.
            </p>
          }
        />
        <ClientOnly minHeight={470}>
          <FractionSweep />
        </ClientOnly>
        <DeepDive title="Dirichlet’s theorem, and why rationals fail it" accentColor="teal">
          <p>
            <strong>Dirichlet’s approximation theorem</strong> (1842): if α is irrational, there are infinitely many fractions p/q with |α − p/q| &lt;
            1/q². The records in the plot are the convergents of α’s continued fraction, which always satisfy this; see{' '}
            <Link href="/diophantine-approximation/continued-fractions" className={link}>
              Continued Fractions and Best Approximations
            </Link>
            .
          </p>
          <p>
            For a rational α = a/b the theorem fails. If p/q ≠ a/b then |a/b − p/q| = |aq − bp|/(bq) ≥ 1/(bq), since aq − bp is a non-zero
            integer. That is less than 1/q² only when q &lt; b, so a rational number has only finitely many such approximations. The theorem therefore
            characterises the irrationals: α is irrational exactly when |α − p/q| &lt; 1/q² has infinitely many solutions. Every irrationality proof in{' '}
            <Link href="/diophantine-approximation/irrationality-measures" className={link}>
              Irrationality Measures
            </Link>{' '}
            uses this idea: an integer that is not zero is at least 1.
          </p>
          <p>
            The exponent 2 is right for almost every number. Whether a given number allows a better exponent, |α − p/q| &lt; 1/q<sup>μ</sup> with μ &gt;
            2 infinitely often, is the subject of{' '}
            <Link href="/diophantine-approximation/liouville-numbers" className={link}>
              Liouville Numbers
            </Link>{' '}
            and{' '}
            <Link href="/diophantine-approximation/thue-siegel-roth" className={link}>
              Thue, Siegel and Roth
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      <section className="mt-12 space-y-4">
        <SectionHeader
          title="The Pigeonhole Proof"
          theme="teal"
          description={
            <p>
              Dirichlet’s proof fits in a picture. Mark the fractional parts of 0·α, 1·α, …, Q·α: that is Q + 1 points in Q boxes, so two share a box.
              Their difference gives a q ≤ Q with ‖qα‖ &lt; 1/Q.
            </p>
          }
        />
        <ClientOnly minHeight={500}>
          <Pigeonhole />
        </ClientOnly>
        <DeepDive title="From one box to infinitely many fractions" accentColor="teal">
          <p>
            Suppose iα and jα, with i &lt; j ≤ Q, have fractional parts in the same box of width 1/Q. Then (j − i)α is within 1/Q of a whole number p,
            so with q = j − i we get |qα − p| &lt; 1/Q, and dividing by q, |α − p/q| &lt; 1/(qQ) ≤ 1/q², because q ≤ Q.
          </p>
          <p>
            One fraction is not yet infinitely many. But for irrational α no fraction is exact, so |qα − p| is some positive number. Choose a new Q
            larger than 1 over it: the pigeonhole gives a fraction with |q′α − p′| &lt; 1/Q, strictly better than the old one, so it is new. Repeat
            forever.
          </p>
          <p>
            The same argument works for several numbers at once. For α₁, …, αₙ, split the unit cube into Qⁿ boxes and place Qⁿ + 1 points: some q ≤ Qⁿ
            puts every qαᵢ within 1/Q of a whole number. That is the starting point of{' '}
            <Link href="/diophantine-approximation/the-subspace-theorem" className={link}>
              The Subspace Theorem
            </Link>{' '}
            and{' '}
            <Link href="/diophantine-approximation/littlewoods-conjecture" className={link}>
              Littlewood’s Conjecture
            </Link>
            . The proof is not constructive in any useful sense: it says a pair exists without saying where. Continued fractions find the good
            fractions directly.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="teal">
        <ul className="space-y-2 text-sm">
          <li>With denominator q some fraction is within 1/(2q) of α, and a typical q does about that well.</li>
          <li>Dirichlet (1842): every irrational α has infinitely many fractions with |α − p/q| &lt; 1/q². A rational number has only finitely many.</li>
          <li>The proof is the pigeonhole principle: Q + 1 fractional parts in Q boxes of width 1/Q.</li>
          <li>The record-setting denominators are the convergents of α’s continued fraction.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/diophantine-approximation/continued-fractions" className={link}>
            Continued Fractions and Best Approximations
          </Link>{' '}
          for the algorithm that finds the records,{' '}
          <Link href="/diophantine-approximation/the-golden-ratio-is-hardest" className={link}>
            The Golden Ratio Is Hardest
          </Link>{' '}
          for how much the 1/q² can be improved, and{' '}
          <Link href="/diophantine-approximation/metric-theory" className={link}>
            Almost Every Number
          </Link>{' '}
          for what happens to a number picked at random.
        </p>
      </SummaryCard>
    </DiophantineApproximationPageLayout>
  );
}
