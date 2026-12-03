import React from 'react';
import type { Metadata } from 'next';
import { LanglandsPageLayout } from '@/components/Langlands/LanglandsPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { TorsionPoints } from '@/components/Langlands/GaloisReps/TorsionPoints';
import { FrobeniusMatrices } from '@/components/Langlands/GaloisReps/FrobeniusMatrices';
import { Congruences } from '@/components/Langlands/GaloisReps/Congruences';

export const metadata: Metadata = {
  title: 'Galois Representations | The Langlands Program | MathAtlas',
  description:
    'The symmetries of all algebraic numbers are too many to look at directly, so let them act on something small. The points of order ℓ on an elliptic curve form a grid, every prime p moves them by a 2 × 2 matrix, and the trace of that matrix is the point count aₚ — checked live, along with the congruences of Ramanujan’s τ.',
};

export default function GaloisRepresentationsPage() {
  return (
    <LanglandsPageLayout slug="galois-representations">
      <PageHeader title="Galois Representations" theme="violet">
        <p>
          The Galois group of all algebraic numbers is the central object of number theory, and far too big to look
          at directly. So let it act on something small. The points of order ℓ on an elliptic curve form a
          two-dimensional grid over the integers modulo ℓ; every symmetry of the algebraic numbers moves them by a
          2 × 2 matrix; and the matrix belonging to a prime p has trace a<sub>p</sub>. This is the Galois side of
          the Langlands correspondence.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="Points of Finite Order"
          theme="violet"
          description={
            <p>
              Tap two points of the grid to add them, and watch where their x-coordinates sit on the right. Then
              change n, and switch complex conjugation on and off to see one symmetry move both pictures at once.
            </p>
          }
        />
        <TorsionPoints />
        <DeepDive title="From Torsion Points to Matrices" accentColor="violet">
          <p>
            Over the complex numbers an elliptic curve E is a torus C/Λ, and the points P with nP = O are the n × n
            grid of fractions of the periods, so E[n] is a copy of (Z/n)² with n² points. Algebraically, their
            x-coordinates are the roots of the division polynomial ψ<sub>n</sub>, which has whole-number
            coefficients built from the curve: ψ₂² = 4x³ + b₂x² + 2b₄x + b₆ and ψ₃ = 3x⁴ + b₂x³ + 3b₄x² + 3b₆x + b₈.
            The demo passes each grid point through the Weierstrass ℘-function and, for n = 2 and 3, compares the
            result with the roots found from the polynomial.
          </p>
          <p>
            Because the torsion points have algebraic coordinates, every element of the Galois group of Q moves
            them, and because the addition law is given by rational formulas, it respects addition. That gives a
            homomorphism ρ from Gal(Q̄/Q) to GL₂(Z/n): a Galois representation. Complex conjugation is the one
            element that is easy to draw. On a lattice with a real period it fixes one basis direction and negates
            or shears the other, so its matrix has determinant −1. The other elements are just as real but have no
            such picture, which is why the next demo reaches them through primes instead.
          </p>
          <p>
            Taking n = ℓ, ℓ², ℓ³, … together gives the ℓ-adic Tate module and a representation into GL₂(Z
            <sub>ℓ</sub>), with entries in the ℓ-adic integers (see also the p-adic Numbers module). Serre’s open
            image theorem (1972) says that for a curve without complex multiplication the image modulo ℓ is all of
            GL₂(F<sub>ℓ</sub>) for all but finitely many primes ℓ; for the curve 37a it is everything for every ℓ.
          </p>
          <p>A Galois representation is a way of seeing a finite piece of an infinite group.</p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="A Matrix for Every Prime"
          theme="violet"
          description={
            <p>
              Step through the primes with ℓ = 2 or 3 and watch two separate computations agree, then press Play to
              drop every prime below 50,000 into its cell. Try the curve 11a with ℓ = 5, and 32a with any ℓ.
            </p>
          }
        />
        <FrobeniusMatrices />
        <DeepDive title="The Trace of Frobenius" accentColor="violet">
          <p>
            For a prime p that divides neither ℓ nor the conductor, the Galois group contains a Frobenius element at
            p, well defined up to conjugacy. It acts on E[ℓ] by a matrix whose characteristic polynomial is x² − a
            <sub>p</sub>x + p modulo ℓ: trace a<sub>p</sub>, determinant p. This is the precise sense in which a
            <sub>p</sub> is “the trace of Frobenius”. The same polynomial serves for every ℓ, which is what is meant
            by calling the ℓ-adic representations of E a compatible system.
          </p>
          <p>
            The second computation in the demo uses the torsion points themselves. GL₂(F₂) is the group S₃ of
            permutations of the three points of order 2, so the way ψ₂² factors modulo p is the cycle type of
            Frobenius, and a<sub>p</sub> is odd exactly when that cubic is irreducible. For ℓ = 3, the four roots
            of ψ₃ are the four lines through the origin of F₃², so the number of roots modulo p is the number of
            lines Frobenius preserves: two if x² − a<sub>p</sub>x + p has distinct roots modulo 3, none if it is
            irreducible, and one or four if it has a double root.
          </p>
          <p>
            Chebotarev’s density theorem says each conjugacy class of the image is hit by primes in proportion to
            its size. If the image is all of GL₂(F<sub>ℓ</sub>), the share of primes with trace t and determinant
            d is ℓ² + ℓ, ℓ² or ℓ² − ℓ divided by (ℓ² − 1)(ℓ² − ℓ), according to whether t² − 4d is a non-zero
            square, zero or a non-square. A curve with a rational point of order ℓ fails this visibly, since
            every Frobenius matrix then has eigenvalue 1. Mazur’s theorem (1977) lists the possible groups of
            rational torsion points: there are 15, with no point of order 11 and none of order above 12.
          </p>
          <p>
            The modularity theorem can be restated on this side: the two-dimensional Galois representation of an
            elliptic curve over Q comes from a modular form. Wiles’s strategy worked with Galois representations
            throughout. It starts from the representation modulo 3, which is known to be modular by the theorem of
            Langlands and Tunnell (using that GL₂(F₃) is a solvable group), and lifts modularity up the 3-adic
            tower.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Congruences Are Galois Representations"
          theme="violet"
          description={
            <p>
              Pick ℓ = 691, then 23, and tap cells to compare Ramanujan’s τ with a simple formula. Then choose 11
              or 13, where no formula exists, and watch the matrix map fill evenly instead.
            </p>
          }
        />
        <Congruences />
        <DeepDive title="Six Exceptional Primes" accentColor="violet">
          <p>
            Deligne attached a Galois representation to Ramanujan’s Δ as well: for every ℓ, a two-dimensional
            representation in which Frobenius at p has trace τ(p) and determinant p<sup>11</sup>. For most ℓ its
            image modulo ℓ is as large as possible. For exactly six primes it is not: ℓ = 2, 3, 5, 7, 23 and 691
            (Serre and Swinnerton-Dyer, 1973). Each exception is a classical congruence, and the demo checks the
            ones it states for every n in range; that is evidence, while the congruences themselves are theorems.
          </p>
          <p>
            A congruence of the form a(p) ≡ p<sup>a</sup> + p<sup>b</sup> modulo ℓ, such as τ(p) ≡ 1 + p
            <sup>11</sup> modulo 691, says that the representation modulo ℓ is reducible: it has two powers of the
            cyclotomic character on the diagonal, and Frobenius has eigenvalues p<sup>a</sup> and p<sup>b</sup>.
            Modulo 23 the image is instead dihedral. It is the group S₃ of the cubic x³ − x − 1, so Ramanujan’s
            function modulo 23 is that cubic’s reciprocity law (see also A Law Without a Modulus).
          </p>
          <p>
            Deligne constructed these representations (1969–71) inside the cohomology of varieties over the modular
            curve; combined with his later proof of the Weil conjectures, the same construction gives the Ramanujan
            bound on |τ(p)|. In general, a Hecke eigenform of weight k ≥ 2 has a compatible system of
            two-dimensional ℓ-adic Galois representations (Eichler and Shimura for weight 2, Deligne for higher
            weight), and forms of weight 1 have Artin representations with finite image (Deligne and Serre, 1974).
          </p>
          <p>
            Going the other way, from a Galois representation to a form, is the hard direction, and it is what
            modularity theorems prove.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="violet">
        <ul className="space-y-2 text-sm">
          <li>The points of order n on an elliptic curve form an n × n grid, and Galois symmetries move it by 2 × 2 matrices.</li>
          <li>
            The matrix of Frobenius at p has trace a<sub>p</sub> and determinant p, for every ℓ at once.
          </li>
          <li>Over many primes the matrices spread evenly through the image, so a small image shows up as empty cells.</li>
          <li>A congruence for the coefficients of a modular form is a statement about its Galois representation modulo ℓ.</li>
        </ul>
      </SummaryCard>
    </LanglandsPageLayout>
  );
}
