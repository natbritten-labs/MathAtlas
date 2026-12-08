import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { TwinPrimesPageLayout } from '@/components/TwinPrimes/TwinPrimesPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { GapChampions } from '@/components/TwinPrimes/Gaps/GapChampions';
import { MaximalGaps } from '@/components/TwinPrimes/Gaps/MaximalGaps';
import { CramerModel } from '@/components/TwinPrimes/Gaps/CramerModel';

export const metadata: Metadata = {
  title: 'Gaps Large and Small | Twin Primes | MathAtlas',
  description:
    'Count every gap between primes up to 10⁸ live and watch 6 become the jumping champion; set the 85 known maximal gaps against Cramér’s (log p)²; and see where Cramér’s random model of the primes succeeds and fails. With the large-gap theorems of Ford, Green, Konyagin, Maynard and Tao.',
};

export default function GapsLargeAndSmallPage() {
  return (
    <TwinPrimesPageLayout slug="gaps-large-and-small">
      <PageHeader title="Gaps Large and Small" theme="purple">
        <p>
          The twin prime conjecture is about the smallest gaps between primes. The other end matters too: how large can a gap get? Near a number x the
          average gap is about log x, by the prime number theorem, but gaps vary enormously around that average, from 2 to more than forty times it. This
          lesson counts them, finds the most common one, and compares the record gaps with the random model Harald Cramér proposed in 1936.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="The Jumping Champion"
          theme="purple"
          description={
            <p>
              Every gap between consecutive primes up to N, on a log scale. Orange marks the most common gap so far, the jumping champion; the chips list
              every change of champion as the count goes on.
            </p>
          }
        />
        <GapChampions />
        <DeepDive title="Why 6, then 30, then 210" accentColor="purple">
          <p>
            By Hardy and Littlewood’s conjecture, the number of prime pairs p, p + g up to x is about 𝔖(g)·x/(log x)², with 𝔖(g) = 2C₂·∏(p − 1)/(p − 2)
            over the odd primes p dividing g. So a gap divisible by 3 gets a factor 2, by 5 a factor 4/3, by 7 a factor 6/5. For consecutive primes, a long
            gap is also less likely simply because it has to avoid primes in between, which costs about e<sup>−g/log x</sup>. The champion balances the two:
            for a long time 6 = 2·3 wins, but once log x is large enough, 30 = 2·3·5 does, and later 210.
          </p>
          <p>
            Andrew Odlyzko, Michael Rubinstein and Marek Wolf made this precise in “Jumping champions” (Experimental Mathematics, 1999), estimating the
            changeover to 30 at about 1.7 × 10³⁵ and to 210 at about 10⁴²⁵. Erdős and Straus had shown in 1980 that the champions tend to infinity if the
            Hardy–Littlewood conjecture holds in a strong form. Exhaustive searches of prime gaps stop around 2⁶⁴ ≈ 1.8 × 10¹⁹, so 30 has never been seen to win.
          </p>
        </DeepDive>
      </section>

      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Maximal Gaps"
          theme="purple"
          description={
            <p>
              The 85 known maximal gaps, each larger than every gap before it, against log p. The amber curve is Cramér’s (log p)², the rose one Granville’s
              1.1229 (log p)². Rows below 10⁸ turn teal as your browser finds them again.
            </p>
          }
        />
        <MaximalGaps />
        <DeepDive title="How large can gaps get?" accentColor="purple">
          <p>
            Upper bounds are weak. The best unconditional result, Baker, Harman and Pintz (2001), puts a prime in every interval [x, x + x<sup>0.525</sup>] for large
            x, so gaps are at most p<sup>0.525</sup>. Even the Riemann hypothesis only gives about √p·log p. Cramér conjectured (log p)², and computation agrees: the
            largest ratio gap/(log p)² seen past p = 7 is 0.9206, for the gap of 1132 after 1,693,182,318,746,371.
          </p>
          <p>
            Lower bounds go the other way: there are infinitely many gaps larger than a constant times log p·log log p·log log log log p/(log log log p)²,
            proved by Robert Rankin in 1938 after Westzynthius and Erdős. Erdős offered $10,000 to show the constant could be taken as large as you like. In
            August 2014 Kevin Ford, Ben Green, Sergei Konyagin and Terence Tao, and independently James Maynard using his sieve from the small-gap problem,
            did exactly that (both in Annals of Mathematics, 2016). Together the five then improved the bound itself, removing one factor of log log log p
            from the denominator (Journal of the American Mathematical Society, 2018).
          </p>
          <p>
            Maynard’s sieve, built to find primes close together, turned out to find long stretches without primes as well; see{' '}
            <Link href="/twin-primes/maynard-tao-and-polymath" className="text-module hover:underline">
              Maynard, Tao and Polymath
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Cramér’s Random Primes"
          theme="purple"
          description={
            <p>
              Call each number “prime” with probability 1/log n and compare. Sky and purple bars are the real gaps, amber the model’s. Roll the dice again,
              or keep only odd numbers.
            </p>
          }
        />
        <CramerModel />
        <DeepDive title="What the model forgets" accentColor="purple">
          <p>
            Cramér’s model captures the prime number theorem and nothing else. It treats “n is prime” as independent coin tosses, so it allows two
            consecutive numbers to be prime, and it treats n and n + 2 as independent when in fact if n is odd, so is n + 2, and if 3 does not divide n,
            it may divide n + 2. Correcting for each small prime turns the model’s x/(log x)² twins into Hardy and Littlewood’s 2C₂·x/(log x)²; see{' '}
            <Link href="/twin-primes/the-twin-prime-constant" className="text-module hover:underline">
              The Twin Prime Constant
            </Link>
            .
          </p>
          <p>
            The same correction matters for large gaps. Maier (1985) showed that the primes in short intervals are not distributed as the model says, and
            Granville (1995) concluded that maximal gaps should reach about 2e<sup>−γ</sup> ≈ 1.1229 times (log p)² infinitely often, above Cramér’s guess. The
            data so far cannot tell the two apart.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="purple">
        <ul className="space-y-2 text-sm">
          <li>The average gap near x is log x, but gaps range from 2 to many times that; odd gaps never occur after 3.</li>
          <li>6 has been the most common gap since 947 and should stay so until about 10³⁵, when 30 takes over.</li>
          <li>Cramér predicted maximal gaps near (log p)²; the largest known ratio is 0.9206, and it is open whether gaps can exceed (log p)².</li>
          <li>Ford, Green, Konyagin, Maynard and Tao (2014–2018) proved that large gaps are larger than Rankin’s 1938 bound by any constant factor, and more.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/twin-primes/pairs-of-primes" className="text-module hover:underline">
            Pairs of Primes
          </Link>{' '}
          for why gaps are even,{' '}
          <Link href="/twin-primes/counting-twins" className="text-module hover:underline">
            Counting Twins
          </Link>{' '}
          for the smallest gap counted, and{' '}
          <Link href="/number-theory/prime-distribution" className="text-module hover:underline">
            Prime Distribution
          </Link>{' '}
          in Number Theory for the prime number theorem.
        </p>
      </SummaryCard>
    </TwinPrimesPageLayout>
  );
}
