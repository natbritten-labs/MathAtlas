import { ComplexPageLayout } from '@/components/ComplexAnalysis/ComplexPageLayout';
import { TaylorSeriesAnimator } from '@/components/ComplexAnalysis/TaylorSeriesAnimator';
import { LaurentSeriesExplorer } from '@/components/ComplexAnalysis/LaurentSeriesExplorer';
import { SingularityClassifier } from '@/components/ComplexAnalysis/SingularityClassifier';
import { AnalyticContinuationDemo } from '@/components/ComplexAnalysis/AnalyticContinuationDemo';
import {
  PageHeader,
  SummaryCard,
  InfoCard,
  FormulaBox,
  GridCard,
} from '@/components/ComplexAnalysis/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';

export default function SeriesSingularitiesPage() {
  return (
    <ComplexPageLayout slug="series">
      {/* Introduction */}
      <PageHeader title="Series & Singularities" theme="purple">
        <p>
          Zoom in on an analytic function and it becomes a power series. Zoom in on a point where
          it breaks and the series grows negative powers, which tell you what kind of break it is.
        </p>
      </PageHeader>

      {/* Demo 1: Taylor Series Animator */}
      <section className="mb-16">
        <div className="mb-6">
          <h2 className="text-3xl font-bold text-foreground mb-3">
            1. Taylor Series Animator
          </h2>
          <p className="text-foreground/80 text-lg leading-relaxed">
            Choose a function and raise N to add terms, toggling between the partial sum and the
            actual function. The match holds inside the <strong>radius of convergence</strong>,
            which ends at the nearest singularity.
          </p>
        </div>
        <TaylorSeriesAnimator />
        <DeepDive title="Taylor Series" accentColor="orange">
          <p>
            One of the most powerful features of complex analysis is that <strong>every analytic
            function can be represented as a power series</strong> (Taylor series). Near
            singularities, we need <strong>Laurent series</strong> which include negative powers.
          </p>
          <p>
            Understanding singularities - points where functions &quot;break&quot; - is crucial for
            the Residue Theorem, the crown jewel of complex analysis that allows us to evaluate
            difficult real integrals using complex methods.
          </p>
          <p>
            Every analytic function can be represented as a Taylor series around any point z₀ where
            it&apos;s analytic:
          </p>
          <FormulaBox>
            f(z) = Σ<sub>n=0</sub>
            <sup>∞</sup> aₙ(z-z₀)ⁿ &nbsp;&nbsp; where &nbsp;&nbsp; aₙ = f<sup>(n)</sup>(z₀) / n!
          </FormulaBox>
          <p>
            Watch as partial sums converge to the actual function. The series converges within a
            circle (the <strong>radius of convergence</strong>) until it hits the nearest
            singularity.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2: Laurent Series Explorer */}
      <section className="mb-16">
        <div className="mb-6">
          <h2 className="text-3xl font-bold text-foreground mb-3">
            2. Laurent Series Explorer
          </h2>
          <p className="text-foreground/80 text-lg leading-relaxed">
            Choose a function with a singularity and read its series split in two: negative powers
            (the principal part) and ordinary ones. The a₋₁ coefficient is the{' '}
            <strong>residue</strong>.
          </p>
        </div>
        <LaurentSeriesExplorer />
        <DeepDive title="Laurent Series" accentColor="orange">
          <p>
            Near singularities, we need Laurent series which include <strong>negative powers</strong>:
          </p>
          <InfoCard theme="purple" variant="strong">
            <div className="text-center font-mono mb-2">
              f(z) = Σ<sub>n=-∞</sub>
              <sup>∞</sup> aₙ(z-z₀)ⁿ = ... + a₋₂/(z-z₀)² + a₋₁/(z-z₀) + a₀ + a₁(z-z₀) + a₂(z-z₀)² + ...
            </div>
            <div className="text-center text-sm text-purple-900 dark:text-purple-100 mt-2">
              The <strong>principal part</strong> (negative powers) captures the singular behavior
            </div>
          </InfoCard>
          <p>
            The coefficient a₋₁ is called the <strong>residue</strong> - it&apos;s the key to
            evaluating contour integrals via the Residue Theorem.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3: Singularity Classifier */}
      <section className="mb-16">
        <div className="mb-6">
          <h2 className="text-3xl font-bold text-foreground mb-3">
            3. Singularity Classifier
          </h2>
          <p className="text-foreground/80 text-lg leading-relaxed">
            Choose a function and see its singularity classified as removable, a pole, or essential.
            Compare the calm colors around sin(z)/z with the storm around e<sup>1/z</sup>.
          </p>
        </div>
        <SingularityClassifier />
        <DeepDive title="Three Types of Singularities" accentColor="orange">
          <p>Singularities come in three types, each with distinct behavior:</p>
          <div className="grid md:grid-cols-3 gap-4 mt-4">
            <GridCard title="Removable Singularity" theme="green">
              Laurent series has no negative powers. Can be &quot;fixed&quot; by defining f(z₀)
              appropriately.
              <div className="font-mono text-xs mt-2 text-green-800 dark:text-green-200">
                Example: sin(z)/z at z=0
              </div>
            </GridCard>
            <GridCard title="Pole (Order n)" theme="orange">
              Laurent series has finitely many negative powers. The highest is the pole order.
              <div className="font-mono text-xs mt-2 text-orange-800 dark:text-orange-200">
                Example: 1/z² has pole of order 2
              </div>
            </GridCard>
            <GridCard title="Essential Singularity" theme="rose">
              Laurent series has infinitely many negative powers. Wildly oscillating behavior.
              <div className="font-mono text-xs mt-2 text-rose-800 dark:text-rose-200">
                Example: e<sup>1/z</sup> at z=0
              </div>
            </GridCard>
          </div>
        </DeepDive>
      </section>

      {/* Demo 4: Analytic Continuation */}
      <section className="mb-16">
        <div className="mb-6">
          <h2 className="text-3xl font-bold text-foreground mb-3">
            4. Analytic Continuation
          </h2>
          <p className="text-foreground/80 text-lg leading-relaxed">
            Switch between the series and its continuation. The series 1 + z + z² + ... only
            converges for |z| &lt; 1, but 1/(1-z) lives everywhere except z = 1.
          </p>
        </div>
        <AnalyticContinuationDemo />
        <DeepDive title="Analytic Continuation" accentColor="orange">
          <p>
            Sometimes a function defined on a small domain can be <strong>extended</strong> to a
            larger domain while preserving analyticity:
          </p>
          <div className="bg-secondary rounded-lg p-4 mt-3">
            <div className="text-foreground">
              For example, the geometric series 1 + z + z² + z³ + ... = 1/(1-z) converges only for
              |z| &lt; 1, but the function 1/(1-z) is defined everywhere except z = 1.
            </div>
          </div>
          <p>
            This process of extending functions is called <strong>analytic continuation</strong> and
            reveals deep connections between seemingly different functions.
          </p>
          <p>
            <strong>Analytic Continuation:</strong> Functions can often be extended beyond their
            original domain. This leads to concepts like Riemann surfaces and multi-valued functions.
          </p>
        </DeepDive>
      </section>

      {/* Summary */}
      <SummaryCard title="Key Takeaways" theme="rose">
        <ul className="space-y-1 list-disc list-inside">
          <li>Inside its radius of convergence, an analytic function equals its Taylor series</li>
          <li>Laurent series add negative powers to describe a function near a singularity</li>
          <li>Singularities are removable, poles, or essential</li>
          <li>The a₋₁ coefficient, the residue, drives the Residue Theorem</li>
        </ul>
      </SummaryCard>
    </ComplexPageLayout>
  );
}
