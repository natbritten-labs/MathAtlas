import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { DiophantineApproximationPageLayout } from '@/components/DiophantineApproximation/DiophantineApproximationPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { CFExpansion } from '@/components/DiophantineApproximation/ContinuedFractions/CFExpansion';
import { ConvergentsClosingIn } from '@/components/DiophantineApproximation/ContinuedFractions/ConvergentsClosingIn';
import { BestApproximations } from '@/components/DiophantineApproximation/ContinuedFractions/BestApproximations';

export const metadata: Metadata = {
  title: 'Continued Fractions and Best Approximations | Diophantine Approximation | MathAtlas',
  description:
    'Expand π, e, ∛2, ζ(3) and log 2 to two thousand certified digits and check them against the OEIS, watch the convergents close in from alternate sides within 1/q², and find the best approximations of the first and second kind, semiconvergents included, by brute force.',
};

const link = 'text-module hover:underline';

export default function ContinuedFractionsPage() {
  return (
    <DiophantineApproximationPageLayout slug="continued-fractions">
      <PageHeader title="Continued Fractions and Best Approximations" theme="teal">
        <p>
          The continued fraction of α is what Euclid’s algorithm does to a number that is not a fraction: take the whole part, flip what is left over,
          and repeat. The whole parts are the partial quotients, α = [a₀; a₁, a₂, …], and cutting the expansion short gives the convergents pₙ/qₙ.
          The basics, from Euclid’s algorithm to the recurrences, are in{' '}
          <Link href="/number-theory/continued-fractions" className={link}>
            Number Theory: Continued Fractions
          </Link>
          . This lesson computes expansions to thousands of certain terms and asks in what sense the convergents are the best fractions there are.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="Thousands of Certain Terms"
          theme="teal"
          description={
            <p>
              A double holds about 16 digits, enough for a dozen or so partial quotients of π before the arithmetic invents the rest. Here each constant
              is computed in exact integer arithmetic, and every term shown is guaranteed.
            </p>
          }
        />
        <ClientOnly minHeight={560}>
          <CFExpansion />
        </ClientOnly>
        <DeepDive title="Certifying a continued fraction" accentColor="teal">
          <p>
            Each constant is computed as an interval [lo, hi]/10ᵈ that certainly contains it: π by Machin’s formula, e by its factorial series, log 2 as
            2·artanh(1/3), ζ(3) by the series Apéry used, and roots by Newton’s method on integers. The numbers whose expansion begins [a₀; a₁, …, aₙ]
            form an interval, so if both ends of [lo, hi] share the first n partial quotients, so does the constant. The expansion stops at the first
            disagreement.
          </p>
          <p>
            How many terms do d digits buy? For almost every number the answer is about 0.97·d. This is Lochs’s theorem (Gustav Lochs, 1964): the
            constant is 6·log 2·log 10/π² ≈ 0.9702. Numbers with small partial quotients, like √2 and φ, give more terms per digit; e, whose partial
            quotients grow, gives fewer. The typical size of the partial quotients is in{' '}
            <Link href="/diophantine-approximation/metric-theory" className={link}>
              Almost Every Number
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Closing In From Both Sides"
          theme="teal"
          description={
            <p>
              Each convergent lands on the opposite side of α from the one before, and every one is within 1/q² of α. On a log–log plot the rose line
              1/q² has slope −2, and the convergents walk down beneath it.
            </p>
          }
        />
        <ClientOnly minHeight={560}>
          <ConvergentsClosingIn />
        </ClientOnly>
        <DeepDive title="How close the convergents are, and Legendre’s criterion" accentColor="teal">
          <p>
            Write αₙ₊₁ = [aₙ₊₁; aₙ₊₂, …] for the tail of the expansion. Then exactly
          </p>
          <p className="text-center font-mono">qₙ²·|α − pₙ/qₙ| = 1 / (αₙ₊₁ + qₙ₋₁/qₙ),</p>
          <p>
            which lies between 1/(aₙ₊₁ + 2) and 1/aₙ₊₁. So the error is controlled by the next partial quotient: a large aₙ₊₁ means pₙ/qₙ is unusually
            good. π’s 292 makes 355/113 about 1/(292·113²) from π. It also gives the bounds 1/(qₙ(qₙ + qₙ₊₁)) &lt; |α − pₙ/qₙ| &lt; 1/(qₙqₙ₊₁), and the
            sign alternates because pₙqₙ₋₁ − pₙ₋₁qₙ = (−1)ⁿ⁻¹.
          </p>
          <p>
            The converse is <strong>Legendre’s criterion</strong> (Adrien-Marie Legendre, Essai sur la théorie des nombres, 1798): if |α − p/q| &lt;
            1/(2q²), then p/q is a convergent of α. The factor ½ cannot be removed, but almost: Theodor Vahlen proved in 1895 that of any two
            consecutive convergents at least one satisfies |α − p/q| &lt; 1/(2q²). A convergent can fail Legendre’s bound only when the next partial
            quotient is 1, as e’s often are. Legendre’s criterion is what lets the searches in{' '}
            <Link href="/diophantine-approximation/thue-siegel-roth" className={link}>
              Thue, Siegel and Roth
            </Link>{' '}
            check only convergents beyond a small range of q, and reach denominators with a hundred digits.
          </p>
        </DeepDive>
      </section>

      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Two Kinds of Best"
          theme="teal"
          description={
            <p>
              A fraction is a best approximation of the first kind if no fraction with a smaller denominator is closer to α, and of the second kind if no
              smaller q makes |qα − p| smaller. Find both by trying every q, and compare with what the continued fraction predicts.
            </p>
          }
        />
        <ClientOnly minHeight={560}>
          <BestApproximations />
        </ClientOnly>
        <DeepDive title="Convergents, semiconvergents and which are best" accentColor="teal">
          <p>
            Between two convergents pₙ₋₂/qₙ₋₂ and pₙ/qₙ lie the semiconvergents (pₙ₋₂ + k·pₙ₋₁)/(qₙ₋₂ + k·qₙ₋₁) for 0 &lt; k &lt; aₙ; at k = aₙ the
            formula gives pₙ/qₙ itself. For π the convergents 3/1 and 333/106 are joined through 25/8, 47/15, 69/22 and on to 311/99, and π’s 292 puts
            291 semiconvergents between 333/106 and 103993/33102. The first gap, between 1/0 and 22/7, holds 4/1, 7/2, 10/3, 13/4, 16/5 and 19/6.
          </p>
          <p>
            The best approximations of the second kind are exactly the convergents, a theorem going back to Lagrange (1770); this is the ringed list
            in the demo. The best approximations of the first kind are the convergents together with those semiconvergents with k &gt; aₙ/2, and some
            with k = aₙ/2 exactly: that one qualifies when [aₙ; aₙ₋₁, …, a₁] &gt; [aₙ; aₙ₊₁, aₙ₊₂, …]. So the semiconvergents in the second half of
            each gap are closer to α than anything before them, yet none of them sets a record for |qα − p|.
          </p>
          <p>
            The second kind is the one that matters for the rest of the subject: ‖qα‖ = |qα − p| is the quantity in Dirichlet’s theorem, in
            Khintchine’s and in Littlewood’s conjecture. Since only convergents set records, the continued fraction of α holds everything about how well
            α can be approximated. The question of how much better than 1/q² the convergents can do is taken up in{' '}
            <Link href="/diophantine-approximation/the-golden-ratio-is-hardest" className={link}>
              The Golden Ratio Is Hardest
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="teal">
        <ul className="space-y-2 text-sm">
          <li>With certified interval arithmetic every partial quotient shown is guaranteed; d digits buy about 0.97·d terms for a typical number.</li>
          <li>Convergents alternate sides of α, and qₙ²·|α − pₙ/qₙ| = 1/(αₙ₊₁ + qₙ₋₁/qₙ): a large next partial quotient means a very good fraction.</li>
          <li>Legendre (1798): any p/q within 1/(2q²) of α is a convergent.</li>
          <li>Best approximations of the second kind are the convergents; the first kind adds the semiconvergents in the upper half of each gap.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/diophantine-approximation/how-close-can-a-fraction-get" className={link}>
            How Close Can a Fraction Get?
          </Link>{' '}
          for Dirichlet’s theorem,{' '}
          <Link href="/diophantine-approximation/farey-and-ford-circles" className={link}>
            Farey Sequences and Ford Circles
          </Link>{' '}
          for a picture in which the convergents are the circles a vertical line passes through, and the Number Theory module for Euclid’s algorithm.
        </p>
      </SummaryCard>
    </DiophantineApproximationPageLayout>
  );
}
