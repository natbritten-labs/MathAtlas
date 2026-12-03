import type { Metadata } from 'next';
import { MinimalSurfacesPageLayout } from '@/components/MinimalSurfaces/MinimalSurfacesPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { BubblePressureDemo } from '@/components/MinimalSurfaces/SoapBubbles/BubblePressureDemo';
import { DoubleBubbleExplorer } from '@/components/MinimalSurfaces/SoapBubbles/DoubleBubbleExplorer';
import { CMCSurfaceGallery } from '@/components/MinimalSurfaces/SoapBubbles/CMCSurfaceGallery';

export const metadata: Metadata = {
  title: 'Soap Bubbles & Constant Mean Curvature | Minimal Surfaces & Soap Films | MathAtlas',
  description:
    'Explore pressure, double bubbles, and the isoperimetric problem. When mean curvature is not zero.',
};

export default function SoapBubblesPage() {
  return (
    <MinimalSurfacesPageLayout slug="soap-bubbles">
      <PageHeader title="Soap Bubbles & Constant Mean Curvature" theme="cyan">
        <p>
          A bubble traps air at higher pressure than the room outside. That pressure bends the
          film into a surface whose curvature is the same everywhere &mdash; and it makes small
          bubbles swallow themselves.
        </p>
      </PageHeader>

      {/* Demo 1: Bubble Pressure */}
      <section className="space-y-4">
        <SectionHeader
          title="Bubble Pressure & Young–Laplace"
          theme="cyan"
          description={
            <p>
              Set the two radii, then click &quot;Equalize pressure&quot;. The smaller bubble has
              the higher pressure, so it deflates into the larger one.
            </p>
          }
        />
        <BubblePressureDemo />
        <DeepDive title="The Young–Laplace Equation" accentColor="cyan">
          <p>
            While soap <em>films</em> have zero mean curvature, soap <strong>bubbles</strong> enclose
            a volume of air at higher pressure. The pressure difference across the film is
            balanced by surface tension, producing surfaces of <strong>constant mean
            curvature</strong> (CMC) — not zero, but uniform.
          </p>
          <p>
            The <strong>Young–Laplace equation</strong>{' '}
            <code className="mx-1 px-1 bg-secondary rounded">ΔP = 2γH</code>{' '}
            relates pressure difference to mean curvature. A sphere is the simplest CMC surface,
            but there are many others — and the double bubble conjecture (proved in 2002) tells
            us exactly what shape minimizes area for two given volumes.
          </p>
          <p>
            For a soap bubble of radius <code className="mx-1 px-1 bg-secondary rounded">R</code>,
            the pressure difference between inside and outside is{' '}
            <code className="mx-1 px-1 bg-secondary rounded">ΔP = 4γ/R</code>{' '}
            (the factor of 4 accounts for the two surfaces of the film). Smaller bubbles have
            higher pressure — which is why a small bubble connected to a large one will deflate
            into it.
          </p>
          <p>
            In general, the Young–Laplace equation relates the pressure jump across any interface
            to its mean curvature: <code className="mx-1 px-1 bg-secondary rounded">ΔP = 2γH</code>.
            For a sphere with H = 1/R, this gives ΔP = 2γ/R per surface.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2: Double Bubble */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Double Bubble"
          theme="cyan"
          description={
            <p>
              Drag the volume sliders and watch the shared wall bend toward the larger bubble.
              Make the volumes equal and the wall goes flat.
            </p>
          }
        />
        <DoubleBubbleExplorer />
        <DeepDive title="Double Bubble" accentColor="cyan">
          <p>
            Two bubbles sharing a wall. The shared interface has curvature satisfying{' '}
            <code className="px-1 bg-secondary rounded text-sm">1/R₃ = 1/R₁ − 1/R₂</code>.
            When the volumes are equal, the wall is flat (R₃ = ∞).
          </p>
        </DeepDive>
      </section>

      {/* Demo 3: CMC Gallery */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="CMC Surface Gallery"
          theme="cyan"
          description={
            <p>
              Step through the sphere, unduloid, nodoid, and Wente torus. Each one has the same
              mean curvature at every point.
            </p>
          }
        />
        <CMCSurfaceGallery />
        <DeepDive title="CMC Surface Gallery" accentColor="cyan">
          <p>
            Beyond spheres, there is a rich family of constant mean curvature surfaces.
            The <strong>Delaunay surfaces</strong> (unduloids, nodoids) are CMC surfaces of
            revolution, and the <strong>Wente torus</strong> (1986) proved that CMC tori exist —
            a surprise to the mathematical community.
          </p>
          <p>
            <strong>Delaunay surfaces:</strong> Complete classification of CMC surfaces of revolution.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="cyan">
        <ul className="space-y-2 text-sm">
          <li><strong>CMC surfaces:</strong> Constant mean curvature, not zero — balanced by pressure.</li>
          <li><strong>Young–Laplace:</strong> ΔP = 2γH relates pressure to curvature.</li>
          <li><strong>Small bubbles lose:</strong> Higher internal pressure drives air into larger bubbles.</li>
          <li><strong>Double bubble conjecture:</strong> The standard double bubble minimizes area for two volumes (proved 2002).</li>
        </ul>
      </SummaryCard>
    </MinimalSurfacesPageLayout>
  );
}
