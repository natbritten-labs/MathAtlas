import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { LinearAlgebraPageLayout } from '@/components/LinearAlgebra/LinearAlgebraPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { RowByRow } from '@/components/LinearAlgebra/Systems/RowByRow';
import { TwoPictures } from '@/components/LinearAlgebra/Systems/TwoPictures';
import { RoundingBites } from '@/components/LinearAlgebra/Systems/RoundingBites';

export const metadata: Metadata = {
  title: 'Solving Systems | Linear Algebra | MathAtlas',
  description:
    'Gaussian elimination in exact fractions, row by row, on your own equations. See a system as lines or planes crossing and as columns combining to reach b, and watch rounding wreck elimination without pivoting and the Hilbert matrix defeat every method.',
};

const LINK = 'text-primary underline underline-offset-2';

export default function SolvingSystemsPage() {
  return (
    <LinearAlgebraPageLayout slug="solving-systems">
      <PageHeader title="Solving Systems" theme="indigo">
        <p>
          A system of linear equations is one matrix equation, Ax = b, and it has exactly one solution, none, or infinitely many. Gaussian elimination finds out
          which, using row operations that never change the answer. There are two ways to picture it, as lines or planes crossing and as A’s columns combining to
          reach b, and one warning: on a computer, rounding can spoil the answer.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="Elimination, Row by Row"
          theme="indigo"
          description={
            <p>
              Pick a starting system, or edit the matrix or type your own equations, then press Step to clear the entries below each pivot and back-substitute.
              Try the parallel and same-line systems to see how “no solution” and “infinitely many” announce themselves.
            </p>
          }
        />
        <RowByRow />
        <DeepDive title="Why elimination works: row operations, pivots and free unknowns" accentColor="indigo">
          <p>
            <strong>Row operations keep the solutions.</strong> Swapping two equations, multiplying one by a nonzero number, or adding a multiple of one equation
            to another cannot lose a solution, since anything satisfying the old equations satisfies the new ones. Each operation can also be undone by another of
            the same kind (swap back, divide, subtract the multiple again), so the new system cannot gain a solution either. The two systems have exactly the same
            solutions.
          </p>
          <p>
            <strong>Echelon form, pivots and free unknowns.</strong> Forward elimination works column by column: the first nonzero entry in the current row is the
            pivot, and adding multiples of its row clears everything below it. The result is <em>echelon form</em>, a staircase with zeros below each step. Then
            there are three cases. A row reading 0 = c with c ≠ 0 means no solution. Otherwise, if every unknown has a pivot, back-substitution from the bottom row
            up gives the one solution. If some unknown has no pivot, it is <em>free</em>: give it any value t and solve for the others, and the solutions form a
            line (one free unknown), a plane (two), and so on. The number of pivots is the <em>rank</em> of A; there is more on what it measures in{' '}
            <Link href="/linear-algebra/rank-and-null-space" className={LINK}>
              Rank and Null Space
            </Link>
            .
          </p>
          <p>
            <strong>History.</strong> The method is very old. Chapter 8 of the Chinese text <em>The Nine Chapters on the Mathematical Art</em>, compiled by around
            the first century CE, is called “Fangcheng” (rectangular arrays). It sets out problems with several unknowns as rectangular arrays of numbers laid out
            with counting rods on a board, and solves them by subtracting multiples of one column of rods from another, which is elimination as we do it, turned
            on its side.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Two Pictures of One System"
          theme="indigo"
          description={
            <p>
              Move the sliders or drag the arrow tips and watch both pictures change together; make the two lines parallel and see the columns line up at the same
              moment. Then press Play to replay elimination, and notice that the lines turn but the crossing point never moves.
            </p>
          }
        />
        <TwoPictures />
        <DeepDive title="Rows and columns, and what elimination costs" accentColor="indigo">
          <p>
            <strong>Two readings of Ax = b.</strong> Read row by row, Ax = b says that x lies on every line (or plane) a<sub>i1</sub>x<sub>1</sub> + … +
            a<sub>in</sub>x<sub>n</sub> = b<sub>i</sub>, so the solutions are where they all meet. Read column by column, it says x<sub>1</sub>a<sub>1</sub> + … +
            x<sub>n</sub>a<sub>n</sub> = b: the unknowns are the amounts of each column needed to build b. A solution exists exactly when b is a combination of the
            columns, that is, when b lies in the <em>column space</em> of A. Parallel lines in the row picture and parallel columns in the column picture are the
            same event, det A = 0, seen two ways.
          </p>
          <p>
            <strong>The cost.</strong> Eliminating below the pivot of column k touches about (n − k)² entries, so forward elimination on an n × n matrix takes about
            n³/3 multiplications and as many additions, about (2/3)n³ arithmetic operations in all. Back-substitution is much cheaper, about n². Doubling the size
            of a system makes it about eight times as much work.
          </p>
          <p>
            <strong>LU: elimination written down.</strong> Recording the multipliers as you go gives a factorisation PA = LU, with P the row swaps, L lower
            triangular (holding the multipliers) and U the echelon form. Once A has been factorised, each new right-hand side b costs only two triangular solves,
            about 2n² operations, rather than a fresh (2/3)n³. That is how software solves many systems with the same matrix, and why computing A⁻¹ is rarely
            worthwhile (see{' '}
            <Link href="/linear-algebra/composition-inverses" className={LINK}>
              Composition and Inverses
            </Link>
            ).
          </p>
          <p>
            <strong>History.</strong> Carl Friedrich Gauss used elimination in the early 1800s in his least-squares work on the orbit of the asteroid Pallas. When there are more equations than unknowns and no exact solution, least squares finds the best
            compromise; see{' '}
            <Link href="/linear-algebra/least-squares" className={LINK}>
              Least Squares
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="When Rounding Bites"
          theme="indigo"
          description={
            <p>
              In part A, shrink ε and lower the precision until elimination without row swaps gives a badly wrong answer, while pivoting stays right. In part B,
              grow the Hilbert matrix and watch the error rise with the condition number, even with pivoting.
            </p>
          }
        />
        <RoundingBites />
        <DeepDive title="Pivoting, conditioning and backward error" accentColor="indigo">
          <p>
            <strong>Why pivoting matters.</strong> Dividing by a tiny pivot creates huge multipliers, and adding a huge multiple of one row to another swamps the
            smaller numbers in it, which are then lost to rounding. <em>Partial pivoting</em> swaps the largest available entry (in size) into the pivot position
            first, so every multiplier is at most 1 in size. This simple rule is what every practical elimination routine uses.
          </p>
          <p>
            <strong>Conditioning is a property of the problem.</strong> The <em>condition number</em> κ(A) = σ<sub>max</sub>/σ<sub>min</sub>, the ratio of the
            largest and smallest factors by which A stretches vectors, measures how sensitive the answer is. If b changes by a relative amount δ, the solution can
            change by a relative amount up to κ(A)·δ, whatever method is used. Double precision stores numbers to a relative accuracy of about 10⁻¹⁶, so a matrix
            with κ ≈ 10<sup>k</sup> can cost about k of the 16 digits. The Hilbert matrix, with entries 1/(i + j − 1), has κ ≈ 1.55 × 10⁴ at n = 4, about 1.5 ×
            10¹⁰ at n = 8, and about 1.7 × 10¹⁶ at n = 12, where almost no digits survive.
          </p>
          <p>
            <strong>Backward error.</strong> How rounding errors build up in elimination was studied by John von Neumann and Herman Goldstine (1947) and by Alan
            Turing (1948). James Wilkinson’s analysis (1961) gave the view still used today: elimination with partial pivoting computes the <em>exact</em> solution
            of a slightly different system (A + E)x = b, with E tiny compared with A, apart from rare matrices whose entries grow sharply during elimination. So a
            stable algorithm answers a nearby question exactly, and the condition number tells you how far that nearby answer can be from the true one. Pivoting
            fixes a bad algorithm; nothing fixes a badly conditioned problem except asking a better question.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="indigo">
        <ul className="list-disc space-y-2 pl-5">
          <li>A linear system Ax = b has exactly one solution, none, or infinitely many.</li>
          <li>Row operations can be undone, so elimination never changes the solutions; it only makes them easy to read.</li>
          <li>Rows: lines or planes meeting. Columns: amounts of A’s columns that build b. Both fail together when det A = 0.</li>
          <li>Pivoting fixes a bad algorithm, but a large condition number limits every method.</li>
        </ul>
      </SummaryCard>
    </LinearAlgebraPageLayout>
  );
}
