import type { Metadata } from 'next';
import { MinimalSurfacesPageLayout } from '@/components/MinimalSurfaces/MinimalSurfacesPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { GyroidExplorer } from '@/components/MinimalSurfaces/TriplyPeriodic/GyroidExplorer';
import { SchwarzPDSurfaces } from '@/components/MinimalSurfaces/TriplyPeriodic/SchwarzPDSurfaces';
import { TPMSSlicing } from '@/components/MinimalSurfaces/TriplyPeriodic/TPMSSlicing';
import { NatureApplications } from '@/components/MinimalSurfaces/TriplyPeriodic/NatureApplications';

export const metadata: Metadata = {
  title: 'Triply Periodic Minimal Surfaces | Minimal Surfaces & Soap Films | MathAtlas',
  description:
    'Explore the Gyroid, Schwarz P, and Schwarz D — infinite minimal surfaces that repeat in three directions.',
};

export default function TriplyPeriodicPage() {
  return (
    <MinimalSurfacesPageLayout slug="triply-periodic">
      <PageHeader title="Triply Periodic Minimal Surfaces" theme="cyan">
        <p>
          Some minimal surfaces repeat forever in all three directions, splitting space into
          two tangled labyrinths. Butterflies grow one of them in their wing scales.
        </p>
      </PageHeader>

      {/* Demo 1: Gyroid Explorer */}
      <section className="space-y-4">
        <SectionHeader
          title="TPMS Explorer"
          theme="cyan"
          description={
            <p>
              Switch between the Gyroid, Schwarz P, Schwarz D, and Neovius surfaces, add unit
              cells, and slide the clipping plane to look inside the channels.
            </p>
          }
        />
        <GyroidExplorer />
        <DeepDive title="Triply Periodic Minimal Surfaces" accentColor="cyan">
          <p>
            A <strong>triply periodic minimal surface</strong> (TPMS) is a minimal surface that
            repeats in three independent directions, tiling all of space like a crystallographic
            lattice. These are among the most visually stunning objects in mathematics — and they
            appear throughout nature.
          </p>
          <p>
            The most famous is the <strong>Gyroid</strong>, discovered by Alan Schoen in 1970. It
            has no straight lines, no mirror symmetry planes, and divides space into two
            congruent, intertwined labyrinths. Butterfly wings use the Gyroid nanostructure to
            produce their iridescent colors.
          </p>
          <p>
            Explore the Gyroid, Schwarz P, Schwarz D, and Neovius surfaces rendered via
            marching cubes. Adjust the resolution and number of unit cells, and use the
            clipping plane to peek inside the labyrinthine channels.
          </p>
        </DeepDive>
        <DeepDive title="Implicit Equations" accentColor="cyan">
          <p>
            Many TPMS can be approximated by level sets of trigonometric functions:
          </p>
          <div className="space-y-2 font-mono text-sm bg-muted/50 rounded p-4">
            <p><span className="text-module">Schwarz P:</span> cos x + cos y + cos z = 0</p>
            <p><span className="text-module">Gyroid:</span> cos x sin y + cos y sin z + cos z sin x = 0</p>
            <p><span className="text-module">Schwarz D:</span> sin x sin y sin z + sin x cos y cos z + cos x sin y cos z + cos x cos y sin z = 0</p>
            <p><span className="text-module">Neovius:</span> 3(cos x + cos y + cos z) + 4 cos x cos y cos z = 0</p>
          </div>
        </DeepDive>
      </section>

      {/* Demo 2: Schwarz P/D Morph */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Schwarz P ↔ D Conjugate Pair"
          theme="cyan"
          description={
            <p>
              Press Animate to morph Schwarz P into its <strong>conjugate</strong>, Schwarz D
              &mdash; the same bend that turns a catenoid into a helicoid.
            </p>
          }
        />
        <SchwarzPDSurfaces />
      </section>

      {/* Demo 3: TPMS Slicing */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Cross-Section Slicing"
          theme="cyan"
          description={
            <p>
              Press Animate to sweep a plane through the surface. Watch the cross-section on the
              right as loops split apart and merge.
            </p>
          }
        />
        <TPMSSlicing />
      </section>

      {/* Demo 4: Nature Applications */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="TPMS in Nature & Engineering"
          theme="cyan"
          description={
            <p>
              Four places these surfaces turn up, from living things to 3D-printed parts.
            </p>
          }
        />
        <NatureApplications />
      </section>

      <SummaryCard title="Key Takeaways" theme="cyan">
        <ul className="space-y-2 text-sm">
          <li><strong>TPMS:</strong> Minimal surfaces with three-dimensional crystallographic periodicity.</li>
          <li><strong>Gyroid:</strong> No mirror planes, two intertwined labyrinths, discovered by Schoen (1970).</li>
          <li><strong>Conjugate pairs:</strong> Schwarz P and D are related by the associate family transformation.</li>
          <li><strong>Ubiquitous in nature:</strong> From butterfly wings to bone structure to polymer self-assembly.</li>
        </ul>
      </SummaryCard>
    </MinimalSurfacesPageLayout>
  );
}
