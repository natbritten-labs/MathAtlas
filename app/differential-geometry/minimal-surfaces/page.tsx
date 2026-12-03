import type { Metadata } from 'next';
import { DifferentialGeometryPageLayout } from '@/components/DifferentialGeometry/DifferentialGeometryPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { MinimalSurfaceGallery } from '@/components/DifferentialGeometry/MinimalSurfaces/MinimalSurfaceGallery';
import { CatenoidHelicoidMorph } from '@/components/DifferentialGeometry/MinimalSurfaces/CatenoidHelicoidMorph';
import { MeanCurvatureDemo } from '@/components/DifferentialGeometry/MinimalSurfaces/MeanCurvatureDemo';

export const metadata: Metadata = {
  title: 'Minimal Surfaces | Differential Geometry | MathAtlas',
  description:
    'Explore minimal surfaces - surfaces with zero mean curvature that model soap films and bubbles.',
};

export default function MinimalSurfacesPage() {
  return (
    <DifferentialGeometryPageLayout slug="minimal-surfaces">
      <PageHeader title="Minimal Surfaces" theme="teal">
        <p>
          Dip a wire loop in soapy water and the film snaps into the smallest area it can. These{' '}
          <strong>minimal surfaces</strong> bend equally up and down at every point, so their mean
          curvature is zero.
        </p>
      </PageHeader>

      {/* Demo 1: Minimal Surface Gallery */}
      <section className="space-y-4">
        <SectionHeader
          title="Minimal Surface Gallery"
          theme="teal"
          description={
            <p>
              Flip through the catenoid, helicoid, Enneper, and Scherk surfaces in soap-film shading.
              Each looks different, yet every point is a balanced saddle with H = 0.
            </p>
          }
        />
        <MinimalSurfaceGallery />
        <DeepDive title="Why Mean Curvature Zero?" accentColor="teal">
          <p>
            A <strong>minimal surface</strong> is a surface with <strong>zero mean curvature</strong>
            (H = 0) everywhere. This means that at every point, the surface curves equally in opposite
            directions — like a saddle.
          </p>
          <p>
            Minimal surfaces model <strong>soap films</strong>: when a soap film spans a wire frame,
            it naturally finds the shape that minimizes surface area, which always has H = 0.
          </p>
          <p>
            A surface minimizes area (locally) if and only if its mean curvature vanishes. The
            mean curvature measures the &ldquo;net bending&rdquo; at each point:
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-muted/50 rounded-md p-4 text-center">
              <div className="font-mono text-lg mb-2">H = (k₁ + k₂) / 2</div>
              <div className="text-sm">
                Average of principal curvatures
              </div>
            </div>
            <div className="bg-muted/50 rounded-md p-4 text-center">
              <div className="font-mono text-lg mb-2">H = 0 ⟺ k₁ = -k₂</div>
              <div className="text-sm">
                Equal and opposite curvatures (saddle-like)
              </div>
            </div>
          </div>
          <p>
            The <strong>first variation formula</strong> shows that H = 0 is equivalent to being
            a critical point of the area functional.
          </p>
        </DeepDive>
        <DeepDive title="Famous Minimal Surfaces" accentColor="teal">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-card rounded-lg p-4 border border-border">
              <div className="font-medium text-module mb-2">Catenoid (1744)</div>
              <p className="text-sm">
                Discovered by Euler. The only minimal surface of revolution. Formed by rotating a
                catenary curve.
              </p>
            </div>
            <div className="bg-card rounded-lg p-4 border border-border">
              <div className="font-medium text-module mb-2">Helicoid (1776)</div>
              <p className="text-sm">
                Discovered by Meusnier. A ruled minimal surface shaped like a spiral staircase. The
                only ruled minimal surface besides the plane.
              </p>
            </div>
            <div className="bg-card rounded-lg p-4 border border-border">
              <div className="font-medium text-module mb-2">Enneper (1864)</div>
              <p className="text-sm">
                A self-intersecting minimal surface with no boundary. Simple parametrization but
                beautiful saddle geometry.
              </p>
            </div>
            <div className="bg-card rounded-lg p-4 border border-border">
              <div className="font-medium text-module mb-2">Scherk (1834)</div>
              <p className="text-sm">
                Doubly periodic minimal surface. Can be viewed as a deformation of two infinite
                orthogonal planes joined by saddles.
              </p>
            </div>
          </div>
        </DeepDive>
        <DeepDive title="Soap Films and Plateau&apos;s Problem" accentColor="teal">
          <p>
            <strong>Plateau&apos;s problem</strong> asks: given a closed curve in space, does there
            exist a minimal surface spanning that curve? This was answered affirmatively by Jesse
            Douglas and Tibor Radó in 1930.
          </p>
          <p>
            Physical soap films solve this problem naturally: surface tension causes the film to
            minimize its area, always producing a surface with H = 0 (or forming bubbles where
            pressure differences create constant H ≠ 0).
          </p>
        </DeepDive>
      </section>

      {/* Demo 2: Catenoid-Helicoid Morph */}
      <section className="space-y-4 mt-12">
        <SectionHeader
          title="Catenoid-Helicoid Transformation"
          theme="cyan"
          description={
            <p>
              Press play or drag θ to bend a catenoid into a helicoid. Every frame along the way is
              still a minimal surface.
            </p>
          }
        />
        <CatenoidHelicoidMorph />
        <DeepDive title="The Associate Family" accentColor="teal">
          <p>
            The <strong>associate family</strong>: the catenoid and helicoid can be continuously
            deformed into each other through a family of minimal surfaces.
          </p>
          <p>
            Every minimal surface belongs to a 1-parameter family of isometric minimal surfaces
            called the <strong>associate family</strong>. The transformation is:
          </p>
          <div className="bg-muted/50 rounded-md p-4 font-mono text-center">
            X<sub>θ</sub> = cos(θ) · X + sin(θ) · X*
          </div>
          <p>
            where X* is the <strong>conjugate surface</strong>. The catenoid (θ = 0) and helicoid
            (θ = π/2) are conjugate pairs!
          </p>
        </DeepDive>
      </section>

      {/* Demo 3: Mean Curvature Comparison */}
      <section className="space-y-4 mt-12">
        <SectionHeader
          title="Mean Curvature Comparison"
          theme="teal"
          description={
            <p>
              Switch between minimal and ordinary surfaces. Green marks H &asymp; 0, so the catenoid
              and helicoid turn uniformly green while the sphere and torus do not.
            </p>
          }
        />
        <MeanCurvatureDemo />
      </section>

      <SummaryCard title="Key Takeaways" theme="teal">
        <ul className="space-y-2 text-sm">
          <li>Minimal surfaces have zero mean curvature: k₁ = -k₂ at every point.</li>
          <li>Soap films form minimal surfaces because they minimize area.</li>
          <li>Minimal surfaces are critical points of the area functional.</li>
          <li>The catenoid and helicoid are conjugate, linked by the associate family.</li>
        </ul>
      </SummaryCard>
    </DifferentialGeometryPageLayout>
  );
}
