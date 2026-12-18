import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { AlgorithmsPageLayout } from '@/components/Algorithms/AlgorithmsPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { IntervalDemo } from '@/components/Algorithms/Greedy/IntervalDemo';
import { HuffmanDemo } from '@/components/Algorithms/Greedy/HuffmanDemo';
import { CoinChangeDemo } from '@/components/Algorithms/Greedy/CoinChangeDemo';

export const metadata: Metadata = {
  title: 'Greedy Algorithms | Algorithms | MathAtlas',
  description:
    'Test four greedy rules for booking talks and find the inputs that defeat three of them, build a Huffman code for the first chapter of Alice’s Adventures in Wonderland, and see greedy change-making fail with pre-1971 British coins.',
};

const LINK = 'text-module hover:underline';

export default function GreedyAlgorithmsPage() {
  return (
    <AlgorithmsPageLayout slug="greedy-algorithms">
      <div className="space-y-12">
        <PageHeader title="Greedy Algorithms">
          <p>
            A greedy algorithm builds its answer one piece at a time, always taking whatever looks best right now and never reconsidering. Kruskal’s and Prim’s algorithms are greedy,
            and they are right. Greedy rules are fast and easy to write, but most of them are wrong for most problems; the work is in proving which ones are right, and in finding the
            input that breaks the others.
          </p>
        </PageHeader>

        <section className="space-y-4">
          <SectionHeader
            title="Booking a Room"
            description={
              <p>
                Each bar is a talk with a start and end time; one room can host one talk at a time. Choose a greedy rule, step through it, and compare its total with the best
                possible. Then load the input built to fool it.
              </p>
            }
          />
          <ClientOnly minHeight={640}>
            <IntervalDemo />
          </ClientOnly>
          <TheoremProof
            accent="indigo"
            name="earliest finish is optimal"
            statement={<>Repeatedly booking the talk that finishes first, among those that do not clash with talks already booked, books as many talks as possible.</>}
          >
            <p>
              Let the greedy bookings be g₁, g₂, …, g<sub>k</sub> in order of finishing time, and let o₁, o₂, …, o<sub>m</sub> be any other clash-free set of bookings, also in order. Greedy stays
              ahead: g<sub>i</sub> finishes no later than o<sub>i</sub>, for every i ≤ k. For i = 1 this is the rule itself. If g<sub>i</sub> finishes no later than o<sub>i</sub>, then o<sub>i+1</sub>, which starts after o<sub>i</sub> ends,
              also starts after g<sub>i</sub> ends, so it was available when greedy chose g<sub>i+1</sub>, and greedy chose something finishing no later. Now if m were bigger than k, the talk o<sub>k+1</sub> would
              start after o<sub>k</sub>, and so after g<sub>k</sub>, ends, and greedy would not have stopped at k. So m ≤ k.
            </p>
          </TheoremProof>
        </section>

        <section className="space-y-4">
          <SectionHeader
            title="Huffman Coding"
            description={
              <p>
                Give common characters short codes and rare ones long codes. Step through Huffman’s algorithm on the first chapter of Alice’s Adventures in Wonderland, or on text you
                type.
              </p>
            }
          />
          <ClientOnly minHeight={640}>
            <HuffmanDemo />
          </ClientOnly>
          <p className="text-sm leading-relaxed text-muted-foreground">
            David Huffman found the method in 1952 as a graduate student at MIT, in a term paper for Robert Fano’s information theory course, beating the method Fano and Claude
            Shannon had proposed. Because no code is a prefix of another, a stream of bits decodes without separators: follow the tree from the root until a leaf is reached. On
            Alice’s first chapter it averages 4.43 bits per character, against a floor of 4.39 set by the entropy of the character frequencies and 6 bits for a fixed-length code for
            the 63 different characters. Huffman codes still sit inside ZIP files, PNG images and JPEG photographs, usually after another stage has found repeated phrases, since
            coding one character at a time cannot exploit them. <ModuleLink href="/information-theory">Information Theory</ModuleLink> explains where the entropy floor comes from.
          </p>
          <DeepDive title="Why merging the two rarest is safe" accentColor="indigo">
            <p>
              In some optimal code tree the two rarest characters are siblings at the deepest level: if a rarer character sat higher than a more common one, swapping them would not
              lengthen the total. Merging those two into a single character whose count is their sum then turns the problem into the same problem with one fewer character, and the
              cost of any tree for the smaller problem is the cost of the expanded tree minus a fixed amount, the merged count. So an optimal tree for the smaller problem expands to an
              optimal tree for the original, and induction finishes the proof.
            </p>
          </DeepDive>
        </section>

        <section className="space-y-4">
          <SectionHeader
            title="When Greed Fails: Making Change"
            description={
              <p>
                To pay an amount in the fewest coins, it seems obvious to take the largest coin that fits, again and again. Compare that with the true fewest for different coin
                systems, including your own.
              </p>
            }
          />
          <ClientOnly minHeight={640}>
            <CoinChangeDemo />
          </ClientOnly>
          <p className="text-sm leading-relaxed text-muted-foreground">
            For euro, sterling and US coins greedy change is always optimal; coin systems with that property are called canonical. The British coins in use before decimalisation in 1971
            were not: four shillings, 48 pence, is two florins, but greedy pays a half crown, a shilling and a sixpence. Checking a coin system does not mean trying every amount. Dexter
            Kozen and Shmuel Zaks proved in 1994 that if greedy ever fails, it fails below the sum of the two largest coins, and David Pearson gave a polynomial-time test in 2005. The
            true fewest coins come from dynamic programming, which tries every last coin instead of only the largest.
          </p>
        </section>

        <SummaryCard title="Key Takeaways">
          <ul className="space-y-2 text-sm">
            <li>A greedy algorithm commits to the choice that looks best now; it is fast, and correct only when a proof says so.</li>
            <li>For interval scheduling, booking the earliest finish is optimal; earliest start, shortest and fewest clashes all fail on some input.</li>
            <li>Huffman’s algorithm merges the two rarest symbols repeatedly and builds an optimal prefix code, within one bit per symbol of the entropy.</li>
            <li>Largest-coin-first change is optimal for some coin systems and not others; dynamic programming always finds the fewest coins.</li>
          </ul>
          <p className="mt-3 text-sm text-muted-foreground">
            See also:{' '}
            <Link href="/algorithms/minimum-spanning-trees" className={LINK}>
              Minimum Spanning Trees
            </Link>{' '}
            for greedy algorithms that are always right,{' '}
            <Link href="/algorithms/dynamic-programming" className={LINK}>
              Dynamic Programming
            </Link>{' '}
            for what to do when greed fails, and <ModuleLink href="/information-theory">Information Theory</ModuleLink>.
          </p>
        </SummaryCard>
      </div>
    </AlgorithmsPageLayout>
  );
}
