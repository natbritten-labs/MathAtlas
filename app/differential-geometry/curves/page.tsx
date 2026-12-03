import type { Metadata } from 'next';
import { DifferentialGeometryPageLayout } from '@/components/DifferentialGeometry/DifferentialGeometryPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { FrenetFrameExplorer } from '@/components/DifferentialGeometry/Curves/FrenetFrameExplorer';

export const metadata: Metadata = {
  title: 'Curves & Frenet-Serret Frames | Differential Geometry | MathAtlas',
  description:
    'Explore space curves, curvature, torsion, and the Frenet-Serret moving frame through interactive 3D visualizations.',
};

export default function CurvesPage() {
  return (
    <DifferentialGeometryPageLayout slug="curves">
      <PageHeader title="Curves & Frenet-Serret Frames" theme="teal">
        <p>
          Ride along a curve in space carrying three arrows that turn with it. How fast they turn
          tells you everything about the curve&apos;s shape: its <strong>curvature</strong> and its{' '}
          <strong>torsion</strong>.
        </p>
      </PageHeader>

      {/* Demo 1: Frenet Frame Explorer */}
      <section className="space-y-4">
        <SectionHeader
          title="Frenet Frame Explorer"
          theme="teal"
          description={
            <p>
              Pick a curve and watch T (red), N (green), and B (blue) travel along it. On the helix,
              notice the frame turning at a perfectly steady rate.
            </p>
          }
        />
        <FrenetFrameExplorer />
        <DeepDive title="The Frenet-Serret Equations" accentColor="teal">
          <p>
            A <strong>space curve</strong> is a path through 3D space, parametrized as
            <code className="mx-1 px-1 bg-secondary rounded">r(t) = (x(t), y(t), z(t))</code>.
            At each point, we attach a natural coordinate system called the <strong>Frenet-Serret frame</strong>.
          </p>
          <p>
            This moving frame consists of three orthogonal unit vectors: the <strong>tangent T</strong> (direction of motion),
            the <strong>normal N</strong> (direction the curve is turning), and the <strong>binormal B = T × N</strong>
            (perpendicular to both).
          </p>
          <p>
            The frame vectors satisfy a beautiful system of differential equations:
          </p>
          <div className="bg-muted/50 rounded-md p-4 font-mono text-center space-y-2">
            <div>dT/ds = κN</div>
            <div>dN/ds = -κT + τB</div>
            <div>dB/ds = -τN</div>
          </div>
          <p>
            Here <strong>κ</strong> (kappa) is the <em>curvature</em> — how sharply the curve bends — and
            <strong> τ</strong> (tau) is the <em>torsion</em> — how much the curve twists out of its osculating plane.
          </p>
        </DeepDive>
        <DeepDive title="Curvature κ and Torsion τ" accentColor="teal">
          <div className="font-mono text-center py-3 bg-muted/50 rounded-md">
            κ = |dT/ds| = |r&apos; × r&apos;&apos;| / |r&apos;|³
          </div>
          <ul className="space-y-2 text-sm">
            <li><strong>κ = 0:</strong> Straight line (no bending)</li>
            <li><strong>κ = 1/R:</strong> Circle of radius R</li>
            <li><strong>Large κ:</strong> Sharp turns</li>
          </ul>
          <div className="font-mono text-center py-3 bg-muted/50 rounded-md">
            τ = (r&apos; × r&apos;&apos;) · r&apos;&apos;&apos; / |r&apos; × r&apos;&apos;|²
          </div>
          <ul className="space-y-2 text-sm">
            <li><strong>τ = 0:</strong> Planar curve (lies in a plane)</li>
            <li><strong>τ &gt; 0:</strong> Right-handed twist</li>
            <li><strong>τ &lt; 0:</strong> Left-handed twist</li>
          </ul>
        </DeepDive>
        <DeepDive title="The Helix: A Perfect Example" accentColor="teal">
          <p>
            The helix <code>r(t) = (cos t, sin t, t/2π)</code> is special: it has
            <strong> constant curvature and constant torsion</strong>. In fact, the helix is the
            <em> only</em> curve (besides the circle) with both κ and τ constant.
          </p>
          <p>
            Watch how the Frenet frame rotates smoothly and uniformly as it travels along the helix,
            never speeding up or slowing down its twisting motion.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="teal">
        <ul className="space-y-2 text-sm">
          <li>The Frenet-Serret frame (T, N, B) is an orthonormal basis that moves with the curve.</li>
          <li>Curvature κ measures bending: how fast T rotates toward N.</li>
          <li>Torsion τ measures twisting, and a curve is planar exactly when τ = 0.</li>
          <li>The helix has constant κ and constant τ.</li>
        </ul>
      </SummaryCard>
    </DifferentialGeometryPageLayout>
  );
}
