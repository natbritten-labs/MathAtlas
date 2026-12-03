import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { RiemannPageLayout } from '@/components/Riemann/RiemannPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { TheThetaIdentity } from '@/components/Riemann/Mirror/TheThetaIdentity';
import { CompletingZeta } from '@/components/Riemann/Mirror/CompletingZeta';
import { ZerosInFours } from '@/components/Riemann/Mirror/ZerosInFours';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';

export const metadata: Metadata = {
  title: 'The Mirror at One Half | Riemann Hypothesis | MathAtlas',
  description:
    'Zeta at s and zeta at 1 − s determine each other. Watch the identity about Gaussians that the symmetry comes from, complete the zeta function and fold the plane along the critical line, and see what the symmetry forces on the zeros and what it took a proof, found in 2026, to add.',
};

const LINK = 'text-primary underline underline-offset-2';

export default function TheMirrorPage() {
  return (
    <RiemannPageLayout slug="the-mirror">
      <PageHeader title="The Mirror at One Half" theme="fuchsia">
        <p>
          The values of ζ at s and at 1 − s are not independent: each determines the other. The symmetry comes from an
          identity about heat and Gaussians that Jacobi knew thirty years before Riemann used it, and its mirror line,
          real part one half, is the line the Riemann hypothesis is about: the line on which, by the proof of November
          2026, every non-trivial zero lies.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="The Theta Identity"
          theme="fuchsia"
          description={
            <p>
              Slide x towards zero and watch one sum need hundreds of terms while its partner needs one, with the ratio
              staying at 1. Then change the function in the second panel and see which part of the story survives.
            </p>
          }
        />
        <ClientOnly>
          <TheThetaIdentity />
        </ClientOnly>
        <DeepDive title="Poisson Summation and Jacobi’s Transformation" accentColor="fuchsia">
          <p>
            Take a function f that is smooth and falls off quickly, and add up all its translates by whole numbers: F(x)
            = ∑<sub>n</sub> f(x + n). The result repeats with period 1, so it has a Fourier series, and working out the
            coefficients gives the Fourier transform of f at the integers: F(x) = ∑<sub>k</sub> f̂(k) e
            <sup>2πikx</sup>, where f̂(ξ) = ∫ f(x) e<sup>−2πixξ</sup> dx. Setting x = 0 gives the Poisson summation
            formula, published by Siméon Denis Poisson in 1823:
          </p>
          <p className="overflow-x-auto whitespace-nowrap text-center">
            ∑<sub>n</sub> f(n) = ∑<sub>k</sub> f̂(k), both sums over all integers.
          </p>
          <p>
            The formula holds for a wide class of functions, as the second panel shows, but it usually trades one
            awkward sum for another. The Gaussian is the exception. The function e<sup>−πx²</sup> is its own Fourier
            transform, and stretching a function by a factor w squeezes its transform by the same factor and multiplies
            it by w. So the transform of e<sup>−πn²x</sup>, as a function of n, is x<sup>−½</sup> e<sup>−πk²/x</sup>,
            and Poisson summation becomes a statement about a single function, θ(x) = ∑<sub>n</sub> e
            <sup>−πn²x</sup>:
          </p>
          <p className="overflow-x-auto whitespace-nowrap text-center">
            θ(1/x) = √x · θ(x) for every x &gt; 0.
          </p>
          <p>
            This is the transformation law of the theta function, which Carl Gustav Jacob Jacobi obtained in 1828 in
            his work on elliptic functions. It says that θ, known for large x where it is 1 plus something tiny, is
            thereby known for small x where it blows up like x<sup>−½</sup>. The same sum is the temperature at the
            source point of a ring a time x/4π after heat is released there, and the two sides are the two ways of
            solving the heat equation on a ring. Everything about the symmetry of ζ in the rest of this lesson is this
            one identity, carried through an integral. See also:{' '}
            <Link href="/fourier/fourier-transform" className={LINK}>
              Fourier Analysis
            </Link>
            , for the transform, and its lesson on the{' '}
            <Link href="/fourier/heat-equation" className={LINK}>
              heat equation
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Completing Zeta"
          theme="fuchsia"
          description={
            <p>
              Press “Fold the left half onto the right” and compare what happens to the two pictures. Then switch the
              factors of ξ off one at a time, and drag the cross to check Riemann’s integral against the product at s
              and at 1 − s.
            </p>
          }
        />
        <ClientOnly>
          <CompletingZeta />
        </ClientOnly>
        <DeepDive title="The Functional Equation and Riemann’s Second Proof" accentColor="fuchsia">
          <p>
            Bernhard Riemann’s paper of 1859 gives two proofs that ζ extends to the whole plane and satisfies a
            functional equation. The second starts from the integral Γ(s/2) π<sup>−s/2</sup> n<sup>−s</sup> = ∫
            <sub>0</sub>
            <sup>∞</sup> x<sup>s/2 − 1</sup> e<sup>−πn²x</sup> dx. Adding this up over n = 1, 2, 3, … puts ω(x) = ∑
            <sub>n ≥ 1</sub> e<sup>−πn²x</sup> = (θ(x) − 1)/2 inside the integral. Riemann splits the integral at x =
            1 and uses Jacobi’s identity to turn the piece from 0 to 1 into another integral from 1 to ∞. The result is
          </p>
          <p className="overflow-x-auto whitespace-nowrap text-center">
            π<sup>−s/2</sup> Γ(s/2) ζ(s) = 1/(s(s − 1)) + ∫<sub>1</sub>
            <sup>∞</sup> ω(x) [x<sup>s/2 − 1</sup> + x<sup>(1 − s)/2 − 1</sup>] dx.
          </p>
          <p>
            The right-hand side makes sense for every s other than 0 and 1, and replacing s by 1 − s changes nothing in
            it. Multiplying by ½ s(s − 1) to remove the two poles gives the function Riemann worked with, written ξ
            today: ξ(s) = ½ s(s − 1) π<sup>−s/2</sup> Γ(s/2) ζ(s), which is finite everywhere and satisfies ξ(s) = ξ(1
            − s). Solving for ζ gives the unsymmetric form of the same statement,
          </p>
          <p className="overflow-x-auto whitespace-nowrap text-center">
            ζ(s) = 2<sup>s</sup> π<sup>s − 1</sup> sin(πs/2) Γ(1 − s) ζ(1 − s).
          </p>
          <p>
            The sine vanishes at the negative even integers, which is where the trivial zeros come from; in the
            symmetric form they are cancelled by the poles of Γ(s/2). Leonhard Euler had found this relation for whole
            number values of s in 1749, by comparing divergent series with convergent ones, and conjectured it in
            general (See also:{' '}
            <Link href="/riemann-hypothesis/beyond-the-edge" className={LINK}>
              Continuing Past the Edge
            </Link>
            ).
          </p>
          <p>
            The factor π<sup>−s/2</sup> Γ(s/2) looks like an afterthought, but it has a place. The Euler product has one
            factor for each prime, and in John Tate’s thesis of 1950 the gamma factor appears on the same footing, as
            the factor belonging to the real numbers, the “prime at infinity”; the functional equation is then
            Poisson summation carried out over all of these at once (See also:{' '}
            <Link href="/langlands-program/l-functions" className={LINK}>
              Langlands Program
            </Link>
            ). The symmetry is also close to being a fingerprint. Hans Hamburger proved in 1921 that, under mild
            conditions on growth, a Dirichlet series that satisfies this functional equation is a constant multiple of
            ζ.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Zeros in Fours"
          theme="fuchsia"
          description={
            <p>
              Drag the hypothetical zero off the line and count its companions, then slide it back on. In the second
              panel move σ away from ½ and watch a real function become a complex one.
            </p>
          }
        />
        <ClientOnly>
          <ZerosInFours />
        </ClientOnly>
        <DeepDive title="Riemann’s Ξ, His Remark, and Hadamard’s Product" accentColor="fuchsia">
          <p>
            ξ has two symmetries. One is the functional equation, ξ(1 − s) = ξ(s). The other is shared with ζ and comes
            from the series having real coefficients: ξ at the conjugate point s̄ is the conjugate of ξ(s). On the line
            Re s = ½ the points 1 − s and s̄ are the same point, so there ξ(s) equals its own conjugate: it is real.
            Riemann wrote s = ½ + it and called the resulting function of t by a single letter. In today’s notation it
            is Ξ(t) = ξ(½ + it), a real and even function of t when t is real, and the non-trivial zeros of ζ are
            exactly the zeros of Ξ, real or complex. The Riemann hypothesis says that all of them are real.
          </p>
          <p>
            That is how Riemann put it in 1859. Having estimated how many zeros Ξ has with real part between 0 and T,
            he wrote that one finds about that many real zeros within those limits, and that it is very probable that
            all the zeros are real. He added that a rigorous proof would certainly be desirable, and that after a few
            brief and unsuccessful attempts he had set the search aside for the time being, since it was not needed
            for the immediate purpose of his paper. Nobody found one for 167 years. The proof that arrived in November 2026 is
            machine-checked, written in the language of the proof assistant Lean (See also:{' '}
            <Link href="/riemann-hypothesis/the-state-of-play" className={LINK}>
              What Is Actually Known
            </Link>
            ).
          </p>
          <p>
            Riemann’s integral can be rewritten as a Fourier transform: Ξ(t) = ∫<sub>−∞</sub>
            <sup>∞</sup> Φ(u) cos(tu) du, where Φ is an explicit even function built from the terms of the theta series
            and falling off faster than any exponential. So the hypothesis is a statement about one rapidly decaying
            function: that its Fourier transform has only real zeros (See also:{' '}
            <Link href="/riemann-hypothesis/a-spectrum-without-an-operator" className={LINK}>
              A Spectrum Without an Operator
            </Link>
            ).
          </p>
          <p>
            Riemann also asserted, and Jacques Hadamard proved in 1893, that ξ is determined by its zeros in the way a
            polynomial is: ξ(s) = ξ(0) ∏<sub>ρ</sub> (1 − s/ρ), with ξ(0) = ½ and the product taken over the
            non-trivial zeros with ρ and 1 − ρ paired. The zeros are therefore the complete data of the function. The
            functional equation says where they may sit in relation to one another, in pairs on the line or in fours
            off it, and nothing more. Finding them on the line by sign changes is the subject of{' '}
            <Link href="/riemann-hypothesis/the-critical-line" className={LINK}>
              Hunting Zeros on the Critical Line
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="fuchsia">
        <ul className="space-y-2 text-sm">
          <li>
            Jacobi’s identity θ(1/x) = √x θ(x) is Poisson summation applied to a Gaussian, the one function that is its
            own Fourier transform.
          </li>
          <li>
            Carried through an integral it gives ξ(s) = ξ(1 − s), where ξ is ζ completed by a gamma factor, a power of
            π and a polynomial.
          </li>
          <li>
            The symmetry puts zeros in conjugate pairs on the line Re s = ½ or in fours off it; it does not say which
            happens. The proof of November 2026 does: there are no fours.
          </li>
          <li>
            Only on that line is ξ real, so only there does a change of sign prove that a zero has been crossed.
          </li>
        </ul>
      </SummaryCard>
    </RiemannPageLayout>
  );
}
