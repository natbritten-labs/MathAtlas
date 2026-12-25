import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { LinearAlgebraPageLayout } from '@/components/LinearAlgebra/LinearAlgebraPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { OneAfterTheOther } from '@/components/LinearAlgebra/Composition/OneAfterTheOther';
import { EntryByEntry } from '@/components/LinearAlgebra/Composition/EntryByEntry';
import { UndoIt } from '@/components/LinearAlgebra/Composition/UndoIt';

export const metadata: Metadata = {
  title: 'Composition and Inverses | Linear Algebra | MathAtlas',
  description:
    'Doing one transformation after another is a single transformation, and its matrix is the product, so order matters. Multiply entry by entry and column by column, then undo a transformation with its inverse, found by Gauss–Jordan in exact fractions.',
};

const LINK = 'text-primary underline underline-offset-2';

export default function CompositionInversesPage() {
  return (
    <LinearAlgebraPageLayout slug="composition-inverses">
      <PageHeader title="Composition and Inverses" theme="indigo">
        <p>
          Apply one transformation and then another, and the result is again a single transformation, with its own matrix: the product. Because the order of
          doing things matters, so does the order of multiplying. Some transformations can be undone by an inverse; the ones that flatten the plane cannot.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="One After the Other"
          theme="indigo"
          description={
            <p>
              Choose B, applied first, and A, applied second, then press Play to watch the F move from stage to stage. Turn on the swap to put AB and BA side by
              side, and try the three pairs.
            </p>
          }
        />
        <OneAfterTheOther />
        <DeepDive title="Why composition is multiplication, and why order matters" accentColor="indigo">
          <p>
            <strong>The product is the composition.</strong> Write b<sub>1</sub>, …, b<sub>n</sub> for the columns of B. Any x is x<sub>1</sub>e<sub>1</sub> +
            … + x<sub>n</sub>e<sub>n</sub>, so Bx = x<sub>1</sub>b<sub>1</sub> + … + x<sub>n</sub>b<sub>n</sub>, and because A is linear, A(Bx) =
            x<sub>1</sub>(Ab<sub>1</sub>) + … + x<sub>n</sub>(Ab<sub>n</sub>). That is a matrix times x: the matrix whose columns are Ab<sub>1</sub>, …,
            Ab<sub>n</sub>. Matrix multiplication is <em>defined</em> to be that matrix, AB = [Ab<sub>1</sub> … Ab<sub>n</sub>], so that (AB)x = A(Bx) for
            every x. AB means B first: the product is read right to left, just as f(g(x)) applies g first.
          </p>
          <p>
            <strong>Associativity for free.</strong> Since (AB)C and A(BC) both send x to A(B(Cx)), they are the same matrix: (AB)C = A(BC), with no computation
            needed. Composing functions is always associative, and matrices inherit it. The determinant behaves just as the area picture says it must: det(AB) =
            det A · det B, because the area factors multiply.
          </p>
          <p>
            <strong>Order matters.</strong> Rotation by 90° is R = [[0, −1], [1, 0]] and the shear is S = [[1, 1], [0, 1]]. Then RS = [[0, −1], [1, 1]] but SR =
            [[1, −1], [1, 0]]: the F ends up in different places. Some pairs do commute, such as two rotations about the origin, a matrix and its own powers, or
            any matrix and a multiple of I, but commuting is the exception.
          </p>
          <p>
            <strong>History.</strong> Arthur Cayley’s <em>A Memoir on the Theory of Matrices</em> (1858) treated matrices as objects in their own right. It
            defined their sum and product, with the product chosen to match composing linear substitutions, pointed out that multiplication is associative but not
            commutative, and defined the inverse. See also{' '}
            <Link href="/geometry/transformations" className={LINK}>
              Geometry: transformations
            </Link>{' '}
            for rotations, reflections and their compositions in the plane.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Multiplying, Entry by Entry"
          theme="indigo"
          description={
            <p>
              Press Play to fill in AB one entry at a time, each a row of A against a column of B. Switch to the column view to see each column of AB built from
              A’s columns, and pick the mismatched sizes to see when a product is not defined.
            </p>
          }
        />
        <EntryByEntry />
        <DeepDive title="Four ways to read one product" accentColor="indigo">
          <p>
            <strong>Entries.</strong> If A is m × n and B is n × p, then AB is m × p and its entry in row i, column j is (AB)<sub>ij</sub> = a<sub>i1</sub>b
            <sub>1j</sub> + a<sub>i2</sub>b<sub>2j</sub> + … + a<sub>in</sub>b<sub>nj</sub>, the dot product of row i of A with column j of B. The inner sizes
            must agree, because the row and the column have to be the same length. Computing AB this way takes m·n·p multiplications: 27 for two 3 × 3 matrices.
          </p>
          <p>
            <strong>Columns.</strong> Column j of AB is A times column j of B, which is a combination of A’s columns with the entries of B’s column as the weights.
            So every column of AB lies in the column space of A, the set of all combinations of A’s columns. <strong>Rows.</strong> In the same way, row i of AB is
            row i of A times B, a combination of B’s rows.
          </p>
          <p>
            <strong>Pieces.</strong> AB is also the sum of n simple matrices, column k of A times row k of B, each of rank one. This “column times row” view is
            the one behind{' '}
            <Link href="/linear-algebra/singular-value-decomposition" className={LINK}>
              the singular value decomposition
            </Link>
            .
          </p>
          <p>
            <strong>Faster than the definition.</strong> Volker Strassen showed in 1969 that two 2 × 2 matrices can be multiplied with 7 multiplications instead of
            8, and applying the trick to blocks multiplies n × n matrices in about n<sup>2.81</sup> steps instead of n<sup>3</sup>. Later methods lowered the
            exponent to 2.371339 by 2025, and proofs from 2026, checked in Lean but not yet refereed, to 9/4 (see{' '}
            <ModuleLink href="/fast-multiplication">Fast Multiplication</ModuleLink>). For everyday sizes, though, the straightforward method, carefully arranged for the computer’s memory, is what libraries use.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Undo It"
          theme="indigo"
          description={
            <p>
              Drag A’s columns or pick a starting point, then play the row operations that turn [A | I] into [I | A⁻¹]. Bring the two columns close to parallel
              and watch the inverse’s entries grow; make them parallel and the inverse disappears.
            </p>
          }
        />
        <UndoIt />
        <DeepDive title="The inverse: when it exists, how to find it, and when not to" accentColor="indigo">
          <p>
            <strong>Definition.</strong> A square matrix A is invertible if there is a matrix A⁻¹ with A⁻¹A = I and AA⁻¹ = I: applying A and then A⁻¹, in either
            order, changes nothing. It exists exactly when A flattens nothing, that is, when no two different inputs land on the same output. Equivalent ways of
            saying this: Ax = 0 only for x = 0; the columns are <em>linearly independent</em> (none is a combination of the others); elimination finds a pivot in
            every column; and det A ≠ 0, which is the subject of{' '}
            <Link href="/linear-algebra/determinants" className={LINK}>
              Determinants
            </Link>
            .
          </p>
          <p>
            <strong>Gauss–Jordan.</strong> Each row operation is itself multiplication on the left by a simple invertible matrix E. If operations E<sub>1</sub>, …,
            E<sub>k</sub> turn A into I, then E<sub>k</sub>⋯E<sub>1</sub>A = I, so E<sub>k</sub>⋯E<sub>1</sub> is A⁻¹. Writing I beside A and doing the same
            operations to both halves records that product: [A | I] becomes [I | A⁻¹]. For a 2 × 2 matrix the result is a formula: the inverse of [[a, b], [c, d]] is
            (1/(ad − bc))·[[d, −b], [−c, a]], which fails exactly when ad − bc = 0.
          </p>
          <p>
            <strong>Socks and shoes.</strong> You put on socks and then shoes, and take off shoes and then socks. In the same way (AB)⁻¹ = B⁻¹A⁻¹, because
            (B⁻¹A⁻¹)(AB) = B⁻¹(A⁻¹A)B = B⁻¹B = I. Transposes reverse the order too: (AB)ᵀ = BᵀAᵀ.
          </p>
          <p>
            <strong>Rarely compute it.</strong> To solve Ax = b, finding A⁻¹ and multiplying is slower and less accurate than eliminating on [A | b] directly, which
            is the subject of{' '}
            <Link href="/linear-algebra/solving-systems" className={LINK}>
              Solving Systems
            </Link>
            . The demo shows why accuracy suffers: as the columns approach parallel, the entries of A⁻¹ grow without bound, and small errors in b are magnified by
            the same amount. The inverse is a fine idea and a poor algorithm.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="indigo">
        <ul className="list-disc space-y-2 pl-5">
          <li>AB means B first, then A: (AB)x = A(Bx), read right to left.</li>
          <li>Column j of AB is A times column j of B; entry (i, j) is row i of A dotted with column j of B.</li>
          <li>Multiplication is associative but not commutative: AB and BA usually differ.</li>
          <li>A⁻¹ exists exactly when A flattens nothing, and (AB)⁻¹ = B⁻¹A⁻¹.</li>
        </ul>
      </SummaryCard>
    </LinearAlgebraPageLayout>
  );
}
