import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { GeometryPageLayout } from '@/components/Geometry/GeometryPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { CutAndRearrange } from '@/components/Geometry/Area/CutAndRearrange';
import { AnyPolygonFromItsCorners } from '@/components/Geometry/Area/AnyPolygonFromItsCorners';
import { Slices } from '@/components/Geometry/Area/Slices';

export const metadata: Metadata = {
  title: 'Area | Geometry and Trigonometry | MathAtlas',
  description:
    'Area is what survives cutting and rearranging. Turn parallelograms, triangles and trapezia into rectangles, cut a triangle into a square, find any polygon’s area from its corners with the shoelace formula and Pick’s theorem, slide a stack of slices, and unroll a circle.',
};

const LINK = 'text-primary underline underline-offset-2';
const FORMULA = 'overflow-x-auto whitespace-nowrap text-center';

/** Cavalieri’s comparison of a hemisphere with a cylinder that has a cone taken out. */
function HemisphereDiagram() {
  return (
    <svg viewBox="0 0 320 130" className="mx-auto block h-auto w-full max-w-sm" role="img" aria-label="A hemisphere of radius r beside a cylinder of radius r and height r with a cone taken out. A plane at height y cuts the hemisphere in a disc and the cylinder in a ring, and the two have the same area.">
      <g fill="none" stroke="currentColor" strokeWidth="1.5">
        {/* Hemisphere, side on */}
        <path d="M 20 110 A 70 70 0 0 1 160 110 Z" fill="rgba(251, 191, 36, 0.18)" />
        {/* Cylinder minus cone, side on */}
        <rect x="172" y="40" width="140" height="70" fill="rgba(251, 191, 36, 0.18)" />
        <path d="M 172 40 L 242 110 L 312 40" fill="var(--background)" />
      </g>
      {/* The cutting plane at height y = 35 */}
      <line x1="10" y1="75" x2="316" y2="75" stroke="#2dd4bf" strokeWidth="1.5" strokeDasharray="5 4" />
      <line x1="29.4" y1="75" x2="150.6" y2="75" stroke="#38bdf8" strokeWidth="3" />
      <line x1="172" y1="75" x2="207" y2="75" stroke="#38bdf8" strokeWidth="3" />
      <line x1="277" y1="75" x2="312" y2="75" stroke="#38bdf8" strokeWidth="3" />
      <g fill="currentColor" fontSize="11" fontFamily="ui-sans-serif, system-ui">
        <text x="90" y="124" textAnchor="middle">hemisphere</text>
        <text x="242" y="124" textAnchor="middle">cylinder minus cone</text>
        <text x="6" y="72">y</text>
        <text x="122" y="106">r</text>
      </g>
    </svg>
  );
}

