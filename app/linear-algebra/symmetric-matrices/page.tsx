import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { LinearAlgebraPageLayout } from '@/components/LinearAlgebra/LinearAlgebraPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { CirclesToEllipses } from '@/components/LinearAlgebra/Symmetric/CirclesToEllipses';
import { BowlsAndSaddles } from '@/components/LinearAlgebra/Symmetric/BowlsAndSaddles';
import { NormalModes } from '@/components/LinearAlgebra/Symmetric/NormalModes';

export const metadata: Metadata = {
  title: 'Symmetric Matrices | Linear Algebra | MathAtlas',
  description:
    'A symmetric matrix has real eigenvalues and perpendicular eigenvectors: it turns, stretches along perpendicular axes, and turns back. Watch A = QΛQᵀ turn a circle into an ellipse, tell bowls from saddles with three tests that agree, and set a chain of masses and springs vibrating in its normal modes.',
};

const LINK = 'text-primary underline underline-offset-2';

export default function SymmetricMatricesPage() {
  return (
    <LinearAlgebraPageLayout slug="symmetric-matrices">
      <PageHeader title="Symmetric Matrices" theme="indigo">
        <p>
          A matrix is symmetric when it equals its own transpose, A = Aᵀ: the entry in row i, column j matches the one in row j, column i. Such matrices are
          everywhere, and they behave unusually well. Their eigenvalues are real, their eigenvectors are perpendicular, and every one of them simply stretches space
          along a set of perpendicular axes.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="Circles to Ellipses"
          theme="indigo"
          description={
            <p>
              Slide a, b and c and watch the unit circle become an ellipse whose axes are the yellow eigenvectors; press Play to see A = QΛQᵀ as a turn, a stretch and
              a turn back. Then switch to the non-symmetric contrast and watch the eigenvectors leave the axes.
            </p>
          }
        />
        <CirclesToEllipses />
        <DeepDive title="The spectral theorem" accentColor="indigo">
          <p>
            <strong>Statement.</strong> Every real symmetric n × n matrix A can be written A = QΛQᵀ, where Q is an orthogonal matrix (its columns q<sub>1</sub>, …,
            q<sub>n</sub> are perpendicular unit vectors) and Λ is diagonal with the eigenvalues λ<sub>1</sub>, …, λ<sub>n</sub>, all real. Equivalently, A =
            λ<sub>1</sub>q<sub>1</sub>q<sub>1</sub>ᵀ + … + λ<sub>n</sub>q<sub>n</sub>q<sub>n</sub>ᵀ: a sum of stretches along perpendicular lines. Reading right to
            left, Qᵀ turns the eigenvectors onto the coordinate axes, Λ stretches along each axis, and Q turns them back. In the plane, Q can always be chosen to be a
            rotation, which is what the demo animates.
          </p>
          <p>
            <strong>Why the eigenvalues are real.</strong> Suppose Ax = λx with x possibly complex, and let x<sup>H</sup> be its conjugate transpose. Then
            x<sup>H</sup>Ax = λ x<sup>H</sup>x. The right side has x<sup>H</sup>x = |x<sub>1</sub>|² + … + |x<sub>n</sub>|², a positive real number. The left side is
            real too, because it equals its own complex conjugate: taking the conjugate transpose of the 1 × 1 number x<sup>H</sup>Ax gives x<sup>H</sup>A<sup>H</sup>x,
            and A<sup>H</sup> = Aᵀ = A for a real symmetric matrix. So λ is a real number divided by a positive one, and is real.
          </p>
          <p>
            <strong>Why the eigenvectors are perpendicular.</strong> If Au = λu and Av = μv with λ ≠ μ, then λ(u·v) = (Au)·v = uᵀAᵀv = uᵀAv = μ(u·v). So (λ −
            μ)(u·v) = 0, and u·v = 0. For a repeated eigenvalue, the eigenvectors fill a whole subspace, and an orthonormal basis can be chosen inside it (by
            Gram–Schmidt). A full proof that A always has enough eigenvectors goes by induction: take one unit eigenvector q, notice that A maps the plane (or
            hyperplane) perpendicular to q into itself, and repeat there.
          </p>
          <p>
            <strong>The contrast.</strong> Any 2 × 2 matrix maps the circle to an ellipse, but for a non-symmetric matrix the axes of that ellipse are not its
            eigenvectors. They are its <em>singular vectors</em>, and their lengths are the singular values σ<sub>1</sub> ≥ σ<sub>2</sub>. For a symmetric matrix the
            singular values are |λ<sub>1</sub>| and |λ<sub>2</sub>|, which is why the two pictures agree there. See also{' '}
            <Link href="/linear-algebra/singular-value-decomposition" className={LINK}>
              The Singular Value Decomposition
            </Link>{' '}
            and{' '}
            <Link href="/linear-algebra/eigenvectors" className={LINK}>
              Eigenvectors
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Bowls and Saddles"
          theme="indigo"
          description={
            <p>
              Slide a, b and c and watch the surface z = xᵀAx change between a bowl, a saddle and a trough as the signs of the eigenvalues change. Drag the ball on the
              contour map and let go to see a minimum and a saddle point.
            </p>
          }
        />
        <BowlsAndSaddles />
        <DeepDive title="Quadratic forms, definiteness, Sylvester and Cholesky" accentColor="indigo">
          <p>
            <strong>Quadratic forms.</strong> A symmetric matrix A defines the function xᵀAx; for A = [[a, b], [b, c]] this is ax² + 2bxy + cy². In the eigenvector
            coordinates y = Qᵀx it becomes λ<sub>1</sub>y<sub>1</sub>² + … + λ<sub>n</sub>y<sub>n</sub>², with no cross terms at all, so its shape is decided by the
            signs of the eigenvalues. A is <em>positive definite</em> when xᵀAx &gt; 0 for every x ≠ 0 (all λ &gt; 0, a bowl), <em>positive semi-definite</em> when
            xᵀAx ≥ 0 (all λ ≥ 0, possibly a trough), and <em>indefinite</em> when it takes both signs (a saddle); the negative versions are the same upside down.
          </p>
          <p>
            <strong>Sylvester’s criterion.</strong> A is positive definite exactly when all its leading principal minors are positive: the determinants of the top-left
            1 × 1, 2 × 2, …, n × n blocks. For a 2 × 2 matrix these are a and ac − b². No eigenvalues are needed. (Semi-definiteness needs care: the leading minors can
            all be zero for a matrix such as [[0, 0], [0, −1]], which is not positive semi-definite, so there one must check every principal minor.)
          </p>
          <p>
            <strong>Cholesky.</strong> A positive definite matrix factors as A = LLᵀ with L lower triangular and a positive diagonal, a kind of square root. The
            algorithm works column by column and needs a square root of a positive number at each step; it breaks down exactly when A is not positive definite, which
            makes it the cheapest practical test. It is also the fastest way to solve Ax = b when A is positive definite, which is why it sits inside so much numerical
            software. It is named after André-Louis Cholesky, a French military officer and surveyor; the method was published after his death in the First World
            War.
          </p>
          <p>
            <strong>Sylvester’s law of inertia</strong> (James Joseph Sylvester, 1852). Change coordinates by any invertible matrix S, replacing A by SᵀAS, and the
            numbers of positive, negative and zero eigenvalues stay the same, even though the eigenvalues themselves change. So “bowl”, “saddle” and “trough” are
            properties of the form, not of the coordinates used to describe it. The same test decides whether a critical point of a function of several variables is a
            minimum, maximum or saddle, with A the matrix of second derivatives (the Hessian). See also{' '}
            <Link href="/optimization/nonlinear-optimization" className={LINK}>
              Optimization: nonlinear optimization
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Normal Modes of a Chain"
          theme="indigo"
          description={
            <p>
              Press a Mode button to see the chain swing in one pure shape, then pluck one mass or drag a few and press Play. However tangled the motion looks, each
              mode’s energy bar stays fixed.
            </p>
          }
        />
        <NormalModes />
        <DeepDive title="Where symmetric matrices appear" accentColor="indigo">
          <p>
            <strong>Normal modes.</strong> For n equal masses m joined by equal springs of stiffness k between two walls, Newton’s law is m x″ = −Kx, where K is k times
            the matrix with 2 on the diagonal and −1 beside it. K is symmetric because the spring between masses i and j pulls on each equally (Newton’s third law). Its
            eigenvectors v<sub>j</sub> are perpendicular, so in their coordinates the equations come apart into n separate oscillators, each obeying q″ = −ω² q.
            The solution from rest is x(t) = c<sub>1</sub> cos(ω<sub>1</sub>t) v<sub>1</sub> + … + c<sub>n</sub> cos(ω<sub>n</sub>t) v<sub>n</sub>, with each
            c<sub>j</sub> = v<sub>j</sub>·x(0). For this chain everything is known in closed form: ω<sub>j</sub>² = (k/m)(2 − 2 cos(jπ/(n + 1))), and mode j has mass i
            displaced in proportion to sin(ijπ/(n + 1)), a sampled sine wave. As n grows the chain becomes a vibrating string and these become its harmonics. See also{' '}
            <Link href="/diff-equations/pushing-back" className={LINK}>
              Resonance: Towers and Bridges
            </Link>
            .
          </p>
          <p>
            <strong>Covariance matrices and Hessians.</strong> The covariance matrix of a data set is symmetric and positive semi-definite; its eigenvectors are the
            main directions of the data, the idea behind principal component analysis (see{' '}
            <Link href="/linear-algebra/singular-value-decomposition" className={LINK}>
              The Singular Value Decomposition
            </Link>
            ). The Hessian of a smooth function is symmetric because mixed partial derivatives agree, and its definiteness classifies critical points, as in the
            second demo.
          </p>
          <p>
            <strong>Quantum observables.</strong> In quantum mechanics, measurable quantities are represented by Hermitian matrices (the complex version of
            symmetric, A = A<sup>H</sup>). The spectral theorem is what guarantees that measurement outcomes, the eigenvalues, are real numbers, and that the states
            with definite outcomes are perpendicular. See also{' '}
            <Link href="/quantum-mechanics/measurement" className={LINK}>
              Measurement
            </Link>
            .
          </p>
          <p>
            <strong>History.</strong> Augustin-Louis Cauchy proved in 1829 that the eigenvalues of a symmetric matrix are real, in work on the axes of quadric surfaces
            (ellipsoids, hyperboloids), where finding the principal axes is exactly diagonalising a symmetric matrix. The word “spectrum” for the set of eigenvalues
            comes from David Hilbert’s work on integral equations in the early twentieth century; only later, with quantum mechanics, did it turn out that the spectra
            of certain operators are literally the spectral lines of atoms.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="indigo">
        <ul className="list-disc space-y-2 pl-5">
          <li>A symmetric matrix has real eigenvalues and perpendicular eigenvectors: A = QΛQᵀ, a turn, a stretch and a turn back.</li>
          <li>It maps the unit circle to an ellipse whose axes are its eigenvectors, with lengths |λ<sub>1</sub>| and |λ<sub>2</sub>|.</li>
          <li>The signs of the eigenvalues make xᵀAx a bowl, a saddle or a trough; Sylvester’s minors and Cholesky test this without eigenvalues.</li>
          <li>The eigenvectors of a vibrating system are its normal modes, they never trade energy, and the eigenvalues give their frequencies.</li>
        </ul>
      </SummaryCard>
    </LinearAlgebraPageLayout>
  );
}
