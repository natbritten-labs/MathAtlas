import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { BeautifulVarietiesPageLayout } from '@/components/BeautifulVarieties/BeautifulVarietiesPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { PolygonDictionary } from '@/components/BeautifulVarieties/PolygonsAreSpaces/PolygonDictionary';
import { MomentMapCollapse } from '@/components/BeautifulVarieties/PolygonsAreSpaces/MomentMapCollapse';
import { CornerChopBlowup } from '@/components/BeautifulVarieties/PolygonsAreSpaces/CornerChopBlowup';

export const metadata: Metadata = {
  title: 'Polygons That Are Spaces | Beautiful Varieties | MathAtlas',
  description:
    'A triangle is the projective plane, a square is a product of lines, and chopping a corner is a blow-up — the magic dictionary of toric varieties.',
};

export default function PolygonsAreSpacesPage() {
  return (
    <BeautifulVarietiesPageLayout slug="polygons-are-spaces">
      <PageHeader title="Polygons That Are Spaces" theme="fuchsia">
        <p>
          In one corner of algebraic geometry you can answer hard questions
          <strong>by looking at a polygon</strong>: corners, edges, and dots each stand for a piece
          of a surface.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="The Dictionary"
          theme="fuchsia"
          description={
            <p>
              Pick one of five polygons. Hover a corner, an edge, or the interior to see the part
              of the surface it stands for, and the self-intersection numbers along the edges.
            </p>
          }
        />
        <PolygonDictionary />
        <DeepDive title="How a Polygon Becomes a Surface" accentColor="fuchsia">
          <p>
            The triangle with corners (0,0), (1,0), (0,1) <em>is</em> the projective plane. The unit
            square <em>is</em> P<sup>1</sup> &times; P<sup>1</sup>, a product of two spheres. Chop a
            corner off the triangle and you have blown up a point. Count the dots inside a polygon
            and you have computed the dimension of a space of curves. This is the theory of{' '}
            <strong>toric varieties</strong>, and it is the closest thing algebraic geometry has to a
            picture book.
          </p>
          <p>
            The starting point is the <strong>algebraic torus</strong> (C*)<sup>2</sup> — pairs of
            nonzero complex numbers, with multiplication. It is a perfectly good algebraic variety,
            but not a compact one: points can run off to zero or to infinity. A toric variety is
            what you get by adding boundary to fix that, and a polygon is a set of instructions for
            <em> which</em> boundary to add.
          </p>
          <p>
            Each edge of the polygon has an inward-pointing normal direction, and those directions
            together form the <strong>normal fan</strong>. Each fan ray tells you to add one
            boundary curve — a copy of P<sup>1</sup> — that catches the points escaping in that
            direction. Each corner, where two rays meet, tells you where two of those boundary
            curves cross. The triangle has three edges and three corners, so P<sup>2</sup> gets
            three boundary lines meeting pairwise in three points: exactly the three coordinate
            lines X = 0, Y = 0, Z = 0.
          </p>
          <p>
            The polygon carries more information than the fan alone. The fan builds the space; the
            polygon also chooses an <em>embedding</em> of it. That is why the triangle &Delta; and
            the doubled triangle 2&Delta; give the same surface P<sup>2</sup> but different
            pictures: &Delta; has 3 lattice points and embeds P<sup>2</sup> in P<sup>2</sup> as
            itself, while 2&Delta; has 6 and embeds it in P<sup>5</sup> by the six quadratic
            monomials — the Veronese surface. Same space, different coat. The projective plane in
            its own right is explored in the Algebraic Geometry module&rsquo;s{' '}
            <Link
              href="/algebraic-geometry/projective-space"
              className="text-violet-600 dark:text-violet-400 hover:underline"
            >
              Projective Space
            </Link>{' '}
            lesson.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Watching the Space Flatten"
          theme="fuchsia"
          description={
            <p>
              Drag the cursor around the triangle and watch the fibre above it: a torus inside, a
              circle on an edge, a point at a corner. The one-dimensional warm-up turns a segment
              into a sphere.
            </p>
          }
        />
        <MomentMapCollapse />
        <DeepDive title="The Moment Map, or Why the Picture Is Honest" accentColor="fuchsia">
          <p>
            The compact torus — pairs of phases, a doughnut — acts on a toric variety by rotating
            the coordinates. The <strong>moment map</strong> sends each point of the surface to a
            point of the polygon, and its fibres are exactly the orbits of that action. So the
            polygon is the space of orbits, flattened out.
          </p>
          <p>
            Over an interior point the orbit is a full 2-torus: both phases can turn freely. Over
            an edge, one of the coordinates has hit zero, so its phase no longer means anything and
            the orbit is only a circle. Over a corner, two coordinates have gone, and the orbit is a
            single point that the torus cannot move at all. That is why the corners are called
            fixed points.
          </p>
          <p>
            Add up the dimensions: 2 real dimensions of polygon plus 2 of torus fibre gives 4, and
            a complex surface has exactly 4 real dimensions. Nothing is lost. Atiyah, and
            independently Guillemin and Sternberg, proved in 1982 that the image of a moment map is
            always a convex polytope — which is why this picture is available at all.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Chop a Corner, Blow Up a Point"
          theme="fuchsia"
          description={
            <p>
              Click a corner to chop it. Each chop is a blow-up: a new curve of self-intersection
              &minus;1 appears, and the fan gains a ray. Chop all three corners.
            </p>
          }
        />
        <CornerChopBlowup />
      </section>

      <SummaryCard title="Key Takeaways" theme="fuchsia">
        <ul className="space-y-2 text-sm">
          <li>A lattice polygon is a surface: the triangle is P<sup>2</sup>, the square is P<sup>1</sup> &times; P<sup>1</sup>.</li>
          <li>Corners are fixed points, edges are spheres, the interior is a torus.</li>
          <li>The moment map flattens the surface onto the polygon, orbit by orbit.</li>
          <li>Chopping a corner is a blow-up.</li>
        </ul>
      </SummaryCard>
    </BeautifulVarietiesPageLayout>
  );
}
