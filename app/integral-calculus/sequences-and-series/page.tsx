import React from 'react';
import type { Metadata } from 'next';
import { IntegralCalculusPageLayout } from '@/components/Calculus/Integral/IntegralCalculusPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { GeometricSeries } from '@/components/Calculus/Integral/Series/GeometricSeries';
import { HarmonicOverhang } from '@/components/Calculus/Integral/Series/HarmonicOverhang';
import { ConvergenceTests } from '@/components/Calculus/Integral/Series/ConvergenceTests';
import { RiemannRearrangement } from '@/components/Calculus/Integral/Series/RiemannRearrangement';

export const metadata: Metadata = {
  title: 'Sequences and Series | Integral Calculus | MathAtlas',
  description:
    'Adding infinitely many numbers: geometric series and Zeno’s runner, a tower of blocks that leans arbitrarily far, a workbench of convergence tests, and a series that can be rearranged to any sum.',
};

export default function SequencesAndSeriesPage() {
  return (
    <IntegralCalculusPageLayout slug="sequences-and-series">
      <PageHeader title="Sequences and Series" theme="indigo">
        <p>
          What does it mean to add infinitely many numbers? Add the first N, see where the partial sums are heading as
          N grows, and call that limit the sum, if there is one. Sometimes the answer is a tidy number, sometimes the
          sums grow without end, and sometimes the answer depends on the order in which you add.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="Geometric Series"
          theme="indigo"
          description={
            <p>
              Fill a square with ever smaller halves, then slide the ratio r and see when the partial sums settle and
              when they run away. Zeno’s runner finishes infinitely many stages in one second.
            </p>
          }
        />
        <GeometricSeries />
        <DeepDive title="The One Series We Can Always Sum" accentColor="indigo">
          <p>
            A geometric series multiplies by the same ratio r at each step: a + ar + ar² + …. Its partial sums have a
            closed form. Write Sₙ = a + ar + … + arⁿ⁻¹, multiply by r and subtract: Sₙ − rSₙ = a − arⁿ, so
          </p>
          <p className="font-mono text-sm">Sₙ = a(1 − rⁿ)/(1 − r)  (r ≠ 1).</p>
          <p>
            If |r| &lt; 1 then rⁿ → 0 and the series converges to a/(1 − r), with remainder arⁿ/(1 − r) after n terms.
            If |r| ≥ 1 the terms do not shrink to 0, so no sum is possible. The square of halves is the case a = r = 1/2:
            the sum is (1/2)/(1 − 1/2) = 1.
          </p>
          <p>
            Zeno of Elea, in the fifth century BC, argued that a runner can never finish a race, since first they must
            reach the halfway point, then half the remaining distance, and so on without end. His arguments survive
            through Aristotle’s Physics. The modern reply is that infinitely many stages can take a finite total time,
            because 1/2 + 1/4 + 1/8 + … converges. Whether that fully answers Zeno is still debated by philosophers, but
            it settles the arithmetic.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="The Leaning Tower of Blocks"
          theme="indigo"
          description={
            <p>
              Press Build and stack up to 50 blocks at the edge of a table. Each one overhangs the next by a harmonic
              fraction, and the top block drifts as far out as you like.
            </p>
          }
        />
        <HarmonicOverhang />
        <DeepDive title="The Harmonic Series Diverges" accentColor="indigo">
          <p>
            Build from the top. One block balances with its centre on the edge below, so it overhangs by 1/2. Two blocks
            have their common centre of mass a quarter of a block to the right of the second block’s centre, and that
            point must sit over the edge of the third block: the second block overhangs by 1/4. In general the top k blocks have total mass k,
            and sliding them so their centre of mass sits on the edge below makes block k overhang its support by 1/(2k).
            The total is
          </p>
          <p className="font-mono text-sm">overhang = ½(1 + 1/2 + 1/3 + … + 1/N) = H<sub>N</sub> / 2.</p>
          <p>
            The harmonic numbers grow without bound. Nicole Oresme proved it around 1350 by grouping: 1/3 + 1/4 &gt;
            1/2, 1/5 + … + 1/8 &gt; 1/2, and so on, so H<sub>2<sup>k</sup></sub> &gt; 1 + k/2. The picture on the right gives a sharper
            bound: the rectangle of height 1/k on [k, k + 1] lies above the curve 1/x, so H<sub>N</sub> &gt; ∫₁ᴺ⁺¹ dx/x = ln(N + 1).
            In fact H<sub>N</sub> − ln N tends to Euler’s constant γ ≈ 0.5772, so 4 blocks pass one block-length of overhang,
            31 pass two, 227 pass three, and around 272 million are needed for ten.
          </p>
          <p>
            One block per level is far from the best design. Mike Paterson and Uri Zwick showed in 2006 that if several
            blocks may share a level and act as counterweights, the overhang can grow like N<sup>1/3</sup>, far faster than
            ½ ln N, and a follow-up paper with Yuval Peres, Mikkel Thorup and Peter Winkler proved that order N<sup>1/3</sup> is
            the best possible.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="A Workbench of Convergence Tests"
          theme="indigo"
          description={
            <p>
              Choose a series and watch a million partial sums, then read what each test says. Slide p through 1 on
              ∑ 1/nᵖ and see which tests notice.
            </p>
          }
        />
        <ConvergenceTests />
        <DeepDive title="Six Ways to Decide" accentColor="indigo">
          <p>
            No finite computation can prove that a series converges: the partial sums of ∑ 1/(n ln n) are below 4 after
            a million terms and still go to infinity. So we compare with series we understand.
          </p>
          <ul className="list-disc space-y-1 pl-5">
            <li>
              nth-term test: if aₙ does not tend to 0, the series diverges. If it does, the test is silent (∑ 1/n).
            </li>
            <li>
              Ratio test (d’Alembert): if |aₙ₊₁/aₙ| → L, the series converges absolutely when L &lt; 1 and diverges
              when L &gt; 1. At L = 1 it says nothing, and every p-series has L = 1.
            </li>
            <li>
              Root test (Cauchy): the same with |aₙ|<sup>1/n</sup>. It is at least as strong as the ratio test, but also blind
              to powers of n.
            </li>
            <li>
              Integral test: if aₙ = f(n) with f positive and decreasing, ∑ aₙ and ∫₁<sup>∞</sup> f(x) dx converge or diverge
              together. This settles every p-series: ∑ 1/nᵖ converges exactly when p &gt; 1.
            </li>
            <li>
              (Limit) comparison: if aₙ/bₙ tends to a positive finite limit, the two series share their fate; a smaller
              series than a convergent one converges, a bigger one than a divergent one diverges.
            </li>
            <li>
              Alternating series test (Leibniz): if the signs alternate and |aₙ| decreases to 0, the series converges,
              and the error after n terms is at most |aₙ₊₁|.
            </li>
          </ul>
          <p>
            Euler found in 1734 that ∑ 1/n² = π²/6, solving the Basel problem that had defeated Jakob Bernoulli. Most
            series have no such closed form: nobody knows a simple formula for ∑ 1/n³, even though it certainly converges.
          </p>
        </DeepDive>
      </section>

      {/* Demo 4 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Riemann’s Rearrangement"
          theme="indigo"
          description={
            <p>
              Choose any target T, even π, and watch the terms of 1 − 1/2 + 1/3 − … reshuffled so that the sum lands on
              it. Below, an absolutely convergent series ignores the reshuffle.
            </p>
          }
        />
        <RiemannRearrangement />
        <DeepDive title="When Order Matters" accentColor="indigo">
          <p>
            The alternating harmonic series 1 − 1/2 + 1/3 − 1/4 + … converges to ln 2 by the alternating series test, but
            the series of absolute values is the harmonic series, which diverges. Such a series is called conditionally
            convergent, and its positive part and negative part each diverge on their own. That is what lets the greedy
            rule work: there is always enough positive mass left to climb above any T and enough negative mass to fall
            below it, while the terms themselves shrink to 0, so the swings around T die out.
          </p>
          <p>
            Bernhard Riemann proved in 1854 (published 1867) that a conditionally convergent series of real numbers can
            be rearranged to converge to any real number, or to diverge. Dirichlet had shown in 1837 that an absolutely
            convergent series gives the same sum in every order, which is what the lower strip shows for
            1 − 1/4 + 1/9 − … = π²/12.
          </p>
          <p>
            For the alternating harmonic series there is even a formula: taking p positive terms for every q negative
            ones gives ln 2 + ½ ln(p/q). Two positives per negative gives (3/2) ln 2, a classical example.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="indigo">
        <ul className="space-y-2 text-sm">
          <li>A series converges when its partial sums have a limit; the geometric series does exactly when |r| &lt; 1.</li>
          <li>Terms shrinking to 0 is not enough: the harmonic series diverges, slowly, like ln N.</li>
          <li>Convergence tests compare a series with ones we understand, and each can honestly be inconclusive.</li>
          <li>Absolutely convergent series can be added in any order; conditionally convergent ones can be rearranged to any sum.</li>
        </ul>
      </SummaryCard>
    </IntegralCalculusPageLayout>
  );
}
