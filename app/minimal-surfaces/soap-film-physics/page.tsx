import type { Metadata } from 'next';
import { MinimalSurfacesPageLayout } from '@/components/MinimalSurfaces/MinimalSurfacesPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { SurfaceTensionSimulator } from '@/components/MinimalSurfaces/SoapFilmPhysics/SurfaceTensionSimulator';
import { WireFrameFilmExplorer } from '@/components/MinimalSurfaces/SoapFilmPhysics/WireFrameFilmExplorer';
import { FilmMinimizationEnergy } from '@/components/MinimalSurfaces/SoapFilmPhysics/FilmMinimizationEnergy';

export const metadata: Metadata = {
  title: 'Soap Film Physics | Minimal Surfaces & Soap Films | MathAtlas',
  description:
    'Explore surface tension, energy minimization, and the physics of thin films through interactive demonstrations.',
};

export default function SoapFilmPhysicsPage() {
  return (
    <MinimalSurfacesPageLayout slug="soap-film-physics">
      <PageHeader title="Soap Film Physics" theme="cyan">
        <p>
          A <strong>soap film</strong> is nature&apos;s minimal surface computer. Stretched
          across a wire frame, it finds the shape with the least area on its own, pulled tight by
          surface tension.
        </p>
      </PageHeader>

      {/* Demo 1: Surface Tension */}
      <section className="space-y-4">
        <SectionHeader
          title="Surface Tension Simulator"
          theme="cyan"
          description={
            <p>
              Press Play and adjust the surface tension. Molecules at the surface have fewer
              neighbors, so the arrows show them pulled inward.
            </p>
          }
        />
        <SurfaceTensionSimulator />
        <DeepDive title="Surface Tension" accentColor="cyan">
          <p>
            A <strong>soap film</strong> is nature&apos;s minimal surface computer. Stretched
            across a wire frame, it automatically finds the shape with the least area — driven
            by surface tension, which acts like a uniform elastic membrane pulling every point
            inward.
          </p>
          <p>
            In this lesson, we explore the physics of thin films: how surface tension creates
            force, why films minimize area, and why a minimal surface is a critical point of
            the energy — to first order, small perturbations leave it unchanged.
          </p>
          <p>
            Surface tension <code className="mx-1 px-1 bg-secondary rounded">γ</code> is
            the energy per unit area of a film. For a soap film with two surfaces, the total
            energy is <code className="mx-1 px-1 bg-secondary rounded">E = 2γA</code>,
            where <code className="mx-1 px-1 bg-secondary rounded">A</code> is the
            area. Minimizing energy means minimizing area — this is why soap films are minimal surfaces.
          </p>
          <p>
            Typical values: water has γ ≈ 0.073 N/m, soapy water has γ ≈ 0.025 N/m. The soap
            reduces surface tension, which is why soap bubbles form more easily than pure water
            bubbles.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2: Wire Frame Films */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Wire Frame Soap Films"
          theme="cyan"
          description={
            <p>
              Switch between the cube and tetrahedron frames and look where the films meet. The
              rainbow colors come from light reflecting off the film&apos;s two surfaces.
            </p>
          }
        />
        <WireFrameFilmExplorer />
      </section>

      {/* Demo 3: Energy Minimization */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Area Functional & Energy"
          theme="cyan"
          description={
            <p>
              Drag the slider to bend the catenoid away from its minimal shape and watch the area
              climb on the graph. Click &quot;Release&quot; to see it snap back.
            </p>
          }
        />
        <FilmMinimizationEnergy />
        <DeepDive title="The Euler–Lagrange Equation" accentColor="cyan">
          <p>
            A surface minimizes area when its <strong>mean curvature</strong> vanishes everywhere:
            {' '}<code className="mx-1 px-1 bg-secondary rounded">H = 0</code>.
            This is the Euler–Lagrange equation for the area functional — the mathematical
            statement that the surface is a critical point of area among all surfaces with
            the same boundary. The mean curvature is the average of the two principal curvatures:
            {' '}<code className="mx-1 px-1 bg-secondary rounded">H = (κ₁ + κ₂)/2</code>.
          </p>
          <p>
            <strong>Perturbation test:</strong> Deforming a minimal surface changes its area only at second order — and for a stable film, that change is an increase.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="cyan">
        <ul className="space-y-2 text-sm">
          <li><strong>Surface tension</strong> makes soap films minimize their area automatically.</li>
          <li><strong>E = 2γA:</strong> Energy is proportional to area, so minimum energy = minimum area.</li>
          <li><strong>H = 0:</strong> Minimal surfaces have zero mean curvature everywhere.</li>
          <li><strong>Perturbation test:</strong> Pushing a stable film off its minimal shape raises its area.</li>
        </ul>
      </SummaryCard>
    </MinimalSurfacesPageLayout>
  );
}
