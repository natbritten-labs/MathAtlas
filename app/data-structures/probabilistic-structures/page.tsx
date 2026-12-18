import React from 'react';
import Link from 'next/link';
import { DataStructuresPageLayout } from '@/components/DataStructures/DataStructuresPageLayout';
import { LINK, PageHeader, Prose, SectionHeader, SummaryCard } from '@/components/DataStructures/shared/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { BloomDemo } from '@/components/DataStructures/Sketches/BloomDemo';
import { BloomRateDemo } from '@/components/DataStructures/Sketches/BloomRateDemo';
import { CountMinDemo } from '@/components/DataStructures/Sketches/CountMinDemo';
import { HyperLogLogDemo } from '@/components/DataStructures/Sketches/HyperLogLogDemo';

export default function ProbabilisticStructuresPage() {
  return (
    <DataStructuresPageLayout slug="probabilistic-structures">
      <PageHeader title="Probabilistic Structures">
        <p>
          How many different people visited a site today? Has this address been seen before? Exact answers need a record of everything seen, which may not fit in memory. If a small, known
          chance of error is acceptable, a few kilobytes can be enough. The three structures here all keep a summary of hashes and forget the items, and the size of their errors can be
          worked out in advance.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader title="Bloom Filters">
          <p>
            A Bloom filter is a row of bits. To store a word, hash it k ways and turn on those k bits. To test a word, look at its k bits. Store some words, then try to catch the filter
            out.
          </p>
        </SectionHeader>
        <ClientOnly minHeight={640}>
          <BloomDemo />
        </ClientOnly>
        <Prose>
          <p>
            The errors go one way only. Bits are never turned off, so a stored word always tests positive, and “no” is always right. “Yes” may be a coincidence. Burton Bloom proposed the
            filter in 1970, when a hash table of every exceptional word did not fit in a machine’s memory. Databases now use one to avoid pointless disk reads: if the filter says a key is
            not in a file, the file is never opened, and a false positive costs only a wasted read.
          </p>
        </Prose>
      </section>

      <section className="space-y-4">
        <SectionHeader title="Predicting the Error">
          <p>Load a filter with a thousand keys and test it on twenty thousand others. Change the space and the number of hash functions.</p>
        </SectionHeader>
        <ClientOnly minHeight={560}>
          <BloomRateDemo />
        </ClientOnly>
        <TheoremProof
          accent="cyan"
          name="false positive rate"
          statement={<>With m bits, n stored keys and k random hash functions, the false positive rate is about (1 − e<sup>−kn/m</sup>)ᵏ, smallest when k = (m/n) ln 2, where it is about 0.6185<sup>m/n</sup>.</>}
        >
          <p>
            Storing n keys picks kn bits at random. A given bit is missed by all of them with probability (1 − 1/m)<sup>kn</sup> ≈ e<sup>−kn/m</sup>, so a fraction of about p = 1 − e<sup>−kn/m</sup> of the bits is on. A new
            key’s k bits are then all on with probability about pᵏ. This treats the bits as independent, which is very nearly true for large m.
          </p>
          <p>
            To choose k, write k = −(m/n) ln(1 − p). The logarithm of the rate is k ln p = −(m/n) ln(1 − p) ln p, and the product ln(1 − p) ln p is symmetric in p and 1 − p and largest at
            p = 1/2. So the best filter is half full: e<sup>−kn/m</sup> = 1/2, giving k = (m/n) ln 2 and a rate of (1/2)ᵏ = 0.6185…<sup>m/n</sup>. Ten bits per key give a rate just under 1%,
            whatever the size of the keys.
          </p>
        </TheoremProof>
      </section>

      <section className="space-y-4">
        <SectionHeader title="Count–Min Sketch: How Often?">
          <p>
            Replace the bits with counters. Each word adds one to a counter in every row. Here the sketch has read the first chapter of Alice’s Adventures in Wonderland. Ask it for a
            word’s count.
          </p>
        </SectionHeader>
        <ClientOnly minHeight={760}>
          <CountMinDemo />
        </ClientOnly>
        <DeepDive title="Why the smallest counter is a good guess" accentColor="cyan">
          <p>
            Each counter for a word holds its true count plus the counts of any words that share the counter, so no counter is ever too low. Suppose the rows have w counters and the text has
            N words. The other words add at most N/w to a given counter on average. By Markov’s inequality, the chance that they add more than e times that is at most 1/e.
          </p>
          <p>
            The rows use independent hash functions, so the chance that every one of d rows is over by more than eN/w is at most e⁻ᵈ, and the smallest counter is the estimate. Graham Cormode and
            S. Muthukrishnan published this in 2005. The error is measured against the whole text, so frequent words are estimated well and rare ones poorly: the sketch is for finding what is
            common. Markov’s inequality appears in <ModuleLink href="/probability">Probability</ModuleLink>.
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader title="HyperLogLog: How Many Different?">
          <p>
            Toss coins until the first head. If someone’s longest run of tails was three, they probably played a few rounds; if it was twenty, about a million. HyperLogLog reads each hash as
            a run of coin tosses.
          </p>
        </SectionHeader>
        <ClientOnly minHeight={760}>
          <HyperLogLogDemo />
        </ClientOnly>
        <Prose>
          <p>
            One run of tails is a noisy guide, so the sketch uses the first bits of each hash to deal items among m registers, and each register remembers its own longest run. A harmonic mean
            combines them, which keeps one lucky register from spoiling the estimate. Philippe Flajolet, Éric Fusy, Olivier Gandouet and Frédéric Meunier published it in 2007, the last of
            a line that Flajolet began with Nigel Martin in the early 1980s. The typical error is 1.04/√m, and it does not depend on how many items there are.
          </p>
          <p>
            Two sketches with the same hash function combine by taking the larger value in each register, which gives exactly the sketch of both streams together. So a site can count each day
            separately, then ask for the number of distinct visitors in a month. Database systems offer it under names such as “approximate count distinct”.
          </p>
        </Prose>
      </section>

      <SummaryCard>
        <ul className="space-y-2 text-sm">
          <li>A Bloom filter answers “have I seen this?” with no false negatives and a false positive rate you choose: ten bits per key give about 1%.</li>
          <li>A count–min sketch estimates how often something occurred; it is never too low, and is rarely too high by much.</li>
          <li>HyperLogLog estimates the number of distinct items to within about 1.04/√m, using m tiny registers.</li>
          <li>All three store hashes and not items, so duplicates and item size cost nothing extra.</li>
        </ul>
        <p className="text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/data-structures/hash-tables" className={LINK}>
            Hash Tables
          </Link>{' '}
          for exact membership, and <ModuleLink href="/probability">Probability</ModuleLink>.
        </p>
      </SummaryCard>
    </DataStructuresPageLayout>
  );
}
