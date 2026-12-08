import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { TwinPrimesPageLayout } from '@/components/TwinPrimes/TwinPrimesPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { GpyCondition } from '@/components/TwinPrimes/Zhang/GpyCondition';
import { OptimiseWeight } from '@/components/TwinPrimes/Zhang/OptimiseWeight';
import { ZhangTuple } from '@/components/TwinPrimes/Zhang/ZhangTuple';

export const metadata: Metadata = {
  title: 'GPY and Zhang | Twin Primes | MathAtlas',
  description:
    'Goldston, Pintz and Yıldırım’s sieve weights nearly proved bounded gaps; the level of distribution ½ stood in the way. Watch their condition fail at ½, optimise the weight yourself, and build Yitang Zhang’s 2013 tuple of 3.5 million primes.',
};

export default function GpyAndZhangPage() {
  return (
    <TwinPrimesPageLayout slug="gpy-and-zhang">
      <PageHeader title="GPY and Zhang" theme="purple">
        <p>
          In 2005 Daniel Goldston, János Pintz and Cem Yıldırım found a sieve that detects two primes in a tuple, provided the primes are evenly spread
          among residue classes to a modulus a little beyond √x. The best theorem available, Bombieri–Vinogradov, reaches exactly √x and no
          further. In April 2013 Yitang Zhang, a lecturer at the University of New Hampshire, sent the Annals of Mathematics a proof that got past
          √x for enough moduli, and with it the first proof that some gap between primes occurs infinitely often: a gap below 70 million.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="The Condition at θ = ½"
          theme="purple"
          description={
            <p>
              GPY’s criterion depends on the level of distribution θ and two parameters of their weight, the tuple size k and an extra power ℓ. Drag
              θ down to ½ and watch the curve stop short of 1.
            </p>
          }
        />
        <GpyCondition />
        <DeepDive title="Level of distribution" accentColor="purple">
          <p>
            The primes up to x should split evenly among the φ(q) residue classes a mod q coprime to q. The <strong>level of distribution</strong> θ
            says how large q can be, on average: the errors summed over all q ≤ x<sup>θ</sup> stay small. The Bombieri–Vinogradov theorem (1965) proves every
            θ &lt; ½, as good on average as the generalised Riemann hypothesis would give for each q. The Elliott–Halberstam conjecture (1968) says every
            θ &lt; 1.
          </p>
          <p>
            GPY sum the weights (Σ λ<sub>d</sub>)² over n ≤ x, where d runs over the divisors of the product (n + h₁)⋯(n + h<sub>k</sub>) up to a cutoff R, and compare
            with the weighted count of primes among the n + hᵢ. Computing that second sum needs primes in progressions to moduli up to R², so R² ≤ x<sup>θ</sup>.
            Their condition (3.4) is the inequality that the expected number of primes in the tuple, under the weights, exceeds 1. With θ = ½
            it tends to 1 as k and ℓ grow, but never passes it. Even so, GPY proved unconditionally that liminf (p<sub>n+1</sub> − p<sub>n</sub>)/log p<sub>n</sub> = 0: gaps
            arbitrarily small compared with the average.
          </p>
        </DeepDive>
      </section>

      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Optimising the Weight"
          theme="purple"
          description={
            <p>
              The weight is a function f, and how good it is comes down to a ratio M of two integrals. Choose the tuple size and the degree of a
              polynomial f; the demo finds the best f and compares M with what each level of distribution needs.
            </p>
          }
        />
        <OptimiseWeight />
        <DeepDive title="Why the barrier is exactly ½" accentColor="purple">
          <p>
            For a weight depending only on t₁ + … + t<sub>k</sub>, the best possible M was found by Farkas, Pintz and Révész: 4k(k − 1)/j²<sub>k−2</sub>, where j<sub>ν</sub> is
            the first zero of the Bessel function J<sub>ν</sub>. Since j<sub>ν</sub> grows like ν + 1.856 ν<sup>1/3</sup>, M creeps up towards 4 but never reaches it. Two primes
            need M &gt; 2/θ, which is 4 at θ = ½. So any θ above ½ is enough, for k large enough, and θ = ½ itself is never enough for this family of
            weights.
          </p>
          <p>
            Maynard’s idea, a year after Zhang, was to drop the restriction that F depends only on the sum. With a genuinely k-dimensional F, M<sub>k</sub> grows
            like log k, past 4 at k = 105, and the barrier disappears without any help from the level of distribution. See{' '}
            <Link href="/twin-primes/maynard-tao-and-polymath" className="text-module hover:underline">
              Maynard, Tao and Polymath
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Zhang’s Tuple"
          theme="purple"
          description={
            <p>
              Zhang’s admissible tuple was simply the k₀ primes just above k₀, with k₀ = 3,500,000. Build it live, or try smaller k₀ from the later
              improvements.
            </p>
          }
        />
        <ZhangTuple />
        <DeepDive title="What Zhang proved" accentColor="purple">
          <p>
            Zhang could not prove a level beyond ½ for all moduli, and he did not need to. He proved a Bombieri–Vinogradov estimate with level ½ + 1/584
            for <em>smooth</em> moduli, those with no prime factor above a small power of x, and only for the residue classes the GPY argument actually
            uses. Smooth moduli can be factored in many ways, which opens the door to the dispersion method of Bombieri, Friedlander and Iwaniec and
            to bounds for exponential sums that rest on Deligne’s proof of the Weil conjectures.
          </p>
          <p>
            That gain of 1/584 was enough for the GPY weight with k₀ = 3,500,000, and the k₀ primes above k₀ give a gap bound under 70,000,000. The
            paper was received by the Annals on 17 April 2013, accepted on 21 May, and published in volume 179 (2014). Within days, mathematicians were
            shrinking the number; Terence Tao organised the improvements as Polymath8, which within months had reached k₀ = 632 and a bound of 4,680
            using Zhang’s method alone.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="purple">
        <ul className="space-y-2 text-sm">
          <li>GPY (2005): an admissible k-tuple holds two primes infinitely often if the primes have level of distribution θ &gt; ½ and k is large enough.</li>
          <li>Bombieri–Vinogradov gives exactly θ = ½, where every GPY-type weight falls just short: the best ratio M is always below 4.</li>
          <li>Under the Elliott–Halberstam conjecture, GPY’s method would give gaps of at most 16.</li>
          <li>Zhang (2013) proved level ½ + 1/584 for smooth moduli, enough for k₀ = 3,500,000 and gaps below 70 million.</li>
          <li>His tuple, the k₀ primes above k₀, is admissible because none of them is divisible by a prime up to k₀; its exact width is 59,874,594.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/twin-primes/admissible-tuples" className="text-module hover:underline">
            Admissible Tuples
          </Link>{' '}
          for the tuples and their widths,{' '}
          <Link href="/twin-primes/the-parity-problem" className="text-module hover:underline">
            The Parity Problem
          </Link>{' '}
          for why two primes in a tuple is not the same as twin primes, and{' '}
          <Link href="/twin-primes/maynard-tao-and-polymath" className="text-module hover:underline">
            Maynard, Tao and Polymath
          </Link>{' '}
          for the bound of 246.
        </p>
      </SummaryCard>
    </TwinPrimesPageLayout>
  );
}
