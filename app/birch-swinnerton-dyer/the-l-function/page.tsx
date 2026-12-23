import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { BsdPageLayout } from '@/components/BSD/BsdPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { FromCountsToAFunction } from '@/components/BSD/LFunction/FromCountsToAFunction';
import { ReachingTheCentre } from '@/components/BSD/LFunction/ReachingTheCentre';
import { HowManyTimesItVanishes } from '@/components/BSD/LFunction/HowManyTimesItVanishes';

export const metadata: Metadata = {
  title: 'The L-function | Birch and Swinnerton-Dyer | MathAtlas',
  description:
    'Point counts modulo primes assemble into the L-function of an elliptic curve. Watch its Euler product converge and fail, reach s = 1 with a fast series that modularity provides, and count how many times L(E, s) vanishes there for curves of rank 0 to 4.',
};

const LINK = 'text-primary underline underline-offset-2';

export default function TheLFunctionPage() {
  return (
    <BsdPageLayout slug="the-l-function">
      <PageHeader title="The L-function" theme="amber">
        <p>
          The point counts assemble into one function, L(E, s), defined at first only where its product over primes converges. Because the curve is modular, the
          function extends to every s, and the conjecture is about what happens at s = 1: it should vanish there to exactly the order of the rank.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="From Counts to a Function"
          theme="amber"
          description={
            <p>
              Slide X up and watch the truncated product (teal) settle onto L(E, s) (fuchsia) in the shaded region. Then drag the marker towards s = 1, where the
              product stops agreeing with anything.
            </p>
          }
        />
        <FromCountsToAFunction />
        <DeepDive title="The Euler product, and how modularity reaches s = 1" accentColor="amber">
          <p>
            <strong>The product.</strong> For a curve E of conductor N, put a<sub>p</sub> = p + 1 − #E(𝔽<sub>p</sub>) and define L(E, s) = ∏<sub>p∤N</sub> (1 − a
            <sub>p</sub>p<sup>−s</sup> + p<sup>1−2s</sup>)<sup>−1</sup> · ∏<sub>p|N</sub> (1 − a<sub>p</sub>p<sup>−s</sup>)<sup>−1</sup>. At a good prime the factor
            is 1/(1 − αp<sup>−s</sup>)(1 − βp<sup>−s</sup>), with α + β = a<sub>p</sub> and αβ = p. Hasse proved |a<sub>p</sub>| ≤ 2√p, so |α| = |β| = √p and the
            logarithm of the product is a sum of terms of size about p<sup>1/2−s</sup>. That sum converges absolutely exactly when s &gt; 3/2. Multiplying out gives
            the Dirichlet series Σ a<sub>n</sub>n<sup>−s</sup>, with a<sub>n</sub> multiplicative. At a good prime, 1/L<sub>p</sub>(E, 1) = #E(𝔽<sub>p</sub>)/p, so
            the product at s = 1, if it meant anything, would be the reciprocal of the product of surpluses that Birch and Swinnerton-Dyer computed (see{' '}
            <Link href="/birch-swinnerton-dyer/the-experiment" className={LINK}>
              The Experiment
            </Link>
            ). But s = 1 lies well outside the region where the product converges.
          </p>
          <p>
            <strong>Continuation.</strong> Modularity says that Σ a<sub>n</sub>q<sup>n</sup> is a modular form of weight 2 and level N. Wiles proved this for
            semistable curves in 1995, with the step he needed completed by Taylor and Wiles. Breuil, Conrad, Diamond and Taylor proved it for every curve over ℚ in
            2001. Hecke’s theory then gives L(E, s) for every complex s and the functional equation Λ(s) = wΛ(2 − s), where Λ(s) = N<sup>s/2</sup>(2π)
            <sup>−s</sup>Γ(s)L(E, s) and the root number w is +1 or −1. The fuchsia curve in the demo is computed this way, from an integral of the theta series Σ
            a<sub>n</sub>e<sup>−2πnu/√N</sup>, and not from the product.
          </p>
          <p>
            <strong>Before modularity.</strong> When Birch and Swinnerton-Dyer made their conjecture in the early 1960s, L(E, 1) was not even defined for most
            curves. Deuring had continued the L-function of curves with complex multiplication, and that is where the first numerical checks of the conjecture
            were made. Modularity of all curves came forty years later. See also{' '}
            <Link href="/langlands-program/modularity" className={LINK}>
              modularity in the Langlands Program module
            </Link>{' '}
            and{' '}
            <Link href="/langlands-program/l-functions" className={LINK}>
              its L-functions lesson
            </Link>
            , which treat the functional equation and the zeros off the real line.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Reaching the Centre"
          theme="amber"
          description={
            <p>
              Press Step to add the series for L(E, 1) one term at a time and watch the correct digits climb. Then try 571a1, which needs many more terms, and a
              rank-1 curve such as 37a1, where L(E, 1) is exactly 0 and the series computes the slope instead.
            </p>
          }
        />
        <ReachingTheCentre />
        <DeepDive title="Where the fast series comes from" accentColor="amber">
          <p>
            <strong>The theta relation.</strong> Let F(u) = Σ a<sub>n</sub>e<sup>−2πnu/√N</sup>. Modularity, in the form of the Fricke involution, gives F(1/u) =
            wu²F(u). Writing Λ(s) as the Mellin transform ∫<sub>0</sub><sup>∞</sup> F(u)u<sup>s</sup> du/u, splitting at u = 1 and using the relation on the piece
            from 0 to 1 gives Λ(s) = ∫<sub>1</sub><sup>∞</sup> F(u)(u<sup>s</sup> + wu<sup>2−s</sup>) du/u. This converges for every s, because F decays
            exponentially. At s = 1 with w = +1 the bracket is 2u, and integrating term by term gives L(E, 1) = 2 Σ (a<sub>n</sub>/n) e<sup>−2πn/√N</sup>. With w =
            −1, differentiating once gives L′(E, 1) = 2 Σ (a<sub>n</sub>/n) E<sub>1</sub>(2πn/√N), where E<sub>1</sub>(x) = ∫<sub>x</sub><sup>∞</sup> e<sup>−t</sup>/t
            dt is the exponential integral. The same theta relation is what the conductor tests in this module check numerically.
          </p>
          <p>
            <strong>The root number decides the parity.</strong> Put s = 1 + h. The functional equation says Λ(1 + h) = wΛ(1 − h), so Λ is even about s = 1 when w =
            +1 and odd when w = −1. An odd function vanishes at its centre: if w = −1 then Λ(1) = −Λ(1), so L(E, 1) = 0 for every such curve, whatever its
            coefficients. More generally, the order of vanishing at s = 1 is even when w = +1 and odd when w = −1. The conjecture therefore predicts that the root
            number gives the parity of the rank, a statement known as the parity conjecture. No published theorem proves it in general; the Lean proof of December 2026, not yet
            refereed, includes it.
          </p>
          <p>
            <strong>The conductor is the size of the problem.</strong> The terms shrink like e<sup>−2πn/√N</sup>, so each extra digit costs about √N/(2π · log₁₀ e)
            ≈ 0.37√N terms: ten digits take about a dozen terms for 11a1 and nearly eighty for 571a1. Curves of conductor 10<sup>12</sup> need millions of coefficients, which is why
            the conductor measures how hard a curve is to compute with.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="How Many Times It Vanishes"
          theme="amber"
          description={
            <p>
              Choose a rank and switch the zoom from full height to ×1000. The higher the rank, the flatter L(E, s) lies along the axis at s = 1. In the table, the
              first coefficient that is not zero sits at the rank.
            </p>
          }
        />
        <HowManyTimesItVanishes />
        <DeepDive title="Order of vanishing: computed, conjectured, proved" accentColor="amber">
          <p>
            <strong>Computing the coefficients.</strong> Write L(E, s) = G(s)Λ(s) with G(s) = (2π/√N)<sup>s</sup>/Γ(s). The derivatives of Λ at 1 come from
            differentiating the integral above under the integral sign. The derivatives of G come from the series log Γ(1 + h) = −γh + Σ<sub>k≥2</sub> (−1)
            <sup>k</sup>ζ(k)h<sup>k</sup>/k. The product rule then gives every Taylor coefficient. The demo counts a coefficient as zero when it is below 10⁻¹⁰.
            With 15 digits of working precision, the true zeros come out around 10⁻¹⁵ and the leading coefficients are of size 0.1 to 10, so the gap is wide, but it
            is still a numerical judgement, not a proof.
          </p>
          <p>
            <strong>The first half of the conjecture.</strong> The rank of E(ℚ) equals the order of vanishing of L(E, s) at s = 1. Here both routes give the same
            number for each of the five curves. Where the order is 0 or 1, this is a theorem: Gross and Zagier (1986) and Kolyvagin (1988–89), using modularity,
            proved that the rank then equals the order of vanishing. For order 2 or more there is no theorem that deduces anything about the rank from the
            L-function. For 389a1 and 5077a1 the two numbers have each been established separately, the rank by finding points and bounding it with a descent,
            the order of vanishing as described next, so they are known to agree for those curves. For 234446a1 the order 4 is only numerical.
          </p>
          <p>
            <strong>Proving that L vanishes.</strong> Showing that a coefficient is exactly zero is harder than computing it. For a curve with root number +1 such
            as 389a1, L(E, 1)/Ω is known to be a rational number with a denominator that can be bounded, so a small enough computed value must be exactly 0. The
            symmetry then kills L′(E, 1) as well. For 5077a1, Buhler, Gross and Zagier (1985) used the Gross–Zagier formula to show that L′(E, 1) = 0 exactly, so its
            order of vanishing is exactly 3. For order 4 and beyond, as for 234446a1, no method is known that proves the lower coefficients exactly zero for any
            particular curve.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="amber">
        <ul className="space-y-2 text-sm">
          <li>The Euler product of the point counts converges only for s &gt; 3/2; modularity carries L(E, s) to every s.</li>
          <li>At s = 1 a fast series computes L(E, 1), or L′(E, 1) when the root number is −1, with about √N terms.</li>
          <li>The root number fixes the parity of the order of vanishing: w = −1 forces L(E, 1) = 0.</li>
          <li>For curves of rank 0 to 4 the order of vanishing, found numerically, equals the rank from points, as the conjecture predicts.</li>
        </ul>
      </SummaryCard>
    </BsdPageLayout>
  );
}
