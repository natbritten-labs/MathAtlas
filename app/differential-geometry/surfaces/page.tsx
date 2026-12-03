import type { Metadata } from 'next';
import { DifferentialGeometryPageLayout } from '@/components/DifferentialGeometry/DifferentialGeometryPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { SurfaceParametrizationDemo } from '@/components/DifferentialGeometry/Surfaces/SurfaceParametrizationDemo';
import { TangentPlaneExplorer } from '@/components/DifferentialGeometry/Surfaces/TangentPlaneExplorer';

export const metadata: Metadata = {
  title: 'Parametric Surfaces | Differential Geometry | MathAtlas',
  description:
    'Explore parametric surfaces, coordinate grids, tangent planes, and normal vectors through interactive 3D visualizations.',
};

export default function SurfacesPage() {
  return (
    <DifferentialGeometryPageLayout slug="surfaces">
      <PageHeader title="Parametric Surfaces" theme="teal">
        <p>
          A surface is a sheet drawn in space by two dials, u and v, much like latitude and
          longitude. At every point it has a flat tangent plane and an arrow sticking straight out.
        </p>
      </PageHeader>

      {/* Demo 1: Surface Parametrization */}
      <section className="space-y-4">
        <SectionHeader
          title="Surface Parametrization"
          theme="teal"
          description={
            <p>
              Switch surfaces and hover to read (u, v) at any point. Cyan lines hold v fixed, magenta
              lines hold u fixed; notice the grid bunching up near the sphere&apos;s poles.
            </p>
          }
        />
        <SurfaceParametrizationDemo />
        <DeepDive title="Parametric Surfaces" accentColor="teal">
          <p>
            A <strong>parametric surface</strong> is a 2D manifold embedded in 3D space, defined by a
            function <code className="mx-1 px-1 bg-secondary rounded">S(u, v) = (x(u,v), y(u,v), z(u,v))</code>.
            The parameters u and v serve as coordinates on the surface, like latitude and longitude on Earth.
          </p>
          <p>
            At each point, the surface has a <strong>tangent plane</strong> spanned by the partial derivatives
            S<sub>u</sub> and S<sub>v</sub>, and a <strong>normal vector</strong> N perpendicular to it.
            These form the foundation for measuring curvature.
          </p>
        </DeepDive>
        <DeepDive title="Surface Gallery" accentColor="teal">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {[
              { name: 'Sphere', formula: '(sin φ cos θ, sin φ sin θ, cos φ)', note: 'K > 0' },
              { name: 'Torus', formula: '((R + r cos v) cos u, ...)', note: 'K varies' },
              { name: 'Saddle', formula: '(u, v, u² - v²)', note: 'K < 0' },
              { name: 'Cylinder', formula: '(cos u, sin u, v)', note: 'K = 0' },
            ].map((s) => (
              <div
                key={s.name}
                className="bg-card rounded-lg p-4 border border-border"
              >
                <div className="font-medium text-foreground">{s.name}</div>
                <div className="text-xs font-mono text-gray-500 dark:text-gray-500 mt-1 truncate">
                  {s.formula}
                </div>
                <div className="text-xs text-module mt-1">{s.note}</div>
              </div>
            ))}
          </div>
        </DeepDive>
      </section>

      {/* Demo 2: Tangent Plane Explorer */}
      <section className="space-y-4 mt-12">
        <SectionHeader
          title="Tangent Plane Explorer"
          theme="cyan"
          description={
            <p>
              Click anywhere on the surface to place its tangent plane, with S<sub>u</sub> (cyan),
              S<sub>v</sub> (pink), and the normal N (green). Move the point and watch the plane tilt.
            </p>
          }
        />
        <TangentPlaneExplorer />
        <DeepDive title="Partial Derivatives" accentColor="teal">
          <div className="font-mono text-center py-3 bg-muted/50 rounded-md space-y-1">
            <div>S<sub>u</sub> = ∂S/∂u</div>
            <div>S<sub>v</sub> = ∂S/∂v</div>
          </div>
          <p className="text-sm">
            These vectors are tangent to the surface: S<sub>u</sub> points in the direction of
            increasing u (along u-curves), S<sub>v</sub> points in the direction of increasing v.
          </p>
        </DeepDive>
        <DeepDive title="Surface Normal" accentColor="teal">
          <div className="font-mono text-center py-3 bg-muted/50 rounded-md">
            N = (S<sub>u</sub> × S<sub>v</sub>) / |S<sub>u</sub> × S<sub>v</sub>|
          </div>
          <p className="text-sm">
            The unit normal vector is perpendicular to both tangent vectors. It determines the
            &ldquo;outward&rdquo; direction at each point (for orientable surfaces).
          </p>
        </DeepDive>
        <DeepDive title="The Tangent Plane" accentColor="teal">
          <p>
            At each point p on a smooth surface, the <strong>tangent plane</strong> T<sub>p</sub>S
            is the best linear approximation to the surface near p. It contains all vectors tangent
            to curves passing through p.
          </p>
          <p>
            Any tangent vector can be written as <code>aS<sub>u</sub> + bS<sub>v</sub></code> for some
            coefficients a and b. This makes {'{'}S<sub>u</sub>, S<sub>v</sub>{'}'} a natural basis
            for the tangent space — though not necessarily orthonormal!
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="teal">
        <ul className="space-y-2 text-sm">
          <li>A parametric surface maps a 2D parameter domain (u, v) into 3D space.</li>
          <li>The partial derivatives S<sub>u</sub> and S<sub>v</sub> span the tangent plane.</li>
          <li>The normal N = S<sub>u</sub> × S<sub>v</sub> is perpendicular to the surface.</li>
          <li>The tangent plane is the best linear approximation to the surface at each point.</li>
        </ul>
      </SummaryCard>
    </DifferentialGeometryPageLayout>
  );
}
