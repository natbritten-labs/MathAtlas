'use client';

import { MeasureTheoryPageLayout } from '@/components/MeasureTheory/MeasureTheoryPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { ConvergenceTheoremsDemo } from '@/components/MeasureTheory/ConvergenceTheoremsDemo';

export default function ConvergenceTheoremsPage() {
  return (
    <MeasureTheoryPageLayout slug="convergence-theorems">
      {/* Introduction */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          When Can We Swap Limits and Integrals?
        </h2>
        <p className="text-foreground/80">
          A sequence of functions can shrink to zero at every point while the area under each one
          stays the same. Three theorems say exactly when the limit of the areas equals the area of
          the limit.
        </p>
      </section>

      {/* Interactive Demo */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Visualizing the Convergence Theorems
        </h2>
        <p className="text-foreground/80 mb-4">
          Pick a theorem, then drag the slider to draw more of the sequence. Compare each ∫fₙ in the
          legend with the integral of the limit: under Fatou&apos;s Lemma they can stay apart.
        </p>
        <ConvergenceTheoremsDemo />
        <DeepDive title="When Can We Swap Limits and Integrals?" accentColor="rose">
          <p>
            One of the central questions in analysis is: given a sequence of functions fₙ → f, when
            does ∫ fₙ → ∫ f? In other words, when can we interchange the limit and the integral?
            This interchange is not always valid — there are simple examples where fₙ → 0 pointwise
            yet ∫ fₙ → ∞, or where ∫ fₙ → c ≠ ∫ f. The convergence theorems of Lebesgue theory
            provide precise conditions under which the interchange is justified.
          </p>
          <p>
            The three pillars are the <strong>Monotone Convergence Theorem</strong> (MCT),
            <strong> Fatou&apos;s Lemma</strong>, and the <strong>Dominated Convergence Theorem</strong>
            (DCT). Together, they form the backbone of Lebesgue integration theory. MCT handles
            increasing sequences, Fatou&apos;s Lemma provides a universal one-sided inequality, and
            DCT covers the most common case in applications — sequences bounded by an integrable
            function.
          </p>
          <p>
            These results have no adequate analogues in Riemann integration theory. They are the
            primary reason the Lebesgue integral is preferred in modern analysis, PDE theory,
            probability, and physics. Mastering them is essential for any serious work in these
            fields.
          </p>
        </DeepDive>
        <DeepDive title="The Monotone Convergence Theorem" accentColor="rose">
          <p>
            <strong>Theorem (MCT):</strong> Let (fₙ) be a sequence of non-negative measurable
            functions with fₙ ≤ fₙ₊₁ for all n (i.e., the sequence is increasing). Let
            f = limₙ fₙ (which exists in [0, ∞] by monotonicity). Then ∫ f dμ = limₙ ∫ fₙ dμ.
          </p>
          <p>
            The MCT says that for <em>increasing</em> sequences of non-negative functions, we can
            always pass the limit through the integral. No additional hypotheses are needed beyond
            monotonicity and non-negativity. The result is remarkable because the limit function f
            might not even be bounded — the theorem allows ∫ f = ∞.
          </p>
          <p>
            The MCT is used constantly in the construction of the Lebesgue integral itself (to extend
            from simple functions to general non-negative functions), in the proof of Fubini&apos;s
            theorem, and whenever we need to integrate a series term-by-term: if gₙ ≥ 0, then
            ∫ Σₙ gₙ = Σₙ ∫ gₙ (by applying MCT to the partial sums).
          </p>
          <p>
            The hypotheses are sharp: without monotonicity or non-negativity, the conclusion can
            fail. For example, fₙ = n · χ<sub>(0, 1/n)</sub> satisfies ∫ fₙ = 1 for all n but
            fₙ → 0 pointwise, so limₙ ∫ fₙ = 1 ≠ 0 = ∫ limₙ fₙ. This sequence is not monotone
            increasing, so MCT does not apply.
          </p>
        </DeepDive>
        <DeepDive title="Fatou&apos;s Lemma" accentColor="rose">
          <p>
            <strong>Lemma (Fatou):</strong> If (fₙ) is a sequence of non-negative measurable
            functions, then ∫ lim inf fₙ dμ ≤ lim inf ∫ fₙ dμ. In words: the integral of the
            lim inf is at most the lim inf of the integrals. Fatou&apos;s Lemma requires only
            non-negativity — no monotonicity, no domination, no pointwise convergence.
          </p>
          <p>
            The inequality in Fatou&apos;s Lemma can be <strong>strict</strong>. Consider
            fₙ = n · χ<sub>(0, 1/n)</sub> on [0, 1]. Then fₙ → 0 pointwise, so lim inf fₙ = 0
            and ∫ lim inf fₙ = 0. But ∫ fₙ = 1 for every n, so lim inf ∫ fₙ = 1. We get
            0 &lt; 1, a strict inequality. Mass can &quot;escape to infinity&quot; (or concentrate
            and then vanish), and Fatou&apos;s Lemma only guarantees a lower bound.
          </p>
          <p>
            Despite the inequality going only one way, Fatou&apos;s Lemma is an indispensable tool.
            It is used in the proof of the Dominated Convergence Theorem, in establishing existence
            results via weak convergence, and throughout probability theory (e.g., proving that
            expectations of non-negative random variables are lower semicontinuous under convergence
            in distribution). It is often the first result applied when analyzing a sequence of
            integrals.
          </p>
        </DeepDive>
        <DeepDive title="The Dominated Convergence Theorem" accentColor="rose">
          <p>
            <strong>Theorem (DCT):</strong> Let (fₙ) be a sequence of measurable functions with
            fₙ → f pointwise almost everywhere. Suppose there exists an integrable function g ≥ 0
            with |fₙ| ≤ g for all n (the <strong>dominating function</strong>). Then f is
            integrable, and ∫ f dμ = limₙ ∫ fₙ dμ. Moreover, ∫ |fₙ − f| dμ → 0 (convergence in
            L¹).
          </p>
          <p>
            The DCT is the most widely used convergence theorem in practice. Its hypotheses are easy
            to check: find a single integrable function that bounds the entire sequence. The
            conclusion is strong: not only do the integrals converge, but convergence holds in the
            L¹ norm. The DCT is used to differentiate under the integral sign, to justify
            term-by-term integration of series, and throughout probability theory (e.g., computing
            expectations of transformed random variables).
          </p>
          <p>
            The proof of DCT is elegant: apply Fatou&apos;s Lemma to the non-negative functions
            g + fₙ and g − fₙ separately, then combine. The dominating function g absorbs the
            &quot;escape of mass&quot; that would otherwise cause the inequality in Fatou&apos;s
            Lemma to be strict.
          </p>
          <p>
            <strong>Example:</strong> Let fₙ(x) = sin(x/n) / (1 + x²) for x ∈ ℝ. Then
            fₙ → 0 pointwise, and |fₙ(x)| ≤ 1/(1 + x²) = g(x), which is integrable (∫ g = π).
            By DCT, ∫ fₙ → ∫ 0 = 0. Without the DCT, establishing this would require ad hoc
            estimates for each specific sequence.
          </p>
          <p>
            <strong>Key insight:</strong> The &quot;escape of mass&quot; phenomenon — where a
            sequence of functions with constant integral converges pointwise to zero — is the
            fundamental obstruction to interchanging limits and integrals. MCT prevents it via
            monotonicity, and DCT prevents it via domination. Fatou&apos;s Lemma acknowledges it
            and gives the best possible one-sided bound.
          </p>
        </DeepDive>
      </section>

      {/* Key Takeaways */}
      <section className="bg-gradient-to-r from-rose-50 to-pink-50 dark:from-rose-900/20 dark:to-pink-900/20 rounded-lg p-6">
        <h2 className="text-xl font-semibold text-foreground mb-3">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li>Monotone Convergence: if 0 ≤ fₙ ↗ f, then ∫ fₙ → ∫ f.</li>
          <li>Fatou&apos;s Lemma: ∫ lim inf fₙ ≤ lim inf ∫ fₙ, and mass can escape.</li>
          <li>Dominated Convergence: if |fₙ| ≤ g with g integrable and fₙ → f, then ∫ fₙ → ∫ f.</li>
        </ul>
      </section>
    </MeasureTheoryPageLayout>
  );
}
