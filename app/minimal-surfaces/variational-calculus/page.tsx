import type { Metadata } from 'next';
import { MinimalSurfacesPageLayout } from '@/components/MinimalSurfaces/MinimalSurfacesPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { AreaFunctionalExplorer } from '@/components/MinimalSurfaces/VariationalCalculus/AreaFunctionalExplorer';
import { SecondVariationStability } from '@/components/MinimalSurfaces/VariationalCalculus/SecondVariationStability';

export const metadata: Metadata = {
  title: 'Calculus of Variations | Minimal Surfaces & Soap Films | MathAtlas',
  description:
    'The area functional, first variation, and why minimal surfaces are critical points of the area.',
};

export default function VariationalCalculusPage() {
  return (
    <MinimalSurfacesPageLayout slug="variational-calculus">
      <PageHeader title="Calculus of Variations" theme="cyan">
        <p>
          Calculus finds the lowest point of a curve. The calculus of variations finds the best
          shape among all possible shapes &mdash; here, the surface with the least area.
        </p>
      </PageHeader>

      {/* Demo 1: Area Functional */}
      <section className="space-y-4">
        <SectionHeader
          title="Area Functional Explorer"
          theme="cyan"
          description={
            <p>
              Raise and lower the bump on the catenoid and watch the area curve on the right. Its
              flat-bottomed minimum at h = 0 marks a critical point.
            </p>
          }
        />
        <AreaFunctionalExplorer />
        <DeepDive title="The Area Functional" accentColor="cyan">
          <p>
            The <strong>calculus of variations</strong> is the mathematical framework for
            finding functions that minimize (or maximize) a functional — a &quot;function of
            functions.&quot; For minimal surfaces, the functional is the <strong>area</strong>:
          </p>
          <p>
            <code className="mx-1 px-1 bg-secondary rounded">
              A[S] = ∬ √(EG - F²) du dv
            </code>
          </p>
          <p>
            A surface is <em>minimal</em> when it is a critical point of this functional — meaning
            the first variation vanishes for all compactly supported normal perturbations.
          </p>
        </DeepDive>
        <DeepDive title="First Variation" accentColor="cyan">
          <p>
            If we deform <code className="px-1 bg-secondary rounded">S</code> by
            a normal variation <code className="px-1 bg-secondary rounded">S + tφN</code>:
          </p>
          <div className="p-3 bg-muted/50 rounded font-mono text-sm">
            δA = -∬ 2Hφ dA
          </div>
          <p>
            This vanishes for all φ if and only if <strong>H = 0</strong>.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2: Stability */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Catenoid Stability & Collapse"
          theme="cyan"
          description={
            <p>
              Pull the boundary circles apart and watch the eigenvalue bar shrink. When it hits
              zero, the catenoid collapses into two flat disks.
            </p>
          }
        />
        <SecondVariationStability />
        <DeepDive title="Second Variation" accentColor="cyan">
          <p>
            The <strong>Jacobi operator</strong> governs stability:
          </p>
          <div className="p-3 bg-muted/50 rounded font-mono text-sm">
            L = Δ + |A|²
          </div>
          <p>
            A minimal surface is stable if the first eigenvalue of −L = −Δ − |A|² is non-negative.
          </p>
          <p>
            As the separation increases, the smallest
            Jacobi eigenvalue decreases toward zero. At the critical separation, the
            catenoid becomes unstable and collapses into two flat disks — the globally
            area-minimizing configuration.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="cyan">
        <ul className="space-y-2 text-sm">
          <li><strong>Area functional:</strong> Minimal surfaces are critical points of area, not necessarily minima.</li>
          <li><strong>First variation → H = 0:</strong> The Euler–Lagrange equation for area is mean curvature = 0.</li>
          <li><strong>Jacobi operator:</strong> L = Δ + |A|² determines stability of a minimal surface.</li>
          <li><strong>Catenoid collapse:</strong> Beyond a critical separation, the catenoid is unstable and two disks win.</li>
        </ul>
      </SummaryCard>
    </MinimalSurfacesPageLayout>
  );
}
