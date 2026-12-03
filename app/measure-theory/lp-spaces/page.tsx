'use client';

import { MeasureTheoryPageLayout } from '@/components/MeasureTheory/MeasureTheoryPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { LpNormDemo, InequalitiesDemo } from '@/components/MeasureTheory/LpNormDemo';

export default function LpSpacesPage() {
  return (
    <MeasureTheoryPageLayout slug="lp-spaces">
      {/* Introduction */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          L<sup>p</sup> Spaces: Where Measure Theory Meets Functional Analysis
        </h2>
        <p className="text-foreground/80">
          There is more than one way to measure how big a function is. The L<sup>p</sup> norms form a dial: at
          p = 1 they average the whole function, and as p grows they care only about its tallest
          peak.
        </p>
      </section>

      {/* Lp Norm */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          The L<sup>p</sup> Norm and Its Geometry
        </h2>
        <p className="text-foreground/80 mb-4">
          Pick a function and drag p to move along its norm curve. Compare the tall spike, whose
          norm grows with p, with the step function, whose norm stays at 1.
        </p>
        <LpNormDemo />
        <DeepDive title="L^p Spaces: Where Measure Theory Meets Functional Analysis" accentColor="rose">
          <p>
            The <strong>L<sup>p</sup> spaces</strong> are the function spaces that emerge naturally from the
            Lebesgue integral. For 1 ≤ p &lt; ∞, the space L<sup>p</sup>(X, μ) consists of all measurable
            functions f : X → ℝ (or ℂ) such that ∫ |f|ᵖ dμ &lt; ∞, with the norm
            ‖f‖<sub>p</sub> = (∫ |f|ᵖ dμ)<sup>1/p</sup>. For p = ∞, L<sup>∞</sup> consists of essentially bounded
            functions with the essential supremum norm ‖f‖<sub>∞</sub> = ess sup |f|.
          </p>
          <p>
            Technically, elements of L<sup>p</sup> are not individual functions but <strong>equivalence
            classes</strong> of functions that agree almost everywhere. Two functions f and g with
            f = g a.e. represent the same element of L<sup>p</sup>. This identification is necessary to make
            ‖·‖<sub>p</sub> a true norm (not just a seminorm): ‖f‖<sub>p</sub> = 0 implies f = 0 a.e., which means
            f = 0 in L<sup>p</sup>.
          </p>
          <p>
            L<sup>p</sup> spaces are the natural habitat for studying convergence, approximation, and duality
            in analysis. They appear throughout mathematics: in PDE theory (weak solutions live in
            Sobolev spaces built from L<sup>p</sup>), in probability (moments of random variables are L<sup>p</sup> norms),
            in signal processing (L² is the space of finite-energy signals), and in quantum mechanics
            (L² is the Hilbert space of wave functions).
          </p>
        </DeepDive>
        <DeepDive title="The L^p Norm and Its Geometry" accentColor="rose">
          <p>
            The parameter p controls how the norm weights large versus small values of |f|. For
            small p (close to 1), the norm is relatively tolerant of large spikes — it integrates
            |f|ᵖ, and raising to a low power dampens peaks. For large p, the norm heavily penalizes
            large values, and as p → ∞, the L<sup>p</sup> norm converges to the essential supremum ‖f‖<sub>∞</sub> =
            ess sup |f|. This interpolation between &quot;average size&quot; (L¹) and &quot;worst
            case&quot; (L<sup>∞</sup>) is one of the most useful features of the L<sup>p</sup> scale.
          </p>
          <p>
            The unit ball {'{'}f : ‖f‖<sub>p</sub> ≤ 1{'}'} changes shape with p. In finite dimensions, the
            L¹ unit ball is a cross-polytope (diamond), the L² ball is the Euclidean ball, and the
            L<sup>∞</sup> ball is a cube. As p increases, the ball &quot;inflates&quot; from the diamond toward
            the cube. This geometric picture helps build intuition for how different L<sup>p</sup> norms
            measure size.
          </p>
          <p>
            <strong>Key insight:</strong> The choice of p reflects a trade-off. L¹ treats all
            values proportionally (good for sparse functions). L² minimizes squared error (good for
            energy and least-squares). L<sup>∞</sup> controls the maximum deviation (good for uniform
            approximation). Choosing the right p for your problem is an art.
          </p>
        </DeepDive>
      </section>

      {/* Hölder and Minkowski */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Hölder&apos;s and Minkowski&apos;s Inequalities
        </h2>
        <p className="text-foreground/80 mb-4">
          Drag p (its conjugate q follows) and compare the two sides of each inequality for a fixed
          pair of functions. However you set p, the left side never exceeds the right.
        </p>
        <InequalitiesDemo />
        <DeepDive title="Hölder&apos;s and Minkowski&apos;s Inequalities" accentColor="rose">
          <p>
            <strong>Hölder&apos;s inequality:</strong> If 1 ≤ p, q ≤ ∞ with 1/p + 1/q = 1
            (conjugate exponents), then for f ∈ L<sup>p</sup> and g ∈ L<sup>q</sup>, the product fg is in L¹ and
            ∫ |fg| dμ ≤ ‖f‖<sub>p</sub> · ‖g‖<sub>q</sub>. The special case p = q = 2 is the Cauchy-Schwarz
            inequality. Hölder&apos;s inequality is the fundamental estimate for products of
            functions in different L<sup>p</sup> spaces.
          </p>
          <p>
            <strong>Minkowski&apos;s inequality:</strong> For 1 ≤ p ≤ ∞ and f, g ∈ L<sup>p</sup>,
            ‖f + g‖<sub>p</sub> ≤ ‖f‖<sub>p</sub> + ‖g‖<sub>p</sub>. This is the triangle inequality for the L<sup>p</sup> norm, and it is
            what makes ‖·‖<sub>p</sub> a genuine norm (not just a function). The proof for 1 &lt; p &lt; ∞
            uses Hölder&apos;s inequality applied to |f + g|ᵖ = |f + g|<sup>p−1</sup> · |f + g|
            ≤ |f + g|<sup>p−1</sup> · (|f| + |g|).
          </p>
          <p>
            <strong>Key insight:</strong> Hölder&apos;s inequality tells us which function spaces
            pair naturally: L<sup>p</sup> and L<sup>q</sup> are &quot;dual&quot; when 1/p + 1/q = 1. This duality is
            made precise by the Riesz representation theorem, which identifies (L<sup>p</sup>)* with L<sup>q</sup> for
            1 &lt; p &lt; ∞. The interplay between a space and its dual is central to modern
            analysis.
          </p>
        </DeepDive>
        <DeepDive title="Completeness: The Riesz-Fischer Theorem" accentColor="rose">
          <p>
            The <strong>Riesz-Fischer theorem</strong> states that for 1 ≤ p ≤ ∞, every Cauchy
            sequence in L<sup>p</sup> converges to an element of L<sup>p</sup>. In other words, L<sup>p</sup> is a <strong>Banach
            space</strong> — a complete normed vector space. Completeness is the single most
            important structural property of L<sup>p</sup> spaces, and it is a direct consequence of the
            Lebesgue integral&apos;s convergence theorems.
          </p>
          <p>
            The proof uses a clever subsequence argument: given a Cauchy sequence (fₙ) in L<sup>p</sup>,
            extract a subsequence (fₙₖ) with ‖fₙₖ₊₁ − fₙₖ‖<sub>p</sub> &lt; 2⁻ᵏ. The telescoping series
            fₙ₁ + Σₖ (fₙₖ₊₁ − fₙₖ) converges absolutely in L<sup>p</sup> (by comparison with a geometric
            series), and the Monotone Convergence Theorem shows it converges almost everywhere to
            some f ∈ L<sup>p</sup>. Then ‖fₙ − f‖<sub>p</sub> → 0 by the triangle inequality.
          </p>
          <p>
            Completeness is essential for applying the major theorems of functional analysis — the
            Banach-Steinhaus theorem, the open mapping theorem, the closed graph theorem — to L<sup>p</sup>{' '}
            spaces. It is also what makes L<sup>p</sup> spaces suitable as solution spaces for differential
            equations: completeness guarantees that limit procedures (e.g., Galerkin approximation)
            converge to actual solutions, not phantom limits that escape the space.
          </p>
        </DeepDive>
        <DeepDive title="L² as a Hilbert Space" accentColor="rose">
          <p>
            Among all L<sup>p</sup> spaces, <strong>L²</strong> is special: it is the only one that is a
            <strong> Hilbert space</strong>. The inner product ⟨f, g⟩ = ∫ f · g̅ dμ (where g̅
            denotes complex conjugation) satisfies all the axioms of an inner product, and the
            induced norm ‖f‖₂ = ⟨f, f⟩<sup>1/2</sup> = (∫ |f|² dμ)<sup>1/2</sup> is the L²
            norm. The Cauchy-Schwarz inequality |⟨f, g⟩| ≤ ‖f‖₂ · ‖g‖₂ is the p = 2 case of
            Hölder.
          </p>
          <p>
            The inner product structure gives L² geometric features that other L<sup>p</sup> spaces lack:
            orthogonality, projections, and orthonormal bases. Every separable Hilbert space is
            isometrically isomorphic to ℓ² (the space of square-summable sequences), so L²(X, μ)
            is &quot;the same space&quot; as ℓ² up to a choice of orthonormal basis. This is the
            content of the <strong>Riesz-Fischer theorem</strong> in its Hilbert space form.
          </p>
          <p>
            Fourier analysis lives naturally in L². The Fourier transform is a unitary operator on
            L²(ℝ) (Plancherel&apos;s theorem), and Fourier series provide orthonormal bases for
            L²([0, 2π]). Parseval&apos;s identity ‖f‖₂² = Σₙ |⟨f, eₙ⟩|² expresses the L² norm
            in terms of Fourier coefficients, connecting the time and frequency domains.
          </p>
          <p>
            In quantum mechanics, the state space of a quantum system is a separable Hilbert space,
            typically L²(ℝ³). Observables are self-adjoint operators, and measurements correspond to
            projections onto eigenspaces. The entire mathematical framework of quantum theory rests
            on the Hilbert space structure of L² — a direct descendant of Lebesgue&apos;s integral.
          </p>
        </DeepDive>
      </section>

      {/* Key Takeaways */}
      <section className="bg-gradient-to-r from-rose-50 to-pink-50 dark:from-rose-900/20 dark:to-pink-900/20 rounded-lg p-6">
        <h2 className="text-xl font-semibold text-foreground mb-3">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li>L<sup>p</sup> spaces are complete: every Cauchy sequence converges (Riesz-Fischer).</li>
          <li>Hölder bounds products; Minkowski is the triangle inequality for ‖·‖<sub>p</sub>.</li>
          <li>L² is the one L<sup>p</sup> space with an inner product, making it a Hilbert space.</li>
        </ul>
      </section>
    </MeasureTheoryPageLayout>
  );
}
