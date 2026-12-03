import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { GeometryPageLayout } from '@/components/Geometry/GeometryPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { EuclidsToolkit } from '@/components/Geometry/Constructions/EuclidsToolkit';
import { FourCentres } from '@/components/Geometry/Constructions/FourCentres';
import { WhatTheToolsCannotDo } from '@/components/Geometry/Constructions/WhatTheToolsCannotDo';

export const metadata: Metadata = {
  title: 'Straightedge and Compass | Geometry and Trigonometry | MathAtlas',
  description:
    'Euclid built geometry from two tools. Construct triangles, bisectors and hexagons step by step, watch four triangle centres line up, and meet the three problems the tools cannot solve.',
};

const LINK = 'text-primary underline underline-offset-2';
const FORMULA = 'overflow-x-auto whitespace-nowrap text-center';

export default function ConstructionsPage() {
  return (
    <GeometryPageLayout slug="constructions">
      <PageHeader title="Straightedge and Compass" theme="blue">
        <p>
          Around 300 BCE Euclid built the whole of plane geometry from two tools: a straightedge with no markings, for
          drawing the line through two points, and a compass, for drawing the circle with a given centre through a given
          point. Everything else had to be constructed. Drag the starting points of any construction here and it keeps
          working, because it is a recipe, not a drawing.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="Euclid’s Toolkit"
          theme="blue"
          description={
            <p>
              Pick a construction and press Play to watch it drawn, one line or circle at a time. Drag the blue points at
              any step: the whole construction follows, and the readouts check that it still does what it claims.
            </p>
          }
        />
        <EuclidsToolkit />
        <DeepDive title="Two Tools and Their Rules" accentColor="blue">
          <p>
            Euclid’s <em>Elements</em> opens with five postulates. The first three are the tools: a straight line may be
            drawn from any point to any point; a finished straight line may be extended as far as you like; and a circle
            may be drawn with any centre and any radius, given as the distance from the centre to a point. That is a
            straightedge, which has no marks, so it cannot measure, and a compass. Every construction here uses nothing
            else, and the count of tool uses is how many lines and circles it draws.
          </p>
          <p>
            Proposition I.1, the equilateral triangle, is the first thing Euclid builds, and it already has a gap. He takes
            the point C where the two circles cross, but nothing in his postulates says that two circles must cross at
            all. On a plane made only of points with rational coordinates, for instance, these two circles would pass
            through each other without meeting at a point. The missing assumption is one of continuity, and David
            Hilbert’s <em>Foundations of Geometry</em> of 1899 made such assumptions explicit as axioms. Drag A onto B,
            or pull D to the wrong side of the line in the perpendicular construction, and you can watch a crossing
            fail to exist.
          </p>
          <p>
            Euclid’s compass is often described as collapsing: it may forget its opening when lifted from the page.
            Proposition I.2 shows that this costs nothing, by giving a construction that copies a length to any point
            with a collapsing compass. So the copied angle of I.23, which here opens the compass to OA and carries it to
            O′, is fair. The bisector of a segment shown here is the usual modern shortcut: Euclid’s own I.10 bisects
            a segment by building an equilateral triangle on it and bisecting the apex angle with I.9. His parallel,
            I.31, copies an angle to make equal alternate angles; the rhombus here gets there in fewer steps.
          </p>
          <p>
            The straightedge turns out to be dispensable. Georg Mohr in 1672 and Lorenzo Mascheroni in 1797 showed that
            every point that can be constructed with straightedge and compass can be found with the compass alone,
            counting a line as known once two of its points are. The compass cannot be dropped instead: a straightedge
            alone cannot even find the midpoint of a segment.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Four Centres"
          theme="blue"
          description={
            <p>
              Drag the corners. Three lines meeting at one point is a coincidence that needs a reason, and here it
              happens four times, for every triangle. Then turn on the Euler line and the nine-point circle, and try the
              presets.
            </p>
          }
        />
        <FourCentres />
        <DeepDive title="Why the Lines Meet" accentColor="blue">
          <p>
            Every point on the perpendicular bisector of AB is as far from A as from B, and no other point is. So where
            the bisectors of AB and BC cross, the point O is as far from A as from B, and as far from B as from C. It is
            therefore as far from C as from A, so it lies on the third bisector too, and the circle centred at O through
            A passes through all three corners: the circumcircle. The same argument works for the angle bisectors,
            whose points are equally far from two sides; where they meet is the incentre I, equally far from all three
            sides, the centre of the incircle.
          </p>
          <p>
            The medians meet at the centroid G, two thirds of the way from each corner to the midpoint opposite. The
            segment joining the midpoints of two sides is parallel to the third side and half as long, which makes a
            pair of similar triangles with ratio 2 : 1. The altitudes need a trick: draw through each corner the line
            parallel to the opposite side. These make a triangle twice the size, whose perpendicular bisectors are
            exactly the altitudes of the first, so by the first argument they meet. That point is the orthocentre H.
          </p>
          <p>
            In 1765 Leonhard Euler showed that O, G and H always lie on one line, with G between them and
          </p>
          <p className={FORMULA}>HG = 2 × GO.</p>
          <p>
            A half-size enlargement about G, turned through 180°, takes each corner to the midpoint of the opposite side;
            it takes each altitude to the perpendicular bisector of that side, so it takes H to O, and the factor ½ gives
            the ratio. In an equilateral triangle the four centres are one point and there is no line. The incentre lies
            on the Euler line only when the triangle is isosceles.
          </p>
          <p>
            The midpoints of the sides, the feet of the altitudes and the midpoints from H to each corner, nine points in
            all, lie on one circle, identified by Charles Brianchon and Jean-Victor Poncelet in 1821. Its centre is
            halfway from O to H and its radius is half the circumradius. In 1822 Karl Feuerbach proved that it touches
            the incircle and the three circles that touch the sides from outside. Clark Kimberling’s{' '}
            <em>Encyclopedia of Triangle Centers</em> now lists tens of thousands of other centres.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="What the Tools Cannot Do"
          theme="blue"
          description={
            <p>
              Build sums, products and square roots of lengths; creep up on a third of an angle, then cheat with a marked
              ruler; and pick a number of sides to see whether straightedge and compass can make that regular polygon.
            </p>
          }
        />
        <WhatTheToolsCannotDo />
        <DeepDive title="Three Problems That Waited Two Thousand Years" accentColor="blue">
          <p>
            Three problems resisted the Greeks: to double a cube (construct the edge of a cube with twice the volume, a
            length ∛2), to trisect any angle, and to square a circle (construct a square of the same area, which needs
            the length √π). They solved each with other means, such as conic sections, special curves or a marked ruler,
            but never with straightedge and compass alone.
          </p>
          <p>
            The reason is algebra. Each new point is where two lines, a line and a circle, or two circles cross, and
            finding it means solving an equation of degree at most 2. So every constructible length is reached from 1 by
            +, −, ×, ÷ and square roots, and as a number it has degree a power of 2: the smallest polynomial equation it
            satisfies with whole-number coefficients has degree 1, 2, 4, 8, …. But ∛2 satisfies x<sup>3</sup> = 2 and no
            simpler equation, and trisecting 60° would construct cos 20°, which satisfies 8x<sup>3</sup> − 6x − 1 = 0
            and no simpler one. Both have degree 3. Pierre Wantzel published this proof in 1837, settling doubling the
            cube and trisecting a general angle. Some angles can be trisected (90°, since 30° can be constructed); 60° is
            the standard one that cannot. In 1882 Ferdinand von Lindemann proved that π is transcendental, satisfying
            no polynomial equation at all, and that ruled out squaring the circle. See also:{' '}
            <Link href="/galois-theory/constructions-and-cyclotomy" className={LINK}>
              Constructions and Cyclotomy
            </Link>{' '}
            in Galois Theory, for the algebra.
          </p>
          <p>
            Archimedes’ trisection uses a ruler with two marks one radius apart, slid until one mark is on the line and
            the other on the circle while the edge passes through B. Then PQ = QO = r, so triangle PQO is isosceles with
            equal angles α at P and O. The outside angle at Q is 2α, triangle QOB is isosceles too, so the angle at B is
            2α, and the outside angle at O of triangle POB is α + 2α = 3α = θ. (For angles above 135° the ruler meets the
            circle at B before Q, and the measured angle at P is still θ/3.) Sliding a ruler into place, a <em>neusis</em>,
            is not one of Euclid’s moves, so there is no contradiction. Repeated bisection is allowed, and since 1/3 = 1/4
            + 1/16 + 1/64 + …, adding θ/4, θ/16 and so on leaves an error of (θ/3) ÷ 4<sup>k</sup> after k terms (2k
            bisections): as small as you like, never zero.
          </p>
          <p>
            For polygons, the answer is the Gauss–Wantzel theorem. Carl Friedrich Gauss found in 1796, aged 18, that the
            regular 17-gon can be constructed, the first new one since antiquity, and in 1801 he showed that a regular
            n-gon can be constructed whenever n is a power of 2 times distinct Fermat primes, primes of the form 2
            <sup>
              2<sup>k</sup>
            </sup>{' '}
            + 1. Wantzel proved in 1837 that no other n works. Only five Fermat primes are known: 3, 5, 17, 257 and 65537.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="blue">
        <ul className="space-y-2 text-sm">
          <li>A construction is a recipe of lines and circles, so it works wherever its starting points are placed.</li>
          <li>The perpendicular bisectors, angle bisectors, medians and altitudes of any triangle each meet at one point.</li>
          <li>Straightedge and compass reach exactly the lengths built from 1 by + − × ÷ and square roots.</li>
          <li>So a cube cannot be doubled, 60° cannot be trisected, the circle cannot be squared, and the 7-gon cannot be built.</li>
        </ul>
      </SummaryCard>
    </GeometryPageLayout>
  );
}
