import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { GeometryPageLayout } from '@/components/Geometry/GeometryPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { TheAngleThatWillNotChange } from '@/components/Geometry/Circles/TheAngleThatWillNotChange';
import { TangentsAndChords } from '@/components/Geometry/Circles/TangentsAndChords';
import { TrappingPi } from '@/components/Geometry/Circles/TrappingPi';

export const metadata: Metadata = {
  title: 'Circles | Geometry and Trigonometry | MathAtlas',
  description:
    'Drag a point round a circle and an angle refuses to change. Explore inscribed angles, cyclic quadrilaterals, tangents and the power of a point, then trap π between polygons the way Archimedes did.',
};

const LINK = 'text-primary underline underline-offset-2';
const FORMULA = 'overflow-x-auto whitespace-nowrap text-center';

export default function CirclesPage() {
  return (
    <GeometryPageLayout slug="circles">
      <PageHeader title="Circles" theme="blue">
        <p>
          A circle is the set of points at one distance from a centre, and that one fact hides a surprising number of
          theorems. Drag a point round a circle and watch an angle refuse to change; then trap π between polygons, the
          way Archimedes did around 250 BCE.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="The Angle That Will Not Change"
          theme="blue"
          description={
            <p>
              Drag P round the circle, or press Move P round: ∠APB stays at half the green central angle wherever P
              goes. Then try the three other theorems in the same family.
            </p>
          }
        />
        <TheAngleThatWillNotChange />
        <DeepDive title="Why the angle is half, and what follows" accentColor="blue">
          <p>
            <strong>The inscribed angle theorem</strong> (Euclid, Elements III.20): the angle a chord AB makes at a point P
            on the circle is half the angle it makes at the centre O, on the same arc. Draw the diameter from P through
            O to P′. Since OA = OP, triangle OPA is isosceles, so its angles at P and A are equal; call them α. The
            angle P′OA outside the triangle equals the two inside angles opposite it, so it is 2α. Likewise triangle OPB
            gives β and 2β. If the diameter runs inside ∠APB, then ∠APB = α + β and ∠AOB = 2α + 2β. If the centre is
            outside the angle, subtract instead: ∠APB = |α − β| and ∠AOB = |2α − 2β|. Either way the angle at P is half
            the angle at O. When P is on the short arc, the angle at O it pairs with is the reflex one, more than 180°,
            so ∠APB = ½(360° − ∠AOB) = 180° − ½∠AOB.
          </p>
          <p>
            <strong>Thales’ theorem</strong>, traditionally attributed to Thales of Miletus and proved in Elements III.31:
            when AB is a diameter, the angle at O is a straight 180°, so every angle in a semicircle is 90°.{' '}
            <strong>Angles on the same arc are equal</strong> (III.21): every P on the arc sees AB at half the same central
            angle, which is why seats set on a circle through the two ends of a stage all see it at the same angle. <strong>Cyclic quadrilaterals</strong> (III.22): in a quadrilateral with its corners on a circle, opposite
            angles stand on the two arcs that make up the whole circle, so they are halves of central angles adding to
            360°, and add to 180°.
          </p>
          <p>
            The converse is true too, and is the useful direction: if a quadrilateral’s opposite angles add to 180°, a
            circle passes through all four corners. (Draw the circle through three of them; if the fourth were inside or
            outside, its angle would be too large or too small, as the free corner in the demo shows.) The same converse
            idea finds circles everywhere: the points that see a segment at a fixed angle lie on two arcs of circles
            through its ends. See also:{' '}
            <Link href="/geometry/constructions" className={LINK}>
              Straightedge and Compass
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Tangents and Chords"
          theme="blue"
          description={
            <p>
              Drag P outside the circle and compare the two tangents, then inside and onto the circle. In the second panel,
              turn two lines through P and watch the two products agree.
            </p>
          }
        />
        <TangentsAndChords />
        <DeepDive title="Tangents, the power of a point, and broken plates" accentColor="blue">
          <p>
            <strong>A tangent is perpendicular to the radius.</strong> Of all the points on a line, the one nearest the
            centre is the foot of the perpendicular from it. A tangent touches the circle at T and stays outside it
            everywhere else, so every other point of the line is farther from O than the radius. T is the nearest point,
            and OT is perpendicular to the line. <strong>The two tangents from P are equal:</strong> the triangles OT₁P
            and OT₂P have right angles at T, a common hypotenuse OP and equal legs OT₁ = OT₂ = r, so they are congruent,
            and by Pythagoras PT = √(OP<sup>2</sup> − r<sup>2</sup>).
          </p>
          <p>
            <strong>The power of a point.</strong> If two chords AB and CD cross at P, then PA × PB = PC × PD (Elements
            III.35). Join AC and BD. The angles PAC and PDB stand on the same arc BC, so they are equal by the inscribed
            angle theorem; the angles at P are vertically opposite. The triangles PAC and PDB are therefore similar, so
            PA/PD = PC/PB, which is the theorem. The same argument works when P is outside and both lines are secants. The
            common value is |OP<sup>2</sup> − r<sup>2</sup>|: take the line through O, which meets the circle at distances
            OP − r and OP + r from P. As a secant turns until it just touches, its two meeting points merge into T and the
            product becomes PT<sup>2</sup> (III.36).
          </p>
          <p>
            <strong>A broken plate.</strong> To find the size of a plate from a fragment, or the radius of an arch, measure
            a chord c across it and the height h of the arc above the chord’s middle. The height lies along a diameter,
            which the chord cuts into pieces h and 2r − h, and the chord is cut into two halves c/2. Crossing chords give
          </p>
          <p className={FORMULA}>
            (c/2)<sup>2</sup> = h(2r − h), so r = (c<sup>2</sup>/4 + h<sup>2</sup>) / 2h
          </p>
          <p>The calculator under the second panel does this sum.</p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Trapping π"
          theme="blue"
          description={
            <p>
              Press Double to go from hexagons to 96-gons as Archimedes did, and watch π squeezed between the two
              perimeters. Then roll the circle and see its rim lay down a length π.
            </p>
          }
        />
        <TrappingPi />
        <DeepDive title="Archimedes, Liu Hui and Zu Chongzhi" accentColor="blue">
          <p>
            π is the ratio of a circle’s circumference to its diameter, and it is the same for every circle because all
            circles are similar: enlarge a circle by a factor k and its diameter, its polygons and its circumference all
            grow by k, so their ratio does not change. See also:{' '}
            <Link href="/geometry/congruence-and-similarity" className={LINK}>
              Congruence and Similarity
            </Link>
            .
          </p>
          <p>
            In Measurement of a Circle (about 250 BCE), Archimedes trapped the circumference between the perimeters of
            regular polygons inside and outside the circle, starting from hexagons and doubling the number of sides four
            times, to 96. In modern notation, with u the inside perimeter and U the outside one for a circle of diameter
            1, starting from u = 3 and U = 2√3, each doubling is
          </p>
          <p className={FORMULA}>
            U′ = 2uU / (u + U), &nbsp; u′ = √(u · U′)
          </p>
          <p>
            the harmonic mean, then the geometric mean. He worked with fractions and had to approximate each square root,
            always rounding so that his bounds stayed true, and concluded that π lies between 3 10/71 and 3 1/7. The
            doubling step needs only arithmetic and square roots, so it can be pushed as far as patience allows.
          </p>
          <p>
            Liu Hui, in China in the 3rd century CE, used the same idea with polygons of up to 3072 sides and obtained
            3.1416. Zu Chongzhi, in the 5th century, found 3.1415926 &lt; π &lt; 3.1415927, and gave the fraction 355/113,
            which is correct to six decimal places. Finding the area of a circle, and areas under curves in general, by
            ever finer pieces is the idea that integral calculus makes systematic. See also:{' '}
            <Link href="/geometry/area" className={LINK}>
              Area
            </Link>{' '}
            and{' '}
            <Link href="/integral-calculus/area-and-the-fundamental-theorem" className={LINK}>
              Area and the Fundamental Theorem
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="blue">
        <ul className="space-y-2 text-sm">
          <li>An angle on the circle is half the central angle on the same arc, wherever the point is on that arc.</li>
          <li>Angles in a semicircle are 90°, and opposite angles of a cyclic quadrilateral add to 180°.</li>
          <li>Tangents meet radii at right angles, and PA × PB is the same along every line through P.</li>
          <li>π is the same for every circle, and polygons trap it: Archimedes’ 96-gons gave 3 10/71 &lt; π &lt; 3 1/7.</li>
        </ul>
      </SummaryCard>
    </GeometryPageLayout>
  );
}
