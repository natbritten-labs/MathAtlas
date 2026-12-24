import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { AlgorithmsPageLayout } from '@/components/Algorithms/AlgorithmsPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { FibCallsDemo } from '@/components/Algorithms/DynamicProgramming/FibCallsDemo';
import { EditDistanceDemo } from '@/components/Algorithms/DynamicProgramming/EditDistanceDemo';
import { KnapsackDemo } from '@/components/Algorithms/DynamicProgramming/KnapsackDemo';

export const metadata: Metadata = {
  title: 'Dynamic Programming | Algorithms | MathAtlas',
  description:
    'Watch plain recursion recompute Fibonacci numbers exponentially often and a table fix it, fill the edit distance and longest common subsequence tables for words you type, and solve the knapsack problem row by row, checked against every subset.',
};

const LINK = 'text-module hover:underline';

export default function DynamicProgrammingPage() {
  return (
    <AlgorithmsPageLayout slug="dynamic-programming">
      <div className="space-y-12">
        <PageHeader title="Dynamic Programming">
          <p>
            Many problems break into smaller versions of themselves, like divide and conquer, except that the smaller problems overlap: the same subproblem turns up again and again.
            Solving each one once and writing the answer in a table turns an exponential search into a polynomial one. That is dynamic programming, and it is behind spell checkers,
            the diff tools that compare files, DNA sequence alignment and speech recognition.
          </p>
        </PageHeader>

        <section className="space-y-4">
          <SectionHeader
            title="Remember What You Have Computed"
            description={<p>Watch the calls fib(n) makes, with plain recursion and with a table of answers already found.</p>}
          />
          <ClientOnly minHeight={680}>
            <FibCallsDemo />
          </ClientOnly>
          <p className="text-sm leading-relaxed text-muted-foreground">
            The plain recursion is correct, and hopeless: the calls form a tree in which fib(n − 2) is computed twice, fib(n − 3) three times, fib(n − 4) five times, the Fibonacci
            numbers themselves counting the waste. Storing each answer the first time (memoisation) leaves n + 1 different subproblems, each solved once. The same table can be filled
            bottom up, from fib(0) and fib(1) upwards, which avoids the recursion altogether and needs only the last two entries. Richard Bellman named the method in the early 1950s at
            the RAND Corporation; by his own account he chose “dynamic programming” partly because it sounded impressive and hid that the work was mathematical research.
          </p>
        </section>

        <section className="space-y-4">
          <SectionHeader
            title="Edit Distance and Common Subsequences"
            description={
              <p>
                How many single-letter insertions, deletions and substitutions turn one word into another? Type two words and watch the table answer for every pair of prefixes.
              </p>
            }
          />
          <ClientOnly minHeight={640}>
            <EditDistanceDemo />
          </ClientOnly>
          <p className="text-sm leading-relaxed text-muted-foreground">
            The key step is choosing the subproblems: the distance between the first i letters of one word and the first j of the other. The last letters must be matched, substituted,
            deleted or inserted, and each choice leaves a smaller pair of prefixes, so each cell depends only on three earlier ones. The measure is named after Vladimir Levenshtein
            (1965); the table method was published by Robert Wagner and Michael Fischer in 1974, and found independently many times, including by Saul Needleman and Christian Wunsch
            in 1970 for aligning protein sequences. Longest common subsequence uses the same table shape with a different rule; Unix’s diff program (James Hunt and Douglas McIlroy,
            1976) is built on it, with lines in place of letters.
          </p>
          <DeepDive title="Can edit distance be computed faster?" accentColor="indigo">
            <p>
              The table takes O(mn) time for words of lengths m and n, and for long DNA sequences that is a lot. In 2015 Arturs Backurs and Piotr Indyk showed that an algorithm
              taking O(n<sup>2−ε</sup>) time for any fixed ε &gt; 0 would refute the Strong Exponential Time Hypothesis, a conjecture about how hard satisfiability
              is. Lean proofs of October 2026, re-checked independently but not yet refereed, say that hypothesis is false, though no such algorithm came with them. The bound also follows from a weaker
              assumption, the Orthogonal Vectors hypothesis, which those proofs do not refute. If that one is true, the simple table is essentially the best possible, up to factors smaller than any power of n. This style of conditional lower
              bound is a large part of modern <ModuleLink href="/computational-complexity">Computational Complexity</ModuleLink>.
            </p>
          </DeepDive>
        </section>

        <section className="space-y-4">
          <SectionHeader
            title="The Knapsack Problem"
            description={
              <p>
                Pack items into a bag with a weight limit to get the most value, each item taken whole or not at all. Fill the table a row at a time and compare it with a greedy rule
                and with trying every subset.
              </p>
            }
          />
          <ClientOnly minHeight={640}>
            <KnapsackDemo />
          </ClientOnly>
          <p className="text-sm leading-relaxed text-muted-foreground">
            The table has one row per item and one column for every capacity from 0 up to the limit, so it takes O(nW) time for n items and capacity W. That looks polynomial but is
            not quite: W is a number, written with only about log₂ W digits, and the table grows with W itself. A capacity in the billions needs billions of columns. Such algorithms
            are called pseudo-polynomial, and knapsack is NP-hard (Richard Karp listed it among his 21 NP-complete problems in 1972), so no algorithm polynomial in the number of
            digits is known.
          </p>
        </section>

        <SummaryCard title="Key Takeaways">
          <ul className="space-y-2 text-sm">
            <li>Dynamic programming solves overlapping subproblems once each, stored in a table, turning exponential recursion into polynomial work.</li>
            <li>The craft is choosing subproblems: prefixes for edit distance and common subsequences, item counts and capacities for knapsack.</li>
            <li>Once the table is full, a path back from the final cell reads off the actual solution, not just its value.</li>
            <li>Knapsack’s O(nW) table is pseudo-polynomial: fast when the capacity is a small number, hopeless when it is huge.</li>
          </ul>
          <p className="mt-3 text-sm text-muted-foreground">
            See also:{' '}
            <Link href="/algorithms/greedy-algorithms" className={LINK}>
              Greedy Algorithms
            </Link>
            , where dynamic programming rescues change-making,{' '}
            <Link href="/algorithms/hard-problems" className={LINK}>
              Hard Problems
            </Link>{' '}
            for knapsack’s relatives, and <ModuleLink href="/computational-complexity">Computational Complexity</ModuleLink>.
          </p>
        </SummaryCard>
      </div>
    </AlgorithmsPageLayout>
  );
}
