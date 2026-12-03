'use client';

import { MeasureTheoryPageLayout } from '@/components/MeasureTheory/MeasureTheoryPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { LebesgueVsRiemannDemo } from '@/components/MeasureTheory/LebesgueVsRiemannDemo';

export default function LebesgueIntegrationPage() {
  return (
    <MeasureTheoryPageLayout slug="lebesgue-integration">
      {/* Introduction */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          The Lebesgue Integral
        </h2>
        <p className="text-foreground/80">
          Riemann slices the area under a graph into vertical strips. Lebesgue slices it
          horizontally and asks how much of the axis sits at each height, which lets him integrate
          functions Riemann cannot.
        </p>
      </section>

      {/* Lebesgue vs Riemann */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Lebesgue vs. Riemann: Partitioning the Range
        </h2>
        <p className="text-foreground/80 mb-4">
          Switch between Riemann (vertical) and Lebesgue (horizontal), pick a function, and drag the
          partitions slider. Watch both sums close in on the exact value shown under the plot.
        </p>
        <LebesgueVsRiemannDemo />
        <DeepDive title="The Lebesgue Integral" accentColor="rose">
          <p>
            The <strong>Lebesgue integral</strong> is the natural integration theory built on measure
            theory. While the Riemann integral partitions the <em>domain</em> into small intervals
            and approximates the function on each, the Lebesgue integral partitions the
            <em> range</em> and measures the size of each preimage. This seemingly simple change of
            perspective has profound consequences: the Lebesgue integral can handle a vastly larger
            class of functions and has far better convergence properties.
          </p>
          <p>
            Henri Lebesgue introduced his integral in his 1902 doctoral thesis, revolutionizing
            analysis. His approach resolved longstanding problems about the interchange of limits
            and integrals, provided a natural framework for Fourier analysis, and laid the
            groundwork for functional analysis and probability theory. Today, the Lebesgue integral
            is the standard tool throughout mathematics, physics, and engineering.
          </p>
          <p>
            The construction proceeds in three stages: first for simple functions (where the integral
            is a finite weighted sum), then for non-negative measurable functions (via suprema of
            simple function integrals), and finally for general measurable functions (by decomposing
            into positive and negative parts). Each stage builds naturally on the previous one.
          </p>
        </DeepDive>
        <DeepDive title="Integration of Simple Functions" accentColor="rose">
          <p>
            Recall that a simple function φ = Σᵢ₌₁ⁿ aᵢ · χ<sub>E<sub>i</sub></sub> takes finitely many
            values a₁, …, aₙ on measurable sets E₁, …, Eₙ. Its integral with respect to a
            measure μ is defined as ∫ φ dμ = Σᵢ₌₁ⁿ aᵢ · μ(Eᵢ). This is the &quot;obvious&quot;
            definition: multiply each value by the measure of the set where the function takes that
            value, and sum.
          </p>
          <p>
            This definition is well-defined (independent of the particular representation of φ),
            linear (∫ (αφ + βψ) dμ = α ∫ φ dμ + β ∫ ψ dμ), and monotone (if φ ≤ ψ then
            ∫ φ dμ ≤ ∫ ψ dμ). These three properties — well-definedness, linearity, and
            monotonicity — are exactly what we need to extend the integral to all measurable
            functions.
          </p>
          <p>
            The key idea for extending beyond simple functions is the approximation theorem: every
            non-negative measurable function f is the increasing limit of simple functions φₙ ↗ f.
            We define ∫ f dμ = limₙ ∫ φₙ dμ. The Monotone Convergence Theorem (covered in the
            next lesson) guarantees this limit is well-defined and independent of the approximating
            sequence.
          </p>
        </DeepDive>
        <DeepDive title="Lebesgue vs. Riemann: Partitioning the Range" accentColor="rose">
          <p>
            The fundamental difference between the two integrals is what gets partitioned. The
            <strong>Riemann integral</strong> divides the domain [a, b] into subintervals
            [xᵢ, xᵢ₊₁] and forms sums Σ f(xᵢ*) · (xᵢ₊₁ − xᵢ). The
            <strong> Lebesgue integral</strong> divides the range of f into thin horizontal strips
            [yⱼ, yⱼ₊₁) and forms sums Σ yⱼ · μ({'{'}x : yⱼ ≤ f(x) &lt; yⱼ₊₁{'}'}). The
            Riemann approach asks &quot;what does f do on this interval?&quot; while the Lebesgue
            approach asks &quot;where does f take this value?&quot;
          </p>
          <p>
            Lebesgue himself gave a beautiful analogy: imagine counting a pile of bills. The Riemann
            approach is like picking up the bills one by one in order and adding their values.
            The Lebesgue approach is like sorting the bills by denomination first — all the $1 bills,
            all the $5 bills, etc. — and then multiplying each denomination by its count. Both give
            the same total, but the sorting approach is more systematic and works even when the pile
            is wildly disorganized.
          </p>
          <p>
            <strong>Key insight:</strong> The Riemann integral requires the function to be
            &quot;well-behaved&quot; on each subinterval (roughly, continuous almost everywhere).
            The Lebesgue integral only needs the level sets {'{'}f ≥ a{'}'} to be measurable. This
            is why the Lebesgue integral handles far more functions — measurability is a much
            weaker condition than continuity.
          </p>
        </DeepDive>
        <DeepDive title="The Dirichlet Function: A Showcase Example" accentColor="rose">
          <p>
            The <strong>Dirichlet function</strong> D(x) = χ<sub>ℚ</sub>(x) equals 1 on the rationals and 0
            on the irrationals. It is discontinuous everywhere: in every interval, no matter how
            small, there are both rationals (where D = 1) and irrationals (where D = 0). This
            function is the canonical example of a function that is not Riemann integrable.
          </p>
          <p>
            For any partition of [0, 1], every subinterval contains both rationals and irrationals.
            The upper Riemann sum is always 1 (choosing rational sample points) and the lower Riemann
            sum is always 0 (choosing irrational sample points). Since these never converge, D is not
            Riemann integrable.
          </p>
          <p>
            But D is Lebesgue integrable! Since ℚ ∩ [0, 1] is measurable with m(ℚ ∩ [0, 1]) = 0,
            we have ∫₀¹ D dm = 1 · m(ℚ ∩ [0, 1]) + 0 · m((ℝ \ ℚ) ∩ [0, 1]) = 1 · 0 + 0 · 1 = 0.
            The Lebesgue integral handles D effortlessly because it measures the level sets: the set
            where D = 1 has measure zero, and the set where D = 0 has measure one. The answer is
            simply 1 · 0 + 0 · 1 = 0.
          </p>
        </DeepDive>
        <DeepDive title="Advantages of the Lebesgue Integral" accentColor="rose">
          <p>
            Beyond handling more functions, the Lebesgue integral has superior
            <strong> convergence properties</strong>. The Monotone Convergence Theorem and Dominated
            Convergence Theorem provide clean, general conditions under which limₙ ∫ fₙ = ∫ limₙ fₙ.
            No comparable results exist for the Riemann integral without additional hypotheses like
            uniform convergence.
          </p>
          <p>
            The Lebesgue integral also yields <strong>complete</strong> function spaces. The space
            L¹(ℝ) of Lebesgue-integrable functions (modulo functions equal almost everywhere) is a
            Banach space — every Cauchy sequence converges. The analogous space of Riemann-integrable
            functions is not complete, which makes it unsuitable for the needs of functional analysis,
            PDE theory, and quantum mechanics.
          </p>
          <p>
            Furthermore, the Lebesgue integral works naturally on abstract measure spaces, not just
            on ℝⁿ. This generality is essential for probability theory (where the underlying space
            can be any sample space), ergodic theory (where we integrate over dynamical systems),
            and harmonic analysis (where we integrate over locally compact groups). The Riemann
            integral, tied as it is to the structure of ℝⁿ, cannot match this versatility.
          </p>
        </DeepDive>
      </section>

      {/* Key Takeaways */}
      <section className="bg-gradient-to-r from-rose-50 to-pink-50 dark:from-rose-900/20 dark:to-pink-900/20 rounded-lg p-6">
        <h2 className="text-xl font-semibold text-foreground mb-3">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li>Lebesgue partitions the range and measures each level set.</li>
          <li>The Dirichlet function defeats Riemann but has Lebesgue integral 0.</li>
          <li>Lebesgue integration brings strong convergence theorems and complete spaces like L¹.</li>
        </ul>
      </section>
    </MeasureTheoryPageLayout>
  );
}
