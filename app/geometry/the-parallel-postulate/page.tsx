import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { GeometryPageLayout } from '@/components/Geometry/GeometryPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { WhatTheFifthPostulateSays } from '@/components/Geometry/Parallel/WhatTheFifthPostulateSays';
import { SaccherisQuadrilateral } from '@/components/Geometry/Parallel/SaccherisQuadrilateral';
import { TrianglesOnAGlobe } from '@/components/Geometry/Parallel/TrianglesOnAGlobe';

export const metadata: Metadata = {
  title: 'The Parallel Postulate | Geometry and Trigonometry | MathAtlas',
  description:
    'Euclid’s fifth postulate decides when two lines meet. See what it buys, from a triangle’s 180° to the existence of rectangles, watch Saccheri’s quadrilateral in three geometries, and draw triangles on a globe, where the postulate fails.',
};

const LINK = 'text-primary underline underline-offset-2';

export default function TheParallelPostulatePage() {
  return (
    <GeometryPageLayout slug="the-parallel-postulate">
      <PageHeader title="The Parallel Postulate" theme="blue">
        <p>
          Euclid’s first four postulates are short and obvious. The fifth, about when two lines meet, is long and less obvious, and
          for two thousand years mathematicians tried to prove it from the other four. They failed for a good reason: there are
          consistent geometries where it is false, and one of them is the surface of the Earth.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="What the Fifth Postulate Says"
          theme="blue"
          description={
            <p>
              Turn the two lines and watch where they meet as the interior angles add to less than, exactly or more than 180°. Then
              slide a triangle’s angles along a parallel, and try the statements that turn out to say the same thing.
            </p>
          }
        />
        <WhatTheFifthPostulateSays />
        <DeepDive title="Five postulates, and the one that bothered everyone" accentColor="blue">
          <p>
            <strong>The five postulates.</strong> Book I of Euclid’s <em>Elements</em> (around 300 BCE) asks the reader to grant
            that one can (1) draw a straight line from any point to any point, (2) extend a straight line continuously, (3) draw a
            circle with any centre and radius, and that (4) all right angles are equal. The fifth is the long sentence in the
            first panel. The first four describe what a straightedge and compass can do on a finite piece of paper; the fifth makes
            a claim about lines “produced indefinitely”, about what happens arbitrarily far away, where nobody can check.
          </p>
          <p>
            <strong>Why it looked provable.</strong> Euclid himself proves the first 28 propositions of Book I without it, and only
            calls on it at I.29, for the equality of alternate angles. That made it look like a theorem waiting for a proof.
            Proclus, in the 5th century, criticised it and offered a proof of his own; so did many others, in Arabic and in Latin,
            over the following thousand years. Each proof quietly assumed something equivalent: that parallel lines stay the same
            distance apart, that the angles of a triangle add to two right angles, that similar triangles of different sizes exist.
            The third panel lists some of these disguises.
          </p>
          <p>
            <strong>Playfair’s axiom.</strong> Given the other axioms, the fifth postulate and “through a point not on a line there
            is exactly one parallel” imply each other. From the postulate: the line through P making interior angles summing to 180°
            with a transversal is parallel (otherwise the two lines and the transversal would make a triangle with two angles already
            adding to 180°, which I.17 forbids), and any other line through P makes a sum below 180° on one side and so meets the
            first line there. Conversely, if the sum is below 180°, the line is not the unique parallel, so it meets the given line;
            and it cannot meet on the side where the sum is above 180°, again by I.17. Neutral geometry (everything before I.29)
            already proves that at least one parallel exists; the postulate is exactly the statement that there is no second one.
          </p>
          <p>
            <strong>The proof in the second panel.</strong> Draw the parallel to AB through C. The half-turn about the middle of AC
            swaps A and C and maps the line AB to a parallel line through C, which must be the one drawn, since there is only one.
            So the angle at A lands at C between CA and the parallel, and likewise the angle at B. With the angle at C between them
            they make a straight angle: this is Elements I.32, and it works for every triangle, because nothing used the particular
            shape on screen.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Saccheri’s Quadrilateral"
          theme="blue"
          description={
            <p>
              Slide the curvature from negative through zero to positive and read the top angles: acute, right, obtuse, though the
              drawing barely changes. Then switch to the angles-true picture to see why.
            </p>
          }
        />
        <SaccherisQuadrilateral />
        <DeepDive title="Saccheri, Lambert, and the geometries that were not supposed to exist" accentColor="blue">
          <p>
            <strong>Saccheri (1733).</strong> Giovanni Girolamo Saccheri, a Jesuit priest and professor at Pavia, published{' '}
            <em>Euclides ab omni naevo vindicatus</em> (“Euclid freed of every flaw”) in 1733. He took a base, raised two equal
            perpendiculars and joined their tops; without the fifth postulate one can prove the two top angles equal, but not that
            they are right. So there are three hypotheses: right, obtuse or acute. The right angle gives Euclid. He refuted the
            obtuse case, using the fact that straight lines are infinitely long. For the acute case he derived a long chain of
            theorems, which are in fact theorems of hyperbolic geometry, and then declared it “repugnant to the nature of the
            straight line” by an argument that does not hold up.
          </p>
          <p>
            <strong>After Saccheri.</strong> Johann Heinrich Lambert (1766) went further with the quadrilateral that has three right
            angles, and noticed that under the acute hypothesis the angle deficit of a triangle is proportional to its area, as on a
            sphere with an imaginary radius. Carl Friedrich Gauss worked on the question privately and published nothing on it.
            Nikolai Lobachevsky (published 1829) and János Bolyai (1832, in an appendix to his father Farkas Bolyai’s book) took the
            acute hypothesis seriously as a geometry in its own right. Eugenio Beltrami (1868) then gave a model of it built inside
            Euclidean geometry, which proves it exactly as consistent as Euclid’s: if hyperbolic geometry contained a contradiction,
            so would Euclid’s. The postulate cannot be proved from the other four, because there is a geometry where they hold and
            it does not.
          </p>
          <p>
            <strong>The pictures.</strong> In the Beltrami–Klein picture, the hyperbolic plane is the inside of a disc and its lines
            are straight chords; in the gnomonic picture of a sphere, made by projecting from the centre onto a flat sheet, great
            circles become straight lines. Both keep lines straight and both distort angles, which is why the demo reports angles
            computed in the geometry rather than measured off the drawing. The other option uses the pictures that keep angles
            true (the Poincaré disc and stereographic projection), at the cost of bending the lines. On a sphere of radius R the
            excess of a triangle’s angle sum over 180°, in radians, is its area divided by R²; in the hyperbolic plane the deficit is
            the area times the size of the curvature.
          </p>
          <p>
            <strong>Why the obtuse case was refuted.</strong> The sphere is not a counterexample to Euclid’s other postulates as
            they stand: its lines (great circles) have finite length, and two opposite points lie on infinitely many of them. To make
            the obtuse hypothesis consistent, the second postulate must also change. Saccheri’s refutation was valid for his
            axioms. See also: <Link href="/hyperbolic-geometry/parallel-postulate" className={LINK}>The Parallel Postulate in Hyperbolic Geometry</Link>, for
            parallels, the angle of parallelism and the whole range of curvatures in the Poincaré disc.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Triangles on a Globe"
          theme="blue"
          description={
            <p>
              Drag the corners of a triangle over the globe and watch its angles add to more than 180°, by exactly its area. Then
              fly between two cities and compare the shortest route with the one that keeps a fixed compass bearing.
            </p>
          }
        />
        <TrianglesOnAGlobe />
        <DeepDive title="Geometry on a curved surface" accentColor="blue">
          <p>
            <strong>No parallels.</strong> The lines of a sphere are its great circles, the circles whose centre is the centre of
            the sphere, and any two of them meet, at two opposite points. So through a point off a line there is no parallel at
            all. Angle sums exceed 180°, and by Albert Girard’s theorem (1629) the excess E in radians is proportional to the area:
            area = E × R². A triangle covering one eighth of the sphere, with three right angles, has E = 90° = π/2, and indeed
            4πR²/8 = (π/2)R².
          </p>
          <p>
            <strong>Small triangles look flat.</strong> Because the excess is proportional to area, a triangle a few kilometres
            across on the Earth has an angle sum over 180° by a tiny fraction of a degree. This is why plane geometry works for the map
            of a town, and why surveyors of whole countries had to correct for it.
          </p>
          <p>
            <strong>Gauss’s triangle.</strong> In the 1820s Gauss surveyed the Kingdom of Hanover, and one large triangle joined the
            summits of the Hoher Hagen, the Brocken and the Inselsberg, with sides of roughly 69, 85 and 107 km. It is often told
            that he measured its angles to test whether space itself is Euclidean. Historians doubt that this was its purpose: it
            was part of a geodetic survey, and its angle sum agreed with 180° (after allowing for the Earth’s curvature) to within
            the errors of measurement, which is what one would expect either way.
          </p>
          <p>
            <strong>Maps and routes.</strong> No flat map of a sphere can keep both angles and distances. Mercator’s projection
            (1569) keeps angles, so a course of constant compass bearing, a rhumb line, is a straight line on it, which made it the
            navigator’s map; the price is that it stretches areas towards the poles and turns the shortest routes into curves. In
            Einstein’s general relativity, space and time are themselves curved by matter, and light follows the
            straightest paths there are. See also: <Link href="/relativity/curved-spacetime" className={LINK}>Curved Spacetime</Link>.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="blue">
        <ul className="space-y-2 text-sm">
          <li>The fifth postulate says two lines meet on the side where the interior angles add to less than 180°.</li>
          <li>It is equivalent to a triangle’s angles adding to 180°, to rectangles existing, and to Pythagoras’ theorem.</li>
          <li>It is an assumption, not a theorem: Saccheri’s acute and obtuse cases are hyperbolic and spherical geometry.</li>
          <li>On a sphere a triangle’s angles exceed 180° by its area divided by R², so small triangles look flat.</li>
        </ul>
      </SummaryCard>
    </GeometryPageLayout>
  );
}
