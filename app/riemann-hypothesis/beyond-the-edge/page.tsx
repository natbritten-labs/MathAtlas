import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { RiemannPageLayout } from '@/components/Riemann/RiemannPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { TheSpiralThatWillNotSettle } from '@/components/Riemann/Continuation/TheSpiralThatWillNotSettle';
import { ThreeRoadsOneFunction } from '@/components/Riemann/Continuation/ThreeRoadsOneFunction';
import { MinusOneTwelfth } from '@/components/Riemann/Continuation/MinusOneTwelfth';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';

export const metadata: Metadata = {
  title: 'Continuing Past the Edge | Riemann Hypothesis | MathAtlas',
  description:
    'The series for the zeta function stops making sense at Re s = 1, but the function does not. Watch a divergent sum spiral round the value it was hiding, compute zeta three independent ways anywhere in the plane, and find out what 1 + 2 + 3 + … = −1/12 really means.',
};

const LINK = 'text-primary underline underline-offset-2';

export default function BeyondTheEdgePage() {
  return (
    <RiemannPageLayout slug="beyond-the-edge">
      <PageHeader title="Continuing Past the Edge" theme="fuchsia">
        <p>
          The sum 1 + 2<sup>−s</sup> + 3<sup>−s</sup> + … only adds up when the real part of s is bigger than 1. The
          function it defines does not stop there: it extends, in exactly one way, to the whole complex plane apart
          from the single point s = 1. Every zero the Riemann hypothesis is about lives where the original sum is
          meaningless.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="The Spiral That Will Not Settle"
          theme="fuchsia"
          description={
            <p>
              Drag s to the left of σ = 1 and watch the partial sums spiral outward round the white ring. Then switch
              on the corrections one at a time and watch the lime path fall into it.
            </p>
          }
        />
        <TheSpiralThatWillNotSettle />
        <DeepDive title="Euler–Maclaurin Summation and Why the Extension Is Unique" accentColor="fuchsia">
          <p>
            The Euler–Maclaurin formula, found by Leonhard Euler in the 1730s and independently by Colin Maclaurin,
            who published it in 1742, compares a sum with the integral of the same function and writes the difference
            as a series of corrections. Applied to the tail of the zeta series beyond N it gives
          </p>
          <p className="overflow-x-auto whitespace-nowrap text-center">
            ζ(s) = ∑<sub>n ≤ N</sub> n<sup>−s</sup> − N<sup>1−s</sup>/(1 − s) − ½N<sup>−s</sup> + ∑<sub>j ≤ k</sub> (B
            <sub>2j</sub>/(2j)!) · s(s + 1)…(s + 2j − 2) · N<sup>−s−2j+1</sup> + R<sub>k</sub>
          </p>
          <p>
            where B<sub>2</sub> = 1/6, B<sub>4</sub> = −1/30, B<sub>6</sub> = 1/42 are Bernoulli numbers. For Re s &gt;
            1 this is a theorem about a convergent series. The point is that the right-hand side, remainder included,
            makes sense for Re s &gt; −2k − 1, and is an analytic function of s there apart from s = 1. So it{' '}
            <em>defines</em> ζ on that larger half-plane, and taking k as large as you like reaches the whole plane.
            In the demo the remainder is dropped, and what you see is its size: about N<sup>−σ</sup> after the
            integral term, N<sup>−σ−1</sup> after the half term, and then two more powers of N for each Bernoulli
            term, because the odd Bernoulli numbers vanish. That is why the edge of convergence moves from 1 to 0 to
            −1 and then in steps of two.
          </p>
          <p>
            Nobody chose this extension. The identity theorem says that two analytic functions which agree on a small
            disc agree everywhere they are both defined on a connected region. Any two ways of continuing ζ agree
            where the series converges, so they agree everywhere. The formula above is one way to compute the
            continuation; the function it computes was already determined.
          </p>
          <p>
            The pole is in the first correction. N<sup>1−s</sup>/(s − 1) is the integral of x<sup>−s</sup> from N to
            infinity, and at s = 1 that integral is the divergence of the harmonic series 1 + ½ + ⅓ + …. Near s = 1
            the function behaves like 1/(s − 1): a simple pole with residue 1, and the only singularity ζ has. See
            also:{' '}
            <Link href="/complex-analysis" className={LINK}>
              Complex Analysis
            </Link>
            , for analytic functions, poles and the identity theorem.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Three Roads, One Function"
          theme="fuchsia"
          description={
            <p>
              Drag the plane to explore and drag the white cross to choose a point; the table computes ζ there three
              different ways. Take the cross far to the left, then press “A zero of η”, and see which roads give out.
            </p>
          }
        />
        <ClientOnly>
          <ThreeRoadsOneFunction />
        </ClientOnly>
        <DeepDive title="Riemann’s Continuation, the Eta Function and the Two Kinds of Zero" accentColor="fuchsia">
          <p>
            Bernhard Riemann’s 1859 paper, <em>Ueber die Anzahl der Primzahlen unter einer gegebenen Grösse</em>, was
            the first to treat ζ as a function of a complex variable. He obtained the continuation from a contour
            integral that makes sense for every s, and from it the functional equation ζ(s) = χ(s) ζ(1 − s), with χ(s)
            = 2<sup>s</sup> π<sup>s−1</sup> sin(πs/2) Γ(1 − s), which ties the values left of σ = ½ to those on the
            right. Road 3 in the demo uses it as a method of computation.
          </p>
          <p>
            Road 2 starts from the alternating series η(s) = 1 − 2<sup>−s</sup> + 3<sup>−s</sup> − …, which converges
            for σ &gt; 0. Subtracting twice the even terms from the zeta series gives η(s) = (1 − 2<sup>1−s</sup>)
            ζ(s), so dividing by that factor continues ζ into the critical strip. The raw series is very slow: its
            error after N terms is about ½N<sup>−σ</sup>. Peter Borwein’s method (2000) multiplies the first n terms
            by weights taken from a Chebyshev polynomial and cuts the error to about 5.8<sup>−n</sup>. Helmut Hasse
            showed in 1930 that repeated averaging of the same series gives one that converges for every s.
          </p>
          <p>
            The factor 1 − 2<sup>1−s</sup> vanishes at s = 1 + 2πik/ln 2 for every whole number k. At k = 0 that zero
            cancels the pole of ζ, which is why η(1) = ln 2 is finite. At the others η is zero and ζ is not: these
            are zeros of η on the line σ = 1 that say nothing about ζ, and road 2 cannot cross them. Colour η in the
            demo to see them. That ζ itself has no zero anywhere on σ = 1 is a theorem, proved independently by
            Jacques Hadamard and Charles-Jean de la Vallée Poussin in 1896.
          </p>
          <p>
            The dark points on the negative real axis are the trivial zeros, at s = −2, −4, −6, …, forced by the
            factor sin(πs/2). At s = 0 the function is −½. Right of σ = 1 the Euler product shows ζ is never zero
            (See also:{' '}
            <Link href="/riemann-hypothesis/eulers-product" className={LINK}>
              Euler’s Golden Key
            </Link>
            ), and the functional equation then leaves only the trivial zeros left of σ = 0. Every other zero lies in
            the critical strip 0 &lt; σ &lt; 1. These are the non-trivial zeros, and the series that defines ζ says
            nothing direct about them. That all of them have σ = ½ is the Riemann hypothesis, proved in November 2026. In the demo, roads 1 and 3 use the same summation formula at two different
            points, joined by the functional equation; road 2 shares nothing with either. Agreement between them is a
            check on the arithmetic, in double precision, and not a proof of anything.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="What −1/12 Really Means"
          theme="fuchsia"
          description={
            <p>
              Choose a cutoff and raise N: the smoothed sum grows without limit, yet what is left after its growing
              part is removed settles on the teal line. Then try the ramp, and the other sums.
            </p>
          }
        />
        <MinusOneTwelfth />
        <DeepDive title="Smoothed Sums, Euler’s Divergent Series and Ramanujan’s Letter" accentColor="fuchsia">
          <p>
            ζ(−1) = −1/12 is a true statement about the continued function. “1 + 2 + 3 + … = −1/12” is not an equation
            between a sum and a number: the partial sums are N(N + 1)/2 and they grow without limit. What is true is
            this. If w is a smooth function with w(0) = 1 that falls to zero fast enough, then
          </p>
          <p className="overflow-x-auto whitespace-nowrap text-center">
            ∑<sub>n ≥ 1</sub> n<sup>k</sup> w(n/N) = C<sub>w</sub> N<sup>k+1</sup> + ζ(−k) + (terms that vanish as N →
            ∞), with C<sub>w</sub> = ∫<sub>0</sub>
            <sup>∞</sup> x<sup>k</sup> w(x) dx.
          </p>
          <p>
            The growing part depends on the cutoff and the constant does not. This follows from the Euler–Maclaurin
            formula of the first demo, applied to x<sup>k</sup> w(x/N); Terence Tao’s 2010 exposition is the standard
            modern reference. The constant is ζ(−k) = −B<sub>k+1</sub>/(k + 1), with the convention B<sub>1</sub> =
            +½: so −½, −1/12, 0, 1/120, 0, −1/252. The zeros in that list, at k = 2 and k = 4, are the first two
            trivial zeros. Analytic continuation, then, picks out the one piece of a divergent sum that does not
            depend on how the sum is cut off. A cutoff with a corner breaks the argument, because Euler–Maclaurin
            needs derivatives, and the demo shows by how much: for 1 + 2 + 3 + … at whole N, the ramp leaves exactly −1/6.
          </p>
          <p>
            Euler worked with these series long before continuation existed. In 1749 he assigned values to divergent
            series such as 1 − 2 + 3 − 4 + … by a summation method, compared them with the values of the convergent
            series at positive integers, and conjectured a relation between the values at s and at 1 − s that is
            equivalent to the functional equation Riemann proved 110 years later. Srinivasa Ramanujan arrived at the same values by his own methods, and in a 1913 letter
            to G. H. Hardy wrote that 1 + 2 + 3 + 4 + … = −1/12 “under my theory”, adding that he expected to be
            pointed to the lunatic asylum for saying so.
          </p>
          <p>
            The functional equation makes the value a reflection of a convergent sum. At s = −1 it reads ζ(−1) = 2
            <sup>−1</sup> π<sup>−2</sup> sin(−π/2) Γ(2) ζ(2), and with ζ(2) = π²/6 that is −1/12: Euler’s sum of the
            reciprocal squares, seen in a mirror. See also:{' '}
            <Link href="/riemann-hypothesis/the-mirror" className={LINK}>
              The Mirror at One Half
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="fuchsia">
        <ul className="space-y-2 text-sm">
          <li>
            The series for ζ(s) converges only for Re s &gt; 1, but the function extends to the whole plane apart from
            a simple pole at s = 1, and the extension is unique.
          </li>
          <li>
            A divergent partial sum is ζ(s) plus a large, predictable swell; Euler–Maclaurin summation subtracts the
            swell term by term.
          </li>
          <li>
            Independent methods of continuation agree wherever they both work, and each fails somewhere for its own
            reason.
          </li>
          <li>
            ζ(−1) = −1/12 is the constant left by any smooth cutoff of 1 + 2 + 3 + …, not the value of that sum.
          </li>
        </ul>
      </SummaryCard>
    </RiemannPageLayout>
  );
}
