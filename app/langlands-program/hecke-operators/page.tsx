import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { LanglandsPageLayout } from '@/components/Langlands/LanglandsPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { TauMultiplies } from '@/components/Langlands/Hecke/TauMultiplies';
import { SublatticeAverage } from '@/components/Langlands/Hecke/SublatticeAverage';
import { RamanujanBound } from '@/components/Langlands/Hecke/RamanujanBound';

export const metadata: Metadata = {
  title: 'Hecke Operators | The Langlands Program | MathAtlas',
  description:
    'Ramanujan noticed that the coefficients τ(n) of one modular form multiply. Explore the pattern, watch Hecke operators average over sublattices and resample a q-series, and see every τ(p) stay inside the bound Ramanujan guessed and Deligne proved.',
};

export default function HeckeOperatorsPage() {
  return (
    <LanglandsPageLayout slug="hecke-operators">
      <PageHeader title="Hecke Operators" theme="violet">
        <p>
          In 1916 Ramanujan computed the coefficients τ(n) of a single modular form and noticed that they multiply:
          τ(6) = τ(2)τ(3). Twenty years later Erich Hecke found the reason, a family of operators that average a
          form over sublattices and have the τ(p) as their eigenvalues. Eigenvalues of Hecke operators are the
          numbers on the automorphic side of every Langlands correspondence.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="Ramanujan’s Observation"
          theme="violet"
          description={
            <p>
              Tap or drag across the grid to choose m and n, and compare τ(m)τ(n) with τ(mn): green where they agree.
              Then pick any n below and watch its τ(n) rebuilt from the values at primes.
            </p>
          }
        />
        <TauMultiplies />
        <DeepDive title="Three Guesses from 1916" accentColor="violet">
          <p>
            The form is the discriminant Δ = q ∏ (1 − qⁿ)<sup>24</sup> = Σ τ(n) qⁿ, of weight 12, whose coefficients
            begin 1, −24, 252, −1472, 4830, −6048, −16744. In his 1916 paper “On certain arithmetical functions”
            Ramanujan conjectured three things about them. First, τ(mn) = τ(m)τ(n) whenever m and n have no common
            factor. Second, for a prime p, τ(p<sup>r+1</sup>) = τ(p)τ(p<sup>r</sup>) − p<sup>11</sup>τ(p<sup>r−1</sup>),
            so for instance τ(4) = τ(2)² − 2<sup>11</sup>. Third, |τ(p)| ≤ 2p<sup>11/2</sup>.
          </p>
          <p>
            Mordell proved the first two in 1917, and Hecke’s general theory, which explains them for all modular
            forms at once, came in 1937. Together the two rules say that the infinitely many numbers τ(n) are
            determined by one number per prime. The rule the demo shows for a pair with a common factor, a sum of
            d<sup>11</sup>τ(mn/d²) over the common divisors d, contains both: it reduces to the plain product when
            the only common divisor is 1, and to the second rule when m is a power of p and n = p.
          </p>
          <p>
            There is an equivalent way to package this. The series Σ τ(n) n<sup>−s</sup> factors as a product over
            the primes, ∏ (1 − τ(p) p<sup>−s</sup> + p<sup>11−2s</sup>)<sup>−1</sup>, with a factor of degree 2 in
            p<sup>−s</sup> at each prime. That is exactly the shape of the L-function of an elliptic curve. See also{' '}
            <Link href="/langlands-program/l-functions" className="underline underline-offset-2">
              L-functions
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Averaging over Sublattices"
          theme="violet"
          description={
            <p>
              Pick a prime p and step through the p + 1 sublattices of index p; drag the violet arrows to reshape the
              lattice. Below, apply the same operator to Δ, E₄ and a weight 24 form, and watch whether the ratio
              column is constant.
            </p>
          }
        />
        <SublatticeAverage />
        <DeepDive title="Eigenforms, and Why the Coefficients Multiply" accentColor="violet">
          <p>
            A modular form of weight k is the same thing as a function F of lattices with F(cL) = c<sup>−k</sup>F(L).
            The Hecke operator T<sub>n</sub> sends F(L) to the sum of F over all sublattices of index n in L, times
            n<sup>k−1</sup>. There are σ₁(n) such sublattices, the sum of the divisors of n, and so p + 1 of them
            for a prime p. Translating to q-expansions gives the formula in the demo, (T<sub>p</sub> f)(n) = a(pn) +
            p<sup>k−1</sup> a(n/p), where the second term is present only when p divides n.
          </p>
          <p>
            Hecke operators commute with one another, and on cusp forms they are self-adjoint for a natural inner
            product, the Petersson inner product. So each space of cusp forms has a basis of forms that are
            eigenvectors of every T<sub>n</sub> at once. For such an <em>eigenform</em>, scaled so that a(1) = 1, the
            eigenvalue of T<sub>n</sub> is the coefficient a(n) itself. The operators satisfy T<sub>m</sub>T
            <sub>n</sub> = T<sub>mn</sub> when m and n have no common factor, and the multiplication rule for the
            coefficients is just that identity read off on an eigenform. The space of weight 12 cusp forms is
            one-dimensional, so Δ has no choice but to be an eigenform. That is the whole proof of Ramanujan’s first
            two guesses.
          </p>
          <p>
            Eigenvalues are algebraic integers, but they need not be whole numbers. Weight 24 is the first level 1
            example: the cusp forms are two-dimensional, T₂ has characteristic polynomial x² − 1080x − 20468736, and
            its eigenvalues are 540 ± 12√144169. The two eigenforms have coefficients of the form x + y√144169, and
            each is obtained from the other by changing the sign of the square root.
          </p>
          <p>
            This is the general pattern on the automorphic side of the Langlands program. An automorphic form that is
            an eigenvector of all the Hecke operators carries one eigenvalue for each prime, and those eigenvalues
            are the numbers that should match the traces of Frobenius elements on the Galois side.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="The Bound Ramanujan Guessed"
          theme="violet"
          description={
            <p>
              Press Play to add primes and watch every point stay between the dashed lines while the histogram fills
              in. Then switch views to see the raw sizes, and the congruence modulo 691.
            </p>
          }
        />
        <RamanujanBound />
        <DeepDive title="Deligne’s Proof, and the Prime 691" accentColor="violet">
          <p>
            The bound |τ(p)| ≤ 2p<sup>11/2</sup> is known as the Ramanujan conjecture. It resisted direct attack for
            almost sixty years: methods that work with Δ as a function give a bound of order p⁶, and the missing
            half power of p would not come. Deligne proved it in 1974, as a consequence of his proof of the Weil
            conjectures.
          </p>
          <p>
            The idea is to move the problem to the other side. Deligne showed that τ(p) is the trace of Frobenius on
            a piece of the cohomology of an algebraic variety over the field with p elements. That makes τ(p) a sum
            α + β of two complex numbers with αβ = p<sup>11</sup>, and the Weil conjectures say that each has
            absolute value exactly p<sup>11/2</sup>. The bound follows at once. It is a Langlands-style argument: a
            number from the automorphic side is controlled by identifying it with a number from the geometric, or
            Galois, side.
          </p>
          <p>
            The congruence τ(n) ≡ σ<sub>11</sub>(n) modulo 691 is also in Ramanujan’s 1916 paper. It arises because
            691 divides the numerator of the Bernoulli number B<sub>12</sub>, which makes the Eisenstein series of
            weight 12 and Δ agree modulo 691 once their first coefficients are matched. The histogram in the first
            view is the subject of another lesson; see also{' '}
            <Link href="/langlands-program/sato-tate" className="underline underline-offset-2">
              The Sato–Tate Law
            </Link>
            .
          </p>
          <p>
            Not everything about τ is settled. Lehmer asked in 1947 whether τ(n) is ever zero. No such n has been
            found, and the question is still open.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="violet">
        <ul className="space-y-2 text-sm">
          <li>The coefficients of Δ satisfy τ(mn) = τ(m)τ(n) for m and n with no common factor, so the τ(p) at primes determine them all.</li>
          <li>
            A Hecke operator T<sub>p</sub> sums a form over the p + 1 sublattices of index p; on q-expansions it gives a(pn) + p<sup>k−1</sup> a(n/p).
          </li>
          <li>Eigenforms have their own coefficients as Hecke eigenvalues, and these can be irrational, as in weight 24.</li>
          <li>
            Deligne proved |τ(p)| ≤ 2p<sup>11/2</sup> in 1974 by identifying τ(p) with a trace of Frobenius.
          </li>
        </ul>
      </SummaryCard>
    </LanglandsPageLayout>
  );
}
