import React from 'react';
import Link from 'next/link';
import { DataStructuresPageLayout } from '@/components/DataStructures/DataStructuresPageLayout';
import { LINK, PageHeader, Prose, SectionHeader, SummaryCard } from '@/components/DataStructures/shared/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { ShapesDemo } from '@/components/DataStructures/CountingTrees/ShapesDemo';
import { OrdersDemo } from '@/components/DataStructures/CountingTrees/OrdersDemo';
import { HeightDemo } from '@/components/DataStructures/CountingTrees/HeightDemo';

export default function CountingTreesPage() {
  return (
    <DataStructuresPageLayout slug="counting-trees">
      <PageHeader title="Counting Trees">
        <p>
          A search tree’s speed depends on its shape, and its shape depends on the order its keys arrived in. So how many shapes are there, which ones does chance favour, and how deep
          is a typical key? All three questions have exact answers, and together they explain why an ordinary{' '}
          <Link href="/data-structures/binary-search-trees" className={LINK}>
            binary search tree
          </Link>{' '}
          does well on shuffled input.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader title="Every Shape">
          <p>Here are all the binary trees with n nodes. Choose one to see it written as balanced brackets and as a path of ups and downs.</p>
        </SectionHeader>
        <ClientOnly minHeight={640}>
          <ShapesDemo />
        </ClientOnly>
        <Prose>
          <p>
            The counts 1, 2, 5, 14, 42, 132 are the Catalan numbers, with the formula Cₙ = (2n choose n)/(n + 1). They are named after Eugène Catalan, who studied them in 1838, though
            Leonhard Euler had met them in 1751 when counting the ways to cut a polygon into triangles, and the Mongolian mathematician Minggatu had used them in the 1730s. They
            grow almost fourfold with each added node, so twenty nodes already allow more than six billion shapes.
          </p>
        </Prose>
        <DeepDive title="Where the formula comes from" accentColor="cyan">
          <p>
            Count bracket strings with n of each kind. There are (2n choose n) ways to arrange them, balanced or not. Take an unbalanced one and look at the first point where a
            closing bracket has nothing to close, so that the path first reaches height −1. Flip every bracket after that point. The part up to there has one more ) than (, and after
            the flip so does the rest, so the new string has n − 1 opening and n + 1 closing brackets.
          </p>
          <p>
            The step can be undone: any string with n + 1 closing brackets must reach height −1 somewhere, and flipping everything after the first such point gives back an unbalanced
            string. So there are exactly (2n choose n + 1) unbalanced strings, and Cₙ = (2n choose n) − (2n choose n + 1) = (2n choose n)/(n + 1). This reflection argument also counts random
            walks, as in <ModuleLink href="/combinatorics">Combinatorics</ModuleLink>.
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader title="Some Shapes Are Luckier">
          <p>Different insertion orders can build the same tree. Type an order to see its shape, and compare how often each shape turns up when the order is random.</p>
        </SectionHeader>
        <ClientOnly minHeight={680}>
          <OrdersDemo />
        </ClientOnly>
        <Prose>
          <p>
            The number of orders that build a shape is n! divided by the product of the sizes of all its subtrees. The reason is that in each subtree the root must arrive first. In a
            random order the root of a subtree with s keys is first among them with probability 1/s, and these events are independent. A path has subtree sizes n, n − 1, …, 1, so only
            one order builds it. Bushy trees have small subtrees, so many orders build them.
          </p>
        </Prose>
      </section>

      <section className="space-y-4">
        <SectionHeader title="How Tall Is a Random Tree?">
          <p>Change n and compare two kinds of randomness: a random insertion order, and a shape drawn fairly from the full list.</p>
        </SectionHeader>
        <ClientOnly minHeight={580}>
          <HeightDemo />
        </ClientOnly>
        <TheoremProof
          accent="cyan"
          name="average depth"
          statement={<>In a binary search tree built from a random order of n keys, the expected depth of a key, averaged over the keys, is 2(1 + 1/n)Hₙ − 4, where Hₙ = 1 + 1/2 + … + 1/n.</>}
        >
          <p>
            A key’s depth is the number of its ancestors. The key of rank i is an ancestor of the key of rank j exactly when it arrives before every other key from i to j: until one of
            those keys arrives they all follow the same path, and the first to arrive separates the rest. There are |i − j| + 1 keys in that range, each equally likely to be first, so the
            probability is 1/(|i − j| + 1).
          </p>
          <p>
            Now add over all pairs. For each distance d from 1 to n − 1 there are 2(n − d) ordered pairs, so the total depth is the sum of 2(n − d)/(d + 1). Put k = d + 1: this is the sum of
            2(n + 1)/k − 2 for k from 2 to n, which equals 2(n + 1)(Hₙ − 1) − 2(n − 1) = 2(n + 1)Hₙ − 4n. Divide by n.
          </p>
        </TheoremProof>
        <Prose>
          <p>
            Since Hₙ is close to ln n, a typical key lies about 2 ln n ≈ 1.39 log₂ n levels down. The deepest key is further: Luc Devroye proved in 1986 that the height grows like
            4.311 ln n. If all shapes were equally likely the mean height would grow like 2√(πn), as Philippe Flajolet and Andrew Odlyzko showed in 1982. Real programs meet
            orders, not shapes, and that is the good case.
          </p>
        </Prose>
      </section>

      <SummaryCard>
        <ul className="space-y-2 text-sm">
          <li>There are Cₙ = (2n choose n)/(n + 1) binary trees with n nodes, the Catalan numbers.</li>
          <li>Binary trees, balanced brackets and paths that stay above the ground are the same objects drawn in three ways.</li>
          <li>A shape is built by n! divided by the product of its subtree sizes insertion orders, so bushy shapes are the most likely.</li>
          <li>In a search tree built in random order the average depth of a key is 2(1 + 1/n)Hₙ − 4, about 1.39 log₂ n.</li>
        </ul>
        <p className="text-sm text-muted-foreground">
          See also: <ModuleLink href="/combinatorics">Combinatorics</ModuleLink> for more counting arguments, and <ModuleLink href="/probability">Probability</ModuleLink> for adding expectations.
        </p>
      </SummaryCard>
    </DataStructuresPageLayout>
  );
}
