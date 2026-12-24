import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { RiemannPageLayout } from '@/components/Riemann/RiemannPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { PrimesInTheSpacings } from '@/components/Riemann/Spectrum/PrimesInTheSpacings';
import { ZetaAsARandomPolynomial } from '@/components/Riemann/Spectrum/ZetaAsARandomPolynomial';
import { HeatingTheZeros } from '@/components/Riemann/Spectrum/HeatingTheZeros';

export const metadata: Metadata = {
  title: 'A Spectrum Without an Operator | Riemann Hypothesis | MathAtlas',
  description:
    'The zeros of the zeta function are spaced like the energy levels of a quantum system nobody has found. Compute Montgomery’s pair function from the zeros and from the primes, compare zeta with the characteristic polynomial of a random unitary matrix, and heat the zeros to see why the Riemann hypothesis, proved in 2026, holds only by the narrowest margin.',
};

const LINK = 'text-primary underline underline-offset-2';

export default function ASpectrumWithoutAnOperatorPage() {
  return (
    <RiemannPageLayout slug="a-spectrum-without-an-operator">
      <PageHeader title="A Spectrum Without an Operator" theme="fuchsia">
        <p>
          The zeros of zeta are spaced like the energy levels of a quantum system, and nobody has found the system.
          Had one been found whose energies are the zeros, the hypothesis would have followed at once, because
          energies are real numbers. The hypothesis was proved in November 2026 without it. This lesson examines
          the evidence for that missing operator, and a second, stranger fact: the hypothesis holds only by the
          narrowest possible margin.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="Primes in the Spacings"
          theme="fuchsia"
          description={
            <p>
              Drag along the chart and compare two numbers: one from every pair of zeros, one from prime powers alone.
              Then switch to the long-range view and watch the zeros stop following random matrices.
            </p>
          }
        />
        <PrimesInTheSpacings />
        <DeepDive title="Montgomery’s Theorem and Where the Primes Enter" accentColor="fuchsia">
          <p>
            In 1973 Hugh Montgomery studied how the differences γ − γ′ between zeros are distributed, through the
            function
          </p>
          <p className="overflow-x-auto whitespace-nowrap text-center">
            F(α) = ((T/2π) ln T)<sup>−1</sup> ∑<sub>0 &lt; γ, γ′ ≤ T</sub> T<sup>iα(γ − γ′)</sup> w(γ − γ′), w(u) = 4/(4 +
            u²).
          </p>
          <p>
            He proved, assuming the Riemann hypothesis, that F(α) = α + T<sup>−2α</sup> ln T, up to terms that vanish as
            T → ∞, for 0 ≤ α &lt; 1: a spike at 0 falling onto a straight ramp. Since the hypothesis was proved in
            November 2026, this is a theorem with no assumption. The ramp is not a guess about zeros. In
            the proof, the explicit formula turns the sum over zeros into a sum over prime powers, the mean square of
            that sum is ∑ Λ(n)² weighted on either side of x = T<sup>α</sup>, and the prime number theorem evaluates it
            as ln x = α ln T. The amber curve in the demo is that mean square at the browser’s own height, before the
            limit is taken, which is why it has corners where individual primes arrive. For α &gt; 1 the cross terms
            between different prime powers can no longer be controlled, and Montgomery could prove nothing. He
            conjectured F(α) = 1 there, and that is still a conjecture: the hypothesis does not imply it.
          </p>
          <p>
            That conjecture gives a statement about pairs: zeros at unfolded distance u occur with density 1 − (sin
            πu/πu)², so that close pairs are rare. At tea in Princeton, Freeman Dyson recognised the formula as
            the pair correlation of the eigenvalues of large random Hermitian matrices, the Gaussian Unitary Ensemble.
            See also:{' '}
            <Link href="/random-matrix/riemannium" className={LINK}>
              Riemannium
            </Link>{' '}
            in Random Matrix Theory, which tells that story and measures the spacings. Andrew Odlyzko’s computations of
            millions of zeros near the 10<sup>20</sup>-th confirmed the random matrix statistics to high accuracy.
            Zeév Rudnick and Peter Sarnak (1996) proved the analogue of Montgomery’s theorem for correlations of three
            or more zeros, again in a restricted range.
          </p>
          <p>
            The agreement is not perfect, and the disagreement is arithmetic. Michael Berry predicted in 1988 that the
            number variance of the zeros follows the random matrix curve only over short windows and then stops growing,
            at a level that rises very slowly with height, because the long-range correlations are governed by the
            smallest primes and not by any matrix. The second view of the demo shows this at heights a browser can
            reach. Eugene Bogomolny and Jonathan Keating (1996) derived the pair correlation with its prime corrections
            from the Hardy–Littlewood conjecture on pairs of primes. The long-range corrections and everything beyond
            α = 1 remain conjectural; only the range 0 ≤ α &lt; 1 is a theorem.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Zeta as a Random Polynomial"
          theme="fuchsia"
          description={
            <p>
              Press New matrix and compare the two strips: a random matrix above, zeta below. Then open the second and
              third views to see how large zeta gets, and which model predicts it better.
            </p>
          }
        />
        <ZetaAsARandomPolynomial />
        <DeepDive title="The Missing Operator" accentColor="fuchsia">
          <p>
            A self-adjoint operator has real eigenvalues. If the heights γ of the zeros were shown to be the
            eigenvalues of one, every γ would be real and every zero would lie on the critical line: that would
            have been a proof of the hypothesis. The
            idea is attached to the names of Hilbert and Pólya, but neither published it. Its only written trace is a
            letter George Pólya sent to Andrew Odlyzko in 1982, recalling that Edmund Landau had asked him, around 1912
            to 1914, for a physical reason why the hypothesis should be true, and that he had answered that there
            would be one if the zeros were connected with a physical problem in such a way that the hypothesis amounted
            to its eigenvalues being real.
          </p>
          <p>
            The statistics say what kind of system to look for. Michael Berry and Jonathan Keating (1999) proposed that
            the operator is a quantisation of the classical Hamiltonian H = xp: its classical motion should be chaotic,
            it should lack time-reversal symmetry (which is why the statistics are those of the unitary ensemble and
            not the orthogonal one), and it should have periodic orbits whose periods are the logarithms of the primes,
            ln p. Alain Connes (1999) gave a related spectral interpretation of the zeros on a noncommutative space. No
            operator with the zeros as its spectrum has been constructed: the hypothesis was proved in 2026 by
            another route, and the spectral explanation is still missing. See also:{' '}
            <Link href="/quantum-mechanics" className={LINK}>
              Quantum Mechanics
            </Link>
            , for operators and their spectra, and{' '}
            <Link href="/random-matrix/unexplained" className={LINK}>
              The Unexplained Coincidence
            </Link>{' '}
            in Random Matrix Theory.
          </p>
          <p>
            Jonathan Keating and Nina Snaith (2000) turned the analogy into predictions about the size of zeta. They
            modelled ζ(½ + it) near height T by the characteristic polynomial det(I − U e<sup>−iφ</sup>) of a random N ×
            N unitary matrix, with N = ln(T/2π) so that eigenvalues and zeros have the same density, and computed the
            moments of the polynomial exactly: the mean of |det(I − U)|<sup>s</sup> is ∏<sub>j = 1 … N</sub> Γ(j) Γ(j +
            s)/Γ(j + s/2)². From this come the constants 1, 2, 42 and 24 024. The first two match theorems: Hardy and
            Littlewood’s second moment (1918) and Ingham’s fourth (1926). The third and fourth match conjectures that
            Brian Conrey with Amit Ghosh, and then with Steven Gonek, had reached by number-theoretic arguments. The
            matrix model knows nothing about primes, so each conjectured moment also carries an arithmetic factor, a
            product over primes, that has to be put in by hand.
          </p>
          <p>
            Atle Selberg’s central limit theorem (1946) is unconditional: ln|ζ(½ + it)| is, in the limit, Gaussian with
            variance ½ ln ln T. The convergence is very slow, and at any height that can be computed the distribution
            is visibly not Gaussian. The matrix model at the matching finite N gets the variance and the lopsided shape
            nearly right, which is some of the strongest evidence that it captures something real. It is evidence for a
            model, and a model is not a proof.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Heating the Zeros"
          theme="fuchsia"
          description={
            <p>
              Press Heat and watch the zeros spread into an even row; press Cool and watch a pair collide and vanish
              from the real axis. Then open the toy to see a threshold you can calculate.
            </p>
          }
        />
        <HeatingTheZeros />
        <DeepDive title="The de Bruijn–Newman Constant" accentColor="fuchsia">
          <p>
            Riemann’s function ξ, taken along the critical line, is the Fourier transform of a positive function that
            decays faster than any exponential:
          </p>
          <p className="overflow-x-auto whitespace-nowrap text-center">
            ξ(½ + ix/2)/8 = ∫<sub>0</sub>
            <sup>∞</sup> Φ(u) cos(xu) du, Φ(u) = ∑<sub>n ≥ 1</sub> (2π²n⁴e<sup>9u</sup> − 3πn²e<sup>5u</sup>) exp(−πn²e
            <sup>4u</sup>).
          </p>
          <p>
            The Riemann hypothesis says that every zero of this function of x is real. In 1950 Nicolaas de Bruijn put a
            factor e<sup>tu²</sup> under the integral, defining a family H<sub>t</sub>(x) with H<sub>0</sub> the function
            above. In x and t the family satisfies the backward heat equation ∂H/∂t = −∂²H/∂x². De Bruijn proved that
            H<sub>t</sub> has only real zeros once t ≥ ½, and that if H<sub>t</sub> has only real zeros then so does H
            <sub>s</sub> for every s &gt; t. So there is a threshold Λ, with every zero real exactly when t ≥ Λ, and{' '}
            <strong>the Riemann hypothesis is the statement Λ ≤ 0</strong>. Charles Newman proved in 1976 that the
            threshold exists, that is, Λ &gt; −∞, and conjectured Λ ≥ 0, remarking that this made precise the feeling
            that the hypothesis, if true, is only barely so.
          </p>
          <p>
            Heating helps because of how the zeros move. They obey dx<sub>k</sub>/dt = 2 ∑<sub>j ≠ k</sub> 1/(x<sub>k</sub>{' '}
            − x<sub>j</sub>): each zero is pushed away from every other with a force inversely proportional to the
            distance. Going forward in t, two real zeros can never meet, so real zeros stay real and settle towards an
            evenly spaced row. Going backward the force attracts, and a close pair collides and moves off into the
            complex plane. Unusually close pairs of zeros of zeta, called Lehmer pairs, are therefore pairs that only
            just avoided this at t = 0, and each one gives a lower bound on Λ: George Csordas, Wayne Smith and Richard
            Varga used them in 1994, and by 2011 Yannick Saouter, Xavier Gourdon and Patrick Demichel had reached Λ &gt;
            −1.15 × 10<sup>−11</sup>. See also:{' '}
            <Link href="/riemann-hypothesis/evidence-and-its-limits" className={LINK}>
              When Evidence Misleads
            </Link>
            . Brad Rodgers and Terence Tao then proved Newman’s conjecture, Λ ≥ 0 (announced in 2018, published in
            2020). From above, the Polymath15 project proved Λ ≤ 0.22 in 2019, and David Platt and Timothy Trudgian
            improved this to Λ ≤ 0.2 in 2021. Given Rodgers and Tao’s theorem, the hypothesis is exactly the statement
            Λ = 0. The band 0 ≤ Λ ≤ 0.2 is what these methods had reached. The proof of the hypothesis in November
            2026 gives Λ ≤ 0, so <strong>Λ = 0 is now a theorem</strong>: the zeros of zeta are real with nothing
            to spare (See also:{' '}
            <Link href="/riemann-hypothesis/the-state-of-play" className={LINK}>
              What Is Actually Known
            </Link>
            ).
          </p>
          <p>
            The family has an older root. In the 1920s Pólya set out to prove the hypothesis by finding out which
            functions have Fourier transforms with only real zeros, and de Bruijn’s paper continued that work. What the
            demo computes is a double-precision picture of the lowest zeros. It shows the low zeros staying real down to
            about t = −1.28, which is no contradiction: for every t &lt; 0 some pair has collided, but for t close to 0
            those pairs are at heights no chart could show. The value of Λ comes from proofs, and nothing in a
            browser bears on it.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="fuchsia">
        <ul className="space-y-2 text-sm">
          <li>
            Montgomery’s theorem on pairs of zeros, proved in 1973 assuming the hypothesis and unconditional since
            2026, comes from a sum over primes, and the two sides can be computed separately and compared. Beyond
            α = 1 his formula is still a conjecture.
          </li>
          <li>
            Zeros of zeta repel like eigenvalues of random unitary matrices at short range, and depart from them at long
            range in a way the primes dictate.
          </li>
          <li>
            Characteristic polynomials of random matrices predict the size of zeta better than its own limit theorem
            does at reachable heights, but no operator with the zeros as its spectrum is known, even now that the
            hypothesis is proved.
          </li>
          <li>
            The Riemann hypothesis is the statement Λ ≤ 0 for the de Bruijn–Newman constant, and Λ ≥ 0 was proved by
            Rodgers and Tao. Since November 2026 Λ = 0 is a theorem: the hypothesis holds with nothing to spare.
          </li>
        </ul>
      </SummaryCard>
    </RiemannPageLayout>
  );
}
