import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { HowComputersWorkPageLayout } from '@/components/HowComputersWork/HowComputersWorkPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { Formula, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { AccessPatternDemo } from '@/components/HowComputersWork/Caches/AccessPatternDemo';
import { AssociativityDemo } from '@/components/HowComputersWork/Caches/AssociativityDemo';
import { LatencyDemo } from '@/components/HowComputersWork/Caches/LatencyDemo';

export const metadata: Metadata = {
  title: 'Caches | How Computers Work | MathAtlas',
  description:
    'Run real access patterns through a cache simulator and watch the hit rate: rows against columns, arrays against linked lists. Then associativity and LRU, and the latencies of the memory hierarchy.',
};

const LINK = 'text-module hover:underline';

export default function CachesPage() {
  return (
    <HowComputersWorkPageLayout slug="caches">
      <PageHeader title="Caches" theme="purple">
        <p>
          A processor can add two numbers in well under a nanosecond, but fetching a number from main memory takes about a hundred. Memory that is both large and fast cannot be
          built cheaply (see{' '}
          <Link href="/how-computers-work/memory" className={LINK}>
            Memory
          </Link>{' '}
          for why SRAM is fast and DRAM is dense), so every computer keeps small, fast copies of recently used memory close to the processor: caches. They work because programs are
          predictable. Data used once is likely to be used again soon (temporal locality), and data next to it is likely to be used next (spatial locality).
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="Access Patterns"
          theme="purple"
          description={
            <p>
              Four ways of reading the same kilobyte of data, through a direct-mapped cache. Press Play and watch the cells turn green for hits and rose for misses; purple outlines
              mark what the cache holds. Then give the cache more lines or bigger blocks.
            </p>
          }
        />
        <ClientOnly minHeight={760}>
          <AccessPatternDemo />
        </ClientOnly>
        <p className="text-sm leading-relaxed text-muted-foreground">
          A cache moves memory in blocks (also called lines), here 16 bytes, and an address splits into three parts: the offset within the block, the index that says which line the
          block may live in, and the tag, the rest of the address, stored beside the line to say which block is there. Reading a matrix row by row uses every byte of each block it
          fetches. Reading it column by column uses 4 bytes of each block and moves on, and with a small cache the block is gone before the next column wants it. This is why the
          order of nested loops over a matrix can change their speed several times over, and why numerical libraries multiply matrices in cache-sized tiles (see{' '}
          <ModuleLink href="/linear-algebra">Linear Algebra</ModuleLink>). A linked list scattered through memory defeats spatial locality entirely: each node is its own miss.
        </p>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Associativity and Replacement"
          theme="purple"
          description={
            <p>
              A loop reads a[i] and b[i] together, and the two arrays start exactly one cache-size apart. Every configuration has the same 16 lines; only the number of places a
              block may go changes.
            </p>
          }
        />
        <ClientOnly minHeight={700}>
          <AssociativityDemo />
        </ClientOnly>
        <p className="text-sm leading-relaxed text-muted-foreground">
          In a direct-mapped cache each block has exactly one possible line, so two blocks with the same index evict each other even when the rest of the cache is empty. An n-way
          set-associative cache groups the lines into sets of n and lets a block use any line of its set, checking all n tags at once. When the set is full, the replacement policy
          picks a victim: least recently used (LRU) is the usual choice. Misses come in three kinds: compulsory (the first touch of a block), capacity (the data in use is larger
          than the cache) and conflict (too many blocks want the same set), and associativity cures only the last.
        </p>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="The Memory Hierarchy"
          theme="purple"
          description={<p>Latencies from a cache hit to a packet across the Atlantic, on a log scale. Then set the hit rates of a two-level cache and see the average.</p>}
        />
        <ClientOnly minHeight={640}>
          <LatencyDemo />
        </ClientOnly>
        <TheoremProof
          kind="Rule"
          name="average memory access time"
          accent="purple"
          statement={<>For one level of cache, the average memory access time is the hit time plus the miss rate times the miss penalty, the time to fetch from the next level.</>}
        >
          <Formula>AMAT = hit time + miss rate × miss penalty</Formula>
          <p>
            Every access pays the hit time, because the cache is checked first. A fraction m of accesses (the miss rate) also pays the penalty, so the average is t + m·P. With
            several levels, the penalty of one level is the average access time of the next, which gives the nested formula in the demo:
          </p>
          <Formula>
            AMAT = t<sub>1</sub> + m<sub>1</sub> (t<sub>2</sub> + m<sub>2</sub> · t<sub>memory</sub>).
          </Formula>
          <p>
            Because main memory is two hundred times slower than L1 here, even a 5% miss rate costs more than the hits themselves: halving the miss rate does more than halving the
            hit time.
          </p>
        </TheoremProof>
        <DeepDive title="Where caches came from, and what they cost" accentColor="purple">
          <p>
            Maurice Wilkes described the idea in 1965 as a “slave memory”, a small fast store that keeps copies of words from a large slow one. IBM’s System/360 Model 85, announced
            in 1968, was the first commercial computer with a cache. Today a typical processor core has separate L1 caches for instructions and data of tens of kilobytes, an L2 of
            around a megabyte, and shares a last-level cache of tens of megabytes with the other cores.
          </p>
          <p>
            Caches are invisible to the program’s results but not to its timing, and that timing can be measured by another program. Measuring which lines are cached is the basis
            of cache side-channel attacks, which can read secrets such as cryptographic keys (see <ModuleLink href="/cryptography">Cryptography</ModuleLink>), and of Spectre (
            <Link href="/how-computers-work/pipelines-and-prediction" className={LINK}>
              Pipelines and Prediction
            </Link>
            ).
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="purple">
        <ul className="space-y-2 text-sm">
          <li>Caches hold recently used blocks of memory. They work because of temporal and spatial locality.</li>
          <li>An address splits into tag, index and offset. A direct-mapped cache allows one line per block; n-way associativity allows n, which removes conflict misses.</li>
          <li>The same data read in a different order can go from mostly hits to all misses: rows against columns, arrays against linked lists.</li>
          <li>Average memory access time = hit time + miss rate × miss penalty. Main memory is about a hundred nanoseconds away, so small miss rates dominate.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/how-computers-work/memory" className={LINK}>
            Memory
          </Link>{' '}
          for the SRAM and DRAM that caches and main memory are made of, <ModuleLink href="/linear-algebra">Linear Algebra</ModuleLink> for the matrix computations that tiling
          speeds up, and <ModuleLink href="/algorithms">Algorithms</ModuleLink> for data structures chosen with memory in mind.
        </p>
      </SummaryCard>
    </HowComputersWorkPageLayout>
  );
}
