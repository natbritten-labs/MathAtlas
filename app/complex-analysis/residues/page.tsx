import { ComplexPageLayout } from '@/components/ComplexAnalysis/ComplexPageLayout';
import { ResidueCalculator } from '@/components/ComplexAnalysis/ResidueCalculator';
import { RealIntegralSolver } from '@/components/ComplexAnalysis/RealIntegralSolver';
import { ZeroPoleWorkspace } from '@/components/ComplexAnalysis/ZeroPoleWorkspace';
import {
  PageHeader,
  SummaryCard,
  InfoCard,
  FormulaBox,
  GridCard,
  HighlightBox,
} from '@/components/ComplexAnalysis/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { MATH } from '@/lib/complex/math-symbols';

export default function ResidueTheoremPage() {
  return (
    <ComplexPageLayout slug="residues">
      {/* Introduction */}
      <PageHeader title="The Residue Theorem" theme="orange">
        <p>
          One number at each pole, the <strong>residue</strong>, is enough to work out a whole
          contour integral. The same trick cracks <strong>real integrals</strong> that resist
          ordinary calculus.
        </p>
      </PageHeader>

      {/* Demo 1: Zeros and poles workspace */}
      <section className="mb-16">
        <div className="mb-6">
          <h2 className="text-3xl font-bold text-foreground mb-3">
            1. Zeros, Poles, and Contours
          </h2>
          <p className="text-foreground/80 text-lg leading-relaxed">
            Drag the zeros (rings) and poles (crosses), add your own, and draw any closed curve.
            Watch f(γ) wind around 0 exactly Z − P times, and ∮ f dz match 2πi times the residues.
          </p>
        </div>
        <ZeroPoleWorkspace />
        <DeepDive title="The Residue Theorem" accentColor="orange">
          <p>
            The <strong>Residue Theorem</strong> turns a contour integral into arithmetic: add up
            one number at each pole inside the curve.
          </p>
          <HighlightBox theme="orange" variant="strong">
            <div className="text-center font-mono text-xl mb-2">
              {MATH.CONTOUR_INTEGRAL}
              <sub>γ</sub> f(z) dz = 2{MATH.PI}i {MATH.DOT} {MATH.SUM} n(γ, z<sub>k</sub>){' '}
              {MATH.RESIDUE}(f, z<sub>k</sub>)
            </div>
            <div className="text-center text-sm text-muted-foreground">
              n(γ, z<sub>k</sub>) is the number of times γ winds around the pole z<sub>k</sub>: 1
              for a pole inside a simple counterclockwise curve, 0 for a pole outside
            </div>
          </HighlightBox>
          <p>
            The workspace checks this on whatever curve you draw. It integrates f along the curve
            numerically, with no knowledge of the residues, and compares the answer with 2{MATH.PI}i
            times the residues it computes from the factored formula. Draw a curve clockwise, or one
            that loops twice around a pole, and both sides change together, because the winding
            numbers n(γ, z<sub>k</sub>) become −1 or 2.
          </p>
          <p>
            For a pole of order m at b, write f(z) = g(z)/(z − b)<sup>m</sup> with g analytic at b.
            The residue is the coefficient of (z − b)<sup>m−1</sup> in the Taylor series of g, that
            is g<sup>(m−1)</sup>(b)/(m − 1)!. The workspace uses this exactly, so double and triple
            poles are handled too; for example z³/(z − 1)² has residue 3 at z = 1.
          </p>
        </DeepDive>
        <DeepDive title="The Argument Principle & Rouché's Theorem" accentColor="orange">
          <InfoCard theme="purple" variant="strong">
            <div className="text-center font-mono text-xl mb-2">
              (1/2{MATH.PI}i) {MATH.CONTOUR_INTEGRAL}
              <sub>γ</sub> f&apos;(z)/f(z) dz = Z − P
            </div>
            <div className="text-center text-sm text-muted-foreground">
              Z = zeros inside γ, P = poles inside γ, each counted with its order
            </div>
          </InfoCard>
          <p>
            The left side is the number of turns f(γ) makes around 0. To see why, write f(z) = (z −
            a)<sup>k</sup>g(z) near a zero a of order k: as z circles a once, the factor (z − a)
            <sup>k</sup> turns k times and g barely moves. A pole of order m contributes −m turns
            the same way. The workspace counts the turns by following arg f along the curve in
            small steps, and separately counts zeros and poles from their positions, so the two
            readouts are independent checks of the theorem.
          </p>
          <InfoCard title="Rouché's Theorem:" theme="purple">
            <div className="text-sm">
              If |g(z)| &lt; |f(z)| on γ, then f and f + g have the same number of zeros inside γ.
              The image curve explains why: f + g = f(1 + g/f), and 1 + g/f stays within distance 1
              of the point 1, so it never winds around 0 and adds no turns.
            </div>
          </InfoCard>
          <p>
            Engineers use the same count in the Nyquist stability test: how many times the Nyquist
            plot winds around −1, together with the open-loop unstable poles, tells you how many
            unstable poles the closed-loop feedback system has.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2: Residue Calculator */}
      <section className="mb-16">
        <div className="mb-6">
          <h2 className="text-3xl font-bold text-foreground mb-3">
            2. Residue Calculator
          </h2>
          <p className="text-foreground/80 text-lg leading-relaxed">
            Choose a function and find its poles, the bright white points. The table gives each
            pole&apos;s order and residue; the contour integral is 2{MATH.PI}i times their sum.
          </p>
        </div>
        <ResidueCalculator />
        <DeepDive title="Computing Residues" accentColor="orange">
          <p>
            The <strong>residue</strong> of a function f(z) at an isolated singularity z₀ is the
            coefficient a₋₁ in the Laurent expansion:
          </p>
          <FormulaBox>
            f(z) = ... + a₋₂/(z-z₀)² + <span className="text-amber-600 dark:text-amber-400 font-bold">a₋₁/(z-z₀)</span> + a₀ + a₁(z-z₀) + ...
            <div className="text-sm mt-2">Res(f, z₀) = a₋₁</div>
          </FormulaBox>
          <div className="grid md:grid-cols-3 gap-4 mt-4">
            <GridCard title="Simple Pole (order 1)" theme="green">
              {MATH.RESIDUE}(f, z₀) = {MATH.LIMIT}
              <sub>z{MATH.ARROW_RIGHT}z₀</sub> (z-z₀){MATH.DOT}f(z)
            </GridCard>
            <GridCard title="Pole of order n" theme="orange">
              {MATH.RESIDUE}(f, z₀) = {MATH.LIMIT}
              <sub>z{MATH.ARROW_RIGHT}z₀</sub> (1/(n-1)!) d<sup>n-1</sup>/dz<sup>n-1</sup>{' '}
              [(z-z₀)
              <sup>n</sup>f(z)]
            </GridCard>
            <GridCard title="Rational Function" theme="purple">
              For f(z) = p(z)/q(z) with simple pole: {MATH.RESIDUE} = p(z₀)/q&apos;(z₀)
            </GridCard>
          </div>
        </DeepDive>
      </section>

      {/* Demo 3: Real Integral Solver */}
      <section className="mb-16">
        <div className="mb-6">
          <h2 className="text-3xl font-bold text-foreground mb-3">
            3. Solving Real Integrals with Residues
          </h2>
          <p className="text-foreground/80 text-lg leading-relaxed">
            Choose a real integral and follow the steps: extend it to the complex plane, close a
            semicircle in the upper half-plane, and add up the residues inside. Start with the
            arctangent integral, which comes out to {MATH.PI}.
          </p>
        </div>
        <RealIntegralSolver />
        <DeepDive title="The Strategy" accentColor="orange">
          <p>
            One of the most spectacular applications of the Residue Theorem is evaluating{' '}
            <strong>real improper integrals</strong> that are otherwise very difficult or impossible
            to solve with real methods.
          </p>
          <InfoCard title="The Strategy:" theme="blue" variant="strong">
            <ol className="list-decimal list-inside space-y-2">
              <li>Extend the real function f(x) to a complex function f(z)</li>
              <li>Choose a contour C (often semicircle in upper half-plane)</li>
              <li>
                Apply Residue Theorem: {MATH.CONTOUR_INTEGRAL}
                <sub>C</sub> f(z) dz = 2{MATH.PI}i {MATH.SUM} {MATH.RESIDUE}(f, poles inside C)
              </li>
              <li>
                Show that the arc contribution vanishes as R {MATH.ARROW_RIGHT} {MATH.INFINITY}
              </li>
              <li>The real integral equals the residue sum!</li>
            </ol>
          </InfoCard>
          <p>
            Classic examples: {MATH.INTEGRAL}₋{MATH.INFINITY}
            <sup>{MATH.INFINITY}</sup> 1/(1+x²) dx = {MATH.PI}, &nbsp; {MATH.INTEGRAL}₋
            {MATH.INFINITY}
            <sup>{MATH.INFINITY}</sup> cos(x)/(1+x²) dx = {MATH.PI}/e
          </p>
        </DeepDive>
      </section>

      {/* Summary */}
      <SummaryCard title="Why the Residue Theorem Matters" theme="rose">
        <ul className="space-y-1 list-disc list-inside">
          <li>A contour integral is 2{MATH.PI}i times the sum of the residues inside</li>
          <li>Residues turn hard real integrals into short calculations</li>
          <li>The Argument Principle counts zeros minus poles from a contour integral</li>
          <li>Physics and engineering lean on it: Feynman diagrams, control theory, signals</li>
        </ul>
      </SummaryCard>
    </ComplexPageLayout>
  );
}
