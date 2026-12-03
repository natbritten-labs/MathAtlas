import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { RiemannPageLayout } from '@/components/Riemann/RiemannPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { WindingNumber } from '@/components/Riemann/Counting/WindingNumber';
import { TheZeroCountingFormula } from '@/components/Riemann/Counting/TheZeroCountingFormula';
import { VerifyTheHypothesis } from '@/components/Riemann/Counting/VerifyTheHypothesis';

export const metadata: Metadata = {
  title: 'Proving There Are No Others | Riemann Hypothesis | MathAtlas',
  description:
    'Sign changes find zeros on the critical line but cannot rule out zeros elsewhere. Count every zero in the strip with a winding number, compare the two counts, and verify the Riemann hypothesis up to a height of your choosing with the method Turing ran in 1950: how it was checked before it was proved in 2026.',
};

const LINK = 'text-primary underline underline-offset-2';

export default function CountingZerosPage() {
  return (
    <RiemannPageLayout slug="counting-zeros">
      <PageHeader title="Proving There Are No Others" theme="fuchsia">
        <p>
          A change of sign finds a zero on the critical line, but no number of sign changes can show that there are no
          zeros hiding elsewhere in the strip. For that you need a second, independent count of <em>all</em> the zeros
          up to a given height, wherever they are. If the two counts agree, every zero up to that height is on the
          line. That comparison is how the hypothesis was checked, for the first twelve trillion zeros, in the years
          before it was proved in November 2026.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="Winding Number"
          theme="fuchsia"
          description={
            <p>
              Watch the point go round the rectangle while its image circles 0 three times, once for each zero inside.
              Then drag a corner past another zero, and switch on the planted zero to see what a counterexample would
              have looked like.
            </p>
          }
        />
        <WindingNumber />
        <DeepDive title="The Argument Principle" accentColor="fuchsia">
          <p>
            Near a simple zero at ρ a function looks like a constant times (s − ρ), so when s goes once round ρ the
            value f(s) goes once round 0. Near a zero of order m it goes round m times, and near a pole it goes round
            backwards. Away from zeros and poles nothing accumulates: a small loop has a small image that stays on one
            side of 0. Cauchy’s argument principle adds these up for any closed loop that avoids the zeros and poles:
          </p>
          <p className="overflow-x-auto whitespace-nowrap text-center">
            (1/2πi) ∮ f′(s)/f(s) ds = (zeros inside) − (poles inside), each counted with its multiplicity.
          </p>
          <p>
            The integrand is the derivative of ln f, so the integral is the total change of ln f round the loop. The
            size of f returns to where it started, and what is left is i times the change of its argument: the number
            of turns the image makes round 0. That number is a whole number, which is what makes it computable. A
            calculation only has to follow the direction of f closely enough never to lose a full turn, and it does
            not need to know where inside the loop the zeros are. This is exactly the property a sign change lacks.
          </p>
          <p>
            The completed function ξ(s) = ½ s(s − 1) π<sup>−s/2</sup> Γ(s/2) ζ(s) has the non-trivial zeros of ζ and
            nothing else: no pole and no trivial zeros. It also satisfies ξ(s) = ξ(1 − s) and takes conjugate values
            at conjugate points. Take a rectangle that the critical line cuts in half, with its base on the real axis.
            The two symmetries carry the right half of the boundary onto the left half and show that the argument
            changes by the same amount along each. So only the path from the real axis up the right side and along
            the top as far as the critical line has to be computed, and the answer doubled. See also:{' '}
            <Link href="/riemann-hypothesis/the-mirror" className={LINK}>
              The Mirror at One Half
            </Link>{' '}
            and, in the Complex Analysis module,{' '}
            <Link href="/complex-analysis/residues" className={LINK}>
              Residues
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="The Zero-Counting Formula"
          theme="fuchsia"
          description={
            <p>
              Point at either chart and compare the pink value of S, from counting zeros, with the green one, from ζ
              alone. Then slide the window up the line, and press “Go to the largest |S| so far”.
            </p>
          }
        />
        <TheZeroCountingFormula />
        <DeepDive title="Where the Formula Comes From, and How Big S Can Be" accentColor="fuchsia">
          <p>
            Write N(T) for the number of zeros with 0 &lt; Im ρ ≤ T. Apply the argument principle to ξ on the
            rectangle with corners −1, 2, 2 + iT and −1 + iT. By the symmetry above, N(T) is 1/π times the change of
            arg ξ along the path from 2 up to 2 + iT and across to ½ + iT. Now take the factors of ξ one at a time.
            At s = ½ + iT the polynomial s(s − 1) equals −(¼ + T²), a negative number, which contributes π. The factor
            π<sup>−s/2</sup> Γ(s/2) contributes the Riemann–Siegel angle θ(T). What is left is the change in the
            argument of ζ itself, which is called π S(T). So
          </p>
          <p className="overflow-x-auto whitespace-nowrap text-center">
            N(T) = θ(T)/π + 1 + S(T), where S(T) = (1/π) arg ζ(½ + iT).
          </p>
          <p>
            This is an exact identity whenever T is not the height of a zero. Stirling’s formula for the gamma
            function turns the smooth part into N(T) = (T/2π) ln(T/2π) − T/2π + 7/8 + S(T) + O(1/T). Riemann stated
            this in 1859, and Hans von Mangoldt proved it in 1905. Differentiating the main term gives the density of
            zeros at height T: (1/2π) ln(T/2π) per unit height, so the zeros crowd together, but only logarithmically.
          </p>
          <p>
            Everything delicate is in S. Von Mangoldt proved that S(T) = O(ln T), with explicit constants from Ralf
            Backlund. Littlewood showed in 1924 that the Riemann hypothesis improves this to S(T) = O(ln T / ln ln
            T), and since the hypothesis was proved in November 2026 that bound is a theorem. Its typical size is
            far smaller. Atle Selberg proved in 1946 that the values of S(T)
            are, in the limit of large heights, distributed like a Gaussian with variance (1/2π²) ln ln T. Since
            ln ln T is about 2.1 at T = 3,000 and still only 3.4 at T = 10<sup>13</sup>, S is known to be unbounded
            and yet no computation has seen it large. The largest value in a published computation is S ≈ 3.3455,
            found by Jonathan Bober and Ghaith Hiary near T = 7.75 × 10<sup>27</sup> in work published in 2018. This
            slowness cuts both ways: it is why counting zeros is practical, and it is why behaviour seen at reachable
            heights need not be typical. See also:{' '}
            <Link href="/riemann-hypothesis/evidence-and-its-limits" className={LINK}>
              When Evidence Misleads
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Verify the Hypothesis"
          theme="fuchsia"
          description={
            <p>
              Choose a height and let the run finish: count A must equal count B. Then switch count B to Turing’s
              method, and press “Lose one sign change on purpose” to watch the comparison catch the gap.
            </p>
          }
        />
        <VerifyTheHypothesis />
        <DeepDive title="Backlund, Turing and the Modern Verifications" accentColor="fuchsia">
          <p>
            Ralf Backlund introduced the comparison in 1914. On the line Re s = 2 the real part of ζ is positive, so
            its argument stays within a quarter turn of 0. If Re ζ also keeps one sign along the top edge from 2 + iT
            to ½ + iT, then |S(T)| &lt; ½ and N(T) is simply the whole number nearest to θ(T)/π + 1. When Re ζ does
            change sign on the edge, keeping track of the sign of Im ζ at each crossing recovers the count. Backlund
            used this to show that the first 79 zeros, up to height 200, are all on the line.
          </p>
          <p>
            The weakness of the method is the top edge: ζ has to be computed off the critical line, where the fast
            formulas for Z(t) do not apply, and with enough control to be sure of every sign. Alan Turing found a way
            to avoid it. He had designed a special-purpose analogue machine for computing zeros in 1939, which was
            never finished. In 1950 he programmed the Manchester Mark 1 instead, one of the first uses of a
            stored-program computer in pure mathematics, and checked 1,104 zeros; the paper, published in 1953, was
            the last he wrote on the zeta function. Its lasting idea is that S averages out: the integral of S(t) over
            any interval is at most a + b ln t<sub>2</sub> in size, with explicit constants. If the count on the line
            were short by even one zero, the S computed from it would be off by 1 from there upwards, and over a long
            enough stretch its integral would break the bound. So values of Z at Gram points just above and below T,
            usually a few dozen of them, settle N(T) with no computation off the line at all.
          </p>
          <p>
            Turing’s own proof of the bound, with constants a = 2.07 and b = 0.128, contained errors. Sherman Lehman
            repaired it in 1970 and improved the constants to 1.7 and 0.114, and Timothy Trudgian proved 2.067 and
            0.059 in 2011: for t<sub>2</sub> &gt; t<sub>1</sub> &gt; 168π,
          </p>
          <p className="overflow-x-auto whitespace-nowrap text-center">
            |∫ S(t) dt| ≤ 2.067 + 0.059 ln t<sub>2</sub>, the integral taken from t<sub>1</sub> to t<sub>2</sub>.
          </p>
          <p>
            Every large verification since has had the same three parts. Values of Z are computed in bulk, by the
            Riemann–Siegel formula or the Odlyzko–Schönhage algorithm, and their sign changes counted. Turing’s
            method at the top certifies that the count is complete. And for the result to be a theorem, every step is
            carried out in interval arithmetic with proved error bounds, as David Platt and Timothy Trudgian did up to
            height 3,000,175,332,800. What comes out is a statement about the zeros below one height. The Riemann
            hypothesis is a statement about all of them, which no verification of this kind could reach. It was
            proved in November 2026, by a machine-checked proof and not by a longer computation. See also:{' '}
            <Link href="/riemann-hypothesis/the-state-of-play" className={LINK}>
              What Is Actually Known
            </Link>{' '}
            and{' '}
            <Link href="/riemann-hypothesis/the-critical-line" className={LINK}>
              Hunting Zeros on the Critical Line
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="fuchsia">
        <ul className="space-y-2 text-sm">
          <li>
            The number of turns the image of a loop makes round 0 counts the zeros inside it, wherever inside they
            are.
          </li>
          <li>
            The zeros up to height T number θ(T)/π + 1 + S(T), where S(T) = (1/π) arg ζ(½ + iT) stays small and
            grows extremely slowly.
          </li>
          <li>
            If the sign changes on the line equal the count for the whole strip, every zero up to that height is on
            the line and simple.
          </li>
          <li>
            Turing’s method gets the strip count from values on the line alone; rigorous runs reached 3 × 10
            <sup>12</sup>. No finite height could settle the hypothesis, which was proved in 2026 by other means.
          </li>
        </ul>
      </SummaryCard>
    </RiemannPageLayout>
  );
}
