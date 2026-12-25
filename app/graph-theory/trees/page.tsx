import React from 'react';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Theorem, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { GraphTheoryPageLayout } from '@/components/GraphTheory/GraphTheoryPageLayout';
import { DemoSection, LessonLink, Prose } from '@/components/GraphTheory/shared/DemoSection';
import { PruferCode } from '@/components/GraphTheory/Trees/PruferCode';
import { SpanningTreeFinder } from '@/components/GraphTheory/Trees/SpanningTreeFinder';
import { KirchhoffCount } from '@/components/GraphTheory/Trees/KirchhoffCount';

export default function TreesPage() {
  return (
    <GraphTheoryPageLayout slug="trees">
      <PageHeader title="Trees" theme="teal">
        <p>
          A <strong>tree</strong> is a graph that hangs together with nothing to spare. Take away any edge and it falls in two. Add one and it gains a loop. Family trees, river systems and the folders on a disk have this shape, and so does every maze with exactly one way through.
        </p>
      </PageHeader>

      <DemoSection title="A Tree Is a List of Numbers" try="Tap the numbers under the tree, or drag from one vertex to another to move a branch." demo={<PruferCode />} minHeight={900}>
        <Prose>
          How many trees are there on ten numbered vertices? Arthur Cayley gave the answer in 1889: a hundred million, exactly 10<sup>8</sup>. Heinz Prüfer found the neatest reason in 1918. He gave every tree a code, a list of n − 2 numbers, in such a way that every list is the code of exactly one tree.
        </Prose>
        <TheoremProof kind="Theorem" name="Cayley’s formula" statement={<>There are n<sup>n−2</sup> trees on n numbered vertices.</>}>
          <p>
            To write the code, take off the leaf with the smallest number, write down its neighbour, and repeat until two vertices are left. A vertex is written down each time it loses a neighbour before its own turn comes, so it appears one time fewer than it has edges. In particular, the leaves are the vertices that do not
            appear.
          </p>
          <p>
            That is enough to run the process backwards. Given a list, the smallest number missing from it must have been the first leaf, and the first entry says what it was joined to. Cross both off and look again at what remains: the next leaf is the smallest number not yet used that is missing from the rest of the list. Each step is
            forced, and any list can be decoded this way. So trees and lists match one to one, and there are n choices for each of the n − 2 places.
          </p>
        </TheoremProof>
      </DemoSection>

      <DemoSection title="A Fair Maze" try="Watch the maze grow, then drag the white dot through it. Compare the three ways of growing one." demo={<SpanningTreeFinder />} minHeight={1000}>
        <Prose>
          Start with a grid of cells and open walls until every cell can be reached from every other by exactly one path. The openings then form a <strong>spanning tree</strong> of the grid. Most ways of choosing them at random have a taste of their own, for long corridors or for short stubs. It is not obvious how to be fair to all mazes when
          there are more of them than atoms in the universe.
        </Prose>
        <Prose>
          David Wilson found a beautiful way in 1996. Send out a blind walker from any cell, erase each loop as soon as it is made, and add the path when it hits the maze. He proved that every spanning tree comes out with exactly the same chance, no matter in which order the cells are taken.
        </Prose>
        <DeepDive title="Why erasing loops is fair" accentColor="teal">
          <p>
            Imagine a tall stack of cards on every cell except the one the maze starts from, each card holding an arrow to a random neighbour. The top cards always show one arrow for every cell. If those arrows make no loop, they form a tree. If they do make a loop, remove the cards of that loop, which uncovers the ones below. It can be
            shown that the order in which you remove loops does not matter: the same cards go in the end, and the same tree is left.
          </p>
          <p>
            The chance of ending with a particular tree T after removing a particular pile of loops is the chance of the cards in the pile times the chance of the cards in T. The pile can be any that is possible, whatever T is. And since each cell’s card is drawn evenly from its neighbours, every T, with one card for every cell but the root,
            has the same chance. A walker who erases loops is just one way of turning over the cards.
          </p>
        </DeepDive>
      </DemoSection>

      <DemoSection title="Counting Trees With One Determinant" try="Tap a small tree, then an edge of the graph. Change the edges and compare the two counts." demo={<KirchhoffCount />} minHeight={1040}>
        <Prose>
          A graph can have a vast number of spanning trees, far too many to list. Gustav Kirchhoff, working on electric circuits in 1847, found relations that let you count them without listing one. Put the degrees on the diagonal of a table and −1 for every edge. This is the <strong>Laplacian</strong> of the graph.
        </Prose>
        <Theorem name="the matrix tree theorem, after Kirchhoff 1847">Cross out any one row of the Laplacian and the matching column. The determinant of what is left is the number of spanning trees.</Theorem>
        <DeepDive title="Why a determinant counts trees" accentColor="teal">
          <p>
            Give every edge a direction and write a table B with a row for each vertex and a column for each edge: +1 where the edge ends, −1 where it starts, 0 elsewhere. Multiply B by its own transpose. On the diagonal you get degrees, off it you get −1 for each edge, so L = BB<sup>T</sup>. Crossing out a row and column of L is the same
            as crossing out one row of B.
          </p>
          <p>
            The formula of Cauchy and Binet expands the determinant of such a product as a sum over all ways to choose n − 1 columns, which means n − 1 edges, of the square of a small determinant. If the chosen edges contain a loop, their columns cancel round it and the determinant is 0. If they do not, they form a spanning tree. Then you can peel off
            leaves one at a time, each leaving a single ±1 in its row, and the determinant is ±1, with square 1. So the sum counts the spanning trees.
          </p>
        </DeepDive>
        <Prose>
          For the complete graph on n vertices the determinant is n<sup>n−2</sup>, Cayley’s number again. If instead each edge has a cost and you want the cheapest tree, a greedy choice is best, as shown in <ModuleLink href="/algorithms/minimum-spanning-trees">Minimum Spanning Trees</ModuleLink>.
        </Prose>
      </DemoSection>

      <SummaryCard title="Key Takeaways" theme="teal">
        <ul className="space-y-2 text-sm">
          <li>A tree on n vertices has n − 1 edges, and exactly one path between any two vertices.</li>
          <li>Trees on n numbered vertices match lists of n − 2 numbers, so there are n<sup>n−2</sup> of them.</li>
          <li>A random walk with its loops erased picks a spanning tree fairly.</li>
          <li>One determinant counts all the spanning trees of a graph.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also: <LessonLink slug="spectral">The Spectrum of a Graph</LessonLink> for resistance and the Laplacian, <ModuleLink href="/data-structures/binary-search-trees">Binary Search Trees</ModuleLink> for trees that keep things in order, and <ModuleLink href="/combinatorics">Combinatorics</ModuleLink> for more ways to count.
        </p>
      </SummaryCard>
    </GraphTheoryPageLayout>
  );
}
