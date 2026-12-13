import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { SetTheoryPageLayout } from '@/components/SetTheory/SetTheoryPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { CountingPastInfinity } from '@/components/SetTheory/Ordinals/CountingPastInfinity';
import { ArithmeticThatDoesNotCommute } from '@/components/SetTheory/Ordinals/ArithmeticThatDoesNotCommute';
import { GoodsteinSequences } from '@/components/SetTheory/Ordinals/GoodsteinSequences';

export const metadata: Metadata = {
  title: 'Ordinals and the Continuum | Set Theory | MathAtlas',
  description:
    'Count past infinity on an ordinal ruler, see why 1 + ω = ω but ω + 1 is bigger, run Goodstein sequences and the Kirby–Paris hydra to zero, and meet the alephs and the continuum hypothesis.',
};

const LINK = 'text-primary underline underline-offset-2';

export default function OrdinalsAndTheContinuumPage() {
  return (
    <SetTheoryPageLayout slug="ordinals-and-the-continuum">
      <PageHeader title="Ordinals and the Continuum" theme="blue">
        <p>
          Ordinals count positions rather than sizes, and they do not stop at the finite: after 0, 1, 2, … comes ω, then ω + 1, ω·2, ω<sup>2</sup>, and on past ω
          <sup>ω</sup>. Arranging things in a different order can give a different ordinal, so ordinal arithmetic does not commute, and the fact that ordinals cannot
          fall for ever proves a theorem about ordinary numbers that ordinary arithmetic cannot.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="Counting Past Infinity"
          theme="blue"
          description={
            <p>
              Tap any mark on the ruler to see whether it is a successor or a limit, and zoom out through ω·2 and ω<sup>2</sup> to ω<sup>ω</sup>. The second view
              rearranges ℕ itself into ω + 1, ω·2 and ω<sup>2</sup>.
            </p>
          }
        />
        <CountingPastInfinity />
        <DeepDive title="Well-orders, ordinals and transfinite induction" accentColor="blue">
          <p>
            <strong>Well-orders.</strong> A linear order is a <em>well-order</em> when every non-empty subset has a least element. ℕ is well-ordered; ℤ is not (it
            has no least element), and neither are the positive fractions (the set of fractions above 0 has no least member). Two well-orders have the same{' '}
            <em>order type</em> when there is an order-preserving bijection between them. All the orders in the second view are well-orders of the same set ℕ, but
            they have different types: “0 moved to the end” has a last element and the usual order does not, so no order-preserving bijection can match them.
          </p>
          <p>
            <strong>Ordinals.</strong> John von Neumann’s definition makes each ordinal the set of the ordinals before it: 0 = ∅, 1 = {'{'}0{'}'}, 2 = {'{'}0, 1
            {'}'}, …, ω = {'{'}0, 1, 2, …{'}'}, ω + 1 = ω ∪ {'{'}ω{'}'}. Every ordinal is either 0, a successor α + 1, or a limit, the first ordinal after an
            unending run (ω, ω·2, ω<sup>2</sup>). <strong>Theorem.</strong> Every well-ordered set is order-isomorphic to exactly one ordinal. <em>Proof sketch.</em>{' '}
            Uniqueness: no well-order W is isomorphic to an initial segment {'{'}x ∈ W : x &lt; a{'}'} of itself, for if f were such a map then f(a) &lt; a, and the
            least x with f(x) &lt; x gives f(f(x)) &lt; f(x), a smaller such element. Existence: send each element x to the ordinal of the elements before it, which
            exists by the same argument applied to the smaller segments; the images form an ordinal, and the map is the isomorphism.
          </p>
          <p>
            <strong>Transfinite induction.</strong> To prove P(α) for every ordinal, prove P(0); prove that P(α) gives P(α + 1); and prove that if P(β) holds for all
            β below a limit λ then P(λ) holds. If some ordinal failed, the least failure would be 0, a successor or a limit, and each case is ruled out. Example:
            ordinal addition is defined by α + 0 = α, α + (β + 1) = (α + β) + 1, and α + λ = the least ordinal above every α + β with β &lt; λ. Then 0 + β = β for
            all β: 0 + 0 = 0; 0 + (β + 1) = (0 + β) + 1 = β + 1; and at a limit, 0 + λ is the least ordinal above every β &lt; λ, which is λ. See also{' '}
            <ModuleLink href="/proof-techniques/mathematical-induction" className={LINK}>
              Proof Techniques: Mathematical Induction
            </ModuleLink>
            .
          </p>
          <p>
            <strong>History.</strong> Georg Cantor introduced the transfinite ordinals in 1883, in his <em>Grundlagen einer allgemeinen Mannigfaltigkeitslehre</em>{' '}
            (Foundations of a general theory of manifolds), describing them as numbers produced by two principles: take the next one, and take the first one after a
            whole unending sequence.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Arithmetic That Does Not Commute"
          theme="blue"
          description={
            <p>
              Build α and β with the buttons and compare α + β with β + α: 1 + ω swallows the 1, while ω + 1 gains a last point. The second view lets you step down
              from ω<sup>2</sup> + ω·2 + 3 by jumps as large as you like; you always land on 0.
            </p>
          }
        />
        <ArithmeticThatDoesNotCommute />
        <DeepDive title="Ordinal arithmetic, Cantor normal form, ε₀ and Goodstein’s theorem" accentColor="blue">
          <p>
            <strong>Arithmetic as arrangement.</strong> α + β is α followed by β; α·β is β copies of α, one after another (β’s arrangement with each point replaced
            by a copy of α). So 2·ω is ω pairs, which is just ω again, while ω·2 is two copies of ω, which is ω + ω. Addition and multiplication are associative,
            and α·(β + γ) = α·β + α·γ, but neither operation is commutative, and (β + γ)·α can differ from β·α + γ·α: (1 + 1)·ω = ω, but 1·ω + 1·ω = ω·2.
          </p>
          <p>
            <strong>Cantor normal form.</strong> Every ordinal α &gt; 0 can be written in exactly one way as ω<sup>β₁</sup>·c<sub>1</sub> + … + ω<sup>βₖ</sup>·c
            <sub>k</sub> with β<sub>1</sub> &gt; … &gt; β<sub>k</sub> and positive whole numbers c<sub>i</sub>. Comparing two normal forms is like comparing
            numbers digit by digit, from the largest power. The ordinals ω, ω<sup>ω</sup>, ω<sup>ω<sup>ω</sup></sup>, … climb towards their limit ε₀, the first
            ordinal with ω<sup>ε</sup> = ε. Below ε₀ every exponent is smaller than the ordinal itself, so the normal form can be written out completely, as a finite
            tree; this is how the demos compute.
          </p>
          <p>
            <strong>No infinite descent.</strong> There is no infinite strictly decreasing sequence of ordinals: the values of such a sequence would form a set with
            no least element. That is the whole proof, but the second view shows why it is surprising: from ω you may jump to a million, and from ω<sup>2</sup> to ω·10
            <sup>6</sup>, and still the chain must end.
          </p>
          <p>
            <strong>Goodstein’s theorem.</strong> Reuben Goodstein proved in 1944 that every Goodstein sequence (the third demo) reaches 0. <em>Proof idea.</em>{' '}
            Replace the base by ω throughout the hereditary form. Raising the base from b to b + 1 does not change this ordinal, and subtracting 1 makes it strictly
            smaller, so the ordinals form a strictly decreasing sequence below ε₀, which must end, and it can only end at 0. In 1982 Laurie Kirby and Jeff Paris proved
            that this theorem, a statement purely about whole numbers, cannot be proved in Peano arithmetic, the usual axioms for the natural numbers, and introduced
            the hydra game as a second example. The ordinal ε₀ is exactly where Peano arithmetic runs out: in 1936 Gerhard Gentzen proved that Peano arithmetic is
            consistent by using induction up to ε₀, which Peano arithmetic itself cannot prove. See also{' '}
            <Link href="/logic/incompleteness" className={LINK}>
              Logic: Incompleteness
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Goodstein Sequences"
          theme="blue"
          description={
            <p>
              Pick a starting number and press Play: the values grow while the ordinal column falls at every step. In the hydra view, cut heads, watch them grow back
              in ever larger numbers, and see the hydra lose anyway.
            </p>
          }
        />
        <GoodsteinSequences />
        <DeepDive title="Cardinals, the alephs and the continuum hypothesis" accentColor="blue">
          <p>
            <strong>Sizes, not positions.</strong> ω, ω + 1, ω·2 and ω<sup>2</sup> are different ordinals, but as sets they all have the same size: each can be listed,
            as the second view of the first demo shows. A <em>cardinal</em> is an ordinal that is not the same size as any smaller ordinal; it measures size alone.
            The finite cardinals are 0, 1, 2, …, and ℵ₀ (aleph null) is ω regarded as a size, the size of ℕ. With the axiom of choice every set can be well-ordered
            (Ernst Zermelo, 1904), so every set has a cardinal.
          </p>
          <p>
            <strong>ℵ₁.</strong> The set ω₁ of all countable ordinals is itself an ordinal, and it is uncountable: if it were countable it would be one of its own
            members, and an ordinal is never a member of itself. Its size is ℵ₁, the first uncountable cardinal: by construction there is no size strictly between
            ℵ₀ and ℵ₁. Repeating the construction gives ℵ₂, ℵ₃, …, ℵ<sub>ω</sub>, and beyond. Meanwhile Cantor’s theorem says the real line has size 2<sup>ℵ₀</sup>{' '}
            &gt; ℵ₀, so 2<sup>ℵ₀</sup> ≥ ℵ₁. See also{' '}
            <Link href="/set-theory/uncountable-sets" className={LINK}>
              Uncountable Sets
            </Link>
            .
          </p>
          <p>
            <strong>The continuum hypothesis</strong> says 2<sup>ℵ₀</sup> = ℵ₁: every infinite set of real numbers is either countable or the same size as ℝ. Cantor
            stated it in 1878 and tried for years to prove it; David Hilbert put it first on his list of 23 problems in 1900. Kurt Gödel showed in 1938 (published
            1940) that it cannot be disproved from the ZFC axioms: in his <em>constructible universe</em>, built in stages along the ordinals using only what can be
            defined, all of ZFC holds and so does the continuum hypothesis. In 1963 Paul Cohen showed it cannot be proved either, by inventing <em>forcing</em>, a
            way of enlarging a model of set theory with many new real numbers; he received the Fields Medal in 1966. Both results assume ZFC itself is consistent.
          </p>
          <p>
            So ZFC does not decide the size of the line. Set theorists still debate whether new axioms should be adopted that settle it, and which ones. See also{' '}
            <Link href="/model-theory/lowenheim-skolem-theorems" className={LINK}>
              Model Theory: Löwenheim–Skolem
            </Link>
            , where a countable model of set theory believes there are uncountable sets.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="blue">
        <ul className="list-disc space-y-2 pl-5">
          <li>Ordinals count positions: 0, 1, 2, …, ω, ω + 1, …, ω·2, …, ω<sup>2</sup>, …, and every well-ordered set looks exactly like one of them.</li>
          <li>Ordinal arithmetic is arrangement, so order matters: 1 + ω = ω, but ω + 1 has a last point, and 2·ω = ω while ω·2 = ω + ω.</li>
          <li>Every descending chain of ordinals is finite, which proves that every Goodstein sequence and every hydra fight ends, beyond the reach of Peano arithmetic.</li>
          <li>Cardinals measure size: ℵ₀, ℵ₁, …, and whether 2<sup>ℵ₀</sup> = ℵ₁ can be neither proved nor disproved from ZFC.</li>
        </ul>
      </SummaryCard>
    </SetTheoryPageLayout>
  );
}
