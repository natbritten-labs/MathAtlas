import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { LinearAlgebraPageLayout } from '@/components/LinearAlgebra/LinearAlgebraPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ShadowsAndRightAngles } from '@/components/LinearAlgebra/Orthogonality/ShadowsAndRightAngles';
import { GramSchmidtSteps } from '@/components/LinearAlgebra/Orthogonality/GramSchmidtSteps';
import { QRAndAlgorithms } from '@/components/LinearAlgebra/Orthogonality/QRAndAlgorithms';

export const metadata: Metadata = {
  title: 'Orthogonality | Linear Algebra | MathAtlas',
  description:
    'The dot product measures how well two vectors line up, and zero means a right angle. Drag vectors to see the dot product three ways, drop a vector onto a plane, run Gram–Schmidt step by step, factor a matrix as A = QR, and watch classical Gram–Schmidt lose orthogonality on ill-conditioned matrices.',
};

const LINK = 'text-primary underline underline-offset-2';

export default function OrthogonalityPage() {
  return (
    <LinearAlgebraPageLayout slug="orthogonality">
      <PageHeader title="Orthogonality" theme="indigo">
        <p>
          The dot product of two vectors measures how well they line up: positive when they point the same way, negative when they point apart, and zero exactly when
          they meet at a right angle. Right angles make everything easier. The closest point is found by dropping a perpendicular, and coordinates in a basis of
          perpendicular unit vectors are just dot products.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="Shadows and Right Angles"
          theme="indigo"
          description={
            <p>
              Drag u and v and watch the dot product computed three ways, always agreeing; swing v past the right angle and see its sign change. Then switch to 3D and
              drop a vector onto a plane.
            </p>
          }
        />
        <ShadowsAndRightAngles />
        <DeepDive title="The dot product, Cauchy–Schwarz and orthogonal complements" accentColor="indigo">
          <p>
            <strong>Two formulas, one number.</strong> The dot product is defined by coordinates, u·v = u<sub>1</sub>v<sub>1</sub> + u<sub>2</sub>v<sub>2</sub> + … +
            u<sub>n</sub>v<sub>n</sub>, and v·v = |v|² is the squared length. Expanding |u − v|² = (u − v)·(u − v) gives |u|² + |v|² − 2u·v, while the law of
            cosines for the triangle with sides u, v and u − v says |u − v|² = |u|² + |v|² − 2|u||v| cos θ. Comparing the two, u·v = |u||v| cos θ. So the
            coordinate formula, which is easy to compute, also measures the angle, which is what we care about. In ℝⁿ, where nobody can draw the angle, this formula
            is taken as its definition.
          </p>
          <p>
            <strong>Cauchy–Schwarz.</strong> Since |cos θ| ≤ 1, every pair of vectors satisfies |u·v| ≤ |u||v|, with equality exactly when one is a multiple of the
            other. A proof that needs no pictures: the quadratic |u + tv|² = |u|² + 2t(u·v) + t²|v|² is never negative, so its discriminant 4(u·v)² − 4|u|²|v|² is at
            most zero. The inequality is what makes cos θ = u·v / (|u||v|) a legitimate cosine in any number of dimensions, and it gives the triangle inequality
            |u + v| ≤ |u| + |v|.
          </p>
          <p>
            <strong>Orthogonal complements.</strong> Vectors are <em>orthogonal</em> when u·v = 0. Everything orthogonal to a subspace S forms another subspace, its
            orthogonal complement S<sup>⊥</sup>; in ℝ³ the complement of a plane through the origin is its normal line, and the dimensions always add up to n. Every
            vector splits in exactly one way as a part in S plus a part in S<sup>⊥</sup>, and the part in S is the projection. The row space and null space of a
            matrix are orthogonal complements: Ax = 0 says x is perpendicular to every row. See also{' '}
            <Link href="/linear-algebra/rank-and-null-space" className={LINK}>
              Rank and Null Space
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
          title="Gram–Schmidt, Step by Step"
          theme="indigo"
          description={
            <p>
              Press Play or Step to turn three vectors into three perpendicular unit vectors, one shadow at a time. Try the Nearly dependent and Dependent presets,
              or switch to the plane and drag a<sub>2</sub> while it runs.
            </p>
          }
        />
        <GramSchmidtSteps />
        <DeepDive title="Projections, and why orthonormal bases are so convenient" accentColor="indigo">
          <p>
            <strong>Onto a line.</strong> The closest point to v on the line through u is p = (u·v / u·u) u. The coefficient is forced by asking the error to be
            perpendicular: (v − cu)·u = 0 gives c = u·v / u·u. When u is a unit vector q, this is just (q·v) q, the shadow drawn in the demos.
          </p>
          <p>
            <strong>Onto a subspace.</strong> If the columns of A are independent and span S, the closest point to v in S is p = Ax̂, where the error v − Ax̂ is
            perpendicular to every column: Aᵀ(v − Ax̂) = 0. Solving gives x̂ = (AᵀA)⁻¹Aᵀv and p = Pv with P = A(AᵀA)⁻¹Aᵀ. This P is symmetric and satisfies P² = P
            (projecting twice changes nothing). Why is the perpendicular foot the <em>closest</em> point? For any other point w of S, v − w = (v − p) + (p − w) with
            the first part perpendicular to S and the second in S, so by Pythagoras |v − w|² = |v − p|² + |p − w|², which is smallest when w = p. This is the
            closest point theorem, and it is the engine of{' '}
            <Link href="/linear-algebra/least-squares" className={LINK}>
              Least Squares
            </Link>
            .
          </p>
          <p>
            <strong>Orthonormal bases.</strong> If q<sub>1</sub>, …, q<sub>k</sub> are perpendicular unit vectors spanning S, then AᵀA becomes QᵀQ = I and every
            formula above collapses: the projection is p = (q<sub>1</sub>·v)q<sub>1</sub> + … + (q<sub>k</sub>·v)q<sub>k</sub>, and P = QQᵀ. Coordinates in such a
            basis need no equations solved at all, only dot products. That is why Fourier series are so useful: sines and cosines of different frequencies are
            orthogonal functions, so each Fourier coefficient is a single dot product (an integral). See also{' '}
            <Link href="/fourier/fourier-series" className={LINK}>
              Fourier: Fourier series
            </Link>
            .
          </p>
          <p>
            <strong>Gram–Schmidt.</strong> Given independent vectors a<sub>1</sub>, …, a<sub>n</sub>, set q<sub>1</sub> = a<sub>1</sub>/|a<sub>1</sub>|; then for each
            later a<sub>j</sub>, subtract its projections onto q<sub>1</sub>, …, q<sub>j−1</sub> and scale what is left to length 1. By construction the first j q’s
            span the same space as the first j a’s. If some remainder is zero, a<sub>j</sub> was a combination of the earlier vectors and contributes nothing new. The
            process is named after Jørgen Pedersen Gram (1883) and Erhard Schmidt (1907), though it appears earlier in work of Pierre-Simon Laplace.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="A = QR, and Why Algorithms Matter"
          theme="indigo"
          description={
            <p>
              Type a matrix and press Play to watch R stretch and shear the frame and Q turn it onto A’s columns; pick an entry of R to see the shadow it measures.
              Then open the second tab and slide towards harder matrices.
            </p>
          }
        />
        <QRAndAlgorithms />
        <DeepDive title="QR, orthogonal matrices and Householder reflections" accentColor="indigo">
          <p>
            <strong>A = QR.</strong> Write each a<sub>j</sub> in terms of the q’s that Gram–Schmidt produced: a<sub>j</sub> = r<sub>1j</sub>q<sub>1</sub> + … +
            r<sub>jj</sub>q<sub>j</sub> with r<sub>ij</sub> = q<sub>i</sub>·a<sub>j</sub>. Only q<sub>1</sub>, …, q<sub>j</sub> appear, so the matrix R of
            coefficients is upper triangular, and A = QR. Solving Ax = b becomes Rx = Qᵀb, solved by back substitution, and least-squares problems are solved the
            same way without ever forming AᵀA.
          </p>
          <p>
            <strong>Orthogonal matrices.</strong> A square Q with QᵀQ = I has Q⁻¹ = Qᵀ, and it preserves dot products: (Qx)·(Qy) = xᵀQᵀQy = x·y. So it keeps every
            length and every angle; it moves space rigidly. Since det(Qᵀ)det(Q) = 1, det Q = ±1: +1 for a rotation, −1 when a reflection is involved. In 3D every
            rotation turns about some axis, which the first tab reports.
          </p>
          <p>
            <strong>Why software does not use Gram–Schmidt as written.</strong> Classical Gram–Schmidt takes each shadow from the original a<sub>j</sub>; rounding
            errors in earlier q’s are never corrected, and on an ill-conditioned matrix the computed q’s stop being perpendicular. Modified Gram–Schmidt takes each
            shadow from what is left so far, which is the same in exact arithmetic but much better in floating point: Åke Björck showed in 1967 that its loss of
            orthogonality stays within a modest multiple of u·κ(A), where κ(A) is the condition number. Alston Householder’s method (1958) instead builds Q from
            reflections, each a mirror chosen to zero a column below the diagonal; products of reflections are exactly orthogonal up to rounding, so Q stays
            orthonormal to about 10⁻¹⁶ however badly conditioned A is. That is what LAPACK and NumPy use.
          </p>
          <p>
            <strong>The QR algorithm.</strong> Factor A = QR, multiply back in the other order to get RQ, and repeat: the matrices converge (with suitable shifts,
            very fast) to a triangular, or nearly triangular, form with the eigenvalues on the diagonal. John Francis and Vera Kublanovskaya found it independently around 1961, and it is
            often listed among the top algorithms of the twentieth century; it is how computers find eigenvalues. See also{' '}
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

      <SummaryCard title="Key Takeaways" theme="indigo">
        <ul className="list-disc space-y-2 pl-5">
          <li>u·v = |u||v| cos θ: positive, zero or negative as the angle is acute, right or obtuse.</li>
          <li>The closest point in a subspace is the projection, and the error is perpendicular to the subspace.</li>
          <li>Gram–Schmidt turns any basis into an orthonormal one, and recording its coefficients gives A = QR.</li>
          <li>Orthogonal matrices keep lengths and angles; Householder’s reflections compute them reliably, classical Gram–Schmidt does not.</li>
        </ul>
      </SummaryCard>
    </LinearAlgebraPageLayout>
  );
}
