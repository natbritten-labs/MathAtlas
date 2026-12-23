import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { LanglandsPageLayout } from '@/components/Langlands/LanglandsPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { EulerProducts } from '@/components/Langlands/LFunctions/EulerProducts';
import { MirrorSymmetry } from '@/components/Langlands/LFunctions/MirrorSymmetry';
import { VanishingAtTheCentre } from '@/components/Langlands/LFunctions/VanishingAtTheCentre';

export const metadata: Metadata = {
  title: 'L-functions | The Langlands Program | MathAtlas',
  description:
    'Watch a sum over whole numbers and a product over primes converge on the same value, drag a point and its mirror image along a completed L-function, find its zeros on the critical line, and rerun the 1960s experiment behind the Birch and Swinnerton-Dyer conjecture.',
};

export default function LFunctionsPage() {
  return (
    <LanglandsPageLayout slug="l-functions">
      <PageHeader title="L-functions" theme="violet">
        <p>
          An L-function is a way of packing one number per prime into a single function. Both sides of the Langlands
          correspondence produce L-functions, and to say that two objects correspond is to say that their L-functions
          are equal. The ones built from the automorphic side come with a mirror symmetry and a line of zeros; the
          ones from the arithmetic side inherit those properties only because of the correspondence.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="A Sum Is a Product"
          theme="violet"
          description={
            <p>
              Press Play and watch the amber sum over whole numbers and the sky product over primes close in on the
              same dashed line. Then switch function, move s, and multiply out the first few factors to see which
              whole numbers they produce.
            </p>
          }
        />
        <EulerProducts />
        <DeepDive title="Euler’s Product, and the Shape of a Local Factor" accentColor="violet">
          <p>
            Euler found in 1737 that the sum of 1/n<sup>s</sup> over all whole numbers equals the product of 1/(1 − p
            <sup>−s</sup>) over all primes. Each factor is a geometric series, 1 + p<sup>−s</sup> + p<sup>−2s</sup> +
            …, and multiplying the series together produces one term for each way of choosing a power of every prime.
            Since every whole number is a product of prime powers in exactly one way, each 1/n<sup>s</sup> appears
            exactly once. The identity is unique factorisation, written as analysis.
          </p>
          <p>
            In 1837 Dirichlet put a <em>character</em> into the sum, a pattern of signs that repeats with a fixed
            period and respects multiplication, and used the resulting L-functions to prove that every arithmetic
            progression a, a + m, a + 2m, … with a and m coprime contains infinitely many primes. The character in
            the demo has period 4: +1 on numbers that are 1 mod 4, −1 on those that are 3 mod 4, and 0 on even
            numbers. Its value at s = 1 is π/4, and at s = 2 it is Catalan’s constant, 0.9159655942….
          </p>
          <p>
            The shape of the factor at p records the kind of object behind the L-function. For a character it has
            degree 1 in p<sup>−s</sup>, because a character is a one-dimensional representation. For an elliptic
            curve, or a modular form, it has degree 2: (1 − a<sub>p</sub>p<sup>−s</sup> + p<sup>1−2s</sup>)
            <sup>−1</sup> at a good prime, and it loses its last term at a bad one. An n-dimensional Galois
            representation, or an automorphic form on GL<sub>n</sub>, gives factors of degree n. In every case the
            factor is 1/det(1 − p<sup>−s</sup> · Frobenius<sub>p</sub>), built from the characteristic polynomial of
            Frobenius. That is why the conjugacy classes of Frobenius are exactly the data an L-function needs; see
            also the lesson on Reciprocity.
          </p>
          <p>
            A note on where things converge. The sums for ζ and for the character converge absolutely for s &gt; 1,
            and the sum for an elliptic curve for s &gt; 3/2. This page writes elliptic curve L-functions in the
            classical way, with their centre of symmetry at s = 1 and their critical line at real part 1. For the
            Riemann zeta function the symmetry is s ↔ 1 − s, the centre is ½ and the critical line is real part ½.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="The Mirror and the Zeros"
          theme="violet"
          description={
            <p>
              Drag the violet point along the curve and compare it with its mirror image in s = 1. Then pick a curve
              with w = −1, look for the zeros in the second chart, and switch on what the Dirichlet series alone
              knows.
            </p>
          }
        />
        <MirrorSymmetry />
        <DeepDive title="Completion, Continuation, and the Riemann Hypothesis" accentColor="violet">
          <p>
            In 1859 Riemann showed that ζ(s), defined at first only for s &gt; 1, extends to the whole complex plane
            apart from a pole at s = 1, and that after multiplying by a gamma factor it becomes symmetric: with ξ(s) =
            ½ s(s − 1) π<sup>−s/2</sup> Γ(s/2) ζ(s), one has ξ(s) = ξ(1 − s). For an elliptic curve E of conductor N
            the completed function is Λ(E, s) = N<sup>s/2</sup> (2π)<sup>−s</sup> Γ(s) L(E, s), and the symmetry is
            Λ(E, s) = w · Λ(E, 2 − s) with a sign w = ±1 called the root number.
          </p>
          <p>
            For a modular form, Hecke proved the continuation and the symmetry in one stroke. He wrote Λ(s) as an
            integral of the form along the imaginary axis and used the form’s own symmetry under z ↦ −1/(Nz) to fold
            the half of the integral near 0 onto the half near infinity. The folded integral converges for every
            complex s and visibly has the mirror symmetry. That formula is exactly what this demo integrates, so the
            emerald readout of Λ(s) − w · Λ(2 − s) is a check on the arithmetic, not an independent experiment.
          </p>
          <p>
            For an elliptic curve given by an equation, all one has to begin with is the sum over n, which converges
            only to the right of 3/2. The only known proof that L(E, s) extends past that line at all goes through
            the modularity theorem: the curve has a modular form, and Hecke’s argument applies to the form. The amber
            overlay shows the gap. To the right of 3/2 a thousand terms reproduce the sky curve; to the left the
            truncated sums stop agreeing with one another, while Λ carries on across the whole axis.
          </p>
          <p>
            The generalised Riemann hypothesis predicts that every non-trivial zero of every such L-function lies on
            its critical line. For the Riemann zeta function it was proved in November 2026. For elliptic curves over Q it
            has a Lean proof, released by OpenAI in December 2026 along with one for the Birch and Swinnerton-Dyer conjecture: a
            computer has checked every step, and mathematicians have not yet refereed it. In general it is open. What the demo
            shows is numerical: a sign change of the real function Z(t) locates a zero <em>on</em> the line, up to
            height 18 for six curves. It does not prove that there are no zeros off the line.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Vanishing at the Centre"
          theme="violet"
          description={
            <p>
              Zoom in on s = 1 and watch four L-functions cross, touch and flatten. Then open the 1960s experiment
              and let point counts alone sort the same four curves, and step through the rational points you can
              see.
            </p>
          }
        />
        <VanishingAtTheCentre />
        <DeepDive title="The Birch and Swinnerton-Dyer Conjecture" accentColor="violet">
          <p>
            The rational points of an elliptic curve form a group, and by Mordell’s theorem it is generated by
            finitely many points. Its <em>rank</em> is the number of independent points of infinite order needed.
            The Birch and Swinnerton-Dyer conjecture says that the rank equals the order to which L(E, s) vanishes at
            the centre s = 1. One number comes from solving an equation in fractions; the other from a function
            assembled out of point counts modulo primes.
          </p>
          <p>
            Bryan Birch and Peter Swinnerton-Dyer formulated the conjecture in the early 1960s from computations on
            the EDSAC 2 computer in Cambridge. The second view repeats their experiment: multiply together N
            <sub>p</sub>/p over the primes up to X, and the product grows like a constant times (log X)<sup>r</sup>,
            with r the rank. The heuristic is that a curve with many rational points has, on average, slightly more points than
            expected modulo each prime. The convergence is slow, which is why the fitted slopes only hover near whole numbers.
          </p>
          <p>
            The conjecture is one of the seven Clay Millennium Prize Problems, announced in 2000. What is proved in the published literature: if
            L(E, 1) ≠ 0 then the rank is 0, and if L(E, s) has a simple zero at s = 1 then the rank is 1. This is the
            work of Gross and Zagier (1986) together with Kolyvagin (1989), and both rely on modularity. For higher orders
            of vanishing no general result has been published. In December 2026 OpenAI released a Lean proof that the rank
            equals the order of vanishing for every elliptic curve over Q. It passed an independent check and is not yet refereed;
            see{' '}
            <Link href="/birch-swinnerton-dyer/where-it-stands" className="underline underline-offset-2">
              Where It Stands
            </Link>
            .
          </p>
          <p>
            The curve 5077a has a place in history. Gross and Zagier’s proof that its L-function vanishes to order 3
            completed Goldfeld’s approach to an effective solution of Gauss’s class number problem. In the demo, the
            orders of vanishing are found numerically, and the rational points are multiples of a single point, in
            exact fractions; for the curves of rank 2 and 3 that is only one of the directions in which points can be
            found.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="violet">
        <ul className="space-y-2 text-sm">
          <li>An L-function is a sum over whole numbers and a product over primes at once; the factor at p is built from Frobenius.</li>
          <li>Completed with a gamma factor, it has a mirror symmetry: s ↔ 2 − s for an elliptic curve, where it is known only through modularity.</li>
          <li>Its zeros are predicted to lie on the critical line: checked numerically here, and for elliptic curves over Q proved in Lean in December 2026, not yet refereed.</li>
          <li>Birch and Swinnerton-Dyer: the order of vanishing at the centre should equal the rank. Orders 0 and 1 are published theorems; the rest has a Lean proof, not yet refereed.</li>
        </ul>
      </SummaryCard>
    </LanglandsPageLayout>
  );
}
