import React from 'react';
import Link from 'next/link';
import { DataStructuresPageLayout } from '@/components/DataStructures/DataStructuresPageLayout';
import { LINK, PageHeader, Prose, SectionHeader, SummaryCard } from '@/components/DataStructures/shared/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { TrieDemo } from '@/components/DataStructures/Tries/TrieDemo';
import { AutocompleteDemo } from '@/components/DataStructures/Tries/AutocompleteDemo';
import { SuffixDemo } from '@/components/DataStructures/Tries/SuffixDemo';

export default function TriesPage() {
  return (
    <DataStructuresPageLayout slug="tries-and-strings">
      <PageHeader title="Tries and Suffix Arrays">
        <p>
          A phone suggests words after two letters, and an editor finds a phrase in a long document as you type it. Both treat a word as a sequence of letters and not as one
          indivisible key. A trie shares the common beginnings of words, so it can answer “what starts with this?”. A suffix array sorts every ending of a text, so it can answer
          “where does this occur?”.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader title="Words That Share Beginnings">
          <p>Type a few words. Each is a path down from the root, one letter per node, and words with the same beginning share its nodes. Then look words up.</p>
        </SectionHeader>
        <ClientOnly minHeight={620}>
          <TrieDemo />
        </ClientOnly>
        <TheoremProof
          accent="cyan"
          name="lookup cost"
          statement={<>Looking up a word of L letters in a trie takes at most L steps, however many words are stored.</>}
        >
          <p>
            Start at the root and read the word from left to right. Each letter selects at most one child of the current node, so each letter costs one step. If there is no child for
            a letter, no stored word begins with the part read so far, and the search stops early. After all L letters, the mark on the node reached says whether a word ends there.
            The number of stored words never enters.
          </p>
        </TheoremProof>
        <Prose>
          <p>
            René de la Briandais described the structure for computers in 1959, and Edward Fredkin named it in 1960, from the middle of “retrieval”. Most people now say “try”, to keep it apart from
            “tree”.
          </p>
          <p>
            A hash table also finds a word in time proportional to its length, since it must read the word to hash it. What the trie adds is order: all words with a given prefix are in
            one subtree, and a walk in letter order lists them alphabetically. The price is memory, because every letter may cost a node with its own table of children. Merging chains
            of single children into one edge saves much of it. Internet routers search prefixes in the same way, to find the longest stored prefix of a packet’s address.
          </p>
        </Prose>
      </section>

      <section className="space-y-4">
        <SectionHeader title="Autocomplete">
          <p>This trie holds every word in the first chapter of Alice’s Adventures in Wonderland, with its frequency. Type a beginning, or tap letters, and it ranks the completions.</p>
        </SectionHeader>
        <ClientOnly minHeight={620}>
          <AutocompleteDemo />
        </ClientOnly>
        <DeepDive title="Finding the most frequent completions quickly" accentColor="cyan">
          <p>
            Listing every word below the prefix and sorting them would work, but a short prefix has many words below it. Instead each node stores the total count of all words in its
            subtree. No word in the subtree can be more frequent than that total, so it is an upper bound.
          </p>
          <p>
            The search keeps a <Link href="/data-structures/heaps-and-priority-queues" className={LINK}>priority queue</Link> of unopened branches and finished words, and always takes
            the one with the largest number. When a finished word comes out on top, no unopened branch can hide a more frequent one, so it is the next suggestion. This is the same
            best-first idea as in <ModuleLink href="/algorithms/shortest-paths">Algorithms: Shortest Paths</ModuleLink>.
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader title="Suffix Arrays: Search Inside a Text">
          <p>
            Any substring of a text is the beginning of one of its suffixes. Sort the suffixes, and all occurrences of a pattern sit together, where binary search finds them. Try your
            own text, then a whole chapter.
          </p>
        </SectionHeader>
        <ClientOnly minHeight={760}>
          <SuffixDemo />
        </ClientOnly>
        <Prose>
          <p>
            Only the starting positions are stored, one number for each character, because the suffixes themselves are already in the text. Udi Manber and Gene Myers introduced suffix
            arrays in 1990 as a smaller replacement for suffix trees, which are tries of all suffixes with their chains merged. A pattern of length L is found in about L log₂ n
            character comparisons at worst. After the sorting is done, each new search is cheap, unlike the single-pass methods in{' '}
            <ModuleLink href="/algorithms/string-matching">Algorithms: String Matching</ModuleLink>, which read the whole text for each pattern.
          </p>
          <p>
            Neighbours in the sorted list share the longest beginnings, so the longest repeated phrase in a text is the longest prefix shared by two neighbours. Genome search tools
            such as BWA and Bowtie rest on a compressed relative of the suffix array, the FM-index.
          </p>
        </Prose>
      </section>

      <SummaryCard>
        <ul className="space-y-2 text-sm">
          <li>A trie stores each word as a path of letters, and words with the same beginning share nodes.</li>
          <li>A lookup costs one step per letter, whatever the number of words, and every word with a given prefix is in one subtree.</li>
          <li>Storing subtree totals lets autocomplete open only the most promising branches.</li>
          <li>A suffix array lists the starts of all suffixes in sorted order, so binary search finds every occurrence of a substring.</li>
        </ul>
        <p className="text-sm text-muted-foreground">
          See also: <ModuleLink href="/algorithms/string-matching">Algorithms: String Matching</ModuleLink> for searching without an index.
        </p>
      </SummaryCard>
    </DataStructuresPageLayout>
  );
}
