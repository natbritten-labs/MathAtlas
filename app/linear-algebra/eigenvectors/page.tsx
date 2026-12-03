import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { LinearAlgebraPageLayout } from '@/components/LinearAlgebra/LinearAlgebraPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { HuntForThem } from '@/components/LinearAlgebra/Eigen/HuntForThem';
import { CharPolynomial } from '@/components/LinearAlgebra/Eigen/CharPolynomial';
import { RepeatedMultiplication } from '@/components/LinearAlgebra/Eigen/RepeatedMultiplication';

export const metadata: Metadata = {
  title: 'Eigenvectors and Eigenvalues | Linear Algebra | MathAtlas',
  description:
    'Most vectors are knocked off their line by a matrix; an eigenvector stays on it, only scaled by its eigenvalue λ. Hunt for eigenvectors by dragging, find them from the characteristic polynomial det(A − λI) = 0, and watch repeated multiplication slide towards them, or spiral when the eigenvalues are complex.',
};

const LINK = 'text-primary underline underline-offset-2';

export default function EigenvectorsPage() {
  return (
    <LinearAlgebraPageLayout slug="eigenvectors">
      <PageHeader title="Eigenvectors and Eigenvalues" theme="indigo">
        <p>
          A matrix knocks almost every vector off its line. A few special directions survive: there the matrix only stretches, shrinks or flips, Av = λv, and
          the factor λ is the eigenvalue. Find them by hand, by algebra, and by watching where repeated multiplication goes.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="Hunt for Them"
          theme="indigo"
          description={
            <p>
              Drag v round the circle until Av lands on v’s line and the line lights up yellow; the plot beneath shows the turn reaching zero there. Then try the
              rotation, which has no such line, and the shear, which has only one.
            </p>
          }
        />
        <HuntForThem />
        <DeepDive title="Eigenvectors, eigenspaces, and how to find them" accentColor="indigo">
          <p>
            <strong>The definition.</strong> A non-zero vector v is an <em>eigenvector</em> of the square matrix A if Av = λv for some number λ, its{' '}
            <em>eigenvalue</em>. Geometrically, A maps the line through v to itself, scaling it by λ: stretching if λ &gt; 1, shrinking if 0 &lt; λ &lt; 1,
            flipping if λ &lt; 0, and crushing it to the origin if λ = 0. Any non-zero multiple of an eigenvector is another one, so it is really the direction
            that matters. All the eigenvectors for one λ, together with 0, form a subspace, the <em>eigenspace</em> of λ: a line in the first demo, or the whole
            plane when A is a multiple of the identity.
          </p>
          <p>
            <strong>Why det(A − λI) = 0.</strong> Rewrite Av = λv as (A − λI)v = 0. A non-zero v solving this exists exactly when A − λI crushes some direction,
            that is, when it has a non-trivial null space, and for a square matrix that happens exactly when its determinant is zero. So the eigenvalues are the
            roots of det(A − λI) = 0, and once λ is known, its eigenvectors are the null space of A − λI, found by elimination. For an n × n matrix,
            det(A − λI) is a polynomial of degree n, so there are at most n eigenvalues. See also{' '}
            <Link href="/linear-algebra/rank-and-null-space" className={LINK}>
              Rank and Null Space
            </Link>{' '}
            and{' '}
            <Link href="/linear-algebra/determinants" className={LINK}>
              Determinants
            </Link>
            .
          </p>
          <p>
            <strong>The name.</strong> “Eigen” is German for “own” or “characteristic”: an eigenvector is a direction the matrix keeps as its own. David Hilbert
            used the word Eigenwert (eigenvalue) in his work on integral equations in 1904, and the half-translated English words followed. Older books say
            “characteristic value” or “latent root”.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="The Characteristic Polynomial"
          theme="indigo"
          description={
            <p>
              Slide λ (or drag along the parabola) and watch the shaded area beside it, which is the parabola’s height: at a root the grid collapses onto a line
              and the yellow direction is the eigenvector. Pick Rotation to see the parabola lift off the axis and the roots move into the complex plane.
            </p>
          }
        />
        <CharPolynomial />
        <DeepDive title="Complex eigenvalues, trace and determinant, Cayley–Hamilton" accentColor="indigo">
          <p>
            <strong>The 2 × 2 formula.</strong> For A with rows (a, b) and (c, d), det(A − λI) = (a − λ)(d − λ) − bc = λ² − (a + d)λ + (ad − bc). The middle
            coefficient is the trace and the last the determinant, so the eigenvalues are λ = (tr A ± √(tr A² − 4 det A)) / 2. Writing the polynomial as (λ −
            λ<sub>1</sub>)(λ − λ<sub>2</sub>) and comparing coefficients gives λ<sub>1</sub> + λ<sub>2</sub> = tr A and λ<sub>1</sub>λ<sub>2</sub> = det A. The
            same holds for n × n matrices: the eigenvalues, counted with multiplicity, add up to the trace and multiply to the determinant.
          </p>
          <p>
            <strong>Complex pairs mean rotation.</strong> When the discriminant is negative the roots are a ± bi, and because the polynomial has real
            coefficients they always come as a conjugate pair. No real vector satisfies Av = λv then, but the matrix is not lawless: in a suitable basis it
            becomes |λ| times a rotation by the angle of λ, the matrix with rows (a, −b) and (b, a). Rotation by θ itself has eigenvalues cos θ ± i sin θ, of
            size 1. This is the bridge to the third demo, and to the complex eigenvectors met in{' '}
            <Link href="/quantum" className={LINK}>
              Quantum Mechanics and Computing
            </Link>
            .
          </p>
          <p>
            <strong>Cayley–Hamilton.</strong> Every square matrix satisfies its own characteristic polynomial: for 2 × 2 matrices, A² − (tr A)A + (det A)I = 0.
            Arthur Cayley stated the theorem in 1858, checked it for 2 × 2 matrices and said he had verified the 3 × 3 case. William Rowan Hamilton had proved a
            version earlier for linear functions of quaternions, and Ferdinand Georg Frobenius gave the first general proof in 1878. It means Aⁿ, and so every
            power of A, is a combination of I, A, …, Aⁿ⁻¹.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Where Repeated Multiplication Goes"
          theme="indigo"
          description={
            <p>
              Press Play to multiply the white start point by A again and again, and drag it to start elsewhere. Try each preset and the phase portrait: the
              orbits slide onto a yellow eigen-direction when the eigenvalues are real and spiral when they are complex.
            </p>
          }
        />
        <RepeatedMultiplication />
        <DeepDive title="Defective matrices, Jordan form, and where eigenvalues matter" accentColor="indigo">
          <p>
            <strong>Why orbits line up.</strong> If v<sub>1</sub> and v<sub>2</sub> are eigenvectors, write the start as{' '}
            <span className="whitespace-nowrap">
              x<sub>0</sub> = c<sub>1</sub>v<sub>1</sub> + c<sub>2</sub>v<sub>2</sub>
            </span>
            . Then{' '}
            <span className="whitespace-nowrap">
              A<sup>k</sup>x<sub>0</sub> = c<sub>1</sub>λ<sub>1</sub><sup>k</sup>v<sub>1</sub> + c<sub>2</sub>λ<sub>2</sub><sup>k</sup>v<sub>2</sub>
            </span>
            : each part is simply multiplied by its own eigenvalue. The part with the larger |λ| wins in the long run, so orbits line up
            with its eigenvector, and every orbit dies away exactly when every |λ| &lt; 1. That is why eigenvalues decide stability, whether of a population
            model, a numerical method or a vibrating bridge. Doing this systematically is diagonalisation, the subject of{' '}
            <Link href="/linear-algebra/change-of-basis" className={LINK}>
              Change of Basis
            </Link>
            ; Google’s PageRank is the same idea run on the web’s link matrix (see{' '}
            <Link href="/linear-algebra/markov-and-pagerank" className={LINK}>
              Markov Chains and PageRank
            </Link>
            ).
          </p>
          <p>
            <strong>Not enough eigenvectors.</strong> The shear with rows (1, 1) and (0, 1) has characteristic polynomial (λ − 1)², so λ = 1 is a root twice
            (its <em>algebraic multiplicity</em> is 2), yet A − I crushes only one line, so its eigenspace has dimension 1 (its{' '}
            <em>geometric multiplicity</em>). Such a matrix is called <em>defective</em>, and no basis of eigenvectors exists. The geometric multiplicity is always at least 1 and at most the
            algebraic one. A random matrix is almost never defective, but the boundary case appears in the morph of the third demo, at the moment the two real
            eigenvalues meet and turn complex.
          </p>
          <p>
            <strong>Jordan form.</strong> Every square matrix (allowing complex numbers) is similar to a <em>Jordan form</em>: block diagonal, with each block
            having one eigenvalue on its diagonal and 1s just above it. A diagonalisable matrix has only 1 × 1 blocks; the shear is already a single 2 × 2 Jordan
            block. Powers of a Jordan block grow like k·λ<sup>k</sup> rather than λ<sup>k</sup>, which is the mark a missing eigenvector leaves on an orbit.
            The continuous version, x′ = Ax, has the same story with e<sup>λt</sup> in place of λ<sup>k</sup>: see also{' '}
            <Link href="/diff-equations/phase-portraits" className={LINK}>
              Differential Equations: phase portraits
            </Link>
            , and, for the perpendicular eigenvectors of symmetric matrices and the vibration modes they describe,{' '}
            <Link href="/linear-algebra/symmetric-matrices" className={LINK}>
              Symmetric Matrices
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="indigo">
        <ul className="list-disc space-y-2 pl-5">
          <li>An eigenvector keeps its line: Av = λv, with the eigenvalue λ as the stretch factor.</li>
          <li>The eigenvalues are the roots of det(A − λI) = 0, and the eigenvectors are the null space of A − λI.</li>
          <li>The eigenvalues add up to the trace and multiply to the determinant; complex pairs mean rotation.</li>
          <li>Repeated multiplication is ruled by the eigenvalues: |λ| &lt; 1 shrinks, |λ| &gt; 1 grows.</li>
        </ul>
      </SummaryCard>
    </LinearAlgebraPageLayout>
  );
}
