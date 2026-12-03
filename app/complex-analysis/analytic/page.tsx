import { ComplexPageLayout } from '@/components/ComplexAnalysis/ComplexPageLayout';
import { InfinitesimalSquareDemo } from '@/components/ComplexAnalysis/InfinitesimalSquareDemo';
import { HarmonicVisualizer } from '@/components/ComplexAnalysis/HarmonicVisualizer';
import { AnalyticityTester } from '@/components/ComplexAnalysis/AnalyticityTester';
import { PageHeader, SummaryCard, FormulaBox } from '@/components/ComplexAnalysis/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { MATH } from '@/lib/complex/math-symbols';

export default function AnalyticFunctionsPage() {
  return (
    <ComplexPageLayout slug="analytic">
      {/* Introduction */}
      <PageHeader title="Analytic Functions" theme="blue">
        <p>
          Being differentiable in the complex sense is a strict test, and most functions fail it.
          The ones that pass, the <strong>analytic</strong> functions, get a lot of structure for
          free.
        </p>
      </PageHeader>

      {/* Demo 1: Cauchy-Riemann Equations */}
      <section className="mb-16">
        <div className="mb-6">
          <h2 className="text-3xl font-bold text-foreground mb-3">
            1. What a Tiny Square Becomes
          </h2>
          <p className="text-foreground/80 text-lg leading-relaxed">
            Drag the small square and shrink it. Under an analytic function its image becomes a
            rotated, scaled square; under z̄ or |z|² it flips, shears, or flattens however far you
            zoom.
          </p>
        </div>
        <InfinitesimalSquareDemo />
        <DeepDive title="Cauchy-Riemann Equations" accentColor="orange">
          <p>
            In complex analysis, a function is <strong>analytic</strong> (or{' '}
            <strong>holomorphic</strong>) if it is complex differentiable in a neighborhood of every
            point in its domain. This seemingly simple requirement has profound consequences!
          </p>
          <p>
            The key to understanding analyticity is the <strong>Cauchy-Riemann equations</strong> -
            a pair of partial differential equations that relate the real and imaginary parts of a
            complex function.
          </p>
          <p>
            For a function <span className="font-mono">f(z) = u(x,y) + iv(x,y)</span> to be
            analytic, it must satisfy the Cauchy-Riemann equations:
          </p>
          <FormulaBox>
            {MATH.PARTIAL}u/{MATH.PARTIAL}x = {MATH.PARTIAL}v/{MATH.PARTIAL}y &nbsp;&nbsp;&nbsp; and
            &nbsp;&nbsp;&nbsp; {MATH.PARTIAL}u/{MATH.PARTIAL}y = -{MATH.PARTIAL}v/{MATH.PARTIAL}x
          </FormulaBox>
          <p>
            Zoomed in far enough, any smooth map of the plane looks like its Jacobian matrix
            [[uₓ, u<sub>y</sub>], [vₓ, v<sub>y</sub>]]. Complex differentiability asks for more: the Jacobian must be
            multiplication by a single complex number f′(z₀), which rotates by arg f′(z₀) and scales
            by |f′(z₀)|. A matrix [[p, −q], [q, p]] does exactly that, and matching it entry by entry
            gives the two equations above.
          </p>
          <p>
            Another way to say it: every real-linear map can be written dz ↦ a·dz + b·dz̄, with a =
            ∂f/∂z and b = ∂f/∂z̄. The dz̄ part is what flips and shears the square in the demo, and
            the Cauchy–Riemann equations are the single condition ∂f/∂z̄ = 0.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2: Harmonic Functions */}
      <section className="mb-16">
        <div className="mb-6">
          <h2 className="text-3xl font-bold text-foreground mb-3">
            2. Harmonic Functions Visualizer
          </h2>
          <p className="text-foreground/80 text-lg leading-relaxed">
            Choose an analytic function and compare its real part u with its imaginary part v. Both
            are harmonic, and their level curves cross at right angles.
          </p>
        </div>
        <HarmonicVisualizer />
        <DeepDive title="Harmonic Functions" accentColor="orange">
          <p>
            The real and imaginary parts of an analytic function are{' '}
            <strong>harmonic functions</strong> - they satisfy Laplace&apos;s equation:
          </p>
          <FormulaBox>
            {MATH.LAPLACIAN}u = {MATH.PARTIAL}²u/{MATH.PARTIAL}x² + {MATH.PARTIAL}²u/{MATH.PARTIAL}y² = 0
          </FormulaBox>
          <p>
            Harmonic functions have many beautiful properties: they have no local maxima or minima,
            the level curves of u and its harmonic conjugate v are orthogonal, and they model
            steady-state heat distribution.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3: Analyticity Tester */}
      <section className="mb-16">
        <div className="mb-6">
          <h2 className="text-3xl font-bold text-foreground mb-3">
            3. Analyticity Tester
          </h2>
          <p className="text-foreground/80 text-lg leading-relaxed">
            Test each function and see which pass. Start with <span className="font-mono">z</span>{' '}
            and <span className="font-mono">eᶻ</span>, then try the conjugate{' '}
            <span className="font-mono">z̄</span> and <span className="font-mono">|z|²</span>.
          </p>
        </div>
        <AnalyticityTester />
        <DeepDive title="Which Functions Are Analytic?" accentColor="orange">
          <p>
            Not all complex functions are analytic! Test various functions to see which satisfy the
            Cauchy-Riemann equations. Some surprising examples:
          </p>
          <ul className="list-disc list-inside space-y-2">
            <li>
              <span className="font-mono">f(z) = z</span> is analytic everywhere ✓
            </li>
            <li>
              <span className="font-mono">f(z) = z̄</span> (conjugate) is NOT analytic ✗
            </li>
            <li>
              <span className="font-mono">f(z) = |z|²</span> is complex differentiable only at z = 0,
              so it is analytic nowhere ✗
            </li>
            <li>
              <span className="font-mono">f(z) = eᶻ</span> is analytic everywhere ✓
            </li>
          </ul>
          <p>
            <strong>Analyticity is Rare:</strong> Most functions from ℝ² → ℝ² are not analytic.
            Only those that satisfy C-R equations have this special property.
          </p>
          <p>
            <strong>Powerful Consequences:</strong> Analytic functions have infinite derivatives,
            can be represented as power series, and satisfy the Cauchy Integral Theorem - topics
            we&apos;ll explore next!
          </p>
        </DeepDive>
      </section>

      {/* Summary */}
      <SummaryCard title="Key Takeaways" theme="purple">
        <ul className="space-y-1 list-disc list-inside">
          <li>Analytic means complex differentiable near every point</li>
          <li>The Cauchy-Riemann equations are the test for complex differentiability</li>
          <li>
            The real and imaginary parts of an analytic function are harmonic ({MATH.LAPLACIAN}u =
            0, {MATH.LAPLACIAN}v = 0)
          </li>
          <li>Most smooth maps of the plane, like z̄, are not analytic</li>
        </ul>
      </SummaryCard>
    </ComplexPageLayout>
  );
}
