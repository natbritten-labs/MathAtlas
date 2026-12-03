import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { LinearAlgebraPageLayout } from '@/components/LinearAlgebra/LinearAlgebraPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ArrowsAreLists } from '@/components/LinearAlgebra/Vectors/ArrowsAreLists';
import { MixTwoVectors } from '@/components/LinearAlgebra/Vectors/MixTwoVectors';
import { SpanInThreeD } from '@/components/LinearAlgebra/Vectors/SpanInThreeD';

export const metadata: Metadata = {
  title: 'Vectors and Space | Linear Algebra | MathAtlas',
  description:
    'A vector is an arrow and a list of numbers at once. Add and scale arrows by dragging them, mix two vectors to reach any point in the plane, and see the span of three vectors in space collapse to a plane or a line when they are dependent.',
};

const LINK = 'text-primary underline underline-offset-2';

export default function VectorsSpacePage() {
  return (
    <LinearAlgebraPageLayout slug="vectors-space">
      <PageHeader title="Vectors and Space" theme="indigo">
        <p>
          A vector is an arrow from the origin and, at the same time, the list of numbers that says where its tip lands. Adding and scaling
          arrows is the same as adding and scaling the lists. Mix a few vectors together and ask which points you can reach: that question,
          the span, runs through the rest of the module.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="Arrows Are Lists"
          theme="indigo"
          description={
            <p>
              Drag the tips of u and v and watch their columns of numbers change with them. Switch between adding, subtracting and scaling,
              and slide c through zero to negative values.
            </p>
          }
        />
        <ArrowsAreLists />
        <DeepDive title="Arrows, lists and the rules they obey" accentColor="indigo">
          <p>
            <strong>Two pictures of one thing.</strong> A vector in the plane can be drawn as an arrow from the origin or written as a column
            of two numbers, its <em>entries</em> or <em>components</em>. The two are interchangeable: the entries are the coordinates of the
            tip, and the tip fixes the arrow. In ℝ³ the column has three entries, and in ℝⁿ it has n, even though we can no longer draw the
            arrow. The length of v = (x, y) is √(x² + y²), by Pythagoras, and in ℝⁿ it is the square root of the sum of the squares.
          </p>
          <p>
            <strong>Why “displacement” is the right picture.</strong> An arrow is really a <em>move</em>: three across and one up, wherever
            you start. That is why we may slide a copy of v to start at the tip of u: u + v means “do the move u, then the move v”. Drawing
            every vector from the origin is a convention that makes each move match a point.
          </p>
          <p>
            <strong>The rules.</strong> For vectors u, v, w and numbers (scalars) c, d: u + v = v + u (the two routes round the
            parallelogram); (u + v) + w = u + (v + w); u + 0 = u; u + (−u) = 0; c(u + v) = cu + cv; (c + d)u = cu + du; c(du) = (cd)u;
            and 1u = u. Each one holds entry by entry because it holds for ordinary numbers. These eight rules are exactly what is later
            demanded of anything called a vector space, which is how polynomials, functions and signals come to count as vectors too.
          </p>
          <p>
            <strong>History, briefly.</strong> The word “vector” in this sense comes from William Rowan Hamilton’s work on quaternions in
            the 1840s. Hermann Grassmann’s <em>Ausdehnungslehre</em> (1844) developed the algebra of vectors in any number of dimensions,
            though it was little read at the time. See also{' '}
            <Link href="/geometry/coordinates-and-vectors" className={LINK}>
              Geometry: Coordinates and Vectors
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Mix Two Vectors"
          theme="indigo"
          description={
            <p>
              Drag the target t anywhere and read off how much of u and how much of v it takes to get there. Then drag u and v into line and
              watch the grid of mixtures collapse.
            </p>
          }
        />
        <MixTwoVectors />
        <DeepDive title="Linear combinations and span" accentColor="indigo">
          <p>
            <strong>Definitions.</strong> A <em>linear combination</em> of vectors v<sub>1</sub>, …, v<sub>k</sub> is any sum
            c<sub>1</sub>v<sub>1</sub> + … + c<sub>k</sub>v<sub>k</sub> with numbers c<sub>1</sub>, …, c<sub>k</sub>. Their{' '}
            <em>span</em> is the set of all such combinations: every point the vectors can reach together. A span always contains the origin
            (take every c = 0) and is always flat: a point, a line, a plane, or a higher-dimensional flat space through the origin.
          </p>
          <p>
            <strong>Why two non-parallel vectors reach the whole plane.</strong> Asking for a·u + b·v = t is asking to solve two equations
            in the two unknowns a and b: a·u<sub>1</sub> + b·v<sub>1</sub> = t<sub>1</sub> and a·u<sub>2</sub> + b·v<sub>2</sub> ={' '}
            t<sub>2</sub>. Eliminating b gives a(u<sub>1</sub>v<sub>2</sub> − u<sub>2</sub>v<sub>1</sub>) = t<sub>1</sub>v<sub>2</sub> −
            t<sub>2</sub>v<sub>1</sub>, and similarly for b. So whenever the number u<sub>1</sub>v<sub>2</sub> − u<sub>2</sub>v<sub>1</sub> is
            not zero there is exactly one answer, for every t: a = (t<sub>1</sub>v<sub>2</sub> − t<sub>2</sub>v<sub>1</sub>) / (u<sub>1</sub>v
            <sub>2</sub> − u<sub>2</sub>v<sub>1</sub>) and b = (u<sub>1</sub>t<sub>2</sub> − u<sub>2</sub>t<sub>1</sub>) / (u<sub>1</sub>v
            <sub>2</sub> − u<sub>2</sub>v<sub>1</sub>). This is how the demo computes a and b.
          </p>
          <p>
            <strong>When it fails.</strong> u<sub>1</sub>v<sub>2</sub> − u<sub>2</sub>v<sub>1</sub> = 0 says exactly that u and v are
            parallel (or one of them is zero). Then every combination lies on one line, a target off that line cannot be reached at all, and a
            target on it can be reached in infinitely many ways. The number u<sub>1</sub>v<sub>2</sub> − u<sub>2</sub>v<sub>1</sub> is the
            signed area of the parallelogram on u and v: it is the 2 × 2 determinant, which has a lesson of its own (see also{' '}
            <Link href="/linear-algebra/determinants" className={LINK}>
              Determinants
            </Link>
            ).
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Span in Three Dimensions"
          theme="indigo"
          description={
            <p>
              Pick a preset or type the entries of u, v and w, and turn the picture to see whether their span is a line, a plane or all of
              space. Move the target t and watch its nearest point in the span.
            </p>
          }
        />
        <SpanInThreeD />
        <DeepDive title="Independence, basis and dimension" accentColor="indigo">
          <p>
            <strong>Independence.</strong> Vectors are <em>linearly independent</em> when none of them is a combination of the others;
            equivalently, the only way to make c<sub>1</sub>v<sub>1</sub> + … + c<sub>k</sub>v<sub>k</sub> = 0 is to take every c = 0. A
            dependent set has a <em>relation</em>, such as w = u + v, and the redundant vector adds nothing to the span. The zero vector is
            always redundant, and so is a vector parallel to an earlier one.
          </p>
          <p>
            <strong>Basis and dimension.</strong> A <em>basis</em> of a space is an independent set that spans it: enough vectors to reach
            everything, with none to spare. Every point is then reached in exactly one way, so a basis gives each point its coordinates. The
            standard basis of ℝ³ is e<sub>1</sub> = (1, 0, 0), e<sub>2</sub> = (0, 1, 0), e<sub>3</sub> = (0, 0, 1), but any three
            independent vectors work. The <em>dimension</em> of a space is the number of vectors in a basis: 1 for a line, 2 for a plane.
          </p>
          <p>
            <strong>Why every basis of ℝⁿ has n vectors.</strong> The key is the <em>exchange lemma</em>: if k independent vectors lie in the
            span of m vectors, then k ≤ m. Sketch: swap the independent vectors in one at a time; each new one has a nonzero coefficient on
            some old spanning vector that has not been swapped out yet (otherwise it would depend on the vectors already swapped in), and that
            old vector can be traded for it without shrinking the span. If k were larger than m, the old vectors would run out first, and the
            remaining independent vectors would be combinations of the ones swapped in, which is impossible. Applying this both ways to two
            bases shows they have the same size. The demo finds the dimension and any relation exactly, by row reducing the matrix whose
            columns are u, v, w, the method of the lesson on solving systems.
          </p>
          <p>
            <strong>Vector spaces.</strong> Giuseppe Peano first wrote down the axioms of an abstract vector space, in 1888: the rules in the
            first drawer, asked of any collection of objects that can be added and scaled.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="indigo">
        <ul className="space-y-2 text-sm">
          <li>A vector is an arrow and a list of numbers at once; adding and scaling work entry by entry.</li>
          <li>A linear combination a·u + b·v mixes vectors, and their span is every point such mixtures reach.</li>
          <li>Two non-parallel vectors span the whole plane; parallel ones span only a line.</li>
          <li>Independent vectors waste no direction, and the number in a basis is the dimension.</li>
        </ul>
      </SummaryCard>
    </LinearAlgebraPageLayout>
  );
}
