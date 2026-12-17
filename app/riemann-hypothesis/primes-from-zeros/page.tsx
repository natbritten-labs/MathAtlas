import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { RiemannPageLayout } from '@/components/Riemann/RiemannPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { BuildingTheStaircase } from '@/components/Riemann/Explicit/BuildingTheStaircase';
import { ZerosFromPrimes } from '@/components/Riemann/Explicit/ZerosFromPrimes';
import { RiemannsFormulaForPi } from '@/components/Riemann/Explicit/RiemannsFormulaForPi';

export const metadata: Metadata = {
  title: 'Primes from Zeros | Riemann Hypothesis | MathAtlas',
  description:
    'The explicit formula, in both directions. Add up one wave for each zero of the zeta function and watch the staircase of primes appear step for step; then run it backwards and find the zeros from the primes alone. Every zero is computed by your browser.',
};

const LINK = 'text-primary underline underline-offset-2';

export default function PrimesFromZerosPage() {
  return (
    <RiemannPageLayout slug="primes-from-zeros">
      <PageHeader title="Primes from Zeros" theme="fuchsia">
        <p>
          The primes and the zeros of the zeta function are two descriptions of the same thing, related the way a
          sound is related to its frequencies. Each zero contributes one wave. Add the waves up and the staircase of
          primes appears, step for step; listen to the primes instead and the zeros are the notes you hear.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="Building the Staircase"
          theme="fuchsia"
          description={
            <p>
              Press Reset, then Play, and watch the fuchsia curve grow steps as zeros are added one at a time. Then
              widen the window and see how many zeros a sharp staircase costs further out.
            </p>
          }
        />
        <BuildingTheStaircase />
        <DeepDive title="Von Mangoldt’s Explicit Formula" accentColor="fuchsia">
          <p>
            Chebyshev’s function ψ(x) adds up ln p over every prime power p<sup>k</sup> ≤ x. For x &gt; 1, with ψ
            <sub>0</sub> meaning ψ with each jump replaced by its midpoint,
          </p>
          <p className="overflow-x-auto whitespace-nowrap text-center">
            ψ<sub>0</sub>(x) = x − ∑<sub>ρ</sub> x<sup>ρ</sup>/ρ − ln 2π − ½ ln(1 − x<sup>−2</sup>)
          </p>
          <p>
            where ρ runs over the non-trivial zeros of ζ. Riemann stated a formula of this kind in 1859; this version
            was proved by Hans von Mangoldt in 1895. The derivation has three steps. Taking the logarithmic derivative
            of Euler’s product gives −ζ′(s)/ζ(s) = ∑ Λ(n) n<sup>−s</sup>, where Λ(n) is ln p when n is a power of the
            prime p and zero otherwise. Hadamard’s product for ζ (1893) writes the same function as a sum of simple
            fractions, one for the pole at s = 1 and one for each zero. An inverse Mellin transform then turns each
            fraction 1/(s − ρ) into a power x<sup>ρ</sup>/ρ, and the two sides become ψ and the formula above. The
            pole gives the main term x, the trivial zeros at −2, −4, … give the last term, and the constant is −ζ′(0)/ζ(0) = −ln 2π.
          </p>
          <p>
            The sum over zeros does not converge absolutely: there are about (T/2π) ln T zeros up to height T and the
            terms shrink only like 1/|ρ|. It converges conditionally, so the order matters, and the theorem is about
            the order used in the demo: pair each zero with its mirror image below the real axis and add the pairs in
            order of height. No finite number of smooth waves can make a jump, which is why the partial sums overshoot
            beside each one (the Gibbs phenomenon) and pass through its midpoint.
          </p>
          <p>
            A pair of zeros ρ = β ± iγ contributes −2x<sup>β</sup> cos(γ ln x − arg ρ)/|ρ|. That is a wave which is
            periodic in ln x, with frequency γ, and whose amplitude grows like x<sup>β</sup>. Every zero has β = ½:
            that is the Riemann hypothesis, proved in November 2026. So every wave grows like √x. A zero with β &gt; ½
            would have given a wave that eventually outgrows all the others. See also:{' '}
            <Link href="/riemann-hypothesis/what-the-hypothesis-says" className={LINK}>
              What the Hypothesis Says
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Zeros from Primes"
          theme="fuchsia"
          description={
            <p>
              Slide X up and watch peaks rise out of a sum over primes, exactly where the fuchsia lines mark the zeros
              the browser found. Tap a peak to measure it, then switch to the second view to see and hear the waves.
            </p>
          }
        />
        <ZerosFromPrimes />
        <DeepDive title="A Duality Between Primes and Zeros" accentColor="fuchsia">
          <p>
            The explicit formula can be read in either direction. Differentiate it and ask for the Dirichlet sum over
            prime powers up to X at the point s = ½ + it: each zero ρ contributes −(X<sup>ρ−s</sup> − 1)/(ρ − s),
            which at t = γ is exactly −ln X and elsewhere stays bounded. So F(t) = −∑ Λ(n) n<sup>−½</sup> cos(t ln n)
            has a peak of height about ln X, and width about 2π/ln X, at each zero on the critical line. The pole of
            ζ contributes too: a ripple of size 2√X/t, which for large X is bigger than the peaks. It is known
            exactly, and the demo lets you subtract it. With the taper, each zero’s contribution becomes a squared
            sine-over-argument, which is never negative, and the peak height is ½ ln X.
          </p>
          <p>
            This is a Fourier-type relation between two sets of numbers: the logarithms of the prime powers, ln p
            <sup>k</sup>, and the heights γ of the zeros. Its general form is André Weil’s explicit formula (1952),
            which holds for any suitable test function and puts a sum over primes on one side and a sum over zeros on
            the other; von Mangoldt’s formula and the sum in this demo are two choices of test function. Edmund Landau
            proved a particularly clean instance in 1911: for fixed x &gt; 1,
          </p>
          <p className="overflow-x-auto whitespace-nowrap text-center">
            ∑<sub>0 &lt; γ ≤ T</sub> x<sup>ρ</sup> = −(T/2π) Λ(x) + O(ln T).
          </p>
          <p>
            Summing x<sup>ρ</sup> over zeros gives something that grows with T exactly when x is a prime power: the
            zeros detect the primes, just as the primes above detect the zeros.
          </p>
          <p>
            None of this depends on the Riemann hypothesis. The hypothesis adds that every frequency γ is a real number
            and every wave is a pure oscillation in ln x, scaled by √x; since November 2026 that is a theorem. A zero
            off the critical line would have appeared in this picture as a wave with its own, faster rate of growth,
            and in the spectrum as a peak that grows like a power of X where ln X is predicted. The agreement in the
            demo is a double-precision computation at heights below 200; it illustrates the duality and proves
            nothing about zeros further up. See also:{' '}
            <ModuleLink href="/fourier/fourier-transform">The Fourier Transform</ModuleLink>
            , for a signal and its spectrum, and{' '}
            <Link href="/number-theory/zeta-function" className={LINK}>
              The Riemann Zeta Function
            </Link>{' '}
            in Number Theory.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Riemann’s Formula for π(x)"
          theme="fuchsia"
          description={
            <p>
              Switch the ingredients on one at a time: li(x), the correction that turns it into R(x), then the zeros.
              Slide K up and watch a smooth curve learn to count primes.
            </p>
          }
        />
        <RiemannsFormulaForPi />
        <DeepDive title="What the 1859 Paper Did" accentColor="fuchsia">
          <p>
            Bernhard Riemann’s only paper on number theory, published in November 1859, is fewer than ten pages long.
            In it he continued ζ to the whole plane, proved the functional equation, and wrote down a formula for the
            prime-counting function. He worked with J(x), which counts each prime power p<sup>k</sup> ≤ x with weight
            1/k, because that is what the logarithm of Euler’s product produces:
          </p>
          <p className="overflow-x-auto whitespace-nowrap text-center">
            J<sub>0</sub>(x) = li(x) − ∑<sub>ρ</sub> li(x<sup>ρ</sup>) − ln 2 + ∫<sub>x</sub>
            <sup>∞</sup> dt / (t (t² − 1) ln t)
          </p>
          <p>
            and then π(x) = ∑ μ(n)/n · J(x<sup>1/n</sup>) by Möbius inversion, a finite sum because J is zero below 2.
            Here li(x<sup>ρ</sup>) means Ei(ρ ln x), the exponential integral of a complex number, taken on the branch
            that tends to iπ far up the imaginary axis; the demo computes it with a power series, a continued fraction
            or an asymptotic series depending on where the argument lies. The integral is the contribution of the
            trivial zeros, and it is at most 0.14. Keeping only the li terms, for every n, gives the smooth curve R(x)
            = ∑ μ(n)/n · li(x<sup>1/n</sup>), which, apart from the small terms, is what the formula looks like with the zeros switched off.
          </p>
          <p>
            Riemann did not prove this formula rigorously. He also made the remark that made the paper famous: that
            it is “very probable” that all the zeros have real part ½, that he had put the search for a proof aside
            after a few brief attempts, and that it was not needed for his immediate purpose. Von Mangoldt supplied
            the proof of the formula in 1895. A year later Jacques Hadamard and Charles-Jean de la Vallée Poussin
            independently proved the prime number theorem, π(x) ~ li(x), and what they needed was much less than the
            hypothesis: only that no zero has real part 1, so that every wave grows more slowly than the main term.
          </p>
          <p>
            “The music of the primes” is the title of Marcus du Sautoy’s 2003 book. The idea underneath it, that the
            primes are a sum of waves with the zeros as their frequencies, is in Riemann’s paper. See also:{' '}
            <Link href="/riemann-hypothesis/the-prime-staircase" className={LINK}>
              The Prime Staircase
            </Link>
            , where li(x) and R(x) are measured against π(x) up to ten million.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="fuchsia">
        <ul className="space-y-2 text-sm">
          <li>
            The explicit formula rebuilds the staircase of primes exactly from the zeros of ζ: one wave, periodic in
            ln x, for each pair of zeros.
          </li>
          <li>
            It runs backwards too: a cosine sum over prime powers up to X has a peak of height about ln X at every
            zero.
          </li>
          <li>
            The real part of a zero sets how fast its wave grows; every zero has real part ½, and its wave grows like
            √x.
          </li>
          <li>
            The formula is a theorem (von Mangoldt, 1895) and never depended on the Riemann hypothesis, which was
            open until it was proved in November 2026 by a machine-checked proof (See also:{' '}
            <Link href="/riemann-hypothesis/the-state-of-play" className={LINK}>
              What Is Actually Known
            </Link>
            ).
          </li>
        </ul>
      </SummaryCard>
    </RiemannPageLayout>
  );
}
