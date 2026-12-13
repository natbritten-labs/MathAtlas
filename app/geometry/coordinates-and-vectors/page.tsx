import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { GeometryPageLayout } from '@/components/Geometry/GeometryPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { Arrows } from '@/components/Geometry/Coordinates/Arrows';
import { ProofByCalculation } from '@/components/Geometry/Coordinates/ProofByCalculation';
import { PutAGridUnderIt } from '@/components/Geometry/Coordinates/PutAGridUnderIt';

export const metadata: Metadata = {
  title: 'Coordinates and Vectors | Geometry and Trigonometry | MathAtlas',
  description:
    'Descartes turned geometry into algebra. Drag points on a grid and read off distance, slope and the equation of a line, prove theorems by calculation with your own numbers, and add arrows to find the cosine hiding in the dot product.',
};

const LINK = 'text-primary underline underline-offset-2';
const FORMULA = 'overflow-x-auto whitespace-nowrap text-center';

export default function CoordinatesAndVectorsPage() {
  return (
    <GeometryPageLayout slug="coordinates-and-vectors">
      <PageHeader title="Coordinates and Vectors" theme="blue">
        <p>
          In 1637 René Descartes showed that a point can be named by two numbers and a curve by an equation. Geometry became
          algebra, and problems that needed clever constructions could be solved by calculation. Vectors went one step further:
          arrows that can be added, and that carry the cosine inside them.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="Put a Grid Under It"
          theme="blue"
          description={
            <p>
              Drag the blue points and read the figure as numbers: distance, midpoint, slope and the line’s equation. Then drop a
              perpendicular from a third point, and find where two lines cross by solving their equations.
            </p>
          }
        />
        <PutAGridUnderIt />
        <DeepDive title="Descartes, Fermat, and the formulas" accentColor="blue">
          <p>
            Descartes published La Géométrie in 1637 as an appendix to his Discourse on the Method. Its idea was to label lengths
            by letters, turn a geometric problem into equations between them, and solve the equations. Pierre de Fermat had the
            same idea independently at around the same time, though his account circulated only in manuscript. The grid with two
            perpendicular axes, which we call Cartesian in Descartes’ honour, took its familiar form in the work of later writers.
          </p>
          <p>
            Every formula on the grid is old geometry in new clothes. The distance is Pythagoras applied to the run and the rise:
          </p>
          <p className={FORMULA}>
            d = √((x<sub>2</sub> − x<sub>1</sub>)<sup>2</sup> + (y<sub>2</sub> − y<sub>1</sub>)<sup>2</sup>)
          </p>
          <p>
            The slope is constant along a line because the little right triangles under it are all similar. A point (x, y) is
            on the line through (x<sub>1</sub>, y<sub>1</sub>) and (x<sub>2</sub>, y<sub>2</sub>) exactly when its slope from the first point is the same, which
            rearranges to (y<sub>2</sub> − y<sub>1</sub>)(x − x<sub>1</sub>) = (x<sub>2</sub> − x<sub>1</sub>)(y − y<sub>1</sub>). That is the general form ax + by = c,
            and it also covers vertical lines, which y = mx + c cannot. The pair (a, b) points straight out of the line, which is
            where the distance formula |ax + by − c| / √(a<sup>2</sup> + b<sup>2</sup>) comes from: moving one unit along (a, b)
            changes ax + by by √(a<sup>2</sup> + b<sup>2</sup>).
          </p>
          <p>
            Turn a line a quarter turn and its run and rise swap places, with one sign changed: slope m becomes −1/m, so
            perpendicular slopes multiply to −1. Two lines meet where both equations hold at once; eliminating one unknown
            leaves (a<sub>1</sub>b<sub>2</sub> − a<sub>2</sub>b<sub>1</sub>)x = c<sub>1</sub>b<sub>2</sub> − c<sub>2</sub>b<sub>1</sub>, and when the bracket is 0 the lines are parallel or the
            same. See also:{' '}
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
          title="Proof by Calculation"
          theme="blue"
          description={
            <p>
              Pick a theorem and drag the vertices. The algebra underneath proves it for every figure; the grey line below each
              step repeats it with the numbers on your screen.
            </p>
          }
        />
        <ProofByCalculation />
        <DeepDive title="Choosing axes, and two styles of proof" accentColor="blue">
          <p>
            A coordinate proof is only as long as the coordinates make it. Put a vertex at the origin and a side along an axis,
            or a circle’s centre at the origin, and most terms vanish: the angle-in-a-semicircle proof here is one line because
            the centre sits at (0, 0). Nothing is lost, because a figure can always be moved into that position without changing
            its lengths or angles.
          </p>
          <p>
            A synthetic proof, in Euclid’s style, argues from the figure with congruent triangles and parallel lines; a coordinate
            proof turns the same statement into an identity and checks it. The synthetic proof usually explains why the theorem
            is true, and the coordinate proof is usually easier to find. Each has its uses, and many results are easiest when the
            two are mixed. The demo is not the proof: a figure that keeps working as you drag it is evidence for the cases you
            tried, while the symbolic line holds for every possible set of numbers at once.
          </p>
          <p>
            Pierre Varignon’s theorem was published in 1731, after his death. Its coordinate proof shows something the picture
            hides: the sides of the midpoint parallelogram are half the diagonals of the quadrilateral, so the theorem holds for
            dented and even crossed quadrilaterals. See also:{' '}
            <Link href="/geometry/circles" className={LINK}>
              Circles
            </Link>{' '}
            and{' '}
            <ModuleLink href="/proof-techniques/direct-proof" className={LINK}>
              Direct Proof
            </ModuleLink>
            .
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Arrows"
          theme="blue"
          description={
            <p>
              Drag the heads of a and b. Add them head to tail, then switch to the dot product and watch its sign change as the
              angle passes 90°, and to the area to see the parallelogram they span.
            </p>
          }
        />
        <Arrows />
        <DeepDive title="The dot product, the law of cosines, and where vectors came from" accentColor="blue">
          <p>
            The dot product a · b = a<sub>x</sub>b<sub>x</sub> + a<sub>y</sub>b<sub>y</sub> equals |a||b| cos θ. Turning both
            arrows together changes neither side, so turn a until it lies along the x-axis: then a = (|a|, 0), b = (|b| cos θ, |b| sin θ),
            and the product is |a||b| cos θ. Expanding the square of a − b gives the law of cosines in one line:
          </p>
          <p className={FORMULA}>
            |a − b|<sup>2</sup> = (a − b) · (a − b) = |a|<sup>2</sup> + |b|<sup>2</sup> − 2 a · b = |a|<sup>2</sup> + |b|<sup>2</sup> − 2|a||b| cos θ
          </p>
          <p>
            The signed area a<sub>x</sub>b<sub>y</sub> − a<sub>y</sub>b<sub>x</sub> equals |a||b| sin θ by the same argument, and
            it is the determinant of the 2 × 2 table with columns a and b. In physics, forces and velocities add as arrows do, and
            the work done by a force F moving an object through a displacement d is F · d: only the part of the force along the
            motion counts.
          </p>
          <p>
            William Rowan Hamilton invented quaternions in 1843, numbers with three imaginary parts whose product contains both a
            dot and a cross product. Hermann Grassmann’s theory of extension of 1844 built a general algebra of directed
            quantities, little read at the time. In the 1880s Josiah Willard Gibbs and Oliver Heaviside independently cut these
            down to the vector analysis used today. See also:{' '}
            <Link href="/linear-algebra/vectors-space" className={LINK}>
              Vectors &amp; Space
            </Link>
            ,{' '}
            <Link href="/linear-algebra/determinants" className={LINK}>
              Determinants
            </Link>{' '}
            and{' '}
            <Link href="/geometry/solving-triangles" className={LINK}>
              Solving Triangles
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="blue">
        <ul className="space-y-2 text-sm">
          <li>Coordinates turn points into pairs of numbers and lines into equations such as ax + by = c.</li>
          <li>Distance is Pythagoras, slope is similar triangles, and two lines meet where both equations hold.</li>
          <li>A coordinate calculation proves a theorem for every figure at once; dragging only illustrates it.</li>
          <li>Vectors add head to tail, a · b = |a||b| cos θ, and a<sub>x</sub>b<sub>y</sub> − a<sub>y</sub>b<sub>x</sub> is a signed area.</li>
        </ul>
      </SummaryCard>
    </GeometryPageLayout>
  );
}
