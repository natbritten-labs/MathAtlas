import React from 'react';
import Link from 'next/link';
import { DataStructuresPageLayout } from '@/components/DataStructures/DataStructuresPageLayout';
import { LINK, PageHeader, Prose, SectionHeader, SummaryCard } from '@/components/DataStructures/shared/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { Formula, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { AddressDemo } from '@/components/DataStructures/Arrays/AddressDemo';
import { StrideDemo } from '@/components/DataStructures/Arrays/StrideDemo';
import { LayoutDemo } from '@/components/DataStructures/Arrays/LayoutDemo';

export default function ArraysAndMemoryPage() {
  return (
    <DataStructuresPageLayout slug="arrays-and-memory">
      <PageHeader title="Arrays and Memory">
        <p>
          A computer’s memory is one long row of numbered bytes. Every data structure in this module is a way of arranging data along that row, and the simplest arrangement is
          the array: items of the same size, one after another with no gaps. Because the gaps are missing, the position of any item is arithmetic, and reading item one million
          costs the same as reading item one.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader title="Indexing Is Arithmetic">
          <p>
            A grid of numbers has rows and columns, but memory has neither. Tap any element of the grid, or move with the arrow keys, and see where it lives in memory. Change
            the element size and the storage order.
          </p>
        </SectionHeader>
        <ClientOnly minHeight={560}>
          <AddressDemo />
        </ClientOnly>
        <TheoremProof
          accent="cyan"
          name="constant-time indexing"
          statement={
            <>
              In an array of r × c elements of s bytes each, stored row by row from address b, element (i, j) is at address b + (i · c + j) · s. Finding it takes a fixed
              number of arithmetic steps, whatever the size of the array.
            </>
          }
        >
          <p>
            Row by row, rows 0 to i − 1 come first, i·c elements in all, and then j more elements of row i. Each takes s bytes, so the element starts (i·c + j)·s bytes after b.
            Computing that is two multiplications and two additions, the same work for any i and j.
          </p>
        </TheoremProof>
        <Formula>address(i, j) = b + (i · c + j) · s</Formula>
        <Prose>
          <p>
            Languages disagree on the order. C and its descendants store arrays row by row. Fortran, the first widely used high-level language (IBM, 1957), stores them column by
            column, and so do MATLAB and R, which inherited its numerical libraries. Code that walks a matrix in the order it is stored is often several times faster than code
            that walks it the other way, for the reason the demo below shows.
          </p>
        </Prose>
      </section>

      <section className="space-y-4">
        <SectionHeader title="Memory Arrives in Blocks">
          <p>
            The processor does not fetch single bytes from main memory. It fetches a 64-byte block into a small fast cache and hopes the program wants the neighbours too. Read
            every k-th element of an array and count how often the cache has to go out to memory.
          </p>
        </SectionHeader>
        <ClientOnly minHeight={560}>
          <StrideDemo />
        </ClientOnly>
        <Prose>
          <p>
            This is spatial locality: programs that use one address tend to use its neighbours soon. An array scanned in order is the best case, and every structure that scatters
            its items, like the linked lists in{' '}
            <Link href="/data-structures/linked-lists" className={LINK}>
              Linked Lists
            </Link>
            , gives some of it up. How caches decide what to keep is built up from the hardware in{' '}
            <ModuleLink href="/how-computers-work/caches">How Computers Work: Caches</ModuleLink>.
          </p>
        </Prose>
      </section>

      <section className="space-y-4">
        <SectionHeader title="Records or Columns">
          <p>
            A physics simulation stores particles with a position, a velocity, a mass and a charge. To sum one field over every particle, does it matter whether each particle’s
            fields sit together, or each field has its own array?
          </p>
        </SectionHeader>
        <ClientOnly minHeight={420}>
          <LayoutDemo />
        </ClientOnly>
        <DeepDive title="Why the big-O of an array hides a factor of a hundred" accentColor="cyan">
          <p>
            Big-O notation counts steps and treats every memory access as costing the same. Real machines do not. A read that hits in the first-level cache takes about a
            nanosecond; one that goes to main memory takes around a hundred. Two algorithms with the same big-O can therefore differ by a factor of ten or more in practice,
            depending only on the order in which they touch memory.
          </p>
          <p>
            Theory has a model for this too. The external-memory model of Aggarwal and Vitter (1988) counts block transfers rather than steps: memory moves in blocks of B items,
            and a scan of n items costs n/B transfers. In that model searching a sorted array costs about log₂(n/B) transfers, and the B-trees in{' '}
            <Link href="/data-structures/balanced-trees" className={LINK}>
              Balanced Trees
            </Link>{' '}
            do better, about log<sub>B</sub> n, by putting B keys in every node.
          </p>
        </DeepDive>
      </section>

      <SummaryCard>
        <ul className="space-y-2 text-sm">
          <li>An array stores equal-sized items with no gaps, so item i is at base + i × size: one multiply-add, whatever the length.</li>
          <li>A two-dimensional array is laid out row by row (C) or column by column (Fortran); walking it in storage order is fastest.</li>
          <li>Memory moves in 64-byte blocks, so reading neighbours is nearly free and jumping around is expensive.</li>
          <li>Keeping the field you scan in its own array (one array per field) wastes no bandwidth.</li>
        </ul>
        <p className="text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/data-structures/dynamic-arrays" className={LINK}>
            Dynamic Arrays
          </Link>{' '}
          for arrays that grow, and <ModuleLink href="/how-computers-work">How Computers Work</ModuleLink> for the memory hierarchy itself.
        </p>
      </SummaryCard>
    </DataStructuresPageLayout>
  );
}
