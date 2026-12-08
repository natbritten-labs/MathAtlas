import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { TwinPrimesPageLayout } from '@/components/TwinPrimes/TwinPrimesPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ChenStrip } from '@/components/TwinPrimes/Chen/ChenStrip';
import { ChenRace } from '@/components/TwinPrimes/Chen/ChenRace';
import { OmegaShift } from '@/components/TwinPrimes/Chen/OmegaShift';

export const metadata: Metadata = {
  title: 'Chen’s Theorem | Twin Primes | MathAtlas',
  description:
    'Chen Jingrun proved that infinitely many primes p have p + 2 prime or a product of two primes. Find Chen primes live, count them against the twins up to ten million, and see how many prime factors p + 2 usually has.',
};

export default function ChensTheoremPage() {
  return (
    <TwinPrimesPageLayout slug="chens-theorem">
      <PageHeader title="Chen’s Theorem" theme="purple">
        <p>
          In 1966 Chen Jingrun announced the closest anyone has come to the twin prime conjecture along the sieve road: there are infinitely many primes
          p for which p + 2 is either prime or the product of two primes. His full proof appeared in 1973. Primes with this property are now called{' '}
          <strong>Chen primes</strong>: 2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 47, … The first prime that is not one is 43, since 45 = 3·3·5.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="Twin, Chen or Neither"
          theme="purple"
          description={
            <p>
              The primes in a window of 600 numbers, coloured by what p + 2 is. Move the window and click any prime to see p + 2 factored.
            </p>
          }
        />
        <ChenStrip />
        <DeepDive title="Chen Jingrun and the road to 1 + 2" accentColor="purple">
          <p>
            Sieve methods had been creeping towards the twin prime conjecture in this weaker form for decades. Viggo Brun’s sieve already showed around 1920
            that infinitely many n have n and n + 2 each with at most nine prime factors; Alfréd Rényi (1948) made p prime and p + 2 a
            product of at most K primes for some fixed K. Chen, working in Beijing, pushed K down to 2. He announced the result in 1966 and published
            the proof in Scientia Sinica in 1973, through the Cultural Revolution. The same paper proves the companion statement for Goldbach’s
            conjecture: every large even number is a prime plus a number with at most two prime factors, the result known in China as “1 + 2”.
          </p>
          <p>
            Chen’s theorem holds for every even gap h, not just 2: infinitely many primes p have p + h prime or a product of two primes. P. M. Ross gave
            a shorter proof in 1975. Ben Green and Terence Tao (2006) showed that the Chen primes contain infinitely many three-term arithmetic
            progressions, a step towards their theorem on progressions in the primes.
          </p>
        </DeepDive>
      </section>

      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Counting Chen Primes"
          theme="purple"
          description={
            <p>
              Every prime up to ten million classified by Ω(p + 2), counted against x on log–log axes. Read the counts at any x with the slider.
            </p>
          }
        />
        <ChenRace />
        <DeepDive title="How Chen got around parity" accentColor="purple">
          <p>
            By{' '}
            <Link href="/twin-primes/the-parity-problem" className="text-module hover:underline">
              The Parity Problem
            </Link>
            , a sieve cannot tell p + 2 with one prime factor from p + 2 with two, so it cannot isolate the twins. Chen does not try to: he counts primes
            p for which p + 2 has no prime factor below a small power of p and at most two prime factors in all, and the parity barrier does not forbid a lower bound for a set
            that mixes one and two factors.
          </p>
          <p>
            The obstacle is the numbers p + 2 = q₁q₂q₃ with three largish prime factors, which a sieve cannot tell apart from p + 2 = q₁q₂. Chen
            subtracts an upper bound for them, and the key is his switching principle: instead of sifting the numbers p + 2, he counts the products
            q₁q₂q₃ − 2 that are prime, a different sieve problem whose upper bound turns out to be small enough. Weighted sieves and the
            Bombieri–Vinogradov theorem do the rest. The result is a positive lower bound of the expected order, x/(log x)².
          </p>
        </DeepDive>
      </section>

      <section className="mt-12 space-y-4">
        <SectionHeader
          title="How Many Factors Has p + 2?"
          theme="purple"
          description={
            <p>
              For the primes p up to x, the share of p + 2 with one, two, three or more prime factors, against Ω(n) for all numbers up to x in grey.
            </p>
          }
        />
        <OmegaShift />
        <DeepDive title="What the histogram says about the conjecture" accentColor="purple">
          <p>
            The twin prime conjecture is the claim that the purple bar never drops to zero: that among the primes up to x, a positive fraction of about
            1.32/log x have p + 2 prime as well, as the Hardy–Littlewood prediction in{' '}
            <Link href="/twin-primes/counting-twins" className="text-module hover:underline">
              Counting Twins
            </Link>{' '}
            says. Chen’s theorem proves that the purple and emerald bars together stay above a fixed multiple of 1/log x. Both bars shrink as x grows,
            purple faster, because the typical number of prime factors creeps up like log log x.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="purple">
        <ul className="space-y-2 text-sm">
          <li>Chen Jingrun (announced 1966, published 1973): infinitely many primes p have p + 2 prime or a product of two primes.</li>
          <li>Every twin prime is a Chen prime; up to ten million there are about four Chen primes for every twin.</li>
          <li>Chen avoids the parity problem by counting one and two prime factors together, with a switching trick to discard three.</li>
          <li>Going from “at most two” to “exactly one” is exactly the step the parity problem forbids.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/twin-primes/the-parity-problem" className="text-module hover:underline">
            The Parity Problem
          </Link>{' '}
          for why one factor is out of reach,{' '}
          <Link href="/twin-primes/sieving-for-twins" className="text-module hover:underline">
            Sieving for Twins
          </Link>{' '}
          for Brun’s sieve, which Chen’s descends from, and{' '}
          <Link href="/twin-primes/gpy-and-zhang" className="text-module hover:underline">
            GPY and Zhang
          </Link>{' '}
          for a different road that proves bounded gaps.
        </p>
      </SummaryCard>
    </TwinPrimesPageLayout>
  );
}
