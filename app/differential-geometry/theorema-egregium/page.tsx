import type { Metadata } from 'next';
import { DifferentialGeometryPageLayout } from '@/components/DifferentialGeometry/DifferentialGeometryPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { BendingDemo } from '@/components/DifferentialGeometry/TheoremaEgregium/BendingDemo';
import { MapProjectionDemo } from '@/components/DifferentialGeometry/TheoremaEgregium/MapProjectionDemo';
import { IsometryChecker } from '@/components/DifferentialGeometry/TheoremaEgregium/IsometryChecker';

export const metadata: Metadata = {
  title: 'Theorema Egregium | Differential Geometry | MathAtlas',
  description:
    'Explore Gauss\'s Theorema Egregium - the remarkable theorem that Gaussian curvature is intrinsic to the surface.',
};

export default function TheoremaEgregiumPage() {
  return (
    <DifferentialGeometryPageLayout slug="theorema-egregium">
      <PageHeader title="Theorema Egregium" theme="teal">
        <p>
          Why can&apos;t you flatten an orange peel, yet you can roll paper into a tube? Gauss&apos;s
          &ldquo;remarkable theorem&rdquo; says a surface&apos;s curvature K can be measured from the
          inside, so bending can never change it.
        </p>
      </PageHeader>

      {/* Demo 1: Bending Demo */}
      <section className="space-y-4">
        <SectionHeader
          title="Bending vs Stretching"
          theme="teal"
          description={
            <p>
              Drag the bend slider to roll a flat sheet into a cylinder and watch K stay at
              zero. Then compare the sphere, where K = 1 everywhere: no amount of bending gets paper
              there.
            </p>
          }
        />
        <BendingDemo />
        <DeepDive title="The Theorem" accentColor="teal">
          <p>
            Gauss&apos;s <strong>Theorema Egregium</strong> (&ldquo;Remarkable Theorem&rdquo;) states that
            <strong> Gaussian curvature K is intrinsic</strong> — it depends only on the metric
            (first fundamental form), not on how the surface is embedded in space.
          </p>
          <p>
            This means a 2D being living on the surface could measure K without knowing about the
            surrounding 3D space. It also explains why you can&apos;t flatten an orange peel!
          </p>
          <div className="bg-muted/50 rounded-md p-4">
            <p className="text-center text-foreground/80 italic">
              &ldquo;The Gaussian curvature K of a surface is an intrinsic invariant — it can be
              computed entirely from the first fundamental form (E, F, G) and its derivatives.&rdquo;
            </p>
          </div>
          <p>
            In other words: K = K(E, F, G, E<sub>u</sub>, E<sub>v</sub>, F<sub>u</sub>, ...) with
            <strong> no reference to the second fundamental form</strong> or the normal vector.
          </p>
          <p>
            This was surprising because K = k<sub>1</sub> · k<sub>2</sub> involves principal
            curvatures that seem to depend on the embedding. Gauss proved they cancel out in
            just the right way!
          </p>
        </DeepDive>
      </section>

      {/* Demo 2: Map Projection */}
      <section className="space-y-4 mt-12">
        <SectionHeader
          title="Map Projection Distortion"
          theme="cyan"
          description={
            <p>
              Switch projections and watch the Tissot circles: identical circles on the globe that
              stretch, grow, or shrink on the map. Every flat map of Earth distorts something.
            </p>
          }
        />
        <MapProjectionDemo />
        <DeepDive title="Consequences of the Theorem" accentColor="teal">
          <p>
            The Theorema Egregium explains why <strong>no flat map of Earth is perfect</strong>.
            The sphere has K = 1, the plane has K = 0. Since K is intrinsic, any map must distort
            something. The Tissot indicatrix shows what gets distorted.
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-card rounded-lg p-4 border border-border">
              <div className="font-medium text-module mb-2">
                Can&apos;t Flatten a Sphere
              </div>
              <p className="text-sm">
                A sphere (K = 1) cannot be isometrically mapped to a plane (K = 0). Any flat map of
                Earth must distort either angles, areas, or distances.
              </p>
            </div>
            <div className="bg-card rounded-lg p-4 border border-border">
              <div className="font-medium text-module mb-2">
                Can Bend Paper
              </div>
              <p className="text-sm">
                A plane (K = 0) can be bent into a cylinder or cone (also K = 0) without stretching.
                This is an <strong>isometry</strong> — distances are preserved.
              </p>
            </div>
            <div className="bg-card rounded-lg p-4 border border-border">
              <div className="font-medium text-module mb-2">
                Pizza Theorem
              </div>
              <p className="text-sm">
                Why does folding a pizza slice make it stiffer? Bending in one direction forces the
                other curvature to zero (to keep K = 0), preventing it from drooping.
              </p>
            </div>
            <div className="bg-card rounded-lg p-4 border border-border">
              <div className="font-medium text-module mb-2">
                Intrinsic Geometry
              </div>
              <p className="text-sm">
                A 2D being on a surface can measure K using only distances — no need to see the
                surface from &ldquo;outside.&rdquo; This led to Riemann&apos;s intrinsic geometry.
              </p>
            </div>
          </div>
        </DeepDive>
      </section>

      {/* Demo 3: Isometry Checker */}
      <section className="space-y-4 mt-12">
        <SectionHeader
          title="Isometry Checker"
          theme="teal"
          description={
            <p>
              Pick a pair of surfaces and see whether one can be bent into the other without
              stretching. They can only if their Gaussian curvatures match.
            </p>
          }
        />
        <IsometryChecker />
        <DeepDive title="Local Isometry" accentColor="teal">
          <p>
            Two surfaces are <strong>locally isometric</strong> if they have the same intrinsic
            geometry — same distances, same K.
          </p>
        </DeepDive>
        <DeepDive title="Gauss&apos;s Equation for K" accentColor="teal">
          <p>
            Gauss proved that K can be expressed purely in terms of E, F, G and their partial
            derivatives. For orthogonal coordinates (F = 0):
          </p>
          <div className="bg-muted/50 rounded-md p-4 font-mono text-center text-sm overflow-x-auto">
            K = -1/(2√(EG)) · [∂/∂u(G<sub>u</sub>/√(EG)) + ∂/∂v(E<sub>v</sub>/√(EG))]
          </div>
          <p className="text-sm">
            This remarkable formula shows K depends only on the <strong>metric tensor</strong>
            and its derivatives — exactly what a 2D being could measure!
          </p>
        </DeepDive>
        <DeepDive title="Historical Note" accentColor="teal">
          <p>
            Gauss published this theorem in his 1827 work &ldquo;Disquisitiones generales circa
            superficies curvas&rdquo; and reportedly called it &ldquo;egregium&rdquo; (remarkable)
            because even he was surprised by the result.
          </p>
          <p>
            This work laid the foundation for <strong>Riemannian geometry</strong>, where
            Riemann generalized these ideas to spaces of any dimension — eventually leading to
            Einstein&apos;s general relativity.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="teal">
        <ul className="space-y-2 text-sm">
          <li>Gaussian curvature K is intrinsic: the metric alone determines it.</li>
          <li>Isometries preserve K, so K = 0 surfaces like cylinders and cones unroll onto a plane.</li>
          <li>No map from sphere to plane preserves distances.</li>
          <li>The theorem opened the door to intrinsic geometry and, eventually, general relativity.</li>
        </ul>
      </SummaryCard>
    </DifferentialGeometryPageLayout>
  );
}
