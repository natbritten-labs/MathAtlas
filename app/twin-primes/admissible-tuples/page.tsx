import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { TwinPrimesPageLayout } from '@/components/TwinPrimes/TwinPrimesPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { TupleChecker } from '@/components/TwinPrimes/Tuples/TupleChecker';
import { ConstellationRace } from '@/components/TwinPrimes/Tuples/ConstellationRace';
import { NarrowSearch } from '@/components/TwinPrimes/Tuples/NarrowSearch';

export const metadata: Metadata = {
  title: 'Admissible Tuples | Twin Primes | MathAtlas',
  description:
    'Which patterns can primes repeat forever? Check any tuple prime by prime, race six prime constellations against the Hardy–Littlewood k-tuple conjecture up to 10⁸, and search for the narrowest admissible tuples.',
};

export default function AdmissibleTuplesPage() {
  return (
    <TwinPrimesPageLayout slug="admissible-tuples">
      <PageHeader title="Admissible Tuples" theme="purple">
        <p>
          Twin primes are one pattern: p and p + 2. There are others. Cousins are p, p + 4; triplets are p, p + 2, p + 6; quadruplets p, p + 2, p + 6,
          p + 8. But p, p + 2, p + 4 happens only once, at 3, 5, 7, because one of the three is always a multiple of 3. A pattern that no prime
          rules out like this is called <strong>admissible</strong>, and the k-tuple conjecture says every admissible pattern is all prime
          infinitely often. This idea is the hinge of the modern bounded-gap results.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="Is the Pattern Admissible?"
          theme="purple"
          description={
            <p>
              Type a tuple of offsets or pick one. Each row shows the residue classes mod a prime that the offsets occupy; a row with every square
              filled blocks the pattern. Below a million the demo counts how often the pattern really is all prime.
            </p>
          }
        />
        <TupleChecker />
        <DeepDive title="Why only small primes matter" accentColor="purple">
          <p>
            Write the tuple as n + h₁, …, n + h<sub>k</sub>. If the offsets hit every residue class mod p, then whatever n is, n + hᵢ ≡ 0 mod p for some i, so
            that member is divisible by p and is prime only if it equals p. That can happen for at most finitely many n. If instead some class r is
            missed, choosing n ≡ −r mod p keeps every member coprime to p.
          </p>
          <p>
            k offsets can occupy at most k classes, so a prime p &gt; k always has a free class. Admissibility is therefore a finite check over the
            primes up to k. It is a necessary condition for a pattern to recur; the conjecture is that it is also sufficient.
          </p>
        </DeepDive>
      </section>

      <section className="mt-12 space-y-4">
        <SectionHeader
          title="The k-Tuple Conjecture, Tested"
          theme="purple"
          description={
            <p>
              Six constellations counted live up to ten million, or a hundred million if you ask, each divided by its Hardy–Littlewood prediction.
              Click a pattern to highlight it.
            </p>
          }
        />
        <ConstellationRace />
        <DeepDive title="de Polignac, Hardy and Littlewood" accentColor="purple">
          <p>
            In 1849 Alphonse de Polignac conjectured that every even number is the gap between consecutive primes infinitely often; the twin prime
            conjecture is the case of gap 2. In 1923 G. H. Hardy and J. E. Littlewood, in the third paper of their series “Some problems of ‘Partitio
            numerorum’” (Acta Mathematica 44), gave a precise prediction for any admissible tuple H = (h₁, …, h<sub>k</sub>): the number of n ≤ x with every
            n + hᵢ prime should be about
          </p>
          <p className="text-center font-mono">𝔖(H) ∫₂ˣ dt / (log t)<sup>k</sup>,&nbsp;&nbsp;&nbsp;𝔖(H) = ∏ₚ (1 − ν<sub>p</sub>/p)(1 − 1/p)<sup>−k</sup>,</p>
          <p>
            where ν<sub>p</sub> is the number of classes mod p that H occupies. Each factor compares the chance that p divides none of the k numbers with the
            chance for k independent random numbers. 𝔖(H) is zero exactly when H is inadmissible. For twins 𝔖 = 2C₂ ≈ 1.3203; for p, p + 6 the factor
            at 3 doubles it, since 0 and 6 occupy one class mod 3 rather than two.
          </p>
          <p>
            Not one case with k ≥ 2 is proved. The best results go the other way round: for some admissible tuples, at least two of the members are
            prime infinitely often, which is what{' '}
            <Link href="/twin-primes/gpy-and-zhang" className="text-module hover:underline">
              GPY and Zhang
            </Link>{' '}
            and{' '}
            <Link href="/twin-primes/maynard-tao-and-polymath" className="text-module hover:underline">
              Maynard, Tao and Polymath
            </Link>{' '}
            prove.
          </p>
        </DeepDive>
      </section>

      <section className="mt-12 space-y-4">
        <SectionHeader
          title="The Narrowest Tuples"
          theme="purple"
          description={
            <p>
              For k offsets, H(k) is the smallest possible width of an admissible tuple. A greedy sieve searches for narrow ones; compare its
              result with the proved minimum.
            </p>
          }
        />
        <NarrowSearch />
        <DeepDive title="From tuples to prime gaps" accentColor="purple">
          <p>
            The bounded-gap theorems all have the same shape: <em>for every admissible k-tuple, infinitely many translates n + H contain at least two
            primes</em>, for some explicit k. If that holds, two primes differ by at most the width of H infinitely often, so the gap bound is H(k).
            Zhang’s k was 3.5 million; Maynard’s method needs k = 105, and Polymath8b’s refinements k = 50, giving the bound H(50) = 246.
          </p>
          <p>
            By the prime number theorem, the primes between k and about k log k form an admissible tuple (none of them is divisible by a prime up to
            k), so H(k) grows no faster than k log k. Hensley and Richards (1974) showed that it can be narrower than the first k primes beyond 1,
            which surprisingly makes the k-tuple conjecture incompatible with the second Hardy–Littlewood conjecture π(x + y) ≤ π(x) + π(y).
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="purple">
        <ul className="space-y-2 text-sm">
          <li>A tuple is admissible when, for every prime p, it misses at least one residue class mod p; only primes up to k need checking.</li>
          <li>The Hardy–Littlewood k-tuple conjecture (1923) predicts how often each admissible pattern is all prime, through the singular series 𝔖(H).</li>
          <li>Up to 10⁸ the counts of twins, cousins, sexy pairs, triplets and quadruplets all agree with the prediction to within 1%.</li>
          <li>No pattern with two or more members is proved to repeat forever; bounded gaps come from proving two primes in some translate.</li>
          <li>The gap bound is the width H(k) of the narrowest admissible k-tuple, so every reduction in k shrinks the bound.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/twin-primes/the-twin-prime-constant" className="text-module hover:underline">
            The Twin Prime Constant
          </Link>{' '}
          for the k = 2 case of the singular series,{' '}
          <Link href="/twin-primes/gpy-and-zhang" className="text-module hover:underline">
            GPY and Zhang
          </Link>{' '}
          for the first finite k, and{' '}
          <Link href="/twin-primes/maynard-tao-and-polymath" className="text-module hover:underline">
            Maynard, Tao and Polymath
          </Link>{' '}
          for k = 50 and the bound 246.
        </p>
      </SummaryCard>
    </TwinPrimesPageLayout>
  );
}
