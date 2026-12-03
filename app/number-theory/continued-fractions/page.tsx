import type { Metadata } from 'next';
import { NumberTheoryPageLayout } from '@/components/NumberTheory/NumberTheoryPageLayout';
import { ContinuedFractionBuilder } from '@/components/NumberTheory/ContinuedFractionBuilder';
import { ConvergentApproximationPlot } from '@/components/NumberTheory/ConvergentApproximationPlot';
import { PellEquationSolver } from '@/components/NumberTheory/PellEquationSolver';
import { FordCirclesVisualization } from '@/components/NumberTheory/FordCirclesVisualization';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/NumberTheory/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';

export const metadata: Metadata = {
  title: 'Continued Fractions & Pell\'s Equation | Number Theory',
  description:
    'Explore the most natural representation of real numbers, best rational approximations, Pell\'s equation, and Ford circles.',
};

export default function ContinuedFractionsPage() {
  return (
    <NumberTheoryPageLayout slug="continued-fractions">
      {/* Introduction */}
      <PageHeader title="The Best Approximations" theme="amber">
        <p>
          A continued fraction finds the best fractions for any real number. It explains why
          355/113 is so close to &pi;, and it cracks an equation Archimedes posed.
        </p>
      </PageHeader>

      {/* Demo 1: CF Builder */}
      <section className="space-y-4">
        <SectionHeader
          title="Continued Fraction Builder"
          theme="amber"
          description={
            <p className="mb-0">
              Pick a number and build its expansion term by term. The convergents land
              alternately above and below it, closing in each time.
            </p>
          }
        />
        <ContinuedFractionBuilder />
        <DeepDive title="Continued Fraction Builder" accentColor="amber">
          <p>
            Every real number has a <strong>continued fraction</strong> expansion
            [a<sub>0</sub>; a<sub>1</sub>, a<sub>2</sub>, ...] that provides the best possible
            rational approximations. Unlike decimals, continued fractions reveal the true
            approximation complexity of a number.
          </p>
          <p>
            For quadratic irrationals like &radic;D, the expansion is always periodic &mdash; and
            this periodicity is the key to solving <strong>Pell&apos;s equation</strong> x&sup2; - Dy&sup2; = 1,
            one of the oldest problems in Diophantine equations. This topic connects to{' '}
            <em>Galois Theory</em> through units of real quadratic number fields.
          </p>
          <p>
            Watch a continued fraction expansion build term by term. Each convergent p<sub>k</sub>/q<sub>k</sub> is
            a &quot;best rational approximation&quot; &mdash; no fraction with a smaller denominator
            gets closer. Convergents alternate above and below the target, bracketing it ever more tightly.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2: Convergent Approximation */}
      <section className="space-y-4">
        <SectionHeader
          title="Convergence Rate"
          theme="amber"
          description={
            <p className="mb-0">
              Compare how fast the error shrinks for &pi; and for the golden ratio &phi;. Big
              terms mean big jumps; &phi;&apos;s are all 1, so it converges slowest.
            </p>
          }
        />
        <ConvergentApproximationPlot />
        <DeepDive title="Convergence Rate" accentColor="amber">
          <p>
            How fast do convergents approach the target? The error |&alpha; - p<sub>k</sub>/q<sub>k</sub>| is
            always less than 1/q<sub>k</sub>&sup2;. Numbers with large CF coefficients (like &pi;) are
            well-approximated by simple fractions; those with small coefficients (like the golden ratio &phi;)
            are the hardest to approximate &mdash; making &phi; the &quot;most irrational&quot; number.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3: Pell's Equation */}
      <section className="space-y-4">
        <SectionHeader
          title="Pell's Equation Solver"
          theme="yellow"
          description={
            <p className="mb-0">
              Slide D to solve x&sup2; - Dy&sup2; = 1. Watch the periodic expansion of &radic;D
              produce the smallest solution, and find it on the hyperbola.
            </p>
          }
        />
        <PellEquationSolver />
        <DeepDive title="Pell's Equation Solver" accentColor="amber">
          <p>
            Pell&apos;s equation x&sup2; - Dy&sup2; = 1 has been studied since ancient times
            (Archimedes posed a version for D = 4729494). The continued fraction of &radic;D
            is always periodic, and the fundamental solution is a convergent: the one at the
            end of the first period if the period length is even, or at the end of the second
            period if it is odd (the first then solves x&sup2; - Dy&sup2; = -1 instead).
            All other solutions are generated by &quot;powers&quot; of it.
          </p>
        </DeepDive>
      </section>

      {/* Demo 4: Ford Circles */}
      <section className="space-y-4">
        <SectionHeader
          title="Ford Circles"
          theme="yellow"
          description={
            <p className="mb-0">
              Raise the maximum denominator and zoom into a range. Tangent circles mark
              neighbouring fractions, and smaller circles nestle in every gap.
            </p>
          }
        />
        <FordCirclesVisualization />
        <DeepDive title="Ford Circles" accentColor="amber">
          <p>
            For each fraction p/q in lowest terms, draw a circle of radius 1/(2q&sup2;) tangent
            to the x-axis at p/q. The resulting <strong>Ford circles</strong> exhibit beautiful
            tangency relations: two circles are tangent if and only if their fractions are
            neighbors in some Farey sequence. Zoom in to see the fractal-like structure.
          </p>
        </DeepDive>
      </section>

      {/* Key takeaways */}
      <SummaryCard title="Key Takeaways" theme="green">
        <ul className="space-y-1 list-disc list-inside">
          <li>Continued fractions as best rational approximations</li>
          <li>Convergence rates and the &quot;most irrational&quot; numbers</li>
          <li>Pell&apos;s equation and its connection to periodic continued fractions</li>
          <li>Ford circles and the geometric structure of rational numbers</li>
        </ul>
      </SummaryCard>
    </NumberTheoryPageLayout>
  );
}
