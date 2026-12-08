import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { TwinPrimesPageLayout } from '@/components/TwinPrimes/TwinPrimesPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { SameCounts } from '@/components/TwinPrimes/Parity/SameCounts';
import { SieveBounds } from '@/components/TwinPrimes/Parity/SieveBounds';
import { RoughPairs } from '@/components/TwinPrimes/Parity/RoughPairs';

export const metadata: Metadata = {
  title: 'The Parity Problem | Twin Primes | MathAtlas',
  description:
    'Selberg’s parity problem: a sieve only counts multiples, and that cannot tell numbers with an odd number of prime factors from those with an even number. Split the integers by Liouville’s λ live, sift them against the linear sieve bounds, and see why parity blocks gap 2 even under Elliott–Halberstam.',
};

export default function ParityProblemPage() {
  return (
    <TwinPrimesPageLayout slug="the-parity-problem">
      <PageHeader title="The Parity Problem" theme="purple">
        <p>
          A sieve finds primes by throwing away multiples, and all it ever uses is how many members of a set each number d divides. In 1949 Atle
          Selberg showed what that information cannot do: it cannot tell numbers with an <strong>odd</strong> number of prime factors from numbers
          with an <strong>even</strong> number. A prime has one factor, an odd number, and that is why sieves alone can never prove there are
          infinitely many twin primes, or even infinitely many primes.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="Same Counts, Different Sets"
          theme="purple"
          description={
            <p>
              Split the numbers up to x by the parity of Ω(n), the number of prime factors counted with repetition. Each dot is d times the share of a
              half that d divides; a sieve sees nothing else.
            </p>
          }
        />
        <SameCounts />
        <DeepDive title="Liouville’s function and Selberg’s example" accentColor="purple">
          <p>
            Liouville’s function is λ(n) = (−1)<sup>Ω(n)</sup>: +1 when n has an even number of prime factors counted with multiplicity, −1 when odd. So λ(12) =
            λ(2·2·3) = −1 and λ(10) = +1. Its partial sums L(x) = Σ λ(n) are small compared with x: L(10⁶) = −530, which the demo recomputes. The
            statement L(x) = o(x) is equivalent to the prime number theorem, and L(x) = O(x<sup>1/2+ε</sup>) is equivalent to the Riemann hypothesis.
          </p>
          <p>
            Since λ(dm) = λ(d)λ(m), the multiples of d with λ = +1 number (x/d + λ(d)L(x/d))/2, which is half of x/d up to the small error L(x/d)/2.
            Selberg’s example takes the two halves A₊ = {'{'}n : λ(n) = +1{'}'} and A₋ = {'{'}n : λ(n) = −1{'}'}. Both satisfy every hypothesis a sieve
            uses, with the same density 1/2 and the same local densities 1/d. If a sieve could prove a lower bound for primes in sets like these, it
            would prove one for A₊, which contains no primes at all.
          </p>
        </DeepDive>
      </section>

      <section className="mt-12 space-y-4">
        <SectionHeader
          title="The Best a Sieve Can Do"
          theme="purple"
          description={
            <p>
              Sift the numbers up to x by the primes below z = x<sup>1/s</sup> and divide the survivors by the expected count x·∏(1 − 1/p). Teal lines are the
              best bounds any sieve of this kind can prove; the coloured curves are the real counts.
            </p>
          }
        />
        <SieveBounds />
        <DeepDive title="The linear sieve and its extremal sets" accentColor="purple">
          <p>
            The linear sieve of Jurkat and Richert (1965), refined by Iwaniec, proves that the number of survivors S(x, z) lies between f(s) and F(s)
            times the expected count, up to errors that vanish as x grows, where sF(s) = 2e<sup>γ</sup> for s ≤ 3, f(s) = 0 for s ≤ 2, and the two are linked by
            (sF(s))′ = f(s − 1) and (sf(s))′ = F(s − 1). These bounds cannot be improved, and Selberg’s two halves are the reason: sifted, the odd half
            comes out at the top and the even half at the bottom. At s = 2, sifting by the primes below √x, the survivors are exactly the primes, and the
            best possible lower bound is 0.
          </p>
          <p>
            The true value for the integers is e<sup>γ</sup> ω(s), with Buchstab’s function ω(s) = 1/s on [1, 2] and (sω(s))′ = ω(s − 1) beyond. It sits strictly
            between the bounds. Knowing it requires knowing about the primes, which is what a sieve cannot supply.
          </p>
        </DeepDive>
      </section>

      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Where Parity Stops the Twins"
          theme="purple"
          description={
            <p>
              Pairs (n, n + 2) with neither number divisible by a prime below z, sorted by how many prime factors each has. Twin primes are the purple
              corner, Chen’s pairs the emerald cell next to it.
            </p>
          }
        />
        <RoughPairs />
        <DeepDive title="Why gap 2 needs a new idea, even under Elliott–Halberstam" accentColor="purple">
          <p>
            Every bound on gaps between primes so far comes from sieve weights. Assuming the Elliott–Halberstam conjecture, that primes are well
            distributed in progressions to moduli almost up to x, Goldston, Pintz and Yıldırım got gaps of at most 16 infinitely often (2005) and
            Maynard 12 (2013). Polymath8b (2014) reached 6 under the generalised Elliott–Halberstam conjecture, by showing that at least two of n, n + 2,
            n + 6 are prime infinitely often, and then argued in its Section 8 that 6 is the limit: no sieve-theoretic argument, under any distribution
            hypothesis of this kind, can get below it.
          </p>
          <p>
            The reason is Selberg’s example in a new dress. To prove gaps of 4 or less a sieve would have to show that n, n + 2 or n + 2, n + 6 are
            both prime for some n. Polymath8b multiplies every count by the weight (1 − λ(n)λ(n + 2))(1 − λ(n + 2)λ(n + 6)), built from Liouville’s
            function. Two primes both have λ = −1, so the weight is zero on every such pair; yet if λ behaves as randomly as everyone expects, the
            weighted counts in progressions look exactly like the unweighted ones. A sieve argument for gap 4 would then also prove a positive count
            for a weighted set that has none. To prove gap 2 one needs some information that sees the parity of the
            number of prime factors, which divisibility counts do not. Such information exists in special settings: Friedlander and Iwaniec (1998) proved
            that x² + y⁴ is prime infinitely often by using bilinear sums that break parity, and Heath-Brown (2001) did the same for x³ + 2y³. Nobody
            knows how to do it for n and n + 2.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="purple">
        <ul className="space-y-2 text-sm">
          <li>A sieve uses only how many members of a set each d divides, and that cannot tell an odd number of prime factors from an even number.</li>
          <li>Selberg’s example: the halves λ = +1 and λ = −1 look identical to a sieve, but only the second contains primes.</li>
          <li>So the best sieve lower bound at s = 2 is 0, and sieves give upper bounds of the right size for twins but no lower bound.</li>
          <li>Even under the generalised Elliott–Halberstam conjecture, sieve methods stop at gaps of 6. Gap 2 needs an idea that breaks parity.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/twin-primes/sieving-for-twins" className="text-module hover:underline">
            Sieving for Twins
          </Link>{' '}
          for the sieves themselves,{' '}
          <Link href="/twin-primes/chens-theorem" className="text-module hover:underline">
            Chen’s Theorem
          </Link>{' '}
          for how close one can get despite parity, and{' '}
          <Link href="/twin-primes/where-it-stands" className="text-module hover:underline">
            Where It Stands
          </Link>{' '}
          for the conditional bounds of 12 and 6.
        </p>
      </SummaryCard>
    </TwinPrimesPageLayout>
  );
}
