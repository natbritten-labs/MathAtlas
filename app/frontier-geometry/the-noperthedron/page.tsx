import React from 'react';
import type { Metadata } from 'next';
import { FrontierGeometryPageLayout } from '@/components/FrontierGeometry/FrontierGeometryPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { RupertCube } from '@/components/FrontierGeometry/Noperthedron/RupertCube';
import { ShadowSearch } from '@/components/FrontierGeometry/Noperthedron/ShadowSearch';
import { NoperthedronOrbit } from '@/components/FrontierGeometry/Noperthedron/NoperthedronOrbit';
import { CUBE_NIEUWLAND } from '@/lib/frontier-geometry/rupert';
import { MathText } from '@/components/shared/MathText';

export const metadata: Metadata = {
  title: 'The Noperthedron | Frontier Geometry | MathAtlas',
  description:
    'A cube can pass through a tunnel bored in an identical cube. In 2025 Steininger and Yurkevich built the Noperthedron, a 90-vertex convex polyhedron that provably cannot pass through itself.',
};

export default function NoperthedronPage() {
  return (
    <FrontierGeometryPageLayout slug="the-noperthedron">
      <PageHeader title="The Noperthedron" theme="orange">
        <p>
          Bore a straight tunnel through a cube and an identical cube can slide through it. Every
          convex solid anyone tested could do the same trick, until 2025.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="Prince Rupert’s Cube"
          theme="orange"
          description={
            <p>
              Orbit the camera to look down the tunnel, then grow the orange twin until the tunnel
              breaks the blue cube apart.
            </p>
          }
        />
        <RupertCube />
        <DeepDive title="A Wager at Court" accentColor="orange">
          <p>
            The story goes that Prince Rupert of the Rhine bet, in the seventeenth century, that a
            hole could be cut through one cube large enough for another of the same size to pass
            through. John Wallis showed how in 1693. The trick is that a cube looks bigger from some
            angles than others: seen corner-on, its outline is a regular hexagon, and a unit square
            fits inside that hexagon with room to spare.
          </p>
          <p>
            A century later Pieter Nieuwland found the best possible tunnel. The largest cube that
            can pass through a unit cube has edge 3√2/4 ≈ <MathText>{CUBE_NIEUWLAND.toFixed(4)}</MathText>, about 6% bigger
            than the cube it passes through. The tunnel in the demo was found by the same search that
            runs in the next demo, and comes within 0.05% of Nieuwland’s value.
          </p>
          <p>
            A solid with this property is now called Rupert. Mathematicians spent the twentieth
            century showing that more and more solids are Rupert. The tetrahedron and octahedron
            followed the cube, the dodecahedron and icosahedron were settled in 2017, and most of the
            Archimedean solids after that. In 2017 Jerrard, Wetzel and Yuan conjectured, a little
            hesitantly, that every convex polyhedron is Rupert.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="The Shadow Test"
          theme="orange"
          description={
            <p>
              Pick a solid and let the search hunt for two orientations in which one shadow fits
              inside the other. For the Noperthedron it never gets past 1.
            </p>
          }
        />
        <ShadowSearch />
        <DeepDive title="From Tunnels to Shadows" accentColor="orange">
          <p>
            Looking straight down a tunnel turns the problem flat. Fix the tunnel’s direction. The
            big solid casts a shadow along it, and the twin passing through casts a shadow too. The
            twin fits through the tunnel exactly when its shadow fits strictly inside the big
            solid’s shadow. The tunnel is that shadow, extruded.
          </p>
          <p>
            So a solid is Rupert when there are two orientations, plus a turn and shift in the plane,
            that put one shadow strictly inside the other. Every solid in this demo is symmetric
            through its centre, and for those the shift never helps: if a shifted shadow fits, so
            does its reflection, and by convexity so does the average of the two, which is the
            centred shadow. That leaves five angles: two for each orientation and one for the turn.
          </p>
          <p>
            The number the search climbs is the Nieuwland number of an orientation pair: how much
            the inner shadow could be enlarged and still fit. Taking the same orientation twice
            always gives exactly 1, the shadow fitting its own outline. Being Rupert means beating
            1 somewhere. A random search finds the cube’s 1.06 in seconds; the dodecahedron and
            icosahedron clear 1 by only about 1%. Searches like this cannot prove a solid is not
            Rupert, because it might have a passage the search missed. That needs a proof.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Building the Noperthedron"
          theme="orange"
          description={
            <p>
              Three points, spun about the axis in 24° steps and reflected through the centre, make
              the 90 vertices. Step through the rotations and watch the solid close up.
            </p>
          }
        />
        <NoperthedronOrbit />
        <DeepDive title="How the Proof Rules Out Every Passage" accentColor="orange">
          <p>
            In August 2025 Jakob Steininger and Sergey Yurkevich posted “A convex polyhedron without
            Rupert’s property” (arXiv:2508.18475). It is a preprint: as of December 2026 it has not
            appeared in a journal. Their solid, which they nicknamed the
            Noperthedron, is the convex hull of three points under a group of 30 symmetries: the
            fifteen rotations about one axis by multiples of 24°, each with or without reflection
            through the centre. It has 90 vertices, 240 edges and 152 faces, and it looks almost like
            a ball. That matters, because round shapes have shadows that barely change with
            orientation, which leaves no room to fit one inside another.
          </p>
          <p>
            The proof splits the five-dimensional space of orientations into about 18 million
            small cells, after using the symmetries to cut the range of one angle by a factor of
            225. Each cell is ruled out by one of two theorems. The global theorem shows that some
            vertex of the inner shadow lies outside the outer shadow, with an error bound covering
            the whole cell. The local theorem handles the hard cells where the two orientations
            are nearly the same and the shadows nearly coincide, where no single vertex sticks out
            by much.
          </p>
          <p>
            The checks were repeated in exact rational arithmetic, so rounding errors cannot hide a
            passage. The same paper also exhibits a solid that is Rupert but not “locally” Rupert:
            its passages exist, but not near any orientation where the shadows nearly coincide. The
            2017 conjecture is false, and the Noperthedron is the first convex solid proved to
            fail.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="orange">
        <ul className="space-y-2 text-sm">
          <li>A cube can pass through a hole in an identical cube, and through one up to 3√2/4 times its own size.</li>
          <li>Passing through a tunnel is the same as one shadow fitting strictly inside another.</li>
          <li>The Noperthedron is the hull of three points under 30 symmetries: 90 vertices, 152 faces.</li>
          <li>A computer-assisted proof over about 18 million cells, in a 2025 preprint, shows it is not Rupert, disproving the 2017 conjecture.</li>
        </ul>
      </SummaryCard>
    </FrontierGeometryPageLayout>
  );
}
