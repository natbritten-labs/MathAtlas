import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { LinearAlgebraPageLayout } from '@/components/LinearAlgebra/LinearAlgebraPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { AreaScaling } from '@/components/LinearAlgebra/Determinants/AreaScaling';
import { VolumeIn3D } from '@/components/LinearAlgebra/Determinants/VolumeIn3D';
import { ThreeWays } from '@/components/LinearAlgebra/Determinants/ThreeWays';

export const metadata: Metadata = {
  title: 'Determinants | Linear Algebra | MathAtlas',
  description:
    'The determinant is the factor by which a matrix scales every area or volume, negative when it turns space over and zero when it flattens it. Drag a parallelogram, turn a box inside out in 3D, and compute one determinant three ways: elimination, cofactor expansion and the Leibniz formula.',
};

const LINK = 'text-primary underline underline-offset-2';

export default function DeterminantsPage() {
  return (
    <LinearAlgebraPageLayout slug="determinants">
      <PageHeader title="Determinants" theme="indigo">
        <p>
          A square matrix stretches some directions and squeezes others, yet every region it acts on has its area (or volume) multiplied by the same number: the
          determinant. Its sign says whether space has been turned over, and when it is zero, space has been flattened and nothing can undo the matrix.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="Area Scaling"
          theme="indigo"
          description={
            <p>
              Drag the tips of Ae<sub>1</sub> and Ae<sub>2</sub> and watch the area written in the parallelogram, then compare the blob’s area before and after:
              the ratio is always ad − bc. Press the swing button to carry Ae<sub>2</sub> across Ae<sub>1</sub> and see the shading flip.
            </p>
          }
        />
        <AreaScaling />
        <DeepDive title="What the determinant is, and why the rules hold" accentColor="indigo">
          <p>
            <strong>The geometric definition.</strong> For a 2 × 2 matrix A with columns (a, c) and (b, d), the unit square goes to the parallelogram on the two
            columns, whose signed area is ad − bc. A linear map treats every small square of the grid the same way, and any region can be filled with small squares
            as closely as you like, so every area is multiplied by the same factor. In three dimensions the unit cube goes to the box on the three columns, and
            det A is its signed volume. In n dimensions it is the signed n-dimensional volume of the image of the unit cube.
          </p>
          <p>
            <strong>Three properties pin it down.</strong> Think of det as a function of the n columns. It is <em>multilinear</em>: doubling one column doubles
            the volume, and splitting one column into a sum splits the volume into a sum. It is <em>alternating</em>: if two columns are equal the box is flat and
            the volume is 0, and as a consequence swapping two columns changes the sign. And det I = 1: the unit cube has volume 1. Exactly one function has all
            three properties, so every formula for the determinant (the ones in the third demo included) must agree.
          </p>
          <p>
            <strong>Products and inverses.</strong> Doing B and then A scales areas first by det B and then by det A, so det(AB) = det A · det B. In particular
            AA⁻¹ = I gives det A · det(A⁻¹) = 1, so det(A⁻¹) = 1/det A: the inverse undoes the scaling. Transposing changes nothing either: det(Aᵀ) = det A,
            so everything said about columns holds for rows too. See also{' '}
            <Link href="/linear-algebra/composition-inverses" className={LINK}>
              Composition and Inverses
            </Link>{' '}
            and{' '}
            <Link href="/geometry/transformations" className={LINK}>
              Geometry: transformations
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Volume in Three Dimensions"
          theme="indigo"
          description={
            <p>
              Choose a preset or type a 3 × 3 matrix and turn the view to see the cube become a box. Pick Reflection and watch the little tripod change hand, or
              Squash flat and watch the volume vanish.
            </p>
          }
        />
        <VolumeIn3D />
        <DeepDive title="Zero, inverses, and Cramer’s rule" accentColor="indigo">
          <p>
            <strong>det A = 0 exactly when something collapses.</strong> The box on the columns has zero volume exactly when the columns lie in a smaller
            subspace, which means one of them is a combination of the others: the columns are <em>linearly dependent</em>. Then some non-zero x has Ax = 0,
            different points land on the same point, and no matrix can undo A. If instead det A ≠ 0, A has an inverse. So for a square matrix all of these say the
            same thing: det A ≠ 0; the columns are independent; Ax = 0 only for x = 0; Ax = b has exactly one solution for every b; A is invertible.
          </p>
          <p>
            <strong>Orientation.</strong> The sign of the triple product a<sub>1</sub> · (a<sub>2</sub> × a<sub>3</sub>) says whether the columns form a
            right-handed frame (curl the fingers of your right hand from the first towards the second and the thumb points along the third) or a left-handed one.
            A reflection has determinant −1, and no amount of rotating or shearing turns a left hand into a right one without passing through a flat moment where
            the determinant is zero, which is what the morph shows.
          </p>
          <p>
            <strong>Cramer’s rule.</strong> When det A ≠ 0, the solution of Ax = b is x<sub>i</sub> = det A<sub>i</sub> / det A, where A<sub>i</sub> is A with
            column i replaced by b. Gabriel Cramer published it in 1750. It is a beautiful formula and a useful one for proofs, since it shows how the solution
            depends on the data, but as an algorithm it is slow: it needs n + 1 determinants of size n, while elimination solves the system for the price of one.
            See also{' '}
            <Link href="/linear-algebra/solving-systems" className={LINK}>
              Solving Systems
            </Link>
            , and{' '}
            <Link href="/vector-calculus/change-of-variables" className={LINK}>
              Vector Calculus: change of variables
            </Link>
            , where the determinant of the Jacobian matrix is the local area factor of a curved map.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Three Ways to Compute It"
          theme="indigo"
          description={
            <p>
              Pick a size and a method, then press Play to watch that method work on the same random matrix; all three always reach the same number. Then look at
              the chart to see why only one of them is used for big matrices.
            </p>
          }
        />
        <ThreeWays />
        <DeepDive title="Elimination, cofactors, Leibniz, and a little history" accentColor="indigo">
          <p>
            <strong>Elimination.</strong> Adding a multiple of one row to another does not change the determinant (it is a shear), and swapping two rows flips
            its sign. Elimination uses only these moves to reach an upper triangular matrix U, whose determinant is the product of its diagonal. So det A =
            (−1)<sup>s</sup> × (product of the pivots), where s is the number of swaps. The work is about 2n³/3 arithmetic operations: for n = 20 the count in the
            demo is 5,149. This is how every numerical library computes determinants, as a by-product of the LU factorisation.
          </p>
          <p>
            <strong>Cofactor expansion.</strong> Expanding along the first row, det A = a<sub>11</sub>C<sub>11</sub> + a<sub>12</sub>C<sub>12</sub> + … +
            a<sub>1n</sub>C<sub>1n</sub>, where the cofactor C<sub>1j</sub> is (−1)<sup>1+j</sup> times the determinant of the minor left after crossing out row 1
            and column j. Any row or column can be used. Applied all the way down it adds up n! products, and needs even more multiplications than that, so it is
            practical only for small matrices or ones full of zeros.
          </p>
          <p>
            <strong>The Leibniz formula.</strong> Expanding fully gives det A = Σ sgn(σ) a<sub>1σ(1)</sub> a<sub>2σ(2)</sub> ⋯ a<sub>nσ(n)</sub>, a sum over all n!
            permutations σ: each term takes one entry from every row and every column, and its sign is + or − as the permutation has an even or odd number of
            inversions. It follows directly from the three defining properties, which makes it the standard definition in many books, but at n = 20 it has 20! ≈
            2.4 × 10¹⁸ terms. At a billion terms a second that would take about 77 years; elimination takes a few microseconds.
          </p>
          <p>
            <strong>History.</strong> Determinants came before matrices. Seki Takakazu in Japan (1683) and Gottfried Wilhelm Leibniz in Europe (1693)
            independently used them to decide when systems of equations can be solved. Cramer’s rule followed in 1750. Carl Friedrich Gauss used the word
            “determinant” in 1801 for a different quantity attached to quadratic forms, and Augustin-Louis Cauchy gave the modern theory in 1812, including the
            product rule det(AB) = det A · det B. See also{' '}
            <Link href="/linear-algebra/eigenvectors" className={LINK}>
              Eigenvectors
            </Link>
            , where the equation det(A − λI) = 0 finds the eigenvalues.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="indigo">
        <ul className="list-disc space-y-2 pl-5">
          <li>det A is the factor by which A multiplies every area (2D) or volume (3D).</li>
          <li>A negative determinant means space is turned over; zero means it is flattened and A has no inverse.</li>
          <li>Scalings multiply, so det(AB) = det A · det B and det(A⁻¹) = 1/det A.</li>
          <li>Compute it by elimination, about 2n³/3 operations; the cofactor and Leibniz formulas need n! terms.</li>
        </ul>
      </SummaryCard>
    </LinearAlgebraPageLayout>
  );
}
