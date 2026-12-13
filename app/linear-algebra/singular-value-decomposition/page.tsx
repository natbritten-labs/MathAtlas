import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { LinearAlgebraPageLayout } from '@/components/LinearAlgebra/LinearAlgebraPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { RotateStretchRotate } from '@/components/LinearAlgebra/SVD/RotateStretchRotate';
import { CompressPhoto } from '@/components/LinearAlgebra/SVD/CompressPhoto';
import { FlowerComponents } from '@/components/LinearAlgebra/SVD/FlowerComponents';

export const metadata: Metadata = {
  title: 'The Singular Value Decomposition | Linear Algebra | MathAtlas',
  description:
    'Every matrix is a rotation, a stretch along the axes and another rotation: A = UΣVᵀ. Watch the three stages turn a circle into an ellipse, compress the Apollo 17 Blue Marble photograph layer by layer, and find the principal components of Fisher’s iris flowers.',
};

const LINK = 'text-primary underline underline-offset-2';

export default function SingularValueDecompositionPage() {
  return (
    <LinearAlgebraPageLayout slug="singular-value-decomposition">
      <PageHeader title="The Singular Value Decomposition" theme="indigo">
        <p>
          Every matrix, of any shape, does three simple things one after another: it turns space, stretches it along the axes, and turns it again. The stretch factors,
          called singular values, say which directions matter most. Keep only the biggest few and you have the best possible simple summary of the matrix, which is how
          images are compressed and how the main directions in a cloud of data are found.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="Rotate, Stretch, Rotate"
          theme="indigo"
          description={
            <p>
              Press Play to watch Vᵀ turn the circle, Σ stretch it and U turn it onto the dashed ellipse that A makes directly. Drag the columns of A, and try the
              Symmetric, With a flip and Singular presets.
            </p>
          }
        />
        <RotateStretchRotate />
        <DeepDive title="Why every matrix has an SVD" accentColor="indigo">
          <p>
            <strong>The statement.</strong> Any m × n matrix A can be written A = UΣVᵀ, where U (m × m) and V (n × n) are orthogonal matrices and Σ is m × n,
            zero except for σ<sub>1</sub> ≥ σ<sub>2</sub> ≥ … ≥ 0 down its diagonal. Read column by column, AV = UΣ says Av<sub>i</sub> = σ<sub>i</sub>u<sub>i</sub>: A
            sends a set of perpendicular unit vectors v<sub>i</sub> to perpendicular directions u<sub>i</sub>, stretched by σ<sub>i</sub>. Unlike eigenvectors, these
            always exist, for every matrix, square or not, and they are always perpendicular.
          </p>
          <p>
            <strong>Where it comes from.</strong> The matrix AᵀA is symmetric, and xᵀAᵀAx = |Ax|² ≥ 0, so by the spectral theorem it has perpendicular unit
            eigenvectors v<sub>1</sub>, …, v<sub>n</sub> with eigenvalues λ<sub>i</sub> ≥ 0. Set σ<sub>i</sub> = √λ<sub>i</sub>, and for each σ<sub>i</sub> &gt; 0 set
            u<sub>i</sub> = Av<sub>i</sub>/σ<sub>i</sub>. These are perpendicular unit vectors too, because (Av<sub>i</sub>)·(Av<sub>j</sub>) = v<sub>i</sub>ᵀAᵀAv
            <sub>j</sub> = λ<sub>j</sub> v<sub>i</sub>·v<sub>j</sub>, which is 0 for i ≠ j and σ<sub>i</sub>² for i = j. Complete the u’s to a full orthonormal basis
            and AV = UΣ holds column by column. For a symmetric matrix with positive eigenvalues, U = V and the SVD is the eigendecomposition; in general the two
            rotations differ. See also{' '}
            <Link href="/linear-algebra/symmetric-matrices" className={LINK}>
              Symmetric Matrices
            </Link>
            .
          </p>
          <p>
            <strong>The geometry.</strong> Vᵀ and U keep lengths, so A sends the unit sphere to an ellipsoid with semi-axes σ<sub>i</sub>u<sub>i</sub> (flattened in
            the directions where σ<sub>i</sub> = 0). The largest stretch of any unit vector is σ<sub>1</sub>, and for a square matrix |det A| = σ<sub>1</sub>σ
            <sub>2</sub>⋯σ<sub>n</sub>, the volume scaling of the ellipsoid. The ratio σ<sub>1</sub>/σ<sub>n</sub> is the condition number: how much the matrix can
            magnify relative errors when you solve Ax = b.
          </p>
          <p>
            <strong>History.</strong> Eugenio Beltrami (1873) and Camille Jordan (1874) found the decomposition independently, for square matrices. Computing it
            through AᵀA squares the condition number and loses accuracy, so software does not. The standard algorithm is due to Gene Golub and William Kahan (1965),
            refined by Golub and Christian Reinsch (1970). The demos on this page use the one-sided Jacobi method instead, which rotates pairs of columns until they
            are perpendicular; it is slower on large matrices but very accurate.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Compress a Photograph"
          theme="indigo"
          description={
            <p>
              Slide k to rebuild the photograph from its first k layers and watch the error fall while the storage grows. Then turn on the single-layer view and step
              through layers 1, 2, 3 and on to 50.
            </p>
          }
        />
        <CompressPhoto />
        <DeepDive title="Eckart–Young, and what else the SVD reads off" accentColor="indigo">
          <p>
            <strong>Layers.</strong> Multiplying out UΣVᵀ gives A = σ<sub>1</sub>u<sub>1</sub>v<sub>1</sub>ᵀ + σ<sub>2</sub>u<sub>2</sub>v<sub>2</sub>ᵀ + …, a sum
            of rank-one matrices, each a column pattern times a row pattern, in decreasing order of importance. Keeping the first k gives A<sub>k</sub>, which takes
            k(m + n + 1) numbers to store instead of mn. Since |A|² (the sum of the squares of all entries, the Frobenius norm squared) equals σ<sub>1</sub>² + σ
            <sub>2</sub>² + …, the layers dropped cost exactly √(σ<sub>k+1</sub>² + σ<sub>k+2</sub>² + …).
          </p>
          <p>
            <strong>The Eckart–Young theorem (1936).</strong> No matrix of rank k is closer to A than A<sub>k</sub>, measured either by the Frobenius norm or by the
            spectral norm (the largest stretch, where the error is σ<sub>k+1</sub>). A proof sketch for the spectral norm: any B of rank k crushes a subspace of
            dimension n − k, which must meet the (k + 1)-dimensional span of v<sub>1</sub>, …, v<sub>k+1</sub> in some unit vector x; then |(A − B)x| = |Ax| ≥ σ
            <sub>k+1</sub>. Carl Eckart and Gale Young proved it for the Frobenius norm in a 1936 paper on approximating one matrix by another of lower rank.
          </p>
          <p>
            <strong>Everything else.</strong> The rank is the number of nonzero singular values r. The first r columns of U are a basis for the column space and the
            rest for the left null space; the first r columns of V span the row space and the rest the null space, so the SVD lays out all four fundamental subspaces
            with perpendicular bases. The pseudoinverse A⁺ = VΣ⁺Uᵀ, where Σ⁺ inverts the nonzero σ’s, gives the shortest least-squares solution x = A⁺b of any
            system. See also{' '}
            <Link href="/linear-algebra/rank-and-null-space" className={LINK}>
              Rank and Null Space
            </Link>{' '}
            and{' '}
            <Link href="/linear-algebra/least-squares" className={LINK}>
              Least Squares
            </Link>
            .
          </p>
          <p>
            <strong>Real images.</strong> A photograph is a matrix of brightnesses whose singular values fall fast, since neighbouring rows look alike. Formats such as
            JPEG use a fixed cosine basis rather than the SVD, which would have to store its own u’s and v’s for every picture, but the principle of keeping the large
            components and discarding the small is the same. See also{' '}
            <ModuleLink href="/fourier/2d-fourier">Fourier in Two Dimensions</ModuleLink>
            .
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Principal Components of Real Flowers"
          theme="indigo"
          description={
            <p>
              Pick two measurements of 150 irises and see the principal axes through the cloud, then switch to all four projected onto PC1 and PC2. Toggle
              standardising to see how much the answer depends on units.
            </p>
          }
        />
        <FlowerComponents />
        <DeepDive title="Principal component analysis, Pearson and Hotelling" accentColor="indigo">
          <p>
            <strong>PCA is an SVD.</strong> Put n observations of p measurements in the rows of a matrix and subtract each column’s mean to get X. Its covariance
            matrix is XᵀX/(n − 1), and if X = UΣVᵀ then XᵀX = VΣ²Vᵀ. So the right singular vectors v<sub>i</sub> are the eigenvectors of the covariance matrix, the
            principal directions, and σ<sub>i</sub>²/(n − 1) is the variance along each. The scores, each observation’s coordinates along the principal directions,
            are XV = UΣ. Software computes PCA through the SVD of X rather than by forming XᵀX, for accuracy.
          </p>
          <p>
            <strong>Lines of closest fit.</strong> The first principal direction gives the line through the centre that minimises the sum of squared perpendicular
            distances from the points, the red segments in the demo. Least-squares regression minimises vertical distances instead, so the two lines differ, and
            regression treats one variable as the one to predict while PCA treats them symmetrically. Standardising first is PCA of the correlation matrix; it is the
            sensible choice when measurements are in different units, and on the iris data it lowers PC1’s share from 92.5% to 73.0%.
          </p>
          <p>
            <strong>History.</strong> Karl Pearson described “lines and planes of closest fit to systems of points in space” in 1901, and Harold Hotelling developed the
            method for correlated variables in 1933 and gave principal components their name. The iris measurements were made by Edgar Anderson and published by R. A.
            Fisher in 1936; they are still the most famous small dataset in statistics.
          </p>
          <p>
            <strong>Beyond flowers.</strong> The same low-rank idea powers recommender systems: a table of users by films, mostly empty, is modelled as a product of
            two thin matrices, a few taste factors per user and per film. Matrix factorisation of this kind was central to the Netflix Prize, won in 2009. See also{' '}
            <Link href="/machine-learning/pca" className={LINK}>
              Machine Learning: PCA
            </Link>{' '}
            and{' '}
            <Link href="/statistics/regression" className={LINK}>
              Statistics: regression
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="indigo">
        <ul className="list-disc space-y-2 pl-5">
          <li>Every matrix factors as A = UΣVᵀ: turn, stretch along the axes by the singular values, turn again.</li>
          <li>A sends the unit circle or sphere to an ellipse or ellipsoid whose semi-axes are σ₁u₁, σ₂u₂, ….</li>
          <li>Keeping the k largest layers σᵢuᵢvᵢᵀ gives the best rank-k approximation, with error √(σ²ₖ₊₁ + …) (Eckart–Young).</li>
          <li>On centred data the right singular vectors are the principal components, the directions of greatest variance.</li>
        </ul>
      </SummaryCard>
    </LinearAlgebraPageLayout>
  );
}
