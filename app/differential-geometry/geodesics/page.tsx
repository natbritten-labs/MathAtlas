import type { Metadata } from 'next';
import { DifferentialGeometryPageLayout } from '@/components/DifferentialGeometry/DifferentialGeometryPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { GeodesicParticleDemo } from '@/components/DifferentialGeometry/Geodesics/GeodesicParticleDemo';
import { GeodesicSprayDemo } from '@/components/DifferentialGeometry/Geodesics/GeodesicSprayDemo';
import { GeodesicComparisonDemo } from '@/components/DifferentialGeometry/Geodesics/GeodesicComparisonDemo';
import { ClosedGeodesicsHunter } from '@/components/DifferentialGeometry/Geodesics/ClosedGeodesicsHunter';

export const metadata: Metadata = {
  title: 'Geodesics | Differential Geometry | MathAtlas',
  description:
    'Explore geodesics - the straightest possible curves on curved surfaces - through animated particles and interactive visualizations.',
};

export default function GeodesicsPage() {
  return (
    <DifferentialGeometryPageLayout slug="geodesics">
      <PageHeader title="Geodesics" theme="teal">
        <p>
          Walk across a curved surface without ever turning left or right, and you trace a{' '}
          <strong>geodesic</strong>: a straight line on a plane, a great circle on a sphere, and
          something stranger everywhere else.
        </p>
      </PageHeader>

      {/* Demo 1: Geodesic Particle */}
      <section className="space-y-4">
        <SectionHeader
          title="Geodesic Particle Tracer"
          theme="teal"
          description={
            <p>
              Pick a surface and watch the glowing particle go straight ahead. Its trail shows how a
              path with no turning still curves through space.
            </p>
          }
        />
        <GeodesicParticleDemo />
        <DeepDive title="Geodesics" accentColor="teal">
          <p>
            A <strong>geodesic</strong> is the &ldquo;straightest possible&rdquo; curve on a surface —
            the path a particle would follow if it experienced no forces other than the constraint
            of staying on the surface.
          </p>
          <p>
            On a sphere, geodesics are <strong>great circles</strong>. On a plane, they&apos;re
            straight lines. On more complex surfaces, they curve in fascinating ways dictated by
            the geometry.
          </p>
        </DeepDive>
        <DeepDive title="The Geodesic Equation" accentColor="teal">
          <p>
            Geodesics satisfy a system of differential equations involving the
            <strong> Christoffel symbols</strong> Γ:
          </p>
          <div className="bg-muted/50 rounded-md p-4 font-mono text-center">
            <div className="mb-2">d²u<sup>k</sup>/dt² + Γ<sup>k</sup><sub>ij</sub> (du<sup>i</sup>/dt)(du<sup>j</sup>/dt) = 0</div>
          </div>
          <p className="text-sm">
            This equation says that the &ldquo;acceleration&rdquo; in the surface coordinates
            must exactly cancel the curvature effects, resulting in zero geodesic curvature.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2: Geodesic Spray */}
      <section className="space-y-4 mt-12">
        <SectionHeader
          title="Geodesic Spray"
          theme="cyan"
          description={
            <p>
              Fire geodesics in every direction from one point. On the sphere they focus back
              together; on the saddle they fly apart.
            </p>
          }
        />
        <GeodesicSprayDemo />
        <DeepDive title="How Curvature Affects Geodesics" accentColor="teal">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-red-50 dark:bg-red-900/20 rounded-lg p-4 border border-red-200 dark:border-red-800">
              <div className="font-medium text-red-700 dark:text-red-400 mb-2">
                Positive Curvature (K &gt; 0)
              </div>
              <p className="text-sm">
                Geodesics <strong>converge</strong> and eventually meet. On a sphere, all geodesics
                from a point meet at the antipodal point.
              </p>
            </div>
            <div className="bg-muted/50 rounded-lg p-4 border border-border">
              <div className="font-medium text-gray-700 dark:text-gray-400 mb-2">
                Zero Curvature (K = 0)
              </div>
              <p className="text-sm">
                Geodesics behave like straight lines — they neither converge nor diverge. This
                includes planes and cylinders.
              </p>
            </div>
            <div className="bg-blue-50 dark:bg-blue-900/20 rounded-lg p-4 border border-blue-200 dark:border-blue-800">
              <div className="font-medium text-blue-700 dark:text-blue-400 mb-2">
                Negative Curvature (K &lt; 0)
              </div>
              <p className="text-sm">
                Geodesics <strong>diverge</strong> exponentially. On a saddle, nearby geodesics
                quickly separate.
              </p>
            </div>
          </div>
        </DeepDive>
      </section>

      {/* Demo 3: Geodesic vs Straight Line */}
      <section className="space-y-4 mt-12">
        <SectionHeader
          title="Geodesic vs Straight Line"
          theme="teal"
          description={
            <p>
              Compare the shortest path <em>on the surface</em> with the straight line through 3D
              space. The geodesic is always longer, because it has to stay on the surface.
            </p>
          }
        />
        <GeodesicComparisonDemo />
        <DeepDive title="Key Properties of Geodesics" accentColor="teal">
          <ul className="space-y-2">
            <li className="flex items-start gap-2">
              <span className="text-teal-500 mt-1">•</span>
              <span>
                <strong>Locally shortest:</strong> Between nearby points, a geodesic is the
                shortest path on the surface
              </span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-teal-500 mt-1">•</span>
              <span>
                <strong>Zero geodesic curvature:</strong> The curvature vector is always normal
                to the surface (no &ldquo;turning&rdquo; within the surface)
              </span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-teal-500 mt-1">•</span>
              <span>
                <strong>Constant speed:</strong> A geodesic parametrized by arc length maintains
                constant velocity magnitude
              </span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-teal-500 mt-1">•</span>
              <span>
                <strong>Intrinsic:</strong> Geodesics depend only on the metric, not the
                embedding in 3D space
              </span>
            </li>
          </ul>
        </DeepDive>
      </section>

      {/* Demo 4: Closed Geodesics Hunter */}
      <section className="space-y-4 mt-12">
        <SectionHeader
          title="Closed Geodesics Hunter"
          theme="cyan"
          description={
            <p>
              Can you find a <strong>closed geodesic</strong>, one that returns to where it started?
              Nudge the direction angle to shrink the closure gap; tiny changes matter.
            </p>
          }
        />
        <ClosedGeodesicsHunter />
      </section>

      <SummaryCard title="Key Takeaways" theme="teal">
        <ul className="space-y-2 text-sm">
          <li>Geodesics are the straightest curves on a surface (zero geodesic curvature).</li>
          <li>On a sphere they are great circles; on a plane, straight lines.</li>
          <li>Positive curvature makes geodesics converge; negative curvature makes them diverge.</li>
          <li>Closed geodesics return to their starting point.</li>
        </ul>
      </SummaryCard>
    </DifferentialGeometryPageLayout>
  );
}
