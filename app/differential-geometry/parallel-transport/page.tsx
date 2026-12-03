import type { Metadata } from 'next';
import { DifferentialGeometryPageLayout } from '@/components/DifferentialGeometry/DifferentialGeometryPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ParallelTransportDemo } from '@/components/DifferentialGeometry/ParallelTransport/ParallelTransportDemo';
import { SphereHolonomyDemo } from '@/components/DifferentialGeometry/ParallelTransport/SphereHolonomyDemo';
import { HolonomyCalculator } from '@/components/DifferentialGeometry/ParallelTransport/HolonomyCalculator';

export const metadata: Metadata = {
  title: 'Parallel Transport | Differential Geometry | MathAtlas',
  description:
    'Explore parallel transport and holonomy - how vectors rotate when moved around closed loops on curved surfaces.',
};

export default function ParallelTransportPage() {
  return (
    <DifferentialGeometryPageLayout slug="parallel-transport">
      <PageHeader title="Parallel Transport" theme="teal">
        <p>
          Carry an arrow around a loop on a curved surface, never letting it turn. It comes home
          pointing somewhere new. That twist, called <strong>holonomy</strong>, is curvature you
          can see.
        </p>
      </PageHeader>

      {/* Demo 1: Parallel Transport Animation */}
      <section className="space-y-4">
        <SectionHeader
          title="Parallel Transport Along a Curve"
          theme="teal"
          description={
            <p>
              Watch the orange vector ride along a geodesic, with ghost copies marking where it has
              been. Notice it rotates even though it is kept parallel at every step.
            </p>
          }
        />
        <ParallelTransportDemo />
        <DeepDive title="Parallel Transport" accentColor="teal">
          <p>
            <strong>Parallel transport</strong> is the process of moving a vector along a curve
            while keeping it &ldquo;as parallel as possible&rdquo; — meaning it doesn&apos;t rotate
            relative to the surface.
          </p>
          <p>
            On flat surfaces, this is trivial. On curved surfaces, something remarkable happens:
            a vector transported around a closed loop returns <em>rotated</em>! This rotation
            is called <strong>holonomy</strong>.
          </p>
        </DeepDive>
        <DeepDive title="The Parallel Transport Equation" accentColor="teal">
          <p>
            A vector V is <strong>parallel</strong> along a curve γ(t) if its covariant
            derivative vanishes:
          </p>
          <div className="bg-muted/50 rounded-md p-4 font-mono text-center">
            ∇<sub>γ&apos;</sub>V = 0
          </div>
          <p>
            In coordinates, this becomes a system of ODEs involving the Christoffel symbols,
            similar to the geodesic equation but for the vector components.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2: Sphere Holonomy */}
      <section className="space-y-4 mt-12">
        <SectionHeader
          title="Spherical Triangle Holonomy"
          theme="cyan"
          description={
            <p>
              Move the triangle&apos;s vertices and transport a vector around it. The{' '}
              <strong>holonomy angle</strong> always matches the triangle&apos;s{' '}
              <strong>spherical excess</strong>, its area on a unit sphere.
            </p>
          }
        />
        <SphereHolonomyDemo />
        <DeepDive title="The Gauss-Bonnet Connection" accentColor="teal">
          <p>
            The holonomy around a closed loop is intimately connected to the
            <strong> Gaussian curvature</strong> enclosed by that loop:
          </p>
          <div className="bg-muted/50 rounded-md p-4 font-mono text-center">
            Holonomy Angle = ∫∫<sub>R</sub> K dA
          </div>
          <p>
            This is a local version of the <strong>Gauss-Bonnet theorem</strong>. The total
            rotation equals the integral of Gaussian curvature over the enclosed region!
          </p>
        </DeepDive>
      </section>

      {/* Demo 3: Holonomy Calculator */}
      <section className="space-y-4 mt-12">
        <SectionHeader
          title="Holonomy Calculator"
          theme="teal"
          description={
            <p>
              Pick a surface and a loop to compute its holonomy angle. Compare loops where the
              curvature is positive, negative, and zero.
            </p>
          }
        />
        <HolonomyCalculator />
        <DeepDive title="Curvature Determines Holonomy" accentColor="teal">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-red-50 dark:bg-red-900/20 rounded-lg p-4 border border-red-200 dark:border-red-800">
              <div className="font-medium text-red-700 dark:text-red-400 mb-2">
                K &gt; 0 (Sphere-like)
              </div>
              <p className="text-sm">
                <strong>Positive holonomy</strong> — vectors rotate in the same direction as
                the loop traversal.
              </p>
            </div>
            <div className="bg-muted/50 rounded-lg p-4 border border-border">
              <div className="font-medium text-gray-700 dark:text-gray-400 mb-2">
                K = 0 (Flat)
              </div>
              <p className="text-sm">
                <strong>Zero holonomy</strong> — vectors return unchanged after any closed loop.
              </p>
            </div>
            <div className="bg-blue-50 dark:bg-blue-900/20 rounded-lg p-4 border border-blue-200 dark:border-blue-800">
              <div className="font-medium text-blue-700 dark:text-blue-400 mb-2">
                K &lt; 0 (Saddle-like)
              </div>
              <p className="text-sm">
                <strong>Negative holonomy</strong> — vectors rotate opposite to the loop direction.
              </p>
            </div>
          </div>
        </DeepDive>
        <DeepDive title="The Connection 1-Form" accentColor="teal">
          <p>
            Parallel transport is governed by the <strong>connection</strong>, which tells us
            how to &ldquo;connect&rdquo; tangent spaces at nearby points. In an orthonormal frame,
            this is captured by the <strong>connection 1-form</strong> ω:
          </p>
          <div className="bg-muted/50 rounded-md p-4 font-mono text-center">
            dθ/dt = -ω(γ&apos;(t))
          </div>
          <p className="text-sm">
            The curvature is the exterior derivative: K dA = dω. This connects the local
            (infinitesimal) rotation rate to the global (holonomy) rotation.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="teal">
        <ul className="space-y-2 text-sm">
          <li>Parallel transport moves a vector along a curve without turning it.</li>
          <li>Holonomy is the rotation it picks up around a closed loop.</li>
          <li>Gauss-Bonnet: holonomy = ∫∫ K dA, the curvature inside the loop.</li>
          <li>On flat surfaces, transported vectors return unchanged.</li>
        </ul>
      </SummaryCard>
    </DifferentialGeometryPageLayout>
  );
}
