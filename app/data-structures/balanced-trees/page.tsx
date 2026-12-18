import React from 'react';
import Link from 'next/link';
import { DataStructuresPageLayout } from '@/components/DataStructures/DataStructuresPageLayout';
import { LINK, PageHeader, Prose, SectionHeader, SummaryCard } from '@/components/DataStructures/shared/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { TreeOpsDemo } from '@/components/DataStructures/Trees/TreeOpsDemo';
import { BTreeDemo } from '@/components/DataStructures/Trees/BTreeDemo';
import { SkipListDemo } from '@/components/DataStructures/Trees/SkipListDemo';

export default function BalancedTreesPage() {
  return (
    <DataStructuresPageLayout slug="balanced-trees">
      <PageHeader title="Balanced Trees">
        <p>
          A binary search tree costs its height, and keys inserted in sorted order make that height n. A balanced tree repairs itself after every insert and delete, so its height
          stays a constant times log₂ n whatever order the keys arrive in. The repairs are local: a few rotations near the path just walked, each rewiring three pointers.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader title="Rotations">
          <p>
            Insert keys in sorted order and watch each tree rotate to stay short. Switch between AVL and red–black trees: the same keys give different shapes. Step through an insert
            to see each rotation and recolouring.
          </p>
        </SectionHeader>
        <ClientOnly minHeight={600}>
          <TreeOpsDemo
            kinds={['avl', 'llrb']}
            initial={[10, 20, 30, 40, 50, 60, 70]}
            note="An AVL tree keeps the two subtrees of every node within one level of each other; a number under a node shows that difference when it is not zero. A red–black tree draws red links (rose) that glue nodes together, and keeps every path from the root to a leaf crossing the same number of black links."
          />
        </ClientOnly>
        <Prose>
          <p>
            A rotation turns a parent–child pair around: the child moves up, the parent moves down to the other side, and the child’s inner subtree changes parents. The in-order
            sequence of keys is unchanged, so the tree is still a search tree, but one side becomes a level shorter. Georgy Adelson-Velsky and Evgenii Landis published the first
            balanced tree in 1962, the AVL tree. Rudolf Bayer’s symmetric binary B-trees of 1972 were renamed red–black trees by Leonidas Guibas and Robert Sedgewick in 1978, and in
            2008 Sedgewick simplified them to the left-leaning version shown here, where red links only lean left.
          </p>
        </Prose>
        <TheoremProof
          accent="cyan"
          name="AVL height"
          statement={<>An AVL tree with n keys has height less than 1.45 log₂(n + 2), so search, insert and delete take O(log n) time.</>}
        >
          <p>
            Let N(h) be the fewest nodes an AVL tree of height h can have. Such a tree has a root, one subtree of height h − 1 and, at the thinnest, another of height h − 2, so
            N(h) = N(h − 1) + N(h − 2) + 1 with N(1) = 1 and N(2) = 2. Adding 1 to both sides shows that N(h) + 1 follows the Fibonacci recurrence, and N(h) = F(h + 2) − 1. Since
            F(k) &gt; φᵏ⁻² with φ = (1 + √5)/2, a tree of height h has n ≥ F(h + 2) − 1 &gt; φʰ − 1 keys, so h &lt; log<sub>φ</sub>(n + 1) = log₂(n + 1)/log₂ φ ≈ 1.44 log₂(n + 1), within
            the bound stated.
          </p>
        </TheoremProof>
        <DeepDive title="Red–black trees are 2–3 trees in disguise" accentColor="cyan">
          <p>
            Squash each red link so the two nodes it joins become one node with two keys and three children. What is left is a 2–3 tree: every node holds one or two keys, and every
            leaf is at the same depth, because every path crosses the same number of black links. A 2–3 tree with n keys has height at most log₂(n + 1), and unsquashing at most
            doubles a path, so a red–black tree has height at most 2 log₂(n + 1).
          </p>
          <p>
            The rotations and colour flips are the 2–3 tree’s operations translated into binary nodes: a colour flip is a three-key node splitting and passing its middle key up,
            exactly as a B-tree node splits below. Red–black trees rotate less than AVL trees on average, and are what common implementations of C++’s <code>std::map</code>, Java’s{' '}
            <code>TreeMap</code> and the Linux kernel’s process scheduler use (in the older two-sided form, not the left-leaning one).
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader title="B-Trees: Wide Nodes for Slow Storage">
          <p>
            When the data lives on disk, reading a node can cost as much as millions of comparisons, so a node should hold as many keys as fit in one block. Insert and delete keys in a B-tree,
            step through the splits and merges, and change the minimum degree t.
          </p>
        </SectionHeader>
        <ClientOnly minHeight={560}>
          <BTreeDemo />
        </ClientOnly>
        <Prose>
          <p>
            In a B-tree of minimum degree t every node except the root holds between t − 1 and 2t − 1 keys, and every leaf is at the same depth. An insert descends to a leaf,
            splitting any full node it passes so there is always room for a key pushed up from below. The tree grows only at the root, which is why all leaves stay level. A delete does the
            reverse: before entering a node with only t − 1 keys it borrows one from a sibling or merges the two. Rudolf
            Bayer and Edward McCreight invented B-trees at Boeing in 1970; with hundreds of keys per node, a billion keys need four or five levels, and nearly every database and
            file system indexes its data this way.
          </p>
        </Prose>
        <DeepDive title="Why the height bound is so small" accentColor="cyan">
          <p>
            The root has at least one key and two children, and every other internal node has at least t children, so depth d below the root holds at least 2tᵈ⁻¹ nodes, each with
            at least t − 1 keys. A tree whose leaves are h levels below the root therefore holds n ≥ 2tʰ − 1 keys, and h ≤ log<sub>t</sub>((n + 1)/2). For t = 100 and a million keys,
            h ≤ 2.85: the leaves are at most two levels below the root, three levels in all. The upper levels are few enough to stay
            in memory, so a search usually costs one disk read. The same reasoning applies to cache lines in memory, as in{' '}
            <Link href="/data-structures/arrays-and-memory" className={LINK}>
              Arrays and Memory
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader title="Skip Lists: Balance by Coin Flips">
          <p>
            A skip list never rebalances. Each key flips coins to decide how many express lanes it joins. Search for a key and follow the path, insert new keys, and flip new coins to
            see how much the shape varies.
          </p>
        </SectionHeader>
        <ClientOnly minHeight={460}>
          <SkipListDemo />
        </ClientOnly>
        <Prose>
          <p>
            William Pugh introduced skip lists in 1990. A search takes O(log n) expected comparisons whatever the keys are, because the coins, not the input, decide the shape: there
            is no bad insertion order, only unlucky coins, and long searches become exponentially unlikely. Skip lists are simple to make concurrent, since an insert changes only
            the neighbours of the new key, and Redis uses one for its sorted sets.
          </p>
        </Prose>
        <DeepDive title="Splay trees and persistent trees" accentColor="cyan">
          <p>
            A splay tree (Daniel Sleator and Robert Tarjan, 1985) keeps no balance information at all. Every search or insert rotates the key it reached up to the root. One operation can
            take n steps, but any long run of them averages O(log n), by the potential method in{' '}
            <Link href="/data-structures/dynamic-arrays" className={LINK}>
              Dynamic Arrays
            </Link>
            , and keys in frequent use stay near the top. Sleator and Tarjan conjectured that no way of rotating a binary search tree, even one that knows every request in advance, can beat
            it by more than a constant factor. A July 2026 preprint by Tarjan and seven co-authors (arXiv 2607.18498) gives a proof with a very slowly growing factor, a little more than log
            log n, in place of the constant. We know of no proof or disproof of the full conjecture as of December 2026.
          </p>
          <p>
            A persistent tree keeps its old versions. An insert copies only the nodes on the path from the root to the new key, about log₂ n of them in a balanced tree, and the copies point
            at the untouched subtrees of the old tree. Both roots then work, each showing the keys as they were. James Driscoll, Neil Sarnak, Sleator and Tarjan gave general methods for this
            in 1989, including search trees that keep every version at a constant amount of extra space per change on average.
          </p>
        </DeepDive>
      </section>

      <SummaryCard>
        <ul className="space-y-2 text-sm">
          <li>Rotations rewire a parent and child without changing the sorted order, shortening one side of the tree.</li>
          <li>AVL trees keep sibling subtrees within one level and have height under 1.45 log₂(n + 2); red–black trees have height at most 2 log₂(n + 1).</li>
          <li>A red–black tree is a 2–3 tree drawn with binary nodes, and its colour flips are node splits.</li>
          <li>B-trees hold up to 2t − 1 keys per node so that a search reads only a few disk blocks; all their leaves are at the same depth.</li>
          <li>Skip lists use random express lanes and get O(log n) expected search time without any rebalancing.</li>
        </ul>
        <p className="text-sm text-muted-foreground">
          See also: <ModuleLink href="/algorithms/merge-sort-and-quicksort">Algorithms: Merge Sort and Quicksort</ModuleLink> for random pivots, which defeat bad input the way
          coin flips do here, and <ModuleLink href="/how-computers-work">How Computers Work</ModuleLink> for the storage hierarchy B-trees are built for.
        </p>
      </SummaryCard>
    </DataStructuresPageLayout>
  );
}