export default function AreaPage() {
  return (
    <GeometryPageLayout slug="area">
      <PageHeader title="Area" theme="blue">
        <p>
          Area is what survives cutting a shape into pieces and moving them around. Start from the rectangle, and every other
          area formula follows by cutting, sliding and turning, or by slicing a shape into strips too thin to see.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="Cut and Rearrange"
          theme="blue"
          description={
            <p>
              Pick a shape and press Play to watch its pieces move into a rectangle, a parallelogram or a square. Then drag
              the blue corners and play it again: the measured area of the pieces never changes while they move.
            </p>
          }
        />
        <CutAndRearrange />
        <DeepDive title="What area is, and how far cutting can go" accentColor="blue">
          <p>
            Area is a number given to shapes with three rules: a unit square has area 1; a shape moved without stretching
            keeps its area; and a shape cut into pieces that overlap only along their edges has the total area of the
            pieces. Counting unit squares gives a rectangle’s area as base × height, and everything in the first demo comes
            from that by the second and third rules.
          </p>
          <p>
            Each cut works for every shape of its kind, not only the one on screen. In a parallelogram the triangle cut off
            one end and the gap at the other are copies of each other: both have a right angle, the same height, and the
            same overhang, because opposite sides are parallel and equal. A half turn about the midpoint of a side swaps its
            two ends and turns every line into a parallel one, so a turned copy of a triangle or a trapezium always lines up
            with the original into a parallelogram; the trapezium’s parallelogram has base a + b, so
          </p>
          <p className={FORMULA}>
            triangle = ½ × base × height, &nbsp;&nbsp; trapezium = ½(a + b) × height.
          </p>
          <p>
            The triangle-to-square cut goes much further. The Wallace–Bolyai–Gerwien theorem (William Wallace in 1807,
            Farkas Bolyai and Paul Gerwien in the 1830s) says that any two polygons of equal area can be cut into finitely
            many pieces and rearranged into each other. The proof is the demo grown up: cut a polygon into triangles, turn
            each triangle into a rectangle and each rectangle into a square (halve and stack a rectangle first if it is more
            than four times as long as it is high), then merge the squares two at a time with Pythagoras’ theorem. Run the
            same steps backwards to reach the other polygon. In 1900 David Hilbert asked, as the third of his famous
            problems, whether the same is true of solids. Max Dehn showed the same year that it is not: he found a quantity,
            now called the Dehn invariant, that cutting and regluing cannot change, and a cube and a regular tetrahedron of
            equal volume have different values. See also:{' '}
            <Link href="/geometry/pythagoras" className={LINK}>
              Pythagoras’ Theorem
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Any Polygon from Its Corners"
          theme="blue"
          description={
            <p>
              Drag the corners and the reference point O, and tap an edge to add a corner: the plus and minus triangles always
              total the area. Drag a corner across the shape to make it cross itself, then switch on whole-number corners to
              count dots instead.
            </p>
          }
        />
        <AnyPolygonFromItsCorners />
        <DeepDive title="Why the shoelace formula works, and Pick’s theorem" accentColor="blue">
          <p>
            Join a point O to the two ends of every edge. Each edge and O make a triangle whose signed area is half the
            cross product of the two arms; it is positive when the edge runs anticlockwise as seen from O and negative when
            it runs clockwise. With O at the origin and corners (x<sub>1</sub>, y<sub>1</sub>), …, (x<sub>n</sub>,
            y<sub>n</sub>), going round,
          </p>
          <p className={FORMULA}>
            area = ½ [(x<sub>1</sub>y<sub>2</sub> − x<sub>2</sub>y<sub>1</sub>) + (x<sub>2</sub>y<sub>3</sub> −
            x<sub>3</sub>y<sub>2</sub>) + … + (x<sub>n</sub>y<sub>1</sub> − x<sub>1</sub>y<sub>n</sub>)]
          </p>
          <p>
            Written as two columns of coordinates, the products cross like the laces of a shoe, hence the name. With O
            inside a convex polygon the triangles simply tile it. With O outside, the edges on the far side give plus
            triangles that reach back to O, the edges on the near side give minus triangles over the same ground, and
            everything outside the polygon is counted once each way and cancels. In general the triangles count every point
            of the plane by its winding number, the number of times the boundary goes round it anticlockwise: 1 inside a
            simple polygon listed anticlockwise and 0 outside. That is also what goes wrong in a bow-tie: one lobe is wound
            anticlockwise and the other clockwise, and the formula returns their difference. Because it needs only corner
            coordinates, this is how a surveyor finds a field’s area from its corners, and how a computer finds the area of
            any polygon.
          </p>
          <p>
            Georg Pick showed in 1899 that a simple polygon whose corners are all whole-number points has area I + B/2 − 1,
            where I counts the whole-number points inside and B those on the boundary. An edge from (x<sub>1</sub>,
            y<sub>1</sub>) to (x<sub>2</sub>, y<sub>2</sub>) passes through gcd(|x<sub>2</sub> − x<sub>1</sub>|,
            |y<sub>2</sub> − y<sub>1</sub>|) of them, not counting one end. The formula changes for a polygon with holes:
            each hole adds 1. And it has no simple version in three dimensions. The Reeve tetrahedra, with corners (0, 0,
            0), (1, 0, 0), (0, 1, 0) and (1, 1, k) for a whole number k, have no whole-number points except their four
            corners, yet their volume is k/6, so counting points alone cannot give the volume.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Slices"
          theme="blue"
          description={
            <p>
              Drag the blue handle to slide the slices sideways and watch the two stacks’ areas stay equal, then raise the
              number of slices. In the second panel, cut a circle into more and more wedges and unroll it.
            </p>
          }
        />
        <Slices />
        <DeepDive title="Cavalieri, Archimedes, and the beginning of calculus" accentColor="blue">
          <p>
            Bonaventura Cavalieri set out the principle in Geometria indivisibilibus (1635): two plane figures that have
            chords of equal length at every height have equal areas, and two solids with cross-sections of equal area at
            every height have equal volumes. The sheared stack in the first panel is the picture behind it, and it gives the
            parallelogram and triangle formulas again: sliding the slices of a rectangle gives a parallelogram, so their
            areas match.
          </p>
          <p>
            The solid version finds the volume of a sphere. Stand a hemisphere of radius r on its flat face beside a
            cylinder of radius r and height r, with a cone taken out whose point is at the centre of the bottom and whose
            base is the top. At height y the hemisphere’s cross-section is a disc of radius √(r<sup>2</sup> −
            y<sup>2</sup>), and the cylinder’s is a ring between radii y and r. Their areas are π(r<sup>2</sup> −
            y<sup>2</sup>) and πr<sup>2</sup> − πy<sup>2</sup>, the same at every height.
          </p>
          <HemisphereDiagram />
          <p>
            So the hemisphere has the volume of the cylinder minus the cone, πr<sup>3</sup> − ⅓πr<sup>3</sup> =
            ⅔πr<sup>3</sup>, and the whole sphere has volume (4/3)πr<sup>3</sup>.
          </p>
          <p>
            The wedges make the circle’s area plausible rather than proving it: a row of wedges is never quite a rectangle.
            Archimedes proved, in Measurement of a Circle, that a circle’s area equals ½ × circumference × radius, by
            showing that it could be neither larger nor smaller, trapping it between polygons inside and outside. With a
            circumference of 2πr that gives πr<sup>2</sup>. Slicing a shape into strips, adding them up and letting them get
            thinner is the beginning of integral calculus. See also:{' '}
            <Link href="/integral-calculus/area-and-the-fundamental-theorem" className={LINK}>
              Area and the Fundamental Theorem
            </Link>
            {' '}and{' '}
            <Link href="/geometry/circles" className={LINK}>
              Circles
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="blue">
        <ul className="space-y-2 text-sm">
          <li>Moving pieces without stretching them keeps their area, and the area of a whole is the sum of its pieces.</li>
          <li>Cutting and sliding turn the rectangle’s base × height into the parallelogram, triangle and trapezium formulas.</li>
          <li>The shoelace formula finds any simple polygon’s area from its corners; Pick’s theorem does it by counting dots.</li>
          <li>Slices that keep their widths keep their area, and a circle unrolled into thin wedges has area ½ × 2πr × r = πr².</li>
        </ul>
      </SummaryCard>
    </GeometryPageLayout>
  );
}
