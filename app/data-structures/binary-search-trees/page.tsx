import React from 'react';
import Link from 'next/link';
import { DataStructuresPageLayout } from '@/components/DataStructures/DataStructuresPageLayout';
import { LINK, PageHeader, Prose, SectionHeader, SummaryCard } from '@/components/DataStructures/shared/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { TreeOpsDemo } from '@/components/DataStructures/Trees/TreeOpsDemo';
import { OrderDemo } from '@/components/DataStructures/Trees/OrderDemo';
import { TraversalDemo } from '@/components/DataStructures/Trees/TraversalDemo';

export default function BinarySearchTreesPage() {
  return (
    <DataStructuresPageLayout slug="binary-search-trees">
      <PageHeader title="Binary Search Trees">
        <p>
          A sorted array finds any key by binary search in about log₂ n steps, but inserting a key means shifting everything after it. A hash table inserts in constant time but
          forgets order: it cannot list keys in sorted order, or find the next key after 42. A binary search tree does both. It is binary search frozen into pointers: each node
          holds a key, smaller keys to its left, larger to its right, so a search goes left or right at each node, and an insert just adds a leaf where the search fell off.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader title="Search, Insert, Delete">
          <p>
            Grow a tree. Type a key and insert it, search for it or delete it, and step through each comparison. Tap a node to pick its key. Deleting a node with two children is the
            interesting case.
          </p>
        </SectionHeader>
        <ClientOnly minHeight={560}>
          <TreeOpsDemo
            kinds={['bst']}
            initial={[50, 30, 70, 20, 40, 60, 80, 35, 65]}
            note="Each node’s left subtree holds smaller keys and its right subtree larger ones. A search compares at each node and goes left or right."
          />
        </ClientOnly>
        <Prose>
          <p>
            A leaf is simply removed, and a node with one child is replaced by that child. A node with two children cannot be removed so simply, so its key is replaced by its
            successor, the smallest key in its right subtree, which has at most one child and can be removed easily. This method appears in Thomas Hibbard’s 1962 paper on search
            trees; the trees themselves were invented independently by several people around 1960.
          </p>
        </Prose>
      </section>

      <section className="space-y-4">
        <SectionHeader title="Order Decides the Shape">
          <p>
            Every operation walks one path from the root, so its cost is the tree’s height. That height depends entirely on the order the keys arrived in. Choose the number of keys
            and an insertion order.
          </p>
        </SectionHeader>
        <ClientOnly minHeight={620}>
          <OrderDemo />
        </ClientOnly>
        <TheoremProof
          accent="cyan"
          name="height bounds"
          statement={<>A binary tree with n nodes has height at least ⌈log₂(n + 1)⌉ and at most n, and inserting keys in sorted order reaches the maximum.</>}
        >
          <p>
            A tree of height h has at most 1 + 2 + 4 + … + 2ʰ⁻¹ = 2ʰ − 1 nodes, one level at a time, so n ≤ 2ʰ − 1 and h ≥ log₂(n + 1). Each level holds at least one node, so h ≤ n.
            If each new key is larger than all before it, the search for its place goes right at every node and it becomes the right child of the previous key: a path of n nodes.
          </p>
        </TheoremProof>
        <Prose>
          <p>
            Random orders do well: the average depth of a key is about 2 ln n ≈ 1.39 log₂ n, only 39% more than the best possible, which{' '}
            <Link href="/data-structures/counting-trees" className={LINK}>
              Counting Trees
            </Link>{' '}
            derives exactly. But real data is often sorted or nearly so, and then a plain tree is a slow list. The trees in{' '}
            <Link href="/data-structures/balanced-trees" className={LINK}>
              Balanced Trees
            </Link>{' '}
            fix this by restructuring as they go.
          </p>
        </Prose>
      </section>

      <section className="space-y-4">
        <SectionHeader title="Reading the Keys Back">
          <p>Visit every node of a tree in four standard orders. Which one gives the keys in sorted order?</p>
        </SectionHeader>
        <ClientOnly minHeight={500}>
          <TraversalDemo />
        </ClientOnly>
        <DeepDive title="Ordered operations a hash table cannot do" accentColor="cyan">
          <p>
            Because a search tree keeps keys in order, it answers questions about order in time proportional to its height: the minimum (go left until you cannot), the successor of
            a key (the leftmost node of its right subtree, or the nearest ancestor it lies to the left of), and every key in a range [a, b] (an in-order walk that skips subtrees
            outside the range). Store in each node the size of its subtree and it can also find the k-th smallest key, or a key’s rank, by comparing k with the left subtree’s size
            at each step.
          </p>
          <p>
            Databases rely on this: a query for all orders placed in March is a range query, answered from a tree index. In-order traversal of a search tree also gives a way to
            sort, by inserting everything and reading it back: the comparisons it makes are those of quicksort with the first key as pivot, as in{' '}
            <ModuleLink href="/algorithms/merge-sort-and-quicksort">Algorithms: Merge Sort and Quicksort</ModuleLink>.
          </p>
        </DeepDive>
      </section>

      <SummaryCard>
        <ul className="space-y-2 text-sm">
          <li>In a binary search tree every node’s left subtree holds smaller keys and its right subtree larger ones.</li>
          <li>Search, insert and delete each follow one path from the root, so they cost the tree’s height.</li>
          <li>The height is between ⌈log₂(n + 1)⌉ and n, and depends on insertion order: sorted input gives the worst case.</li>
          <li>An in-order traversal lists the keys in sorted order, and the tree supports minimum, successor and range queries.</li>
        </ul>
        <p className="text-sm text-muted-foreground">
          See also: <ModuleLink href="/algorithms/searching">Algorithms: Searching</ModuleLink> for binary search in an array, and{' '}
          <ModuleLink href="/graph-theory">Graph Theory</ModuleLink> for trees as graphs.
        </p>
      </SummaryCard>
    </DataStructuresPageLayout>
  );
}
