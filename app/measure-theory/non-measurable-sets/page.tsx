'use client';

import { MeasureTheoryPageLayout } from '@/components/MeasureTheory/MeasureTheoryPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { VitaliSetDemo } from '@/components/MeasureTheory/VitaliSetDemo';

export default function NonMeasurableSetsPage() {
  return (
    <MeasureTheoryPageLayout slug="non-measurable-sets">
      {/* Introduction */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          Non-Measurable Sets: The Limits of Measure
        </h2>
        <p className="text-foreground/80">
          Some sets are so scattered that no sensible notion of length fits them. Giuseppe Vitali
          built the first one in 1905, using the Axiom of Choice.
        </p>
      </section>

      {/* Interactive Demo */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Visualizing the Vitali Argument
        </h2>
        <p className="text-foreground/80 mb-4">
          Step through Vitali&apos;s construction with the buttons. Follow how one point from each
          class, shifted by every rational, fills [0, 1) exactly once, and why that leaves no
          possible length for the chosen set.
        </p>
        <VitaliSetDemo />
        <DeepDive title="Non-Measurable Sets: The Limits of Measure" accentColor="rose">
          <p>
            One of the most profound results in measure theory is that <strong>not every subset of ℝ
            is Lebesgue measurable</strong>. This is not a deficiency of the Lebesgue construction —
            it is an inherent limitation. No measure on ℝ can simultaneously be (1) defined on all
            subsets, (2) countably additive, (3) translation-invariant, and (4) normalized so that
            m([0, 1]) = 1. Something must give, and in standard measure theory, we give up measuring
            all subsets.
          </p>
          <p>
            The first explicit construction of a non-measurable set was given by Giuseppe Vitali in
            1905. His argument is elegant and requires only basic properties of the rationals and
            the Axiom of Choice. The existence of non-measurable sets is deeply connected to
            foundational questions in set theory and has inspired extensive research into
            alternative set-theoretic frameworks.
          </p>
          <p>
            Understanding why non-measurable sets exist is essential for appreciating <em>why</em>
            measure theory is structured the way it is. The σ-algebra is not an arbitrary restriction
            — it is the necessary framework that makes consistent measurement possible.
          </p>
        </DeepDive>
        <DeepDive title="The Vitali Construction" accentColor="rose">
          <p>
            Define an equivalence relation on [0, 1) by x ~ y if and only if x − y ∈ ℚ. This
            partitions [0, 1) into uncountably many equivalence classes, each of which is a
            translated copy of ℚ ∩ [0, 1) (modulo 1). By the <strong>Axiom of Choice</strong>,
            we can select exactly one representative from each equivalence class to form a set V —
            this is the <strong>Vitali set</strong>.
          </p>
          <p>
            Now consider the translates V + q (mod 1) for each rational q ∈ [0, 1) ∩ ℚ. These
            translates are pairwise disjoint (if x ∈ (V + q₁) ∩ (V + q₂), then the representatives
            would be equivalent, contradicting the selection). Moreover, their union is all of [0, 1):
            every x ∈ [0, 1) is equivalent to some v ∈ V, so x ∈ V + (x − v).
          </p>
          <p>
            If V were measurable, then by translation invariance each translate V + q would have the
            same measure m(V). By countable additivity of the disjoint union, 1 = m([0, 1)) =
            Σ<sub>q</sub> m(V + q) = Σ<sub>q</sub> m(V). But a countable sum of identical non-negative terms is either
            0 (if m(V) = 0) or ∞ (if m(V) &gt; 0). Neither equals 1. This is a contradiction, so V
            cannot be Lebesgue measurable.
          </p>
          <p>
            <strong>Key insight:</strong> The contradiction arises from the interplay of three
            properties: translation invariance forces all translates to have the same measure,
            countable additivity requires the measures to sum to 1, and there are countably many
            translates. No single number, summed countably many times, can equal 1.
          </p>
        </DeepDive>
        <DeepDive title="The Role of the Axiom of Choice" accentColor="rose">
          <p>
            The Axiom of Choice (AC) is essential to Vitali&apos;s construction. We need AC to
            select one representative from each of the uncountably many equivalence classes. Without
            AC, the argument breaks down — we cannot form V in the first place. This raises a natural
            question: do non-measurable sets exist without the Axiom of Choice?
          </p>
          <p>
            The answer, remarkably, is <strong>no</strong> — at least not necessarily. Robert
            Solovay showed in 1970 that if an inaccessible cardinal exists, then there is a model of
            set theory (ZF + Dependent Choice, without full AC) in which <em>every</em> subset of ℝ
            is Lebesgue measurable. In the <strong>Solovay model</strong>, there are no Vitali sets,
            no Banach-Tarski paradoxes, and measure theory works on all subsets.
          </p>
          <p>
            However, the Solovay model gives up the full Axiom of Choice, keeping only Dependent
            Choice (which suffices for most of analysis). Working mathematicians generally accept AC
            and live with non-measurable sets as a necessary price. The Banach-Tarski paradox — which
            decomposes a ball into finitely many pieces that can be reassembled into two balls of the
            same size — is another dramatic consequence of AC applied to non-measurable sets in ℝ³.
          </p>
        </DeepDive>
        <DeepDive title="Why σ-Algebras Are Necessary" accentColor="rose">
          <p>
            The existence of non-measurable sets explains <em>why</em> measure theory requires
            σ-algebras. If we could measure every subset, we would not need to restrict our
            attention. But since some subsets are inherently non-measurable (assuming AC), we must
            carefully delineate which sets we allow ourselves to measure. The σ-algebra is precisely
            this delineation.
          </p>
          <p>
            The Lebesgue σ-algebra strikes a careful balance. Extending all the way to every subset
            of ℝ is impossible — no translation-invariant, countably additive extension of length can
            measure sets like the Vitali set. Making it
            smaller (say, restricting to Borel sets) loses completeness — subsets of measure-zero sets
            would not all be measurable.
          </p>
          <p>
            Non-measurable sets also appear naturally in other contexts. In probability theory, the
            σ-algebra of events must be chosen carefully to avoid paradoxes. In functional analysis,
            the theory of Lp spaces relies on the completeness of Lebesgue measure, which in turn
            depends on having the right σ-algebra. The lesson is clear: σ-algebras are not a
            technicality but a fundamental structural necessity.
          </p>
        </DeepDive>
      </section>

      {/* Key Takeaways */}
      <section className="bg-gradient-to-r from-rose-50 to-pink-50 dark:from-rose-900/20 dark:to-pink-900/20 rounded-lg p-6">
        <h2 className="text-xl font-semibold text-foreground mb-3">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li>The Vitali set cannot be given any translation-invariant, countably additive measure.</li>
          <li>Its construction needs the Axiom of Choice; without it, every set can be measurable.</li>
          <li>That is why measure theory works inside a σ-algebra.</li>
        </ul>
      </section>
    </MeasureTheoryPageLayout>
  );
}
