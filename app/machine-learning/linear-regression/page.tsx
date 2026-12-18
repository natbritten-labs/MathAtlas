import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { MachineLearningPageLayout } from '@/components/MachineLearning/MachineLearningPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { Formula, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { ProjectionDemo } from '@/components/MachineLearning/LinearRegression/ProjectionDemo';
import { NormalVsDescentDemo } from '@/components/MachineLearning/LinearRegression/NormalVsDescentDemo';
import { OutlierDemo } from '@/components/MachineLearning/LinearRegression/OutlierDemo';

export const metadata: Metadata = {
  title: 'Linear Regression | Machine Learning | MathAtlas',
  description:
    'Least squares as orthogonal projection in the space of all data, the normal equations and gradient descent agreeing on the same line, feature scaling and condition numbers, and what squared error does with outliers.',
};

const LINK = 'text-module hover:underline';

export default function LinearRegressionPage() {
  return (
    <MachineLearningPageLayout slug="linear-regression">
      <PageHeader title="Linear Regression" theme="emerald">
        <p>
          Linear regression is the oldest learning algorithm and still one of the most used: predict a number as a weighted sum of inputs, and choose the weights that minimise the
          squared error. It is the one model where the best parameters can be written down exactly, which makes it the place to check that gradient descent really finds them,
          and to see the geometry hiding in &ldquo;least squares&rdquo;.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="Least Squares Is a Projection"
          theme="emerald"
          description={<p>Three examples, so the targets make a single point y in three dimensions, one axis per example. Move the targets with the sliders and turn the view.</p>}
        />
        <ClientOnly minHeight={680}>
          <ProjectionDemo />
        </ClientOnly>
        <p className="text-sm leading-relaxed text-muted-foreground">
          Stack the inputs as the columns of a matrix X, with a column of ones for the intercept. Whatever weights w we choose, the predictions Xw are a combination of those
          columns, so they lie in the column space of X, the green plane. The squared error |y − Xw|² is the squared distance from y to the point Xw. The closest point of a plane
          to y is the foot of the perpendicular, so the best predictions are the orthogonal projection of y. That one picture gives the formula.
        </p>
        <TheoremProof
          kind="Theorem"
          name="the normal equations"
          accent="emerald"
          statement={
            <>
              w minimises |y − Xw|² if and only if XᵀX w = Xᵀy. When the columns of X are independent, the solution is unique: w = (XᵀX)⁻¹Xᵀy.
            </>
          }
        >
          <p>
            Write r = y − Xw. For any other weights w + d, the error is |r − Xd|² = |r|² − 2 dᵀXᵀr + |Xd|². If Xᵀr = 0 the middle term vanishes, so the error is |r|² + |Xd|²,
            never less than |r|²: w is a minimiser. Conversely, if Xᵀr ≠ 0, take d = εXᵀr for small ε &gt; 0; then the error falls by 2ε|Xᵀr|² − O(ε²), so w was not a minimiser.
            Hence w minimises exactly when Xᵀ(y − Xw) = 0, which rearranges to the normal equations. If the columns are independent, Xd = 0 only for d = 0, so XᵀX is invertible.
          </p>
        </TheoremProof>
        <p className="text-sm leading-relaxed text-muted-foreground">
          The condition Xᵀr = 0 says the residual is perpendicular to every column, which is what the demo&apos;s readout checks. Adrien-Marie Legendre published the method in 1805;
          Carl Friedrich Gauss claimed in 1809 to have used it since 1795, and justified it from a model of normally distributed errors. See{' '}
          <ModuleLink href="/linear-algebra">Linear Algebra</ModuleLink> for projections in general.
        </p>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Two Routes to One Line"
          theme="emerald"
          description={<p>The amber line comes from the normal equations, the green one from gradient descent. Drag the step count and switch on centring. Tap to add points.</p>}
        />
        <ClientOnly minHeight={760}>
          <NormalVsDescentDemo />
        </ClientOnly>
        <p className="text-sm leading-relaxed text-muted-foreground">
          Why use gradient descent when the answer has a formula? Because the formula needs XᵀX, a p × p matrix for p inputs, and solving with it costs about p³ operations, while
          a gradient step costs about n·p. With millions of examples or features, or with models that are not linear, iterating is the only option. The demo shows the price:
          descent&apos;s speed depends on the shape of the loss. When the inputs all sit far from zero, slope and intercept are tangled together and the condition number is
          large. Subtracting the mean of each input first, part of what practitioners call feature scaling, makes the bowl round.
        </p>
        <DeepDive title="Solving the normal equations in practice" accentColor="emerald">
          <p>
            Forming XᵀX squares the condition number, which loses accuracy when the columns are nearly dependent. Numerical libraries instead factor X itself, as X = QR with Q
            orthogonal and R triangular, and solve Rw = Qᵀy; this module&apos;s library does the same with Householder reflections. When the columns are dependent, or there are
            more parameters than examples, there are infinitely many minimisers and the usual choice is the one of smallest length, given by the pseudoinverse. That choice turns
            out to matter a great deal in{' '}
            <Link href="/machine-learning/overfitting-and-generalisation" className={LINK}>
              Overfitting and Generalisation
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Squares and Outliers"
          theme="emerald"
          description={<p>Drag the large rose point, or use its sliders. Three lines are fitted to all the points with three different losses.</p>}
        />
        <ClientOnly minHeight={640}>
          <OutlierDemo />
        </ClientOnly>
        <p className="text-sm leading-relaxed text-muted-foreground">
          The choice of loss is a choice about which mistakes matter. Squared error makes the mathematics easy and is the right loss when errors are Gaussian, but it lets one gross
          error drag the whole fit. Absolute error is robust but has no closed form and a kink at zero. Peter Huber&apos;s loss (1964) is squared for small errors and linear for
          large ones, keeping most of the efficiency of least squares and most of the robustness of absolute error.
        </p>
      </section>

      <SummaryCard title="Key Takeaways" theme="emerald">
        <ul className="space-y-2 text-sm">
          <li>Least-squares predictions are the orthogonal projection of the targets onto the column space of X.</li>
          <li>The normal equations XᵀXw = Xᵀy say the residual is perpendicular to every input column.</li>
          <li>Gradient descent reaches the same answer; badly scaled inputs make the loss valley thin and slow it down.</li>
          <li>Squared error gives outliers great influence; absolute and Huber losses resist them.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also: <ModuleLink href="/statistics">Statistics</ModuleLink> for confidence intervals on regression coefficients, and{' '}
          <Link href="/machine-learning/classification" className={LINK}>
            Classification
          </Link>{' '}
          for predicting categories instead of numbers.
        </p>
      </SummaryCard>
    </MachineLearningPageLayout>
  );
}
