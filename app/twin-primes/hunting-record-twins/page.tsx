import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { TwinPrimesPageLayout } from '@/components/TwinPrimes/TwinPrimesPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ProthTester } from '@/components/TwinPrimes/Records/ProthTester';
import { TwinSearch } from '@/components/TwinPrimes/Records/TwinSearch';
import { RecordTable } from '@/components/TwinPrimes/Records/RecordTable';

export const metadata: Metadata = {
  title: 'Hunting Record Twins | Twin Primes | MathAtlas',
  description:
    'Record twin primes have the form k·2ⁿ ± 1. Run Proth’s test and the Lucas–Lehmer–Riesel test step by step in BigInt, search for twins the way PrimeGrid does, and browse the twenty largest known twin primes with every digit count recomputed.',
};

export default function HuntingRecordTwinsPage() {
  return (
    <TwinPrimesPageLayout slug="hunting-record-twins">
      <PageHeader title="Hunting Record Twins" theme="purple">
        <p>
          The largest known twin primes are 2996863034895·2<sup>1290000</sup> − 1 and + 1, each 388,342 digits long, found in September 2016. Numbers that size
          cannot be tested by trial division or even by general-purpose primality proofs in reasonable time. Almost every record twin has the form
          k·2ⁿ ± 1, because for those numbers there are tests that take about one squaring per digit in binary, and they decide primality with certainty.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="Proth and Riesel, Step by Step"
          theme="purple"
          description={
            <p>
              Pick k and n and run both tests in BigInt. The bar fills one modular squaring at a time, and the strip of 0s and 1s is the leading bits of
              the current residue. Purple means prime, rose composite.
            </p>
          }
        />
        <ProthTester />
        <DeepDive title="Why one squaring per bit is enough" accentColor="purple">
          <p>
            Fermat’s little theorem says a<sup>N−1</sup> ≡ 1 (mod N) for prime N, but some composites pass too. François Proth (1878) found a version that is a
            proof: if N = k·2ⁿ + 1 with k odd and k &lt; 2ⁿ, and a<sup>(N−1)/2</sup> ≡ −1 (mod N) for some a, then N is prime. The reason is that the order of a
            mod any prime factor q of N must then be divisible by 2ⁿ, forcing q &gt; 2ⁿ &gt; √N. Choosing a with Jacobi symbol (a | N) = −1 makes the test
            decisive both ways. Computing a<sup>(N−1)/2</sup> is a<sup>k</sup> followed by n − 1 squarings.
          </p>
          <p>
            For N = k·2ⁿ − 1 the group to use is not the integers mod N but a quadratic extension, where N + 1 = k·2ⁿ plays the role of N − 1. That is the
            Lucas–Lehmer test for Mersenne numbers (k = 1, start at 4, square and subtract 2), extended by Hans Riesel in 1969 to any k &lt; 2ⁿ, with a
            starting value V<sub>k</sub>(P, 1) from a Lucas sequence; Øystein Rødseth (1994) gave the simple rule for choosing P used here. The program LLR, by Jean
            Penné, runs this test in the searches.
          </p>
        </DeepDive>
      </section>

      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Search Like PrimeGrid"
          theme="purple"
          description={
            <p>
              Fix n and try every odd k. Most k are thrown out because one of the two numbers has a small prime factor; only the survivors are tested. The
              grey band fills as k advances, and twins found are marked in purple.
            </p>
          }
        />
        <TwinSearch />
        <DeepDive title="Sieve first, test later" accentColor="purple">
          <p>
            For a fixed n, whether a prime p divides k·2ⁿ − 1 depends only on k mod p, so a sieve can strike out whole progressions of k at once, exactly as
            in the sieve of Eratosthenes, but over k. Two numbers have to survive, so a twin sieve removes about twice as many residues per prime, and
            what survives is close to the fraction ∏(1 − 2/p) that{' '}
            <Link href="/twin-primes/sieving-for-twins" className="text-module hover:underline">
              Sieving for Twins
            </Link>{' '}
            computes. Real searches sieve with primes up to 10¹² or more before running a single test.
          </p>
          <p>
            PrimeGrid, a volunteer computing project, has run twin prime searches with n fixed and a huge range of k: with the Twin Prime Search it found
            65516468355·2<sup>333333</sup> ± 1 in 2009, and 3756801695685·2<sup>666669</sup> ± 1 followed in December 2011. The 2016 record came instead from its Sophie Germain Prime Search at n = 1,290,000, which looks for primes p and 2p + 1 among the same
            numbers: twins turn up as a by-product, because if k·2ⁿ − 1 is prime the program tests k·2ⁿ + 1 as well.
          </p>
        </DeepDive>
      </section>

      <section className="mt-12 space-y-4">
        <SectionHeader
          title="The Twenty Largest"
          theme="purple"
          description={
            <p>
              The twenty largest known twin primes, from the Prime Pages. Orange bars were found before 2024, faded purple since; the bright bar is the one selected. Click a bar, then time
              BigInt squarings in your browser to estimate how long a test of the record would take here.
            </p>
          }
        />
        <RecordTable />
        <DeepDive title="Records and what they prove" accentColor="purple">
          <p>
            A record twin prime says nothing about the conjecture: infinitely many pairs is a statement no finite list can settle. Records are a test of
            algorithms and hardware, and they keep the heuristics honest. The number of twin pairs of a given size found by a search matches the
            Hardy–Littlewood prediction, which is how the search projects estimate how much work the next record will take (see{' '}
            <Link href="/twin-primes/counting-twins" className="text-module hover:underline">
              Counting Twins
            </Link>
            ).
          </p>
          <p>
            The list changes. The third entry, at 144,654 digits, was found in January 2026, and sixteen of the twenty date from 2024 or later. The Prime
            Pages list was retrieved on 8 December 2026.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="purple">
        <ul className="space-y-2 text-sm">
          <li>Record twin primes have special forms, mostly k·2ⁿ ± 1, because those numbers have fast deterministic primality tests.</li>
          <li>Proth’s test (k·2ⁿ + 1) and the Lucas–Lehmer–Riesel test (k·2ⁿ − 1) each take about n modular squarings.</li>
          <li>Searches sieve out nearly every candidate first; both numbers being prime is rarer than one by a factor of about log N.</li>
          <li>The largest known twins, 2996863034895·2<sup>1290000</sup> ± 1 (388,342 digits), were found by PrimeGrid in September 2016.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/cryptography" className="text-module hover:underline">
            Cryptography
          </Link>{' '}
          for primality testing in practice,{' '}
          <Link href="/twin-primes/sieving-for-twins" className="text-module hover:underline">
            Sieving for Twins
          </Link>{' '}
          for the sieve that removes candidates, and{' '}
          <Link href="/twin-primes/counting-twins" className="text-module hover:underline">
            Counting Twins
          </Link>{' '}
          for how many twins of each size to expect.
        </p>
      </SummaryCard>
    </TwinPrimesPageLayout>
  );
}
