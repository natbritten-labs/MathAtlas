import type { Metadata } from 'next';
import { DifferentialGeometryPageLayout } from '@/components/DifferentialGeometry/DifferentialGeometryPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { MetricTensorDemo } from '@/components/DifferentialGeometry/FirstForm/MetricTensorDemo';

export const metadata: Metadata = {
  title: 'The First Fundamental Form | Differential Geometry | MathAtlas',
  description:
    'Learn how the first fundamental form (metric tensor) measures lengths, angles, and areas on surfaces.',
};

export default function FirstFundamentalFormPage() {
  return (
    <DifferentialGeometryPageLayout slug="first-fundamental-form">
      <PageHeader title="The First Fundamental Form" theme="teal">
        <p>
          How would a creature living on a surface measure distance without ever leaving it? Three
          numbers at each point, E, F, and G, give it a ruler and a protractor.
        </p>
      </PageHeader>

      {/* Demo: Metric Tensor Visualization */}
      <section className="space-y-4">
        <SectionHeader
          title="The Metric Tensor"
          theme="teal"
          description={
            <p>
              Click on the surface to read E, F, G at that point. The yellow ellipse is the
              &ldquo;unit circle&rdquo; of the metric: a true circle when E = G and F = 0, stretched
              everywhere else.
            </p>
          }
        />
        <MetricTensorDemo />
        <DeepDive title="The Metric Coefficients E, F, G" accentColor="teal">
          <p>
            The <strong>first fundamental form</strong> is a way to measure distances on a surface
            using only information intrinsic to the surface itself. It encodes how the surface
            inherits a metric from the surrounding 3D space.
          </p>
          <p>
            Given the tangent vectors S<sub>u</sub> and S<sub>v</sub>, we define three coefficients
            <strong> E, F, G</strong> that completely determine lengths, angles, and areas
            on the surface.
          </p>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-muted/50 rounded-md p-4 text-center">
              <div className="font-mono text-lg mb-1">E = ⟨S<sub>u</sub>, S<sub>u</sub>⟩</div>
              <div className="text-sm">Length² in u-direction</div>
            </div>
            <div className="bg-muted/50 rounded-md p-4 text-center">
              <div className="font-mono text-lg mb-1">F = ⟨S<sub>u</sub>, S<sub>v</sub>⟩</div>
              <div className="text-sm">Dot product (angle info)</div>
            </div>
            <div className="bg-muted/50 rounded-md p-4 text-center">
              <div className="font-mono text-lg mb-1">G = ⟨S<sub>v</sub>, S<sub>v</sub>⟩</div>
              <div className="text-sm">Length² in v-direction</div>
            </div>
          </div>
          <p>
            These three numbers at each point form a 2×2 symmetric matrix called the
            <strong> metric tensor</strong> or <strong>first fundamental form</strong>.
          </p>
        </DeepDive>
        <DeepDive title="Arc Length, Angles, and Area" accentColor="teal">
          <h4 className="font-semibold">Arc Length</h4>
          <div className="font-mono text-sm bg-muted/50 p-2 rounded text-center">
            ds² = E du² + 2F du dv + G dv²
          </div>
          <p className="text-sm">
            The infinitesimal distance formula. Integrate along a curve to get arc length.
          </p>
          <h4 className="font-semibold">Angle Between Curves</h4>
          <div className="font-mono text-sm bg-muted/50 p-2 rounded text-center">
            cos θ = I(v, w) / (|v| · |w|)
          </div>
          <p className="text-sm">
            Use the metric to compute dot products and angles between tangent vectors.
          </p>
          <h4 className="font-semibold">Area Element</h4>
          <div className="font-mono text-sm bg-muted/50 p-2 rounded text-center">
            dA = √(EG - F²) du dv
          </div>
          <p className="text-sm">
            The area of an infinitesimal parallelogram. Integrate to get surface area.
          </p>
        </DeepDive>
        <DeepDive title="Special Case: Orthogonal Coordinates" accentColor="teal">
          <p>
            When <strong>F = 0</strong>, the parameter curves are orthogonal (perpendicular).
            This simplifies many calculations:
          </p>
          <ul className="space-y-2 text-sm">
            <li>• Arc length: ds² = E du² + G dv² (no cross term)</li>
            <li>• Area: dA = √(EG) du dv</li>
            <li>• The metric ellipse becomes aligned with the coordinate axes</li>
          </ul>
          <p>
            <strong>Example:</strong> Spherical coordinates (φ, θ) on a unit sphere — with φ the
            polar angle and θ the azimuth — give F = 0, with E = 1 and G = sin²φ.
          </p>
        </DeepDive>
        <DeepDive title="Matrix Notation" accentColor="teal">
          <p>
            The first fundamental form can be written as a 2×2 matrix:
          </p>
          <div className="bg-muted/50 rounded-md p-4 font-mono text-center">
            <div className="mb-2">I = [E F; F G]</div>
            <div>|v|² = v<sup>T</sup> I v</div>
          </div>
          <p>
            This matrix is always <strong>symmetric</strong> and <strong>positive definite</strong>{' '}
            (as long as S<sub>u</sub> and S<sub>v</sub> are linearly independent).
            Its determinant EG - F² equals |S<sub>u</sub> × S<sub>v</sub>|².
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="teal">
        <ul className="space-y-2 text-sm">
          <li>E, F, G are the coefficients of the first fundamental form (the metric tensor).</li>
          <li>They measure lengths: ds² = E du² + 2F du dv + G dv².</li>
          <li>They give angles and area; F = 0 means orthogonal coordinates.</li>
          <li>The metric is intrinsic: a 2D being can measure it without leaving the surface.</li>
        </ul>
      </SummaryCard>
    </DifferentialGeometryPageLayout>
  );
}
