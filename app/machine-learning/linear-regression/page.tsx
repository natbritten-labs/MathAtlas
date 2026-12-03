import type { Metadata } from 'next';
import { MachineLearningPageLayout } from '@/components/MachineLearning/MachineLearningPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { RegressionLineDemo } from '@/components/MachineLearning/LinearRegression/RegressionLineDemo';
import { ProjectionVisualizer } from '@/components/MachineLearning/LinearRegression/ProjectionVisualizer';
import { RidgeRegressionDemo } from '@/components/MachineLearning/LinearRegression/RidgeRegressionDemo';

export const metadata: Metadata = {
  title: 'Linear Regression as Projection | Machine Learning | MathAtlas',
  description:
    'Least squares is orthogonal projection of y onto the column space of X. The normal equations enforce orthogonality; ridge regression is projection with a soft constraint.',
};

export default function LinearRegressionPage() {
  return (
    <MachineLearningPageLayout slug="linear-regression">
      <PageHeader title="Linear Regression as Projection" theme="emerald">
        <p>
          Least squares is really dropping a perpendicular. Your data is one vector, the model
          can only reach a flat subspace, and the best fit is the closest point in it.
        </p>
      </PageHeader>

      <section className="mt-12">
        <SectionHeader
          title="Drag-to-Fit Regression Line"
          description="Drag any point and watch the line tilt to keep the squared residuals (pink dashes) small. Pull one point far off the trend to see how hard the line chases it."
          theme="emerald"
        />
        <RegressionLineDemo />
        <DeepDive title="Regression as projection" accentColor="emerald">
          <p>
            Linear regression is usually introduced as &ldquo;fit a line through
            some points by minimizing the sum of squared errors.&rdquo; That is
            true, but it hides the geometry that makes the whole thing make
            sense. The right picture is this: your data y is a single vector
            living in a high-dimensional space — one coordinate per observation.
            The columns of the design matrix X are also vectors in that space,
            and they span a subspace called the <em>column space</em>. Linear
            regression finds the closest point in the column space to y. That
            closest point is the orthogonal projection of y onto the subspace.
          </p>
          <p>
            Once you see it as projection, every algebraic identity becomes
            obvious. The normal equations Xᵀ X β = Xᵀ y are saying exactly that
            the residual r = y − X β is orthogonal to every column of X.
            Ridge regression — adding λ I to Xᵀ X — is projection with a soft
            constraint that pulls β toward zero. Even the bias-variance tradeoff
            becomes a story about how big a subspace you allow the projection
            to land in.
          </p>
        </DeepDive>
      </section>

      <section className="mt-12">
        <SectionHeader
          title="Projection onto a Column Space"
          description="Drag to rotate the scene and switch presets to move the plane spanned by the columns of X. The pink residual from ŷ to y always meets the plane at a right angle."
          theme="emerald"
        />
        <ProjectionVisualizer />
        <DeepDive title="The math objects" accentColor="emerald">
          <ul className="space-y-3">
            <li>
              <strong>Design matrix X:</strong> an n × p matrix whose columns
              are the predictor vectors. Each column is one feature, viewed
              across all n observations. The span of those columns is a
              p-dimensional subspace of Rⁿ — the column space.
            </li>
            <li>
              <strong>Target y:</strong> a single vector in Rⁿ. The fitted
              ŷ = X β̂ is forced to live in the column space; the residual
              r = y − ŷ is whatever is left over.
            </li>
            <li>
              <strong>Normal equations:</strong> Xᵀ X β = Xᵀ y. Rearranged,
              they say Xᵀ (y − X β) = 0 — the residual is orthogonal to every
              column of X. That is the geometric condition for projection.
            </li>
            <li>
              <strong>Hat matrix:</strong> H = X (Xᵀ X)⁻¹ Xᵀ. It satisfies
              H² = H (idempotent) and Hᵀ = H (symmetric) — the algebraic
              fingerprint of an orthogonal projection. Then ŷ = H y.
            </li>
            <li>
              <strong>Pythagorean identity:</strong> ‖y‖² = ‖ŷ‖² + ‖r‖².
              The total variance splits cleanly into &ldquo;explained by the
              model&rdquo; plus &ldquo;orthogonal residual.&rdquo; This is the
              source of R² and analysis of variance.
            </li>
          </ul>
        </DeepDive>
      </section>

      <section className="mt-12">
        <SectionHeader
          title="Ridge Regression Tames a Degree-9 Polynomial"
          description="Raise λ and watch ridge shrink the wiggly degree-9 fit until it hugs the dashed truth curve underneath."
          theme="emerald"
        />
        <RidgeRegressionDemo />
        <DeepDive title="The math objects" accentColor="emerald">
          <ul className="space-y-3">
            <li>
              <strong>Ridge solution:</strong> β̂<sub>ridge</sub> = (Xᵀ X + λ I)⁻¹ Xᵀ y.
              The added λ I makes the system always invertible, even when X
              has near-collinear columns, and shrinks every coefficient toward
              zero by an amount that grows with λ.
            </li>
          </ul>
        </DeepDive>
      </section>

      <SummaryCard title="Key takeaways" theme="green">
        <ul className="space-y-2 text-sm">
          <li>The fitted ŷ is the orthogonal projection of y onto the column space of X.</li>
          <li>The normal equations say the residual is orthogonal to every column of X.</li>
          <li>‖y‖² = ‖ŷ‖² + ‖r‖²: model and residual split Pythagorean-style.</li>
          <li>Ridge regression is projection with a soft penalty that shrinks coefficients.</li>
        </ul>
      </SummaryCard>
    </MachineLearningPageLayout>
  );
}
