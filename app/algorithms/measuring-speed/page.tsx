import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { AlgorithmsPageLayout } from '@/components/Algorithms/AlgorithmsPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { Formula, Theorem } from '@/components/ProofTechniques/shared/Proof';
import { OperationCounterDemo } from '@/components/Algorithms/MeasuringSpeed/OperationCounterDemo';
import { GrowthRaceDemo } from '@/components/Algorithms/MeasuringSpeed/GrowthRaceDemo';
import { FitBigODemo } from '@/components/Algorithms/MeasuringSpeed/FitBigODemo';

export const metadata: Metadata = {
  title: 'Measuring Speed | Algorithms | MathAtlas',
  description:
    'Count how often each line of a program runs, race growth rates on a log scale, and read big-O and Θ off measured operation counts by finding the growth rate that keeps their ratio flat.',
};

const LINK = 'text-module hover:underline';

export default function MeasuringSpeedPage() {
  return (
    <AlgorithmsPageLayout slug="measuring-speed">
      <div className="space-y-12">
        <PageHeader title="Measuring Speed">
          <p>
            A stopwatch is a poor way to compare algorithms. The time depends on the machine, the language, the compiler and what else the computer is doing. Counting is better:
            choose a basic operation, such as a comparison or an addition, and count how many times the algorithm performs it on an input of size n. Then ask how that count grows as n
            grows. The growth rate, not the exact count, decides which algorithm wins on big inputs.
          </p>
        </PageHeader>

        <section className="space-y-4">
          <SectionHeader
            title="Counting Lines"
            description={
              <p>
                Each program below really runs, and counts how many times every line executes. Pick a program and slide n. The yellow line is the basic operation; the last figure
                shows what doubling n does to its count.
              </p>
            }
          />
          <ClientOnly minHeight={520}>
            <OperationCounterDemo />
          </ClientOnly>
          <p className="text-sm leading-relaxed text-muted-foreground">
            The innermost line dominates. Once n is large, the setup lines that run once are negligible, and so is the difference between n(n − 1)/2 and n²/2. Only the shape of the
            growth survives, and the doubling test reads it off directly: ×2 for linear, ×4 for quadratic, ×8 for cubic, +1 for logarithmic.
          </p>
        </section>

        <section className="space-y-4">
          <SectionHeader
            title="A Race Between Growth Rates"
            description={
              <p>
                Choose which growth functions to draw, how far to push n, and whether the vertical axis is logarithmic. The table shows how big an input each can handle at a billion
                operations per second.
              </p>
            }
          />
          <ClientOnly minHeight={640}>
            <GrowthRaceDemo />
          </ClientOnly>
          <p className="text-sm leading-relaxed text-muted-foreground">
            Faster computers barely help an exponential algorithm: a thousand times more speed lets 2ⁿ handle about ten more items. They help an n log n algorithm enormously. This is
            why algorithm design matters more than hardware for large inputs, and why problems with only exponential algorithms are called hard; see{' '}
            <Link href="/algorithms/hard-problems" className={LINK}>
              Hard Problems
            </Link>
            .
          </p>
          <Theorem accent="indigo" kind="Definition" name="Bachmann 1894, Landau 1909, Knuth 1976">
            f(n) = O(g(n)) if there are constants c &gt; 0 and n₀ with f(n) ≤ c·g(n) for every n ≥ n₀. f(n) = Ω(g(n)) if f(n) ≥ c·g(n) for every n ≥ n₀, for some c &gt; 0. And f(n) =
            Θ(g(n)) if both hold: f grows exactly as fast as g, up to constant factors.
          </Theorem>
          <DeepDive title="Why constants and small n are ignored" accentColor="indigo">
            <p>
              Big-O deliberately forgets two things: constant factors and small inputs. Constant factors depend on the machine and on what counts as one operation, so they are not a
              property of the algorithm. Small inputs are fast whatever you do. What is left is a statement about scaling that holds on any computer:
            </p>
            <Formula>if f = Θ(n²), doubling n multiplies the work by about 4.</Formula>
            <p>
              The price is that big-O can hide constants that matter in practice. Insertion sort’s Θ(n²) beats merge sort’s Θ(n log n) on short lists, which is why real library sorts
              switch to insertion sort for small pieces; see{' '}
              <Link href="/algorithms/merge-sort-and-quicksort" className={LINK}>
                Merge Sort and Quicksort
              </Link>
              . Memory matters too: a cache miss costs hundreds of simple operations, as{' '}
              <ModuleLink href="/how-computers-work/caches">How Computers Work: Caches</ModuleLink> shows, so two algorithms with equal counts can differ several times over in time.
            </p>
            <p>
              Paul Bachmann introduced the O notation in number theory in 1894, and Edmund Landau spread it. Donald Knuth argued in 1976 for Ω and Θ as their companions in the analysis
              of algorithms, with the meanings used here.
            </p>
          </DeepDive>
        </section>

        <section className="space-y-4">
          <SectionHeader
            title="Reading Big-O off Measurements"
            description={
              <p>
                Here the program runs at doubling sizes and every count is plotted on log–log axes. For each candidate growth rate the demo divides the counts by it; the right rate is
                the one that leaves a nearly constant ratio.
              </p>
            }
          />
          <ClientOnly minHeight={640}>
            <FitBigODemo />
          </ClientOnly>
          <p className="text-sm leading-relaxed text-muted-foreground">
            On log–log axes a power law c·nᵏ is a straight line of slope k, so the slope estimates the exponent. A logarithmic factor bends the line only slightly, which is why merge
            sort’s slope comes out a little above 1. The same test, measured counts against a predicted rate, checks every algorithm in this module, and{' '}
            <Link href="/algorithms/recurrences" className={LINK}>
              Recurrences
            </Link>{' '}
            shows how to predict the rate before measuring.
          </p>
        </section>

        <SummaryCard title="Key Takeaways">
          <ul className="space-y-2 text-sm">
            <li>Measure an algorithm by counting a basic operation as a function of the input size n, not by timing it.</li>
            <li>Only the growth rate matters for large n: lower-order terms and constant factors are dropped, giving O, Ω and Θ.</li>
            <li>Doubling n multiplies a Θ(n) count by 2, Θ(n²) by 4, Θ(n³) by 8; a Θ(log n) count gains one; Θ(2ⁿ) doubles with every extra item.</li>
            <li>The right growth rate is the one whose ratio to the measured counts stays flat; on log–log axes a power law is a line whose slope is its exponent.</li>
          </ul>
          <p className="mt-3 text-sm text-muted-foreground">
            See also:{' '}
            <Link href="/algorithms/recurrences" className={LINK}>
              Recurrences
            </Link>{' '}
            for predicting growth rates, <ModuleLink href="/computational-complexity">Computational Complexity</ModuleLink> for classes of problems by cost, and{' '}
            <ModuleLink href="/how-computers-work">How Computers Work</ModuleLink> for why real times also depend on memory.
          </p>
        </SummaryCard>
      </div>
    </AlgorithmsPageLayout>
  );
}
