'use client';

import { MeasureTheoryPageLayout } from '@/components/MeasureTheory/MeasureTheoryPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';

export default function MeasurableFunctionsPage() {
  return (
    <MeasureTheoryPageLayout slug="measurable-functions">
      {/* Introduction */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          Measurable Functions: The Right Class of Maps
        </h2>
        <p className="text-foreground/80">
          To integrate a function, you need to measure the set where it takes each range of values.
          Functions that allow this are called measurable, and they include every function you are
          likely to meet.
        </p>
        <DeepDive title="Measurable Functions: The Right Class of Maps" accentColor="rose">
          <p>
            In calculus, we integrate continuous functions. In Lebesgue theory, the class of
            integrable functions is vastly larger — but not <em>every</em> function can be
            integrated. The right condition is <strong>measurability</strong>: a function
            f : X → ℝ is measurable (with respect to a σ-algebra F on X) if for every Borel set
            B ⊆ ℝ, the preimage f⁻¹(B) = {'{'}x ∈ X : f(x) ∈ B{'}'} belongs to F.
          </p>
          <p>
            This preimage condition ensures that we can &quot;measure&quot; the set of points where
            f takes values in any reasonable range. In practice, it suffices to check the condition
            for sets of the form (−∞, a] for all a ∈ ℝ, since these generate the Borel σ-algebra.
            Every continuous function is measurable (preimages of open sets are open, hence Borel),
            but measurability is much more permissive: monotone functions, limits of continuous
            functions, and even the characteristic function of the rationals are all measurable.
          </p>
          <p>
            Measurable functions are closed under the algebraic operations (sums, products, scalar
            multiples) and under limits. The closure under limits is the decisive advantage over
            continuous functions: if fₙ → f pointwise and each fₙ is measurable, then f is
            measurable. This stability under limits is exactly what is needed for a powerful
            integration theory.
          </p>
        </DeepDive>
        <DeepDive title="The Preimage Characterization" accentColor="rose">
          <p>
            The definition of measurability through preimages is both natural and powerful. A
            function f : (X, F) → (ℝ, B(ℝ)) is measurable if and only if any of the following
            equivalent conditions hold: (1) f⁻¹((a, ∞)) ∈ F for all a ∈ ℝ, (2) f⁻¹([a, ∞)) ∈ F
            for all a, (3) f⁻¹((−∞, a)) ∈ F for all a, or (4) f⁻¹((−∞, a]) ∈ F for all a. Any
            one of these implies the full Borel-preimage condition because these sets generate B(ℝ).
          </p>
          <p>
            The preimage perspective also makes compositions well-behaved: if f : X → ℝ is
            measurable and g : ℝ → ℝ is Borel measurable, then g ∘ f is measurable. This is because
            (g ∘ f)⁻¹(B) = f⁻¹(g⁻¹(B)), and g⁻¹(B) is Borel when g is Borel measurable and B is
            Borel. In particular, |f|, f², max(f, 0), and min(f, 0) are all measurable when f is.
          </p>
          <p>
            For extended real-valued functions (taking values in [−∞, +∞]), measurability is defined
            analogously, and the sets f⁻¹({'{'}+∞{'}'}) and f⁻¹({'{'}−∞{'}'}) must be measurable.
            This extension is essential for dealing with suprema, infima, and limits of sequences of
            functions, which can naturally take infinite values.
          </p>
        </DeepDive>
        <DeepDive title="Simple Functions as Building Blocks" accentColor="rose">
          <p>
            A <strong>simple function</strong> is a measurable function that takes only finitely many
            values. Every simple function can be written as φ = Σᵢ₌₁ⁿ aᵢ · χ<sub>E<sub>i</sub></sub>, where
            a₁, …, aₙ are distinct real numbers and E₁, …, Eₙ are pairwise disjoint measurable
            sets whose union is X. Here χ<sub>E</sub> denotes the characteristic (indicator) function of E.
          </p>
          <p>
            Simple functions play the role in Lebesgue theory that step functions play in Riemann
            integration. Their integral is defined in the obvious way: ∫ φ dμ = Σᵢ aᵢ · μ(Eᵢ).
            This definition is unambiguous and satisfies all the linearity and monotonicity properties
            we expect. The key difference from Riemann step functions is that the sets Eᵢ can be
            <em>any</em> measurable sets, not just intervals.
          </p>
          <p>
            The <strong>approximation theorem</strong> states that every non-negative measurable
            function f is the pointwise limit of an increasing sequence of simple functions:
            0 ≤ φ₁ ≤ φ₂ ≤ … ≤ f with φₙ → f pointwise. If f is bounded, the convergence is
            uniform. This approximation from below is the bridge that connects simple functions to
            the full Lebesgue integral — we define ∫ f dμ = limₙ ∫ φₙ dμ.
          </p>
        </DeepDive>
        <DeepDive title="Littlewood&apos;s Three Principles" accentColor="rose">
          <p>
            J.E. Littlewood articulated three guiding principles that capture the essence of
            Lebesgue&apos;s theory: (1) every measurable set is &quot;nearly&quot; a finite union of
            intervals, (2) every measurable function is &quot;nearly&quot; continuous, and (3) every
            convergent sequence of measurable functions &quot;nearly&quot; converges uniformly. The
            word &quot;nearly&quot; is made precise by allowing exceptions on sets of arbitrarily
            small measure.
          </p>
          <p>
            The second principle is formalized by <strong>Lusin&apos;s theorem</strong>: if
            f : [a, b] → ℝ is measurable and ε &gt; 0, there exists a closed set F ⊆ [a, b] with
            m([a, b] \ F) &lt; ε such that f restricted to F is continuous. In other words, a
            measurable function is continuous except on a set of arbitrarily small measure. This does
            not mean f is &quot;almost everywhere continuous&quot; — the exceptional set changes with
            ε — but it means measurable functions are never far from being continuous.
          </p>
          <p>
            The third principle is <strong>Egoroff&apos;s theorem</strong>: if fₙ → f pointwise
            almost everywhere on a set E of finite measure, then for every ε &gt; 0, there exists a
            measurable subset F ⊆ E with m(E \ F) &lt; ε such that fₙ → f uniformly on F. Egoroff&apos;s
            theorem is a powerful tool because uniform convergence is much easier to work with than
            pointwise convergence — and Egoroff tells us that pointwise convergence is &quot;almost&quot;
            uniform.
          </p>
        </DeepDive>
        <DeepDive title="From Measurable Functions to Integration" accentColor="rose">
          <p>
            The theory of measurable functions is the foundation on which the Lebesgue integral is
            built. The construction proceeds in stages: first define the integral for simple
            functions (a finite sum), then extend to non-negative measurable functions (via
            approximation by simple functions), and finally to general measurable functions (by
            writing f = f⁺ − f⁻ and integrating each part separately).
          </p>
          <p>
            The closure of measurable functions under limits is the key property that makes
            the convergence theorems (Monotone Convergence, Dominated Convergence) possible. Without
            it, we could not guarantee that the limit of a sequence of integrable functions is even
            measurable, let alone integrable. This is the fundamental reason Lebesgue&apos;s theory
            is superior to Riemann&apos;s for the purposes of modern analysis.
          </p>
          <p>
            In probability theory, measurable functions are called <strong>random variables</strong>.
            The preimage condition ensures that events like {'{'}X ≤ a{'}'} are in the σ-algebra of
            events and can be assigned probabilities. The distribution of a random variable is the
            pushforward measure μ<sub>X</sub>(B) = P(X⁻¹(B)), and expectations are Lebesgue integrals.
            Measure theory and probability are thus two faces of the same coin.
          </p>
        </DeepDive>
      </section>

      {/* Key Takeaways */}
      <section className="bg-gradient-to-r from-rose-50 to-pink-50 dark:from-rose-900/20 dark:to-pink-900/20 rounded-lg p-6">
        <h2 className="text-xl font-semibold text-foreground mb-3">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li>A function is measurable when the preimage of every Borel set is measurable.</li>
          <li>Every non-negative measurable function is a rising limit of simple functions.</li>
          <li>Lusin and Egoroff: measurable is nearly continuous, pointwise is nearly uniform.</li>
        </ul>
      </section>
    </MeasureTheoryPageLayout>
  );
}
