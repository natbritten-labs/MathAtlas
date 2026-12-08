import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { TwinPrimesPageLayout } from '@/components/TwinPrimes/TwinPrimesPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { TwinSieveGrid } from '@/components/TwinPrimes/Sieve/TwinSieveGrid';
import { LegendreTable } from '@/components/TwinPrimes/Sieve/LegendreTable';
import { UpperBounds } from '@/components/TwinPrimes/Sieve/UpperBounds';

export const metadata: Metadata = {
  title: 'Sieving for Twins | Twin Primes | MathAtlas',
  description:
    'The sieve of Eratosthenes adapted to twin primes: strike two residue classes for every prime, count the survivors exactly with Legendre’s identity, and see why Brun’s truncated sieve gives upper bounds of the right size, from Selberg’s 8 to Lichtman’s 3.2996, but no lower bound.',
};

export default function SievingForTwinsPage() {
  return (
    <TwinPrimesPageLayout slug="sieving-for-twins">
      <PageHeader title="Sieving for Twins" theme="purple">
        <p>
          The sieve of Eratosthenes finds primes by striking out multiples. To find twin pairs, strike out more: for each prime p, every n with p | n
          and every n with p | n + 2. What survives sieving by the primes up to √(N + 2) are the smaller members of twin pairs. The sieve finds the
          twins perfectly. The trouble starts when you try to <em>count</em> what it leaves without running it.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="Two Classes per Prime"
          theme="purple"
          description={
            <p>
              Step through the primes up to 19 on the numbers 1 to 400. Blue cells are struck because p divides n, amber because p divides n + 2. The
              purple survivors at the end are the twin pairs.
            </p>
          }
        />
        <TwinSieveGrid />
        <DeepDive title="The sieve, and the count it suggests" accentColor="purple">
          <p>
            Each odd prime p strikes two of every p numbers, and 2 strikes one of every two. If those strikes were independent, the fraction surviving the
            primes up to y would be ½ ∏<sub>2 &lt; p ≤ y</sub> (1 − 2/p), and multiplying by N gives the <strong>main term</strong>. It is the same product of
            local factors as in{' '}
            <Link href="/twin-primes/the-twin-prime-constant" className="text-module hover:underline">
              The Twin Prime Constant
            </Link>
            , seen from the sieve’s side.
          </p>
          <p>
            For small y the main term is accurate. The question is whether it stays accurate all the way to y = √N, where the survivors are exactly
            the twins. It does not, and not only because of rounding: the last demo shows the main term at y = √x overshooting the true count by about
            26%.
          </p>
        </DeepDive>
      </section>

      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Legendre’s Identity"
          theme="purple"
          description={
            <p>
              Inclusion–exclusion counts the survivors exactly, as a sum over every product d of the sieving primes. Stop the sum early and you get Brun’s
              bounds, alternately above and below the truth.
            </p>
          }
        />
        <LegendreTable />
        <DeepDive title="From Legendre to Brun" accentColor="purple">
          <p>
            Adrien-Marie Legendre used inclusion–exclusion in 1808 to count primes: subtract the multiples of each prime, add back the multiples of each
            product of two, and so on. For twins the identity reads S(N, y) = Σ μ(d) A<sub>d</sub>, with A<sub>d</sub> the number of n ≤ N for which d divides n(n + 2). It is
            exact. But each A<sub>d</sub> is ρ(d)N/d plus an error of up to ρ(d), and there are 2<sup>π(y)</sup> terms. With y as large as √N the errors overwhelm everything.
          </p>
          <p>
            Viggo Brun’s idea (1915–1920) was to stop early. The Bonferroni inequalities say that cutting inclusion–exclusion after the terms with an even
            number of primes overcounts and after an odd number undercounts, as the bars show. Stopping at a level that grows slowly with N keeps the
            errors small at the cost of a weaker main term, and Brun could still sieve with y a small power of N. That was enough for upper bounds
            close to the truth: first π₂(x) ≤ C x (log log x)²/(log x)² (1915), then, by 1920, C x/(log x)², the right order; and for the convergence of{' '}
            <Link href="/twin-primes/bruns-constant" className="text-module hover:underline">
              Brun’s constant
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Upper Bounds, and No Lower Bound"
          theme="purple"
          description={
            <p>
              A century of sieve upper bounds, each a multiple of the predicted count, in teal, against the true count, computed live. The best is 3.2996
              times the prediction. No sieve gives a lower bound above zero.
            </p>
          }
        />
        <UpperBounds />
        <DeepDive title="Why the lower bound is lost" accentColor="purple">
          <p>
            Atle Selberg’s sieve (1947) chooses the weights in Brun’s method optimally and gives π₂(x) ≤ 8 times the prediction. Using the
            Bombieri–Vinogradov theorem on primes in progressions, Bombieri and Davenport (1966) brought it to 4, and a string of improvements, many using
            Chen’s switching principle, reached 3.39951 (Jie Wu, 2004) and 3.299565 (Jared Duker Lichtman, Algebra &amp; Number Theory, 2025).
          </p>
          <p>
            Lower bounds are another matter. The same methods applied to give a lower bound for the twins return a negative number, which says nothing.
            That is not a lack of cleverness. Selberg showed that a sieve which only knows how many numbers fall in each residue class cannot tell numbers
            with an odd number of prime factors from those with an even number, and so cannot separate primes from products of two primes. This parity
            problem is the subject of{' '}
            <Link href="/twin-primes/the-parity-problem" className="text-module hover:underline">
              The Parity Problem
            </Link>
            , and getting around it partially gave{' '}
            <Link href="/twin-primes/chens-theorem" className="text-module hover:underline">
              Chen’s Theorem
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="purple">
        <ul className="space-y-2 text-sm">
          <li>The twin sieve strikes two residue classes for each odd prime (one for 2); sieving to √(N + 2) leaves exactly the twin pairs.</li>
          <li>Legendre’s identity counts the survivors exactly, but its 2<sup>π(y)</sup> error terms swamp the main term once y is large.</li>
          <li>Brun’s truncation gives alternating upper and lower bounds and, with care, an upper bound of the right order for π₂(x).</li>
          <li>The best upper bound is 3.2996 times the prediction (Lichtman, 2025). Sieves give no lower bound: the parity problem.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/twin-primes/pairs-of-primes" className="text-module hover:underline">
            Pairs of Primes
          </Link>{' '}
          for the residue classes the sieve strikes,{' '}
          <Link href="/twin-primes/the-parity-problem" className="text-module hover:underline">
            The Parity Problem
          </Link>{' '}
          for the obstruction, and{' '}
          <Link href="/twin-primes/gpy-and-zhang" className="text-module hover:underline">
            GPY and Zhang
          </Link>{' '}
          for the sieve that found bounded gaps instead.
        </p>
      </SummaryCard>
    </TwinPrimesPageLayout>
  );
}
