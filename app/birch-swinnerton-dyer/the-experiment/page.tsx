import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { BsdPageLayout } from '@/components/BSD/BsdPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { PointsModuloP } from '@/components/BSD/Experiment/PointsModuloP';
import { TheRunningProduct } from '@/components/BSD/Experiment/TheRunningProduct';
import { SlopeIsRank } from '@/components/BSD/Experiment/SlopeIsRank';

export const metadata: Metadata = {
  title: 'The Experiment | Birch and Swinnerton-Dyer | MathAtlas',
  description:
    'Count the solutions of elliptic curves modulo every prime, compare curves of rank 0 to 4, and multiply the counts, each divided by its prime, over the primes up to 100,000 live: the product grows like a power of log X, and the power is close to the rank. A rerun of the 1960s computations behind the Birch and Swinnerton-Dyer conjecture.',
};

const LINK = 'text-primary underline underline-offset-2';

export default function TheExperimentPage() {
  return (
    <BsdPageLayout slug="the-experiment">
      <PageHeader title="The Experiment" theme="amber">
        <p>
          In the early 1960s Bryan Birch and Peter Swinnerton-Dyer counted the solutions of elliptic curves modulo each prime on the
          EDSAC 2 computer in Cambridge. Curves with many rational points tended to have a few more solutions modulo primes, and
          multiplying N<sub>p</sub>/p over the primes p up to X gave a product growing like a power of log X: the power was the rank.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="Points Modulo p"
          theme="amber"
          description={
            <p>
              Press Play to step through the primes and watch both strips fill. The rank-0 curve’s bars go up and down evenly; the rank-3
              curve’s lean upward, and its mean surplus stays above the other’s.
            </p>
          }
        />
        <PointsModuloP />
        <DeepDive title="Hasse’s bound, and why rational points should mean more points modulo p" accentColor="amber">
          <p>
            <strong>Counting modulo p.</strong> For a prime p that does not divide the discriminant Δ, the equation still defines a
            smooth curve over the field 𝔽<sub>p</sub> of residues modulo p, and its points (the solutions together with the point at
            infinity O) form a finite group E(𝔽<sub>p</sub>) of order N<sub>p</sub>. Roughly half of the p values of x make the right-hand
            side a square, each giving two values of y, so one expects about p + 1 points. The error is written a<sub>p</sub> =
            p + 1 − N<sub>p</sub>, and Helmut Hasse proved in 1933 that |a<sub>p</sub>| ≤ 2√p always. That is why every count in the demo
            falls inside the ruler, and why the bars and the histogram are scaled by 2√p. See also{' '}
            <Link href="/langlands-program/curves-over-finite-fields" className={LINK}>
              Curves over Finite Fields
            </Link>{' '}
            in the Langlands Program module, and{' '}
            <Link href="/langlands-program/sato-tate" className={LINK}>
              the Sato–Tate distribution
            </Link>{' '}
            of a<sub>p</sub>/2√p over many primes.
          </p>
          <p>
            <strong>The heuristic.</strong> Every rational point P reduces to a point modulo p: clear the denominators, reduce the
            numerators, and if p divides the denominator, P lands on O. Reduction respects addition, so the whole group E(ℚ) maps into
            E(𝔽<sub>p</sub>), and for a good prime p the torsion maps in without collapsing (apart from a few small cases at p = 2). A
            curve of rank r has a copy of ℤ<sup>r</sup> to map, and when r is large the image tends to be a big subgroup, which pushes
            N<sub>p</sub> up on average: the emerald rings in the demo show that image. This is a heuristic, not a theorem. A single
            point of infinite order can land on a small subgroup for some primes, and no proof connects the size of these images
            directly to the rank. What can be proved, by Lagrange’s theorem, is that the image’s size divides N<sub>p</sub>.
          </p>
          <p>
            <strong>Bad primes.</strong> When p divides Δ the reduced equation has a singular point, a node or a cusp. The catalogue
            curves are semistable, so every bad prime gives a node, and the smooth points, O included, then number p − 1 (split node)
            or p + 1 (non-split node), plus the node itself. The demo shows those counts in lime but leaves bad primes out of the product, as
            Birch and Swinnerton-Dyer did: there are finitely many of them, and they change only the constant in front.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="The Running Product"
          theme="amber"
          description={
            <p>
              Press Play to count every prime up to 100,000 for five curves at once. Each curve’s line runs parallel to the dashed reference line
              whose slope is its rank; switch to the original log–log style to see the same race on the axes of the 1960s plots.
            </p>
          }
        />
        <TheRunningProduct />
        <DeepDive title="Birch, Swinnerton-Dyer and the EDSAC 2" accentColor="amber">
          <p>
            <strong>The computation.</strong> Bryan Birch and Peter Swinnerton-Dyer, both at Cambridge, ran their counts on the EDSAC 2,
            the successor to the university’s EDSAC, at a time when every count cost real machine time. They published the results and their conjectures in{' '}
            <em>Notes on elliptic curves I</em> (1963) and <em>II</em> (1965) in the Journal für die reine und angewandte Mathematik. Their
            log–log plots of ∏<sub>p≤X</sub> N<sub>p</sub>/p against log X, falling roughly along straight lines whose slopes matched the
            ranks, are among the most famous pictures in number theory.
          </p>
          <p>
            <strong>The first form of the conjecture.</strong> The observation became the statement that ∏<sub>p≤X</sub> N<sub>p</sub>/p
            ~ C·(log X)<sup>r</sup> as X → ∞, for some constant C &gt; 0, with r the rank of E(ℚ). Soon afterwards it was restated in
            terms of the L-function L(E, s) built from the same counts, which is the form it is known by today: L(E, s) vanishes at s = 1
            to order exactly r. The next lesson builds that function. The growth form is stronger than the L-function form, and it is not
            known for a single curve.
          </p>
          <p>
            <strong>How the demo counts.</strong> For primes below 500 every value of x is tried, as on the EDSAC 2. Beyond that the
            demo uses Daniel Shanks’s baby-step giant-step method: it finds a multiple of a point’s order in the Hasse interval in about
            p<sup>1/4</sup> group operations, and once a few points leave only one candidate for N<sub>p</sub> in the interval, that is
            the count. The tests check the two methods agree at every good prime up to 6,000 on six curves, and at sample primes near
            100,000.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Slope Is Rank"
          theme="amber"
          description={
            <p>
              Every catalogue curve becomes one dot, its fitted slope over its rank. Switch between X = 10³, 10⁴ and 10⁵ and add the twists
              to see the cloud close in on the diagonal, slowly; click any dot to see its curve.
            </p>
          }
        />
        <SlopeIsRank />
        <DeepDive title="Why the product points at L(E, 1), and why it converges so slowly" accentColor="amber">
          <p>
            <strong>A product that would be 1/L(E, 1).</strong> At a good prime p the Euler factor of the L-function is
            L<sub>p</sub>(E, s) = (1 − a<sub>p</sub>p<sup>−s</sup> + p<sup>1−2s</sup>)<sup>−1</sup>. At s = 1 its reciprocal is
            1 − a<sub>p</sub>/p + 1/p = (p + 1 − a<sub>p</sub>)/p = N<sub>p</sub>/p. So, formally, ∏ N<sub>p</sub>/p = ∏
            L<sub>p</sub>(E, 1)<sup>−1</sup> = 1/L(E, 1). The Euler product converges only for Re s &gt; 3/2, so this is not an equation
            at s = 1, but it suggests the picture: if L(E, s) vanishes to order r at s = 1, the partial products should blow up like a
            power of log X, the r-th. Dorian Goldfeld proved in 1982 that if the partial products do grow like C·(log X)<sup>r</sup>, then
            r is the order of vanishing of L(E, s) at s = 1, and C is fixed by the leading Taylor coefficient there, with an unexpected
            extra factor of √2.
          </p>
          <p>
            <strong>Slow convergence.</strong> Even when the growth holds, the fitted slope approaches r only slowly. The rank enters as a
            coefficient of log log X, which grows from about 1.9 at X = 1,000 to 2.4 at X = 100,000; meanwhile the fluctuations of
            a<sub>p</sub> add a wandering term of the same size, so the error in the slope shrinks only like 1/log log X. Measured live here at X = 10⁵,
            the rank-3 curve fits about 3.2. A curve whose conductor is larger has more primes of “early noise” before the trend shows,
            which is why the twists, with conductors in the thousands and tens of thousands, scatter more.
          </p>
          <p>
            <strong>Twists.</strong> For an equation y² = f(x), the twist by a fundamental discriminant D is the curve D·y² = f(x): over each good prime p its
            surplus is the original one multiplied by the sign (D/p), so its point counts and L-series change, and so can its rank. The
            demo builds each twist’s equation, its L-series a(n)·χ<sub>D</sub>(n), and finds its conductor by testing the functional
            equation at the candidates N·D² and N·|D|: the right one satisfies it to about 10<sup>−12</sup> and the wrong ones fail
            visibly. The rank on the axis is the order of vanishing found numerically, which for ranks 0 and 1 is proved to equal the
            rank (Gross–Zagier 1986 and Kolyvagin 1988–89). The experiment suggests the rank, and the conjecture predicts it; the
            computation here proves nothing about any curve. The passage from the product to the L-function itself is the subject of{' '}
            <Link href="/birch-swinnerton-dyer/the-l-function" className={LINK}>
              the next lesson
            </Link>
            ; see also{' '}
            <Link href="/langlands-program/l-functions" className={LINK}>
              L-functions
            </Link>{' '}
            in the Langlands Program module.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="amber">
        <ul className="space-y-2 text-sm">
          <li>Modulo a good prime p a curve has N<sub>p</sub> = p + 1 − a<sub>p</sub> points, with |a<sub>p</sub>| ≤ 2√p (Hasse, 1933).</li>
          <li>Curves of higher rank have slightly more points modulo primes on average, and the surpluses add up.</li>
          <li>Birch and Swinnerton-Dyer saw ∏<sub>p≤X</sub> N<sub>p</sub>/p grow like C·(log X)<sup>r</sup>, with r the rank.</li>
          <li>The fitted slope approaches the rank only slowly, so the experiment suggests the rank; it does not compute it.</li>
        </ul>
      </SummaryCard>
    </BsdPageLayout>
  );
}
