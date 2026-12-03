import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { LinearAlgebraPageLayout } from '@/components/LinearAlgebra/LinearAlgebraPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { TwoDescriptions } from '@/components/LinearAlgebra/Basis/TwoDescriptions';
import { BetterBasis } from '@/components/LinearAlgebra/Basis/BetterBasis';
import { PowersMadeEasy } from '@/components/LinearAlgebra/Basis/PowersMadeEasy';

export const metadata: Metadata = {
  title: 'Change of Basis | Linear Algebra | MathAtlas',
  description:
    'Coordinates are a description relative to a basis. Drag a basis and watch one arrow get new coordinates, drag it onto the eigen-directions and watch a matrix become diagonal, then use the eigenbasis to take powers and find a formula for the Fibonacci numbers.',
};

const LINK = 'text-primary underline underline-offset-2';

export default function ChangeOfBasisPage() {
  return (
    <LinearAlgebraPageLayout slug="change-of-basis">
      <PageHeader title="Change of Basis" theme="indigo">
        <p>
          The numbers that describe an arrow are not the arrow: they are instructions for reaching it, relative to a chosen pair of basis vectors. Choose a
          different basis and the same arrow, and the same transformation, get different numbers. Choose the eigenvectors, and a matrix becomes as simple as it can
          be: a list of stretches.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="One Arrow, Two Descriptions"
          theme="indigo"
          description={
            <p>
              Drag b<sub>1</sub>, b<sub>2</sub> and x, and compare the two pairs of coordinates: the arrow never changes, only the grid you measure it against. Try
              Nearly parallel, then Parallel, to see the new coordinates blow up and then stop existing.
            </p>
          }
        />
        <TwoDescriptions />
        <DeepDive title="Coordinates, and why P⁻¹ appears" accentColor="indigo">
          <p>
            <strong>A basis gives every vector an address.</strong> Two vectors b<sub>1</sub>, b<sub>2</sub> form a <em>basis</em> of the plane when every vector x
            can be written as x = c<sub>1</sub>b<sub>1</sub> + c<sub>2</sub>b<sub>2</sub> in exactly one way; the numbers (c<sub>1</sub>, c<sub>2</sub>) are the
            coordinates of x in that basis. “Every vector” needs the basis vectors to span the plane, and “exactly one way” needs them to be linearly independent.
            In ℝⁿ a basis has exactly n vectors. The usual coordinates are simply the coordinates in the standard basis e<sub>1</sub> = (1, 0), e<sub>2</sub> = (0,
            1).
          </p>
          <p>
            <strong>The change-of-basis matrix.</strong> Put the new basis vectors, written in standard coordinates, into the columns of a matrix P = [b
            <sub>1</sub> b<sub>2</sub>]. Then c<sub>1</sub>b<sub>1</sub> + c<sub>2</sub>b<sub>2</sub> is exactly the matrix–vector product Pc, so P turns new
            coordinates into standard ones: x = Pc. Going the other way means solving Pc = x for c, and because the columns are independent P is invertible and
            c = P⁻¹x. This is why P⁻¹ appears in every change-of-basis formula: P is the easy direction (it builds the arrow from its recipe) and P⁻¹ is the
            question “what recipe gives this arrow?”
          </p>
          <p>
            <strong>When it fails.</strong> If b<sub>1</sub> and b<sub>2</sub> are parallel, det P = 0, the columns only reach one line, and P has no inverse: most
            arrows have no coordinates and those on the line have infinitely many. When they are nearly parallel P is invertible but P⁻¹ has huge entries, so
            tiny changes in x make big changes in c, the same ill-conditioning that troubles nearly singular systems. See also{' '}
            <Link href="/linear-algebra/vectors-space" className={LINK}>
              Vectors and Space
            </Link>{' '}
            and{' '}
            <Link href="/geometry/coordinates-and-vectors" className={LINK}>
              Geometry: coordinates and vectors
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="The Matrix in a Better Basis"
          theme="indigo"
          description={
            <p>
              Drag b<sub>1</sub> and b<sub>2</sub> onto the yellow eigen-directions (they snap) and watch the off-diagonal entries of P⁻¹AP fall to 0, or press
              Jump to the eigenbasis. Then try the quarter turn and the shear, which no basis can make diagonal.
            </p>
          }
        />
        <BetterBasis />
        <DeepDive title="Similar matrices, invariants, and when a matrix can be diagonalised" accentColor="indigo">
          <p>
            <strong>Why P⁻¹AP.</strong> To apply A to a vector given by its b-coordinates c, first turn c into standard coordinates (Pc), apply A (APc), and turn
            the result back into b-coordinates (P⁻¹APc). So the matrix of the same map in the basis b<sub>1</sub>, b<sub>2</sub> is B = P⁻¹AP. Its j-th column
            is the b-coordinates of Ab<sub>j</sub>, which is what the green arrows in the second picture show. Two matrices related this way are called{' '}
            <em>similar</em>: they are two descriptions of one map.
          </p>
          <p>
            <strong>What every description agrees on.</strong> Similar matrices have the same characteristic polynomial, because det(P⁻¹AP − λI) = det(P⁻¹(A −
            λI)P) = det(A − λI). So they share eigenvalues (with multiplicities), and with them the trace (the sum of the eigenvalues) and the determinant (their
            product), which is why those two readouts never move. They also share rank. These are properties of the map, not of the coordinates.
          </p>
          <p>
            <strong>Diagonalisation.</strong> If the columns of P are eigenvectors, Ab<sub>j</sub> = λ<sub>j</sub>b<sub>j</sub>, so the j-th column of P⁻¹AP is λ
            <sub>j</sub> in position j and zeros elsewhere: P⁻¹AP = D is diagonal, or equivalently A = PDP⁻¹. This works exactly when A has n linearly
            independent eigenvectors. Distinct eigenvalues guarantee it (eigenvectors for different eigenvalues are always independent), and real symmetric
            matrices always have an eigenbasis, even a perpendicular one. A rotation has complex eigenvalues and no real eigenvector at all; the shear [[1, 1], [0,
            1]] has the eigenvalue 1 twice but only one eigen-direction, so it is called <em>defective</em>, and the best a basis can do is make it triangular.
            See also{' '}
            <Link href="/linear-algebra/eigenvectors" className={LINK}>
              Eigenvectors
            </Link>{' '}
            and{' '}
            <Link href="/linear-algebra/symmetric-matrices" className={LINK}>
              Symmetric Matrices
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Powers Made Easy: Fibonacci"
          theme="indigo"
          description={
            <p>
              Slide k or press Play and watch the circle’s image thin onto the dominant eigen-direction while both ways of computing A<sup>k</sup> agree. Then open
              Fibonacci, step n up, and watch the exact numbers, the golden ratio, and the moment the floating-point formula slips.
            </p>
          }
        />
        <PowersMadeEasy />
        <DeepDive title="Powers through an eigenbasis, and Binet’s formula" accentColor="indigo">
          <p>
            <strong>Powers.</strong> If A = PDP⁻¹ then A<sup>2</sup> = PDP⁻¹PDP⁻¹ = PD<sup>2</sup>P⁻¹, because the P⁻¹P in the middle cancels, and in general A
            <sup>k</sup> = PD<sup>k</sup>P⁻¹. Raising a diagonal matrix to a power just raises each diagonal entry. In the eigenbasis the map is k separate
            stretches, so the direction with the largest |λ| wins: any starting vector’s other components shrink relative to it by the factor |λ<sub>2</sub>/λ
            <sub>1</sub>|<sup>k</sup>. That is the thinning ellipse, the idea behind power iteration, and the reason linear systems of differential equations are
            solved through eigenvectors (see also{' '}
            <Link href="/diff-equations/phase-portraits" className={LINK}>
              Differential Equations: phase portraits
            </Link>
            ).
          </p>
          <p>
            <strong>Fibonacci.</strong> The rule F<sub>n+2</sub> = F<sub>n+1</sub> + F<sub>n</sub> is the matrix step (F<sub>n+2</sub>, F<sub>n+1</sub>) = [[1, 1],
            [1, 0]] · (F<sub>n+1</sub>, F<sub>n</sub>), so (F<sub>n+1</sub>, F<sub>n</sub>) is the n-th power of that matrix applied to (1, 0). Its characteristic
            equation is λ<sup>2</sup> = λ + 1, with roots φ = (1 + √5)/2 ≈ 1.618, the golden ratio, and ψ = (1 − √5)/2 = −1/φ ≈ −0.618, and eigenvectors (φ, 1)
            and (ψ, 1). Writing (1, 0) in that eigenbasis and taking powers gives F<sub>n</sub> = (φ<sup>n</sup> − ψ<sup>n</sup>)/√5. Since |ψ<sup>n</sup>/√5| is
            below ½ for every n ≥ 0, F<sub>n</sub> is simply φ<sup>n</sup>/√5 rounded to the nearest whole number, and F<sub>n+1</sub>/F<sub>n</sub> → φ.
          </p>
          <p>
            <strong>Exact versus floating point.</strong> The formula is exact, but a computer stores φ and √5 to about 16 significant digits, and φ<sup>n</sup>{' '}
            magnifies the relative error. Computed in standard double precision, the rounded φ<sup>n</sup>/√5 is first wrong at n = 71: F<sub>71</sub> =
            308,061,521,170,129, but the formula gives 308,061,521,170,130. Multiplying whole-number matrices, by contrast, needs only about log<sub>2</sub> n
            squarings and never rounds.
          </p>
          <p>
            <strong>History.</strong> Leonardo of Pisa, known as Fibonacci, posed the rabbit problem that produces these numbers in his Liber Abaci of 1202. The
            closed formula is named after Jacques Binet, who published it in 1843, but it was known earlier to Abraham de Moivre (1718) and to Leonhard Euler.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="indigo">
        <ul className="list-disc space-y-2 pl-5">
          <li>Coordinates describe a vector relative to a basis; P = [b₁ b₂] turns new coordinates into standard ones, and P⁻¹ turns them back.</li>
          <li>The same map has matrix P⁻¹AP in the basis P; trace, determinant and eigenvalues never change.</li>
          <li>In an eigenbasis the matrix is diagonal, A = PDP⁻¹; rotations and shears have no real eigenbasis.</li>
          <li>Powers become easy, Aᵏ = PDᵏP⁻¹, which gives Binet’s formula for the Fibonacci numbers and the golden ratio.</li>
        </ul>
      </SummaryCard>
    </LinearAlgebraPageLayout>
  );
}
