'use client';

import { MeasureTheoryPageLayout } from '@/components/MeasureTheory/MeasureTheoryPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { OuterMeasureDemo } from '@/components/MeasureTheory/OuterMeasureDemo';

export default function LebesgueMeasurePage() {
  return (
    <MeasureTheoryPageLayout slug="lebesgue-measure">
      {/* Introduction */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          From Length to Lebesgue Measure
        </h2>
        <p className="text-foreground/80">
          How long is a set that is not an interval, like the rationals or the Cantor set? Cover it
          with intervals, add up their lengths, and squeeze the total as low as it will go.
        </p>
      </section>

      {/* Interactive Demo */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Visualizing Outer Measure
        </h2>
        <p className="text-foreground/80 mb-4">
          Pick a set, then drag the cover width ε down. Compare the total cover length with the true
          measure: the total falls toward it, all the way to zero for the finite set.
        </p>
        <OuterMeasureDemo />
        <DeepDive title="From Length to Lebesgue Measure" accentColor="rose">
          <p>
            The length of an interval [a, b] is simply b − a. But what is the &quot;length&quot; of
            an arbitrary subset of ℝ — say, the rationals in [0, 1], or a fractal like the Cantor
            set? The <strong>Lebesgue measure</strong> extends the intuitive notion of length to a
            vast class of subsets of ℝ, assigning each one a non-negative real number (or +∞) in a
            way that is consistent with interval length, translation-invariant, and countably
            additive.
          </p>
          <p>
            The construction of Lebesgue measure proceeds in two stages. First, we define
            <strong> outer measure</strong>, which provides an upper bound on the &quot;size&quot; of
            any subset by covering it with countably many intervals. Then we use
            Carathéodory&apos;s criterion to select those sets that split every other set cleanly
            into two parts — these are declared <strong>measurable</strong>, and on them the outer
            measure becomes a true measure.
          </p>
          <p>
            This two-stage approach — approximate from outside, then filter for well-behaved sets —
            is one of the most elegant constructions in all of analysis. It produces the Lebesgue
            σ-algebra, which is strictly richer than the Borel σ-algebra, and the Lebesgue measure,
            which is the completion of Borel measure on ℝ.
          </p>
        </DeepDive>
        <DeepDive title="Outer Measure" accentColor="rose">
          <p>
            The <strong>Lebesgue outer measure</strong> of a set A ⊆ ℝ is defined as
            m*(A) = inf {'{'} Σₙ ℓ(Iₙ) : A ⊆ ∪ₙ Iₙ, each Iₙ an open interval {'}'}, where
            ℓ(Iₙ) denotes the length of the interval Iₙ. In words, we cover A by countably many
            open intervals and sum their lengths; the outer measure is the infimum over all such
            coverings. Every covering can only overestimate, so m*(A) is the tightest
            &quot;over-approximation&quot; of the size we would want A to have.
          </p>
          <p>
            Outer measure is defined for <em>every</em> subset of ℝ, but it is not countably
            additive on all subsets — only countably <strong>subadditive</strong>: m*(∪ₙ Aₙ) ≤
            Σₙ m*(Aₙ). This subadditivity is the fundamental limitation that forces us to restrict
            to a σ-algebra of measurable sets if we want a true (countably additive) measure.
          </p>
          <p>
            Key properties of outer measure include: m*(∅) = 0, monotonicity (A ⊆ B implies
            m*(A) ≤ m*(B)), and the fact that m*([a, b]) = b − a for every interval. Outer measure
            also assigns measure zero to every countable set — for instance, m*(ℚ) = 0 even though
            the rationals are dense in ℝ.
          </p>
          <p>
            <strong>Key insight:</strong> Outer measure always overestimates (or equals) the true
            size of a set because coverings can overlap. The infimum over all coverings squeezes
            this overestimate down to the correct value for measurable sets. For non-measurable
            sets, outer measure is the best we can do.
          </p>
        </DeepDive>
        <DeepDive title="Carathéodory&apos;s Criterion" accentColor="rose">
          <p>
            A set E ⊆ ℝ is <strong>Lebesgue measurable</strong> (in the sense of Carathéodory) if
            for every test set A ⊆ ℝ, m*(A) = m*(A ∩ E) + m*(A ∩ Eᶜ). Intuitively, E is
            measurable if it &quot;splits&quot; every set cleanly: the outer measure of any set A is
            exactly the sum of the outer measures of the part inside E and the part outside E.
          </p>
          <p>
            This condition may look strange at first, but it is remarkably powerful. It automatically
            guarantees that the collection of measurable sets forms a σ-algebra, and that outer
            measure restricted to this σ-algebra is countably additive. The beauty of
            Carathéodory&apos;s approach is its generality: the same criterion works for constructing
            measures in any abstract setting, not just on ℝ.
          </p>
          <p>
            Every Borel set satisfies Carathéodory&apos;s criterion, so B(ℝ) ⊆ L (the Lebesgue
            σ-algebra). But L is strictly larger: it contains all subsets of measure-zero sets,
            making Lebesgue measure a <strong>complete</strong> measure. This completeness is one of
            the key advantages of Lebesgue measure over Borel measure.
          </p>
        </DeepDive>
        <DeepDive title="Properties of Lebesgue Measure" accentColor="rose">
          <p>
            <strong>Countable additivity:</strong> If E₁, E₂, … are pairwise disjoint measurable
            sets, then m(∪ₙ Eₙ) = Σₙ m(Eₙ). This is the defining property that makes Lebesgue
            measure a true measure. It allows us to compute the measure of complicated sets by
            decomposing them into simpler pieces.
          </p>
          <p>
            <strong>Translation invariance:</strong> For any measurable set E and any real number t,
            m(E + t) = m(E), where E + t = {'{'}x + t : x ∈ E{'}'}. This captures the geometric
            intuition that shifting a set does not change its size. Translation invariance, combined
            with countable additivity and the normalization m([0, 1]) = 1, actually
            <em> characterizes</em> Lebesgue measure uniquely.
          </p>
          <p>
            <strong>Regularity:</strong> Lebesgue measure is both inner regular and outer regular.
            For any measurable set E, m(E) = inf {'{'}m(U) : E ⊆ U, U open{'}'} = sup {'{'}m(K) :
            K ⊆ E, K compact{'}'}. This means we can approximate any measurable set from outside by
            open sets and from inside by compact sets, bridging the abstract definition with concrete
            geometric intuition.
          </p>
        </DeepDive>
      </section>

      {/* Key Takeaways */}
      <section className="bg-gradient-to-r from-rose-50 to-pink-50 dark:from-rose-900/20 dark:to-pink-900/20 rounded-lg p-6">
        <h2 className="text-xl font-semibold text-foreground mb-3">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li>Outer measure covers a set with intervals and takes the smallest total length.</li>
          <li>Carathéodory&apos;s criterion picks out the sets that split every other set cleanly.</li>
          <li>Lebesgue measure agrees with length, ignores translation, and is countably additive.</li>
        </ul>
      </section>
    </MeasureTheoryPageLayout>
  );
}
