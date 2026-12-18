import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { AlgorithmsPageLayout } from '@/components/Algorithms/AlgorithmsPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { SlidingWindowDemo } from '@/components/Algorithms/StringMatching/SlidingWindowDemo';
import { AliceSearchDemo } from '@/components/Algorithms/StringMatching/AliceSearchDemo';
import { WorstCaseDemo } from '@/components/Algorithms/StringMatching/WorstCaseDemo';

export const metadata: Metadata = {
  title: 'String Matching | Algorithms | MathAtlas',
  description:
    'Step the naive, Knuth–Morris–Pratt, Horspool and Rabin–Karp algorithms along text you type, race them across the first chapter of Alice’s Adventures in Wonderland, and find the input that defeats each one.',
};

const LINK = 'text-module hover:underline';

export default function StringMatchingPage() {
  return (
    <AlgorithmsPageLayout slug="string-matching">
      <div className="space-y-12">
        <PageHeader title="String Matching">
          <p>
            Find every place a pattern occurs in a text: a word in a document, a gene in a genome, a virus signature in a file. The obvious method lines the pattern up at each
            position and compares. It works, and on ordinary text it is not even slow, but it can be made to do m times too much work, and the better algorithms each rest on one idea
            about what a failed comparison reveals.
          </p>
        </PageHeader>

        <section className="space-y-4">
          <SectionHeader
            title="Sliding the Pattern"
            description={
              <p>
                Step each algorithm along the text and count its comparisons. Try the presets, then your own text and pattern.
              </p>
            }
          />
          <ClientOnly minHeight={600}>
            <SlidingWindowDemo />
          </ClientOnly>
          <p className="text-sm leading-relaxed text-muted-foreground">
            When the naive method fails after matching some characters, it has learned what those text characters are, and then throws the knowledge away by moving one place and
            starting again. Knuth–Morris–Pratt keeps it. Before searching, it computes for each prefix of the pattern the longest proper prefix that is also a suffix: the failure
            table. After a mismatch, that much of the pattern is already known to match, so the search continues without moving backwards in the text. Donald Knuth with Vaughan
            Pratt, and independently James Morris, found it around 1970; they published together in 1977. Rabin–Karp (Richard Karp and Michael Rabin, 1987) takes another route,
            replacing character comparisons with arithmetic on a rolling hash, which extends naturally to searching for many patterns at once.
          </p>
          <TheoremProof
            accent="indigo"
            name="KMP takes linear time"
            statement={<>Knuth–Morris–Pratt makes at most 2n character comparisons on a text of length n.</>}
          >
            <p>
              Track two quantities: i, the text position being read, and s = i − j, the shift of the pattern. Every comparison either succeeds, and i goes up by one, or fails, and
              then either i goes up (when j = 0) or the pattern slides forward and s goes up by at least one. Neither ever decreases, and each is at most n. So the number of
              comparisons is at most the total increase of i plus that of s, at most 2n. The failure table itself is built by the same argument in O(m) time.
            </p>
          </TheoremProof>
        </section>

        <section className="space-y-4">
          <SectionHeader
            title="Searching Alice"
            description={
              <p>
                All four algorithms search the first chapter of Alice’s Adventures in Wonderland, 11,252 characters, for longer and longer beginnings of a phrase.
              </p>
            }
          />
          <ClientOnly minHeight={560}>
            <AliceSearchDemo />
          </ClientOnly>
          <p className="text-sm leading-relaxed text-muted-foreground">
            On English text the naive method and KMP both do about one comparison per character, because most alignments fail on the first letter. Horspool’s simplification (Nigel
            Horspool, 1980) of the Boyer–Moore algorithm (Robert Boyer and J Strother Moore, 1977) does far better by reading the pattern from its right end: if the text character
            there does not occur in the pattern at all, no alignment covering it can match, and the pattern jumps its whole length. Searching for “the White Rabbit” it makes 1,193
            comparisons in all, about one for every nine characters of text, and the longer the pattern the fewer it needs. GNU grep, for one, uses a Boyer–Moore
            variant to search for fixed strings.
          </p>
        </section>

        <section className="space-y-4">
          <SectionHeader
            title="Each Shortcut Has a Worst Case"
            description={
              <p>
                On a text of 2,000 a’s, choose a pattern shape and length. Watch which algorithm the shape defeats.
              </p>
            }
          />
          <ClientOnly minHeight={560}>
            <WorstCaseDemo />
          </ClientOnly>
          <p className="text-sm leading-relaxed text-muted-foreground">
            Repetitive inputs like these are not only a curiosity: DNA has long repeats, and an attacker can feed a server exactly the input its search handles worst. A guaranteed
            O(n + m) bound is why KMP-style automata sit inside tools that must never stall, and why the full Boyer–Moore algorithm adds a second rule, built from the same idea as
            KMP’s failure table, to keep its worst case linear.
          </p>
          <DeepDive title="Searching for many patterns, and regular expressions" accentColor="indigo">
            <p>
              Alfred Aho and Margaret Corasick (1975) extended KMP’s failure links to a whole dictionary of patterns, searched in one pass: a single scan of the text finds every
              occurrence of every word in the dictionary. Their automaton is a special case of the finite automata that recognise regular expressions, the patterns with wildcards
              and repetition used by search tools. The theory of those machines, and what they can and cannot recognise, is part of{' '}
              <ModuleLink href="/theory-of-computation">Theory of Computation</ModuleLink>.
            </p>
          </DeepDive>
        </section>

        <SummaryCard title="Key Takeaways">
          <ul className="space-y-2 text-sm">
            <li>Naive matching tries every shift; it can take about n·m comparisons, though on ordinary text it is close to n.</li>
            <li>Knuth–Morris–Pratt uses a failure table so it never re-reads text, and makes at most 2n comparisons.</li>
            <li>Boyer–Moore and Horspool compare from the right and skip ahead, often reading only a fraction of the text.</li>
            <li>Rabin–Karp compares rolling hashes and checks characters only when they agree; a poor hash gives false alarms.</li>
          </ul>
          <p className="mt-3 text-sm text-muted-foreground">
            See also:{' '}
            <Link href="/algorithms/dynamic-programming" className={LINK}>
              Dynamic Programming
            </Link>{' '}
            for comparing strings that differ, and <ModuleLink href="/theory-of-computation">Theory of Computation</ModuleLink> for the automata behind pattern matching.
          </p>
        </SummaryCard>
      </div>
    </AlgorithmsPageLayout>
  );
}
