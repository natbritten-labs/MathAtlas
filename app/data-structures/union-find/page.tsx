import React from 'react';
import { DataStructuresPageLayout } from '@/components/DataStructures/DataStructuresPageLayout';
import { PageHeader, Prose, SectionHeader, SummaryCard } from '@/components/DataStructures/shared/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { ForestDemo } from '@/components/DataStructures/UnionFind/ForestDemo';
import { RaceDemo } from '@/components/DataStructures/UnionFind/RaceDemo';
import { MazeDemo } from '@/components/DataStructures/UnionFind/MazeDemo';

export default function UnionFindPage() {
  return (
    <DataStructuresPageLayout slug="union-find">
      <PageHeader title="Union–Find">
        <p>
          Computers join a network one cable at a time. At any moment, can machine A reach machine B? Searching the network anew for each question is slow. Union–find keeps the groups
          themselves: it merges two groups, and tells whether two things are in the same group, in time that is constant for every practical purpose. The whole structure is one array of
          parent pointers.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader title="Sets as Trees of Pointers">
          <p>
            Each element points at a parent, and the root at the top names the set. Two elements are together exactly when they lead to the same root. Merge some sets, run finds, and
            change the two rules to see what they do to the trees.
          </p>
        </SectionHeader>
        <ClientOnly minHeight={720}>
          <ForestDemo />
        </ClientOnly>
        <Prose>
          <p>
            Bernard Galler and Michael Fischer described these trees in 1964. On their own they can degenerate into long chains. <strong>Union by rank</strong> keeps an upper bound on
            each tree’s height and hangs the shorter tree under the taller. <strong>Path compression</strong> re-points everything on a walked path straight at the root. The first
            prevents bad trees, and the second repairs them as a side effect of looking.
          </p>
        </Prose>
      </section>

      <section className="space-y-4">
        <SectionHeader title="What Each Rule Buys">
          <p>Run the same operations with neither rule, with one of them, and with both, on three kinds of workload.</p>
        </SectionHeader>
        <ClientOnly minHeight={620}>
          <RaceDemo />
        </ClientOnly>
        <TheoremProof
          accent="cyan"
          name="union by rank"
          statement={<>With union by rank, a tree whose root has rank r contains at least 2ʳ elements, so every find follows at most log₂ n pointers.</>}
        >
          <p>
            A single element has rank 0 and 2⁰ = 1 element. A root’s rank rises from r to r + 1 only when it absorbs another root of the same rank r. By induction both trees had at least 2ʳ
            elements, so the merged tree has at least 2ʳ⁺¹. In every other merge the rank stays the same and the tree only grows.
          </p>
          <p>
            Without compression the rank is exactly the tree’s height, and compression can only shorten paths. A tree of rank r needs 2ʳ ≤ n elements, so r ≤ log₂ n bounds the length of every
            path.
          </p>
        </TheoremProof>
        <DeepDive title="The inverse Ackermann function" accentColor="cyan">
          <p>
            With both rules, Robert Tarjan proved in 1975 that m operations on n elements take O(m α(n)) time, where α is the inverse of Ackermann’s function. Ackermann’s function climbs a
            ladder of operations, each repeating the one before: adding, doubling, powers of two, towers of powers. On the diagonal its values in one common form begin 1, 3, 7, 61, and the
            next is 2 raised to itself seven levels high, less 3, which is far more than the number of atoms in the observable universe.
          </p>
          <p>
            The inverse asks how far up the diagonal you must go to pass n. For any n that could ever be stored the answer is at most 4. Yet α(n) does grow without limit, and the growth cannot
            be removed: Michael Fredman and Michael Saks proved in 1989 that any structure for this problem needs about α(n) steps per operation on average. Few natural algorithms have a cost
            this strange that is also exactly right.
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader title="Carving a Maze">
          <p>
            Start with every wall standing and try the walls in random order. Knock one down only if the cells on its two sides are in different sets. Union–find answers that question for
            every wall.
          </p>
        </SectionHeader>
        <ClientOnly minHeight={680}>
          <MazeDemo />
        </ClientOnly>
        <Prose>
          <p>
            This is Joseph Kruskal’s 1956 algorithm for a{' '}
            <ModuleLink href="/algorithms/minimum-spanning-trees">minimum spanning tree</ModuleLink>, with random numbers as the lengths: sort the edges, then accept each one that joins two
            separate pieces. The same structure labels connected regions in an image, tracks which accounts belong to one person, and finds the moment a porous material first lets water
            through, a question called percolation. Its one limitation is that it only merges. Splitting sets again when links are deleted needs heavier machinery.
          </p>
        </Prose>
      </section>

      <SummaryCard>
        <ul className="space-y-2 text-sm">
          <li>Union–find stores each set as a tree of parent pointers, and the root names the set.</li>
          <li>Union by rank keeps every path at most log₂ n long; path compression flattens paths as they are walked.</li>
          <li>With both, the cost per operation is O(α(n)) on average over any sequence, and α(n) is at most 4 for any n that can be stored.</li>
          <li>Kruskal’s algorithm uses it to accept only edges that join separate components.</li>
        </ul>
        <p className="text-sm text-muted-foreground">
          See also: <ModuleLink href="/algorithms/minimum-spanning-trees">Algorithms: Minimum Spanning Trees</ModuleLink> and <ModuleLink href="/graph-theory">Graph Theory</ModuleLink>.
        </p>
      </SummaryCard>
    </DataStructuresPageLayout>
  );
}
