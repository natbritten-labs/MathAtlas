import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { LinearAlgebraPageLayout } from '@/components/LinearAlgebra/LinearAlgebraPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { WhatGetsCrushed } from '@/components/LinearAlgebra/Rank/WhatGetsCrushed';
import { FourSubspaces } from '@/components/LinearAlgebra/Rank/FourSubspaces';
import { AllTheSolutions } from '@/components/LinearAlgebra/Rank/AllTheSolutions';

export const metadata: Metadata = {
  title: 'Rank and Null Space | Linear Algebra | MathAtlas',
  description:
    'See what a matrix crushes and what it can reach: the null space and the column space side by side, rank plus nullity equal to the number of columns, Strang’s picture of the four fundamental subspaces drawn for your own matrix, and every solution of Ax = b as one particular solution plus the null space.',
};

const LINK = 'text-primary underline underline-offset-2';

export default function RankAndNullSpacePage() {
  return (
    <LinearAlgebraPageLayout slug="rank-and-null-space">
      <PageHeader title="Rank and Null Space" theme="indigo">
        <p>
          A matrix sends some inputs to zero and can reach only some outputs. The inputs it crushes form the null space, the outputs it can reach
          form the column space, and their dimensions always add up to the number of columns: what is not passed on is crushed. Those two spaces,
          with two partners at right angles to them, say everything about which equations Ax = b can be solved, and how many ways.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="What Gets Crushed"
          theme="indigo"
          description={
            <p>
              Pick a rank and press “Slide x along the null space”: the input moves, but the output Ax stays put. Try every rank, in space and in the
              plane, and watch the rank and the nullity trade off.
            </p>
          }
        />
        <WhatGetsCrushed />
        <DeepDive title="Subspaces, the column space and the null space" accentColor="indigo">
          <p>
            <strong>Subspaces.</strong> A <em>subspace</em> of ℝⁿ is a set of vectors closed under adding and scaling: add two of its vectors, or
            multiply one by any number, and you stay inside. Taking the number 0 shows that every subspace contains the zero vector, so subspaces
            are the flat things through the origin: the origin alone, lines and planes through it, their higher-dimensional cousins, and ℝⁿ itself.
            A line that misses the origin is not a subspace.
          </p>
          <p>
            <strong>The column space.</strong> Ax is the combination x<sub>1</sub>a<sub>1</sub> + … + x<sub>n</sub>a<sub>n</sub> of the columns of A,
            so the outputs of A are exactly the span of its columns: the <em>column space</em> C(A), a subspace of ℝᵐ. Its dimension is the{' '}
            <em>rank</em> of A. Row reduction finds it: the rank is the number of pivots, and the columns of A in the pivot positions form a basis of
            C(A). Row operations change the column space, so the basis is taken from A itself, not from its echelon form; what row operations keep is
            which columns depend on which.
          </p>
          <p>
            <strong>The null space.</strong> The <em>null space</em> (or <em>kernel</em>) N(A) is the set of x with Ax = 0, a subspace of ℝⁿ: if Ax = 0
            and Ay = 0 then A(x + y) = 0 and A(cx) = 0. Its dimension is the <em>nullity</em>. If x and y have the same output, then A(x − y) = 0, so they
            differ by a null-space vector; that is why the whole dashed copy of the null space through x lands on one point. In particular A is
            one-to-one exactly when its null space is only 0.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="The Four Subspaces"
          theme="indigo"
          description={
            <p>
              Choose a 2 × 3 or 3 × 2 matrix, or type your own, and read off the four subspaces with their exact bases. Move x and watch it split
              into a row-space part and a null-space part, always at right angles, with A x<sub>r</sub> equal to A x.
            </p>
          }
        />
        <FourSubspaces />
        <DeepDive title="Rank–nullity, and row rank equals column rank" accentColor="indigo">
          <p>
            <strong>The rank–nullity theorem.</strong> For an m × n matrix A, rank + nullity = n. Proof sketch: row reduce A. Every column is either a
            pivot column or a free column. The pivot columns number the rank r. For each free column, setting that free variable to 1 and the others to
            0 and solving for the pivot variables gives one null-space vector, and these n − r vectors form a basis of N(A): every solution of Ax = 0 is
            fixed by its free variables, and each vector has a 1 where the others have 0, so none is a combination of the rest. So the pivots count the
            surviving dimensions, the free variables count the crushed ones, and together they count every column.
          </p>
          <p>
            <strong>Row rank equals column rank.</strong> Row operations replace rows by combinations of rows and can be undone, so they never change the
            row space. In the reduced echelon form, the nonzero rows are independent (each has a 1 in its pivot column where the others have 0) and there
            is one per pivot. So the row space has dimension r too: the number of independent rows always equals the number of independent columns,
            although the rows and the columns live in different spaces. Applied to Aᵀ, rank–nullity gives the left null space N(Aᵀ) dimension m − r.
          </p>
          <p>
            <strong>Redundancy.</strong> A matrix of rank r can be written as a sum of r pieces, each one column times one row, so an m × n table of
            rank r is described by r(m + n) numbers instead of mn. Data compression with the singular value decomposition rests on this (see also{' '}
            <Link href="/linear-algebra/singular-value-decomposition" className={LINK}>
              The Singular Value Decomposition
            </Link>
            ).
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="All the Solutions"
          theme="indigo"
          description={
            <p>
              Move b with the teal sliders and the solutions appear as a line parallel to the null space; press “Another solution” to slide along it. Push
              b off the column space with the orange slider and every solution vanishes.
            </p>
          }
        />
        <AllTheSolutions />
        <DeepDive title="The fundamental theorem: right angles and solutions" accentColor="indigo">
          <p>
            <strong>Why the right angles.</strong> Ax = 0 says that each row of A, dotted with x, gives 0. So every null-space vector is perpendicular
            to every row, and so to every combination of rows: the null space is perpendicular to the row space. More is true: N(A) is the{' '}
            <em>orthogonal complement</em> of the row space, everything in ℝⁿ perpendicular to it, and since their dimensions r and n − r add up to n,
            every x splits in exactly one way as x<sub>r</sub> + x<sub>n</sub>. The same argument for Aᵀ shows that the left null space is the
            orthogonal complement of the column space in ℝᵐ.
          </p>
          <p>
            <strong>Solving Ax = b.</strong> A solution exists exactly when b is in the column space, which is the same as b being perpendicular to the
            left null space: if yᵀA = 0, then yᵀb = yᵀAx = 0. When one solution x<sub>p</sub> exists, x is a solution exactly when A(x − x<sub>p</sub>) = 0,
            so the solutions are x<sub>p</sub> + N(A): the null space shifted to pass through x<sub>p</sub>. Exactly one of these solutions lies in the row
            space, and it is the shortest one, the solution the demo draws first. When b is out of reach, the best one can do is the point of the column
            space nearest b, its projection, which is where{' '}
            <Link href="/linear-algebra/least-squares" className={LINK}>
              Least Squares
            </Link>{' '}
            begins.
          </p>
          <p>
            <strong>Strang’s picture.</strong> The diagram of four subspaces at right angles, with A carrying the row space onto the column space and the
            null space to zero, was popularised by Gilbert Strang in his textbook and in a 1993 article in the <em>American Mathematical Monthly</em>,
            “The Fundamental Theorem of Linear Algebra”. Its two parts are the dimension count r, n − r, r, m − r and the two pairs of orthogonal
            complements. See also{' '}
            <Link href="/linear-algebra/solving-systems" className={LINK}>
              Solving Systems
            </Link>{' '}
            for the elimination behind every basis on this page, and{' '}
            <Link href="/linear-algebra/orthogonality" className={LINK}>
              Orthogonality
            </Link>{' '}
            for projections.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="indigo">
        <ul className="space-y-2 text-sm">
          <li>The column space is every output A can reach; its dimension is the rank, the number of pivots.</li>
          <li>The null space is every input A sends to 0; inputs differing by a null-space vector share an output.</li>
          <li>Rank + nullity = number of columns: the dimensions that survive plus the dimensions crushed.</li>
          <li>Ax = b is solvable exactly when b is in the column space, and then the solutions are one solution plus the null space.</li>
        </ul>
      </SummaryCard>
    </LinearAlgebraPageLayout>
  );
}
