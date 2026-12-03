import { ComplexPageLayout } from '@/components/ComplexAnalysis/ComplexPageLayout';
import { ContourIntegrator } from '@/components/ComplexAnalysis/ContourIntegrator';
import { CauchyTheoremDemo } from '@/components/ComplexAnalysis/CauchyTheoremDemo';
import { CauchyFormulaDemo } from '@/components/ComplexAnalysis/CauchyFormulaDemo';
import { PathIndependenceDemo } from '@/components/ComplexAnalysis/PathIndependenceDemo';
import {
  PageHeader,
  SummaryCard,
  InfoCard,
  FormulaBox,
} from '@/components/ComplexAnalysis/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { MATH } from '@/lib/complex/math-symbols';

export default function ContourIntegrationPage() {
  return (
    <ComplexPageLayout slug="contour">
      {/* Introduction */}
      <PageHeader title="Contour Integration" theme="green">
        <p>
          In the complex plane there are endless paths between two points, and an integral can
          depend on which one you take. For analytic functions, it doesn&apos;t.
        </p>
      </PageHeader>

      {/* Demo 1: Interactive Contour Drawer */}
      <section className="mb-16">
        <div className="mb-6">
          <h2 className="text-3xl font-bold text-foreground mb-3">
            1. Contour Integrator
          </h2>
          <p className="text-foreground/80 text-lg leading-relaxed">
            Click on the canvas to draw a custom contour, or select a preset shape. Then choose a
            function to integrate along your path. Try 1/z around a circle that contains the origin.
          </p>
        </div>
        <ContourIntegrator />
        <DeepDive title="Contour Integration" accentColor="orange">
          <p>
            One of the most powerful tools in complex analysis is the ability to integrate functions
            along <strong>contours</strong> (paths) in the complex plane. Unlike real integration,
            complex integrals depend on the path taken - unless the function is analytic!
          </p>
          <p>
            The fundamental results - <strong>Cauchy&apos;s Integral Theorem</strong> and{' '}
            <strong>Cauchy&apos;s Integral Formula</strong> - connect analyticity to path
            independence and allow us to evaluate integrals that would be impossible in real
            analysis.
          </p>
          <p>The contour integral of f(z) along a path γ is defined as:</p>
          <FormulaBox>
            {MATH.INTEGRAL}
            <sub>{MATH.GAMMA}</sub> f(z) dz = {MATH.INTEGRAL}
            <sub>a</sub>
            <sup>b</sup> f({MATH.GAMMA}(t)) {MATH.DOT} {MATH.GAMMA}&apos;(t) dt
          </FormulaBox>
        </DeepDive>
      </section>

      {/* Demo 2: Cauchy's Integral Theorem */}
      <section className="mb-16">
        <div className="mb-6">
          <h2 className="text-3xl font-bold text-foreground mb-3">
            2. Cauchy&apos;s Integral Theorem
          </h2>
          <p className="text-foreground/80 text-lg leading-relaxed">
            Choose a function and a closed contour. Analytic functions give 0 every time; watch what
            changes when a pole sits inside the contour.
          </p>
        </div>
        <CauchyTheoremDemo />
        <DeepDive title="Cauchy's Integral Theorem" accentColor="orange">
          <p>One of the most important theorems in complex analysis:</p>
          <InfoCard title="Cauchy's Integral Theorem" theme="green" variant="strong">
            <div className="text-center font-mono">
              If f is analytic in a simply connected domain D, and {MATH.GAMMA} is any closed
              contour in D, then:
            </div>
            <div className="text-center font-mono text-xl text-emerald-900 dark:text-emerald-100 mt-2">
              {MATH.CONTOUR_INTEGRAL}
              <sub>{MATH.GAMMA}</sub> f(z) dz = 0
            </div>
          </InfoCard>
          <p>
            This means that for analytic functions, closed path integrals always equal zero! This
            is not true for non-analytic functions.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3: Cauchy's Integral Formula */}
      <section className="mb-16">
        <div className="mb-6">
          <h2 className="text-3xl font-bold text-foreground mb-3">
            3. Cauchy&apos;s Integral Formula
          </h2>
          <p className="text-foreground/80 text-lg leading-relaxed">
            Move the test point a and compare f(a) computed directly with the value recovered from
            the contour integral. They match while a stays inside the contour.
          </p>
        </div>
        <CauchyFormulaDemo />
        <DeepDive title="Cauchy's Integral Formula" accentColor="orange">
          <p>
            An even more remarkable result - we can recover the value of an analytic function at
            any point from its values on a surrounding contour:
          </p>
          <InfoCard title="Cauchy's Integral Formula" theme="teal" variant="strong">
            <div className="text-center font-mono">
              If f is analytic inside and on a simple closed contour {MATH.GAMMA}, and a is inside{' '}
              {MATH.GAMMA}, then:
            </div>
            <div className="text-center font-mono text-xl text-cyan-900 dark:text-cyan-100 mt-2">
              f(a) = (1/2{MATH.PI}i) {MATH.CONTOUR_INTEGRAL}
              <sub>{MATH.GAMMA}</sub> f(z)/(z-a) dz
            </div>
          </InfoCard>
          <p>
            This formula is extraordinary: knowing f on the boundary completely determines f inside!
            This has no analog in real analysis.
          </p>
        </DeepDive>
      </section>

      {/* Demo 4: Path Independence */}
      <section className="mb-16">
        <div className="mb-6">
          <h2 className="text-3xl font-bold text-foreground mb-3">
            4. Path Independence
          </h2>
          <p className="text-foreground/80 text-lg leading-relaxed">
            Bend the second path with the curvature slider and compare the two integrals. For
            analytic functions they agree; try the conjugate or 1/z to see them split.
          </p>
        </div>
        <PathIndependenceDemo />
        <DeepDive title="Path Independence" accentColor="orange">
          <p>
            For analytic functions, the integral between two points is <strong>path
            independent</strong> - it doesn&apos;t matter which path you take! This is similar to
            conservative vector fields in real analysis.
          </p>
          <FormulaBox>
            <div className="text-lg">
              If f is analytic in a simply connected domain D, and {MATH.GAMMA}₁, {MATH.GAMMA}₂
              are any two paths from a to b in D, then:
            </div>
            <div className="mt-2">
              {MATH.INTEGRAL}
              <sub>{MATH.GAMMA}₁</sub> f(z) dz = {MATH.INTEGRAL}
              <sub>{MATH.GAMMA}₂</sub> f(z) dz
            </div>
          </FormulaBox>
          <p>
            For non-analytic functions, this is false - different paths give different integrals.
          </p>
        </DeepDive>
      </section>

      {/* Summary */}
      <SummaryCard title="Key Takeaways" theme="purple">
        <ul className="space-y-1 list-disc list-inside">
          <li>A contour integral adds up f(z) dz along a path in the plane</li>
          <li>Cauchy&apos;s Theorem: an analytic function integrates to 0 around a closed contour</li>
          <li>Cauchy&apos;s Formula: the values on a contour determine f everywhere inside</li>
          <li>For analytic functions, the integral between two points ignores the path</li>
        </ul>
      </SummaryCard>
    </ComplexPageLayout>
  );
}
