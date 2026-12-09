import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { SkolemProblemPageLayout } from '@/components/SkolemProblem/SkolemProblemPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { NearMisses } from '@/components/SkolemProblem/Baker/NearMisses';
import { BakerHorizon } from '@/components/SkolemProblem/Baker/BakerHorizon';
import { OrderClassifier } from '@/components/SkolemProblem/Baker/OrderClassifier';

export const metadata: Metadata = {
  title: 'Orders Up to Four | The Skolem Problem | MathAtlas',
  description:
    'A dominant complex-conjugate pair makes a zero depend on how close an angle comes to a target. Watch the near misses, turn Baker’s theorem on linear forms in logarithms into a search horizon, and classify recurrences of order up to four by the method that decides them.',
};

const LINK = 'text-module hover:underline';

export default function OrdersUpToFourPage() {
  return (
    <SkolemProblemPageLayout slug="orders-up-to-four">
      <PageHeader title="Orders Up to Four" theme="amber">
        <p>
          Berstel’s sequence has a complex pair of roots λ and λ̄ of modulus about 1.757 and a smaller real root, about 1.296. The pair dominates, and it contributes
          2|c||λ|ⁿcos(nθ + φ), a term that swings through zero over and over. A zero of u(n) needs the cosine to be small enough for the smaller root to cancel
          what is left, which means nθ + φ must come exponentially close to an odd multiple of π/2. How close can it come? Alan Baker’s theorem on linear forms in
          logarithms (1966) gives a lower bound, and with it Maurice Mignotte, Tarlok Shorey and Robert Tijdeman (1984) and, independently, Nikolai Vereshchagin
          (1985) decided the Skolem Problem for every real sequence of order up to 4.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="Near Misses"
          theme="amber"
          description={
            <p>
              For each n, how many digits the cosine sheds, against how many a zero would need. The requirement grows in a straight line; the cosine comes close only
              occasionally, and only polynomially close.
            </p>
          }
        />
        <ClientOnly minHeight={600}>
          <NearMisses />
        </ClientOnly>
        <DeepDive title="From a zero to a linear form in logarithms" accentColor="amber">
          <p>
            Write the dominant root as λ = |λ|e<sup>iθ</sup> and its coefficient as c = |c|e<sup>iφ</sup>. Then cos(nθ + φ) = 0 exactly when e<sup>2i(nθ + φ)</sup> = −1,
            that is, when (λ/λ̄)ⁿ·(c/c̄) = −1. Taking logarithms, the distance from nθ + φ to the nearest odd multiple of π/2 is, up to a factor 2, the size of
          </p>
          <p className="text-center font-mono">Λ = n·log(λ/λ̄) + log(c/c̄) − (2k + 1)·log(−1),</p>
          <p>
            a linear combination with integer coefficients of logarithms of three algebraic numbers. Baker’s theorem says that such a combination, if it is not
            zero, satisfies |Λ| &gt; B<sup>−C</sup>, where B is the largest coefficient (here about n) and C depends only on the degrees and heights of the algebraic
            numbers, and can be computed. The sequence needs |Λ| below a constant times ρⁿ. An exponential beats a power, so zeros can only occur below an explicit
            bound. The theory behind the inequality is in{' '}
            <Link href="/diophantine-approximation/linear-forms-in-logarithms" className={LINK}>
              Linear Forms in Logarithms
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Baker’s Horizon"
          theme="amber"
          description={
            <p>
              Turn the lower bound into a search horizon: past the point where n·ln(1/ρ) overtakes C·ln n, no zero is possible. Slide C through the range real constants
              live in and compare the horizon with where the zeros actually stop.
            </p>
          }
        />
        <ClientOnly minHeight={540}>
          <BakerHorizon />
        </ClientOnly>
        <DeepDive title="Baker, Matveev and the size of C" accentColor="amber">
          <p>
            Baker proved the first effective lower bounds for linear forms in several logarithms in a series of papers from 1966 to 1968, and received the Fields Medal
            in 1970 for this work. Later refinements made the constants explicit: Baker and Gisbert Wüstholz (1993) and E. M. Matveev (Izvestiya: Mathematics 64,
            2000), whose bound is the one most used in practice. For forms in three logarithms of algebraic numbers of small degree it gives constants of very
            roughly 10¹⁰ to 10¹⁵. For Berstel’s sequence that puts the horizon between about 10¹² and 10¹⁷ terms: finite, but far beyond a
            term-by-term search in a browser.
          </p>
          <p>
            That does not matter for decidability: a computable horizon means a finite search. It does matter for practice. The usual remedy is a reduction step,
            going back to Baker and Davenport (1969), that uses continued fractions to cut a huge bound down to one a computer can search. On the complexity side,
            Bacik, Ouaknine and Worrell (SODA 2026) showed that the Skolem Problem at order up to 4 lies in coRP, a class of problems solved by randomised
            polynomial-time algorithms whose errors all go one way.
          </p>
        </DeepDive>
      </section>

      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Which Case Is This?"
          theme="amber"
          description={
            <p>
              Build a recurrence of order up to 5 and see which argument decides it: a threshold, Baker’s theorem, Baker at a p-adic place, or a split into
              subsequences. At order 5 one configuration falls through every case.
            </p>
          }
        />
        <ClientOnly minHeight={560}>
          <OrderClassifier />
        </ClientOnly>
        <DeepDive title="The case analysis" accentColor="amber">
          <p>
            The method works whenever at most three roots share the largest modulus. With one real root it is the threshold of{' '}
            <Link href="/skolem-problem/dominant-roots" className={LINK}>
              Dominant Roots
            </Link>
            ; with a conjugate pair it is Baker’s theorem; with a pair and a real root on one circle, a geometric argument going back to Beukers and Tijdeman reduces
            the closeness again to two-term expressions that Baker’s theorem controls. When four roots tie in modulus, the trick is to change the absolute value:
            at a prime p, the roots have p-adic absolute values too, read off the Newton polygon of the characteristic polynomial, and if at most two roots are
            largest there, the p-adic version of Baker’s theorem runs the same argument. The 2026 survey of Bacik, Karimov, Luca, Nieuwveld, Ouaknine, Purser and
            Worrell calls the sequences covered by one of these two conditions the MSTV class.
          </p>
          <p>
            For order up to 3 every non-degenerate algebraic sequence is in the class, since it has at most three roots. At order 4 Mignotte, Shorey and Tijdeman
            (J. reine angew. Math. 349, 1984) and Vereshchagin (Mat. Zametki 38, 1985) handled real sequences; Bacik (TheoretiCS 4, 2025) proved that every
            non-degenerate sequence with four distinct roots has a suitable place, completing order 4 over the algebraic numbers. Degenerate sequences split into
            non-degenerate pieces first. At order 5 a non-degenerate sequence can escape both conditions, with four roots tied in modulus and at least three tied at
            every prime: the subject of{' '}
            <Link href="/skolem-problem/the-order-five-wall" className={LINK}>
              The Order-Five Wall
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="amber">
        <ul className="space-y-2 text-sm">
          <li>With a dominant complex pair, u(n) ≈ 2|c||λ|ⁿcos(nθ + φ), and a zero needs nθ + φ exponentially close to an odd multiple of π/2.</li>
          <li>That distance is a linear form in logarithms of algebraic numbers, and Baker’s theorem bounds it below by a power of n.</li>
          <li>An exponential beats a power, so zeros stop at a computable horizon: finite, though astronomically far with explicit constants.</li>
          <li>With at most three dominant roots, or a prime where at most two roots dominate, the same argument works: this decides every sequence of order up to 4.</li>
          <li>Order 5 allows a configuration where neither condition holds.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/diophantine-approximation/linear-forms-in-logarithms" className={LINK}>
            Linear Forms in Logarithms
          </Link>{' '}
          for Baker’s theorem itself,{' '}
          <Link href="/skolem-problem/dominant-roots" className={LINK}>
            Dominant Roots
          </Link>{' '}
          for the case with no tie, and{' '}
          <Link href="/skolem-problem/the-order-five-wall" className={LINK}>
            The Order-Five Wall
          </Link>{' '}
          for where the method stops.
        </p>
      </SummaryCard>
    </SkolemProblemPageLayout>
  );
}
