import React from 'react';
import type { Metadata } from 'next';
import { FrontierGeometryPageLayout } from '@/components/FrontierGeometry/FrontierGeometryPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ChairSubstitution } from '@/components/FrontierGeometry/Chair/ChairSubstitution';
import { PeriodicChairs } from '@/components/FrontierGeometry/Chair/PeriodicChairs';

export const metadata: Metadata = {
  title: 'A Chair That Never Repeats | Frontier Geometry | MathAtlas',
  description:
    'The 3D chair splits into eight copies of itself, building hierarchical tilings of space. Chair44, a decorated seven-cube chair posted in September 2026, claims to be the first strongly aperiodic monotile in three dimensions.',
};

export default function AperiodicChairPage() {
  return (
    <FrontierGeometryPageLayout slug="the-aperiodic-chair">
      <PageHeader title="A Chair That Never Repeats" theme="orange">
        <p>
          The hat settled the einstein problem in the plane in 2023. In September 2026 a preprint
          claimed the same for space: a seven-cube chair, with a small pyramid on each face, that
          tiles space but never periodically.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="Eight Chairs in a Chair"
          theme="orange"
          description={
            <p>
              Subdivide the chair again and again, and pull the pieces apart to see that every
              small chair sits inside exactly one bigger one.
            </p>
          }
        />
        <ChairSubstitution />
        <DeepDive title="The Chair and Its Hierarchy" accentColor="orange">
          <p>
            Take a 2 × 2 × 2 block of cubes and remove one corner. The seven cubes left form the 3D
            chair, the three-dimensional version of the L-shaped tromino. Like the tromino, it is a
            rep-tile: a chair twice the size splits exactly into eight copies of the original. One
            copy sits in the middle facing the same way, one sits in the far corner facing the same
            way, and the other six face inward.
          </p>
          <p>
            Repeat the split and you get chairs inside chairs inside chairs. Run the process
            backwards forever and you get tilings of all of space in which every chair belongs to a
            unique supertile, every supertile to a unique larger one, and so on. Such a hierarchical
            tiling cannot be periodic. A translation that mapped it to itself would have to map
            supertiles to supertiles at every level, and once the supertiles are bigger than the
            translation, that is impossible.
          </p>
          <p>
            The catch is that nothing forces a chair tiling to look like this. The plain chair has
            plenty of other tilings, as the next demo shows. The goal of the einstein problem is a
            single tile whose shape alone allows only non-periodic tilings.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="The Plain Chair Repeats"
          theme="orange"
          description={
            <p>
              Here the same chair fills a box periodically. Switch on the colouring to see the
              one-line proof.
            </p>
          }
        />
        <PeriodicChairs />
        <DeepDive title="Chair44, and How Sure We Are" accentColor="orange">
          <p>
            The two-dimensional einstein problem was settled in 2023, when David Smith, Joseph
            Myers, Craig Kaplan and Chaim Goodman-Strauss found the hat and then the spectre. Three
            dimensions had partial answers. The Schmitt–Conway–Danzer biprism tiles space only
            non-periodically, but its tilings always have a screw symmetry, so it is only weakly
            aperiodic. Three-dimensional versions of the Socolar–Taylor tile leave a direction in
            which tilings can repeat.
          </p>
          <p>
            On 16 September 2026 Ioannis Tsiokos, a software developer in Athens, posted “A
            Strongly Aperiodic Monotile in Three Dimensions” (arXiv:2609.19214). His tile, Chair44,
            is the seven-cube chair with a small square-pyramid feature on each of its 24 exposed
            panels. He says an AI model found the shape. The paper claims that every tiling of space
            by copies of Chair44, with reflections allowed, has no translational period and a
            symmetry group of order at most 24, uses only one handedness of the tile, and carries a
            unique infinite hierarchy of nested supertiles: exactly the chair hierarchy in the
            first demo.
          </p>
          <p>
            The proof has two parts. A written geometric argument shows that the pyramid features
            force every tiling onto a regular lattice of cubes. After that, everything reduces to
            finite checks. The crucial one is that the tile’s contact rule survives coarsening:
            group the chairs into supertiles, and the supertiles obey the same rule. These checks
            were run by two independent programs and kernel-checked in the Lean 4 proof assistant,
            relying on compiled code for the largest enumerations.
          </p>
          <p>
            This is a preprint, not yet peer reviewed, and it is the newest result in this module.
            Formal verification makes a mistake in the finite checks unlikely, but the statement
            being checked, and the translation from geometry to code, still need human scrutiny.
            Treat it as a very promising claim rather than a theorem.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="orange">
        <ul className="space-y-2 text-sm">
          <li>The 3D chair, seven cubes in a 2 × 2 × 2 block, splits into eight half-size copies of itself.</li>
          <li>Repeating the split gives hierarchical tilings, and a hierarchical tiling cannot be periodic.</li>
          <li>The plain chair also tiles periodically, since x + 2y + 4z mod 7 gives its cubes seven different colours.</li>
          <li>Chair44 adds a pyramid to each of the 24 panels; its aperiodicity claim is Lean-checked but still a preprint.</li>
        </ul>
      </SummaryCard>
    </FrontierGeometryPageLayout>
  );
}
