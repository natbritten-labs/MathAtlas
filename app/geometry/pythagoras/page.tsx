import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { GeometryPageLayout } from '@/components/Geometry/GeometryPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { FourProofs } from '@/components/Geometry/Pythagoras/FourProofs';
import { SquaresOrAnyShape } from '@/components/Geometry/Pythagoras/SquaresOrAnyShape';
import { TriplesAndDistance } from '@/components/Geometry/Pythagoras/TriplesAndDistance';

export const metadata: Metadata = {
  title: 'Pythagoras’ Theorem | Geometry and Trigonometry | MathAtlas',
  description:
    'The most proved theorem in mathematics. Slide the pieces of five proofs, build any shape on the sides of a right triangle, find the triples on a Babylonian tablet, and turn the theorem into a ruler for the plane.',
};

const LINK = 'text-primary underline underline-offset-2';
const FORMULA = 'overflow-x-auto whitespace-nowrap text-center';

export default function PythagorasPage() {
  return (
    <GeometryPageLayout slug="pythagoras">
      <PageHeader title="Pythagoras’ Theorem" theme="blue">
        <p>
          In a right-angled triangle, the square on the longest side equals the squares on the other two together. It is
          probably the most proved theorem in mathematics: a 1940 collection by Elisha Loomis gathered 367 proofs. It was
          known long before Pythagoras, and has been used ever since to measure everything.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="Five Proofs"
          theme="blue"
          description={
            <p>
              Pick a proof and press Play, or scrub through it with the slider. Then drag the corners of your triangle and
              run it again: the pieces change, but the proof never fails.
            </p>
          }
        />
        <FourProofs />
        <DeepDive title="What a dissection proves" accentColor="blue">
          <p>
            A picture shows one triangle; a proof must cover them all. The rearrangement works for every right triangle
            because each piece is defined by a and b alone. Put four copies of the triangle in the corners of a square of
            side a + b. At each point where two copies meet on a side, their two acute angles add up to 90°, because the
            three angles of a triangle add up to 180°. The angle left over on that straight side is 180° − 90° = 90°, so the
            uncovered shape has four equal sides c and four right angles: it is a square of area c<sup>2</sup>. Slide the
            copies into two a × b rectangles and the uncovered part is the squares on a and b. The big square and the four
            triangles have not changed, so neither has the uncovered area:
          </p>
          <p className={FORMULA}>
            (a + b)<sup>2</sup> − 2ab = c<sup>2</sup> = a<sup>2</sup> + b<sup>2</sup>
          </p>
          <p>
            The other proofs use the same two facts: moving a piece without stretching it keeps its area, and a figure cut
            into pieces has the total area of the pieces. Euclid’s proof (Elements, Book I, Proposition 47) shows that each
            rectangle the altitude cuts from the square on c has the area of one of the smaller squares; the shears here
            are a moving version of his pairs of equal triangles. Euclid then proves the converse as the very next
            proposition, I.48: if the squares on two sides add up to the square on the third, the angle between those two
            sides is a right angle. The “Behold!” figure is traditionally attributed to the Indian mathematician Bhāskara
            II in the 12th century. James A. Garfield published his trapezoid in 1876, before he became President of the
            United States. The similar-triangles proof uses no areas at all, only the fact that the altitude cuts the
            triangle into two smaller copies of itself.
          </p>
          <p>
            Elisha Loomis collected proofs in The Pythagorean Proposition, first published in 1927; the second edition of
            1940 has 367. The theorem bears the name of Pythagoras, but whether he or his followers proved it is not known:
            the stories about him were written down centuries after his death. It was known much earlier. Old Babylonian
            tablets from around 1800 BCE use it (see the third demo), and in China the Zhoubi Suanjing states it as the
            “gougu” theorem, after the names for the two shorter sides. See also:{' '}
            <ModuleLink href="/proof-techniques/direct-proof" className={LINK}>
              Direct Proof
            </ModuleLink>
            .
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Squares, or Any Shape"
          theme="blue"
          description={
            <p>
              Open and close the angle at C and watch the gap between the shape on c and the other two. Then swap the
              squares for semicircles or any other shape: at exactly 90° the two smaller still add up to the largest.
            </p>
          }
        />
        <SquaresOrAnyShape />
        <DeepDive title="Why any shape works, and what happens away from 90°" accentColor="blue">
          <p>
            Similar shapes have areas in proportion to the squares of their sides: double every length and the area is
            multiplied by four. So a shape built on a side of length s has area k × s<sup>2</sup>, where k depends only on
            the shape: 1 for a square, π/8 for a semicircle, √3/4 for an equilateral triangle. Multiply a<sup>2</sup> +
            b<sup>2</sup> = c<sup>2</sup> through by k and the theorem holds for that shape too. Euclid proves exactly
            this, for any similar figures, in Book VI, Proposition 31. The theorem is really about area, and squares are
            only the most convenient shape to put on a side.
          </p>
          <p>
            When the angle at C is not a right angle, the squares no longer balance, and the gap is measured exactly by the
            law of cosines:
          </p>
          <p className={FORMULA}>
            c<sup>2</sup> = a<sup>2</sup> + b<sup>2</sup> − 2ab cos C
          </p>
          <p>
            For an acute angle cos C is positive and c<sup>2</sup> falls short; for an obtuse angle cos C is negative and
            c<sup>2</sup> is larger; at 90°, cos C = 0 and Pythagoras is the special case. So the converse holds too: if
            a<sup>2</sup> + b<sup>2</sup> = c<sup>2</sup>, the angle must be 90°. See also:{' '}
            <Link href="/geometry/solving-triangles" className={LINK}>
              Solving Triangles
            </Link>
            .
          </p>
          <p>
            All of this is a fact about the flat plane. On a sphere, a triangle with three right angles has three equal
            sides, and a<sup>2</sup> + b<sup>2</sup> = c<sup>2</sup> fails. Given Euclid’s other axioms, the theorem is
            equivalent to his parallel postulate. See also:{' '}
            <Link href="/geometry/the-parallel-postulate" className={LINK}>
              The Parallel Postulate
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Triples and the Distance Formula"
          theme="blue"
          description={
            <p>
              Move the m and n sliders to build whole-number right triangles, and tap the dots to find the pattern they
              make. Then read a Babylonian tablet of triples, and drag two points to see the theorem measure distance.
            </p>
          }
        />
        <TriplesAndDistance />
        <DeepDive title="Euclid’s formula, Plimpton 322, and geometry by algebra" accentColor="blue">
          <p>
            A Pythagorean triple is three whole numbers with a<sup>2</sup> + b<sup>2</sup> = c<sup>2</sup>; it is primitive
            when they share no common factor. Euclid’s formula a = m<sup>2</sup> − n<sup>2</sup>, b = 2mn, c =
            m<sup>2</sup> + n<sup>2</sup> always gives a triple, since (m<sup>2</sup> − n<sup>2</sup>)<sup>2</sup> +
            (2mn)<sup>2</sup> = (m<sup>2</sup> + n<sup>2</sup>)<sup>2</sup>. Every primitive triple, taking a as its odd side,
            comes from exactly one pair m &gt; n with no common factor and not both odd, so there are infinitely many: one for every such pair.
            There are 158 with c up to 1000. In the plot of (a, b), the triples with the same n lie on one parabola.
          </p>
          <p>
            Plimpton 322 is a clay tablet from about 1800 BCE, Old Babylonian, now at Columbia University. Its fifteen
            rows give the short side and the diagonal of right triangles with whole-number sides, written in base 60; the
            long side is not on the surviving part, but every row implies a whole number for it. The tablet has a few
            copying errors, which scholars correct, and its purpose is debated: a table of triples worked out for their
            own sake, or an aid for a teacher setting problems. The tablet YBC 7289 shows a square with its diagonals and
            the number 1;24,51,10, which differs from √2 by less than one part in a million.
          </p>
          <p>
            Put two points on a grid and the segment between them is the hypotenuse of a right triangle whose legs are
            the differences of the coordinates. So the distance is
          </p>
          <p className={FORMULA}>
            d = √((x<sub>2</sub> − x<sub>1</sub>)<sup>2</sup> + (y<sub>2</sub> − y<sub>1</sub>)<sup>2</sup>)
          </p>
          <p>
            and, using the theorem twice, the diagonal of a box is √(a<sup>2</sup> + b<sup>2</sup> + c<sup>2</sup>). This
            formula turns lengths into arithmetic on coordinates, which is why geometry can be done by algebra. See also:{' '}
            <Link href="/geometry/coordinates-and-vectors" className={LINK}>
              Coordinates and Vectors
            </Link>
            . Whole numbers fail one step up: Fermat’s Last Theorem says that a<sup>n</sup> + b<sup>n</sup> =
            c<sup>n</sup> has no solution in positive whole numbers for any n above 2. Andrew Wiles’s proof was
            published in 1995.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="blue">
        <ul className="space-y-2 text-sm">
          <li>In a right triangle a<sup>2</sup> + b<sup>2</sup> = c<sup>2</sup>, and a dissection proves it for every right triangle at once.</li>
          <li>The theorem is about area: any similar shapes on the three sides balance at a right angle, and nowhere else.</li>
          <li>Away from 90°, the law of cosines measures the gap: c<sup>2</sup> = a<sup>2</sup> + b<sup>2</sup> − 2ab cos C.</li>
          <li>Whole-number triples were tabulated in Babylon nearly 4000 years ago, and the same theorem gives the distance formula.</li>
        </ul>
      </SummaryCard>
    </GeometryPageLayout>
  );
}
