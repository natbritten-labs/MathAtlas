import type { Metadata } from 'next';
import { MinimalSurfacesPageLayout } from '@/components/MinimalSurfaces/MinimalSurfacesPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { BoundaryDrawer } from '@/components/MinimalSurfaces/PlateausProblem/BoundaryDrawer';
import { ClassicBoundaryGallery } from '@/components/MinimalSurfaces/PlateausProblem/ClassicBoundaryGallery';
import { PlateauHistoryTimeline } from '@/components/MinimalSurfaces/PlateausProblem/PlateauHistoryTimeline';

export const metadata: Metadata = {
  title: "Plateau's Problem | Minimal Surfaces & Soap Films | MathAtlas",
  description:
    "Given a boundary curve, find the minimal surface that spans it. Interactive wire frame solver and classic boundary gallery.",
};

export default function PlateausProblemPage() {
  return (
    <MinimalSurfacesPageLayout slug="plateaus-problem">
      <PageHeader title="Plateau's Problem" theme="cyan">
        <p>
          Bend a wire into any loop, dip it in soapy water, and the film that forms is the
          surface of least area spanning it. Proving such a surface always exists took nearly a
          century.
        </p>
      </PageHeader>

      {/* Demo 1: Plateau Solver */}
      <section className="space-y-4">
        <SectionHeader
          title="Plateau Solver"
          theme="cyan"
          description={
            <p>
              Watch a rough mesh spanning a circle relax, step by step, toward the minimal surface.
              Keep an eye on the area readout: it drops with every iteration.
            </p>
          }
        />
        <BoundaryDrawer />
        <DeepDive title="Plateau&apos;s Problem" accentColor="cyan">
          <p>
            <strong>Plateau&apos;s problem</strong> asks: given a closed curve in space, does there
            exist a surface of least area spanning that curve? The Belgian physicist Joseph
            Plateau studied this experimentally in the 1840s by dipping wire frames into soapy
            water — the films that formed were always minimal surfaces.
          </p>
          <p>
            The mathematical proof of existence came nearly a century later, independently by
            Jesse Douglas and Tibor Radó in 1930–1931. Douglas received the first Fields Medal
            in 1936 for this work.
          </p>
          <p>
            Watch a triangulated mesh spanning a circular boundary relax toward the minimal
            surface via Laplacian smoothing. The area decreases with each iteration as
            interior vertices slide toward their equilibrium positions.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2: Classic Boundaries */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Classic Boundary Gallery"
          theme="cyan"
          description={
            <p>
              Pick a boundary &mdash; circle, square, wavy loop, or two circles &mdash; and see
              how each wire shapes its own surface, from a flat disk to a saddle to a catenoid.
            </p>
          }
        />
        <ClassicBoundaryGallery />
        <DeepDive title="The Douglas–Radó Theorem" accentColor="cyan">
          <p>
            For any rectifiable Jordan curve in <strong>R³</strong>, there exists a disk-type
            surface of least area spanning that curve. The proof uses the <em>direct method</em> of
            the calculus of variations: take a minimizing sequence of surfaces, show it converges,
            and prove the limit is smooth.
          </p>
          <p>
            The solution is not always unique — some boundary curves admit multiple minimal
            surfaces with different topologies. The question of regularity (smoothness of the
            solution) remained open for decades and was finally resolved by the deep work of
            Osserman, Alt, and others.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3: History Timeline */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="History of Minimal Surfaces"
          theme="cyan"
          description={
            <p>
              Click through 240 years of milestones, from Euler&apos;s catenoid in 1744 to
              Costa&apos;s genus-1 surface in 1984.
            </p>
          }
        />
        <PlateauHistoryTimeline />
      </section>

      <SummaryCard title="Key Takeaways" theme="cyan">
        <ul className="space-y-2 text-sm">
          <li><strong>Plateau&apos;s problem:</strong> Find the minimal surface spanning a given boundary curve.</li>
          <li><strong>Physical solution:</strong> Soap films solve Plateau&apos;s problem automatically.</li>
          <li><strong>Douglas–Radó (1930):</strong> Existence proof for disk-type minimal surfaces.</li>
          <li><strong>Non-uniqueness:</strong> Some boundaries admit multiple minimal surfaces.</li>
        </ul>
      </SummaryCard>
    </MinimalSurfacesPageLayout>
  );
}
