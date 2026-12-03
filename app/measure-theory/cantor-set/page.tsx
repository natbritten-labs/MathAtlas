'use client';

import { MeasureTheoryPageLayout } from '@/components/MeasureTheory/MeasureTheoryPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { CantorSetDemo } from '@/components/MeasureTheory/CantorSetDemo';
import { DevilsStaircaseDemo } from '@/components/MeasureTheory/DevilsStaircaseDemo';

export default function CantorSetPage() {
  return (
    <MeasureTheoryPageLayout slug="cantor-set">
      {/* Introduction */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          The Cantor Set: A Measure-Theoretic Marvel
        </h2>
        <p className="text-foreground/80">
          Remove the middle third of [0, 1], then the middle third of every piece that is left,
          forever. What survives has total length zero, yet it holds as many points as the whole
          interval.
        </p>
      </section>

      {/* Cantor Set Demo */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Visualizing the Cantor Set
        </h2>
        <p className="text-foreground/80 mb-4">
          Drag the iteration slider to remove middle thirds one stage at a time. Watch the number of
          intervals double while each piece, and the total length, shrinks toward zero.
        </p>
        <CantorSetDemo />
        <DeepDive title="The Cantor Set: A Measure-Theoretic Marvel" accentColor="rose">
          <p>
            The <strong>Cantor ternary set</strong> is one of the most remarkable objects in
            mathematics. Constructed by a simple iterative process of removing middle thirds, it
            produces a set that is simultaneously uncountably infinite and has Lebesgue measure zero.
            This combination of properties — being as &quot;large&quot; as ℝ in cardinality yet as
            &quot;small&quot; as a single point in measure — makes it a fundamental counterexample
            in analysis and a gateway to understanding the subtleties of measure theory.
          </p>
          <p>
            Georg Cantor introduced this set in 1883, and it has since become a cornerstone of
            real analysis, topology, and fractal geometry. The Cantor set is closed, nowhere dense,
            perfect (every point is a limit point), and totally disconnected. It is homeomorphic to
            the product space {'{'}0, 1{'}'}^ℕ, which gives it a natural connection to binary
            sequences and symbolic dynamics.
          </p>
          <p>
            In this lesson, we explore the construction of the Cantor set, prove it has measure zero,
            examine the famous Cantor function (devil&apos;s staircase), and reflect on how this
            single example challenges our geometric intuition about size and continuity.
          </p>
        </DeepDive>
        <DeepDive title="Construction by Middle-Third Removal" accentColor="rose">
          <p>
            Start with the unit interval C₀ = [0, 1]. Remove the open middle third (1/3, 2/3) to
            get C₁ = [0, 1/3] ∪ [2/3, 1]. Remove the middle third of each remaining interval to
            get C₂ = [0, 1/9] ∪ [2/9, 1/3] ∪ [2/3, 7/9] ∪ [8/9, 1]. Continue this process
            indefinitely. The Cantor set is C = ∩ₙ₌₀^∞ Cₙ — the set of points that survive every
            stage of removal.
          </p>
          <p>
            At stage n, we have 2ⁿ intervals each of length 3⁻ⁿ, so the total length remaining is
            (2/3)ⁿ. As n → ∞, this tends to zero. Therefore m(C) = limₙ m(Cₙ) = limₙ (2/3)ⁿ = 0.
            The Cantor set has <strong>Lebesgue measure zero</strong>. Yet it is uncountable: every
            point in C corresponds to a ternary expansion using only the digits 0 and 2 (never 1),
            and the map sending each such expansion to a binary number (replacing 2 with 1) gives a
            surjection onto [0, 1].
          </p>
          <p>
            The total length removed is 1/3 + 2/9 + 4/27 + … = (1/3) · 1/(1 − 2/3) = 1. We remove
            everything in terms of measure, yet an uncountable set remains. This is the first of many
            surprises the Cantor set has in store.
          </p>
          <p>
            <strong>Key insight:</strong> The Cantor set is a <strong>fractal</strong> with
            Hausdorff dimension log 2 / log 3 ≈ 0.631. It is self-similar: the left third
            [0, 1/3] ∩ C and the right third [2/3, 1] ∩ C are each scaled copies of the whole
            set. This self-similarity is the hallmark of fractal geometry.
          </p>
        </DeepDive>
      </section>

      {/* Devil's Staircase Demo */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Visualizing the Devil&apos;s Staircase
        </h2>
        <p className="text-foreground/80 mb-4">
          This is the Cantor function. Notice the flat steps over every removed gap: the graph
          climbs from 0 to 1 only on the Cantor set, which has length zero.
        </p>
        <DevilsStaircaseDemo />
        <DeepDive title="The Devil&apos;s Staircase (Cantor Function)" accentColor="rose">
          <p>
            The <strong>Cantor function</strong> f : [0, 1] → [0, 1] is defined by taking the
            ternary expansion of x, truncating everything after the first 1 (if any), then replacing
            all 2s with 1s and reading the result as a binary expansion. On the removed intervals, f is constant (it takes a single value
            throughout each gap). The result is a continuous, non-decreasing function that rises from
            0 to 1 yet has derivative zero almost everywhere.
          </p>
          <p>
            How can a function increase from 0 to 1 while having derivative zero at almost every
            point? The key is that the Cantor function does all its &quot;climbing&quot; on the
            Cantor set, which has measure zero. The set where f&apos;(x) ≠ 0 (or does not exist) is
            contained in the Cantor set and therefore has measure zero. Yet this measure-zero set
            carries all the variation of the function. This shows that a function can be continuous
            and monotone increasing without being absolutely continuous.
          </p>
          <p>
            The Cantor function is the standard example of a <strong>singular function</strong> — a
            continuous non-decreasing function whose derivative is zero almost everywhere. It
            demonstrates that the Fundamental Theorem of Calculus, in its strongest form, requires
            absolute continuity, not mere continuity. The Cantor function also shows that a
            continuous image of a measure-zero set can have positive measure.
          </p>
          <p>
            <strong>Key insight:</strong> The Cantor function maps [0, 1] onto [0, 1]
            continuously, yet it is constant on the complement of a measure-zero set. This means
            its distributional derivative is a singular measure — a probability measure supported
            entirely on the Cantor set. This is neither absolutely continuous nor discrete: it is
            a third kind of measure.
          </p>
        </DeepDive>
      </section>

      {/* Key Takeaways */}
      <section className="bg-gradient-to-r from-rose-50 to-pink-50 dark:from-rose-900/20 dark:to-pink-900/20 rounded-lg p-6">
        <h2 className="text-xl font-semibold text-foreground mb-3">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li>The Cantor set is uncountable, yet its Lebesgue measure is zero.</li>
          <li>The devil&apos;s staircase rises from 0 to 1 with derivative zero almost everywhere.</li>
          <li>A measure-zero set can carry all the growth of a continuous function.</li>
        </ul>
      </section>
    </MeasureTheoryPageLayout>
  );
}
