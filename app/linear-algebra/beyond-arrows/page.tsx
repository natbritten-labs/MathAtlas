import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { LinearAlgebraPageLayout } from '@/components/LinearAlgebra/LinearAlgebraPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { DifferentiationMatrix } from '@/components/LinearAlgebra/Beyond/DifferentiationMatrix';
import { FourierProjection } from '@/components/LinearAlgebra/Beyond/FourierProjection';
import { QubitStates } from '@/components/LinearAlgebra/Beyond/QubitStates';

export const metadata: Metadata = {
  title: 'Beyond Arrows | Linear Algebra | MathAtlas',
  description:
    'Anything you can add and scale is a vector. Differentiate polynomials with a matrix, see a Fourier series as projection onto perpendicular waves, and measure a qubit by projecting its state vector.',
};

const LINK = 'text-primary underline underline-offset-2';

export default function BeyondArrowsPage() {
  return (
    <LinearAlgebraPageLayout slug="beyond-arrows">
      <PageHeader title="Beyond Arrows" theme="indigo">
        <p>
          Nothing in linear algebra needs the vectors to be arrows. Polynomials, sound waves and quantum states can all be added and scaled by the same rules, so
          everything in this module applies to them: differentiation becomes a matrix, a Fourier series becomes a list of coordinates, and measuring a qubit becomes a
          projection.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="Differentiation Is a Matrix"
          theme="indigo"
          description={
            <p>
              Set the coefficients of a polynomial and watch the matrix D turn its coefficient vector into the derivative’s. Press Apply D again until the vector reaches
              zero, then switch to Legendre coordinates to see the same polynomial in a different basis.
            </p>
          }
        />
        <DifferentiationMatrix />
        <DeepDive title="What counts as a vector" accentColor="indigo">
          <p>
            <strong>The rules.</strong> A vector space is a set V with an addition and a scaling by numbers such that addition is commutative and associative, there is
            a zero vector and every vector has a negative, and scaling behaves as expected: 1·v = v, a(bv) = (ab)v, a(u + v) = au + av and (a + b)v = av + bv. Nothing
            else is asked. Giuseppe Peano wrote these axioms down in 1888, in his <em>Calcolo geometrico</em>, and noticed that functions satisfy them as well as arrows
            do. Every theorem proved from the axioms alone (bases, dimension, rank, eigenvalues) then holds for every example at once.
          </p>
          <p>
            <strong>Examples.</strong> Polynomials of degree at most n form a space of dimension n + 1, with basis 1, x, …, xⁿ. The m × n matrices form a space of
            dimension mn. The solutions of the differential equation y″ + y = 0 form a space of dimension 2 with basis sin x and cos x: any sum or multiple of solutions
            is a solution, and every solution is a sin x + b cos x. All polynomials, or all continuous functions on an interval, form spaces with no finite basis:
            their dimension is infinite.
          </p>
          <p>
            <strong>Differentiation.</strong> The derivative of a sum is the sum of the derivatives and (cp)′ = cp′, so d/dx is a linear map, and on polynomials of
            degree at most 4 it is the 5 × 5 matrix in the demo. It lowers the degree by one, so D⁵ = 0: D is <em>nilpotent</em>. If Dp = λp with λ ≠ 0, the two sides
            would have different degrees, so 0 is the only eigenvalue and the constants (its null space) are the only eigenvectors. Among all differentiable functions
            things change: (e<sup>λx</sup>)′ = λe<sup>λx</sup>, so every number λ is an eigenvalue of d/dx, with eigenvector e<sup>λx</sup>. That is why exponentials
            run through the theory of linear differential equations; see also{' '}
            <Link href="/diff-equations/second-order" className={LINK}>
              Second-Order Equations
            </Link>
            .
          </p>
          <p>
            <strong>Change of basis.</strong> The matrix B whose columns are the Legendre polynomials written in powers of x converts coordinates, exactly as in{' '}
            <Link href="/linear-algebra/change-of-basis" className={LINK}>
              Change of Basis
            </Link>
            , and B⁻¹DB is the same map D written in Legendre coordinates. It looks different (its entries are the odd numbers 1, 3, 5, 7, because
            P<sub>k</sub>′ = (2k − 1)P<sub>k−1</sub> + (2k − 5)P<sub>k−3</sub> + …), but it is still strictly upper-triangular, with the same eigenvalues and the same
            rank.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Fourier Series as Projection"
          theme="indigo"
          description={
            <p>
              Choose a target or draw your own, then slide N to keep more waves and watch the shaded error shrink. Pick a single wave below to see its coefficient computed
              as one dot product.
            </p>
          }
        />
        <FourierProjection />
        <DeepDive title="Lengths and angles for functions" accentColor="indigo">
          <p>
            <strong>An inner product.</strong> For arrows, u · v = u<sub>1</sub>v<sub>1</sub> + … + u<sub>n</sub>v<sub>n</sub>. For functions on [−π, π] the natural
            analogue replaces the sum over coordinates by an integral over x: ⟨f, g⟩ = ∫ f(x) g(x) dx. It has every property the dot product has (symmetric, linear in
            each slot, ⟨f, f⟩ &gt; 0 unless f = 0), so functions get lengths ‖f‖ = √⟨f, f⟩ and angles. With it, the waves 1, cos x, sin x, cos 2x, sin 2x, … are
            mutually perpendicular: ∫ sin(jx) sin(kx) dx = 0 for j ≠ k, and similarly for the other pairs, while ⟨cos kx, cos kx⟩ = ⟨sin kx, sin kx⟩ = π.
          </p>
          <p>
            <strong>Fourier series are coordinates.</strong> In{' '}
            <Link href="/linear-algebra/orthogonality" className={LINK}>
              Orthogonality
            </Link>
            , the coordinate of a vector along a perpendicular basis vector q is (v · q)/(q · q). Here the same formula gives b<sub>k</sub> = ⟨f, sin kx⟩/π and
            a<sub>k</sub> = ⟨f, cos kx⟩/π, and the partial sum S<sub>N</sub> is the projection of f onto the space spanned by the first 2N + 1 waves: the closest
            function in that space. Because the waves are perpendicular, Pythagoras gives Parseval’s identity: ‖f‖² = 2πa<sub>0</sub>² + π Σ (a<sub>k</sub>² +
            b<sub>k</sub>²), and the squared error ‖f − S<sub>N</sub>‖² is ‖f‖² minus the terms kept. The square wave gives b<sub>k</sub> = 4/(kπ) for odd k.
          </p>
          <p>
            <strong>Completeness.</strong> The error tends to 0 for every square-integrable f: the waves form a complete orthogonal basis, which makes the space of such
            functions a Hilbert space, an infinite-dimensional space where projections, Pythagoras and coordinates all still work. Convergence in this squared-length
            sense does not mean the graphs converge everywhere: near a jump the partial sums overshoot by about 8.95% of the jump however many terms you keep. This was
            first noticed by Henry Wilbraham in 1848 and is named after J. Willard Gibbs, who described it in 1899.
          </p>
          <p>
            <strong>History.</strong> Joseph Fourier claimed in his 1807 memoir on heat, and in <em>Théorie analytique de la chaleur</em> (1822), that any function can
            be written as a sum of sines and cosines, a claim that took the rest of the century to make precise. Adrien-Marie Legendre introduced his polynomials in
            1782; they are exactly what Gram–Schmidt produces from 1, x, x², … with ⟨p, q⟩ = ∫₋₁¹ p q dx, which is how the first demo computes them, in exact
            fractions. See also the{' '}
            <Link href="/fourier/fourier-series" className={LINK}>
              Fourier module
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Quantum States Are Vectors"
          theme="indigo"
          description={
            <p>
              Drag the state arrow and turn the measurement basis: the probabilities are the squared lengths of the two projections. Apply gates, then measure 1000 times
              and compare the counts with the prediction.
            </p>
          }
        />
        <QubitStates />
        <DeepDive title="Linear algebra underneath quantum mechanics" accentColor="indigo">
          <p>
            <strong>States.</strong> The state of a quantum system is a unit vector in a complex vector space; a qubit lives in ℂ², written α|0⟩ + β|1⟩ with |α|² +
            |β|² = 1. Paul Dirac’s bra–ket notation (|ψ⟩ for a vector, ⟨φ|ψ⟩ for an inner product) dates from 1939, and John von Neumann’s{' '}
            <em>Mathematical Foundations of Quantum Mechanics</em> (1932) put the whole theory on Hilbert spaces. Multiplying a state by a complex number of size 1
            changes nothing measurable, so physically a state is a line through the origin, not a single arrow.
          </p>
          <p>
            <strong>Measurement.</strong> Measuring in a perpendicular basis b<sub>0</sub>, b<sub>1</sub> gives outcome i with probability |⟨b<sub>i</sub>|ψ⟩|², the
            squared length of the projection onto b<sub>i</sub> (the Born rule), and the probabilities add to 1 by Pythagoras. A measurable quantity is a Hermitian
            matrix (the complex version of a symmetric matrix): its eigenvalues are the values a measurement can return, and its perpendicular eigenvectors are the
            basis being measured in. This is the spectral theorem of{' '}
            <Link href="/linear-algebra/symmetric-matrices" className={LINK}>
              Symmetric Matrices
            </Link>{' '}
            at work.
          </p>
          <p>
            <strong>Gates.</strong> Between measurements a closed system evolves by a unitary matrix U, one with U*U = I (U* is the conjugate transpose). Unitary
            matrices are the complex rotations and reflections: they keep lengths, so a unit vector stays a unit vector and the probabilities still add to 1. X swaps
            the amplitudes, Z flips the sign of β, and the Hadamard gate H is a reflection that turns |0⟩ into the even mixture |+⟩. See also{' '}
            <Link href="/quantum/gates" className={LINK}>
              Quantum Gates
            </Link>
            , the{' '}
            <Link href="/quantum/bloch-sphere" className={LINK}>
              Bloch sphere
            </Link>{' '}
            for complex states, and{' '}
            <Link href="/cryptography/the-quantum-threat" className={LINK}>
              The Quantum Threat
            </Link>
            .
          </p>
          <p>
            <strong>Across the atlas.</strong> The same ideas keep returning in other modules: eigenvectors of a covariance matrix in{' '}
            <Link href="/machine-learning/pca" className={LINK}>
              PCA
            </Link>
            , the eigenvalues of a graph’s adjacency matrix in{' '}
            <Link href="/graph-theory/spectral" className={LINK}>
              Spectral Graph Theory
            </Link>
            , groups acting by matrices in{' '}
            <Link href="/representation-theory" className={LINK}>
              Representation Theory
            </Link>
            , and short vectors in lattices in{' '}
            <Link href="/cryptography/lattices" className={LINK}>
              Lattice Cryptography
            </Link>
            . Whenever something can be added and scaled, the whole of linear algebra comes with it.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="indigo">
        <ul className="list-disc space-y-2 pl-5">
          <li>Anything that can be added and scaled by the usual rules is a vector, and all of linear algebra applies to it.</li>
          <li>On polynomials, differentiation is a matrix whose only eigenvalue is 0; some power of it is the zero matrix.</li>
          <li>With ⟨f, g⟩ = ∫ f g, sines and cosines are perpendicular, and Fourier coefficients are projections onto them.</li>
          <li>A qubit is a unit vector: measurement probabilities are squared projections, and gates are unitary matrices.</li>
        </ul>
      </SummaryCard>
    </LinearAlgebraPageLayout>
  );
}
