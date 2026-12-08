import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { TwinPrimesPageLayout } from '@/components/TwinPrimes/TwinPrimesPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { LiveCount } from '@/components/TwinPrimes/Counting/LiveCount';
import { PublishedCounts } from '@/components/TwinPrimes/Counting/PublishedCounts';
import { WindowSampler } from '@/components/TwinPrimes/Counting/WindowSampler';

export const metadata: Metadata = {
  title: 'Counting Twins | Twin Primes | MathAtlas',
  description:
    'Count the twin primes live up to 10⁸ and compare π₂(x) with the Hardy–Littlewood prediction 2C₂∫dt/(log t)². Read the published counts to 10¹⁹, recompute the small ones, and sieve windows up to 10¹³ to test the predicted density.',
};

export default function CountingTwinsPage() {
  return (
    <TwinPrimesPageLayout slug="counting-twins">
      <PageHeader title="Counting Twins" theme="purple">
        <p>
          Write π₂(x) for the number of twin pairs (p, p + 2) with p ≤ x. The twin prime conjecture says π₂(x) grows without bound. In 1923 G. H. Hardy
          and J. E. Littlewood went further and predicted how fast:
        </p>
        <p className="text-center font-mono">π₂(x) ≈ 2C₂ ∫₂ˣ dt / (log t)², with C₂ = 0.6601618…</p>
        <p>
          Nobody has proved it, or even that π₂(x) tends to infinity, but it has matched every count anyone has made, now up to 10¹⁹ and beyond.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="Count Them Yourself"
          theme="purple"
          description={
            <p>
              The purple curve is π₂(x), counted live by a sieve; the amber dashes are the Hardy–Littlewood prediction. Scaled by x/(log x)², both would
              sit on the grey line at 2C₂ if the cruder form of the prediction were exact.
            </p>
          }
        />
        <LiveCount />
        <DeepDive title="Where the prediction comes from" accentColor="purple">
          <p>
            By the prime number theorem, a number near t is prime with probability about 1/log t. If n and n + 2 were prime independently, a pair would
            occur near t with probability 1/(log t)², and summing over t gives ∫ dt/(log t)². They are not independent: if n is an odd prime, n + 2 is
            certainly odd, which doubles the chance, and each odd prime p rules out two classes for n instead of the one or two that independent events
            would lose. Correcting prime by prime multiplies the guess by 2C₂ ≈ 1.3203, worked out in{' '}
            <Link href="/twin-primes/the-twin-prime-constant" className="text-module hover:underline">
              The Twin Prime Constant
            </Link>
            .
          </p>
          <p>
            Hardy and Littlewood stated it in “Some problems of ‘Partitio Numerorum’ III” (Acta Mathematica 44, 1923), as one case of a conjecture for every
            pattern of primes. The simpler form 2C₂ x/(log x)² is asymptotically the same, since ∫₂ˣ dt/(log t)² = x/(log x)² (1 + 2/log x + …), but at
            any size you can reach the integral is far closer: at 10¹⁸ the simple form is about 5% low, the integral off by less than one part in sixty
            million.
          </p>
        </DeepDive>
      </section>

      <section className="mt-12 space-y-4">
        <SectionHeader
          title="The Published Counts"
          theme="purple"
          description={
            <p>
              π₂(10ⁿ) for n up to 19, as computed over fifty years, beside the prediction. Your browser recomputes the rows up to 10⁷ and ticks them.
              The plot shows how big the difference is, against √x.
            </p>
          }
        />
        <PublishedCounts />
        <DeepDive title="Who counted, and how far" accentColor="purple">
          <p>
            Richard Brent counted the twins to 10¹¹ in the 1970s. Thomas Nicely took the count to 10¹⁴ by 1995 and eventually to 2 × 10¹⁶; along the
            way he found a flaw in Intel’s Pentium chip (see{' '}
            <Link href="/twin-primes/bruns-constant" className="text-module hover:underline">
              Brun’s Constant
            </Link>
            ). Xavier Gourdon and Pascal Sebah, and Tomás Oliveira e Silva, carried the counts further: there are 808,675,888,577,436 twin pairs below
            10¹⁸.
          </p>
          <p>
            The differences between count and prediction change sign and stay far smaller than √x. That is what one expects if the twins behave like a
            random process with the predicted density, and it parallels the Riemann hypothesis for the primes themselves. For twins nothing of the kind
            is proved: there is no error term because there is no theorem.
          </p>
        </DeepDive>
      </section>

      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Windows Far Out"
          theme="purple"
          description={
            <p>
              Jump to any X up to 10¹³ and sieve a window there. Each purple dot is one window: the twins found divided by the number predicted for that
              window. The prediction is local, so it should hold wherever you look.
            </p>
          }
        />
        <WindowSampler />
        <DeepDive title="Density, not just a total" accentColor="purple">
          <p>
            The integral form says more than a total count: it says that near t the twin pairs have density 2C₂/(log t)². A window of length H near X
            should hold about 2C₂H/(log X)² pairs, provided H is long enough to average out the irregularities. Near 10¹² that is one pair in every 580
            numbers or so. Windows of a million numbers give a few thousand pairs, so the count should be within a few per cent of the prediction, and it
            is.
          </p>
          <p>
            How short a window can be and still be guaranteed to contain a twin pair is out of reach: that would imply the conjecture. For primes alone the
            question is about gaps, taken up in{' '}
            <Link href="/twin-primes/gaps-large-and-small" className="text-module hover:underline">
              Gaps Large and Small
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="purple">
        <ul className="space-y-2 text-sm">
          <li>π₂(x) counts the twin pairs up to x: 35 up to a thousand, 440,312 up to 10⁸, 808,675,888,577,436 up to 10¹⁸.</li>
          <li>Hardy and Littlewood (1923) predicted π₂(x) ≈ 2C₂ ∫₂ˣ dt/(log t)², with C₂ ≈ 0.6601618, and every count since agrees.</li>
          <li>At 10¹⁸ the prediction is off by about 13 million, less than one part in sixty million and far below √x.</li>
          <li>None of this is proved: it is not even known that π₂(x) tends to infinity.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/number-theory/prime-distribution" className="text-module hover:underline">
            Prime Distribution
          </Link>{' '}
          in Number Theory for the prime number theorem behind 1/log t,{' '}
          <Link href="/twin-primes/the-twin-prime-constant" className="text-module hover:underline">
            The Twin Prime Constant
          </Link>{' '}
          for where 2C₂ comes from, and{' '}
          <Link href="/twin-primes/admissible-tuples" className="text-module hover:underline">
            Admissible Tuples
          </Link>{' '}
          for the same prediction for other patterns.
        </p>
      </SummaryCard>
    </TwinPrimesPageLayout>
  );
}
