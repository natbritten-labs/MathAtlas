import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { AlgorithmsPageLayout } from '@/components/Algorithms/AlgorithmsPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { BfsDfsDemo } from '@/components/Algorithms/GraphSearch/BfsDfsDemo';
import { PercolationDemo } from '@/components/Algorithms/GraphSearch/PercolationDemo';
import { TopoSortDemo } from '@/components/Algorithms/GraphSearch/TopoSortDemo';

export const metadata: Metadata = {
  title: 'Graph Search | Algorithms | MathAtlas',
  description:
    'Breadth-first and depth-first search spreading through mazes you draw, connected components and percolation on random grids, and topological sorting of a dependency graph you edit with Kahn’s algorithm.',
};

const LINK = 'text-module hover:underline';

export default function GraphSearchPage() {
  return (
    <AlgorithmsPageLayout slug="graph-search">
      <div className="space-y-12">
        <PageHeader title="Graph Search">
          <p>
            A graph is a set of points joined by links: cities and roads, web pages and hyperlinks, cells of a maze and the gaps between them. Many questions about graphs start the
            same way: from one point, which others can be reached, and how? Graph search answers by keeping a frontier, the places found but not yet explored, and repeatedly expanding
            one of them. Which one it picks next decides everything.
          </p>
        </PageHeader>

        <section className="space-y-4">
          <SectionHeader
            title="Breadth First and Depth First"
            description={
              <p>
                Draw walls by dragging, move S and G, or load a maze. Then run breadth-first search, which expands the oldest frontier cell, and depth-first search, which expands the
                newest.
              </p>
            }
          />
          <ClientOnly minHeight={680}>
            <BfsDfsDemo />
          </ClientOnly>
          <TheoremProof
            accent="indigo"
            name="breadth-first search"
            statement={
              <>
                Breadth-first search from s expands vertices in order of their distance from s (the fewest edges on a path), and the parent links it records form shortest paths. It
                runs in O(V + E) time.
              </>
            }
          >
            <p>
              Claim: the queue always holds vertices of distance d followed by vertices of distance d + 1, for some d. It holds at the start (just s, at distance 0). Expanding a vertex
              at distance d adds only undiscovered neighbours, which are at distance d + 1 exactly: not less, or they would already have been found from a vertex at distance d − 1
              or less. So vertices leave the queue in order of distance, and each first discovery happens along a shortest path. Each vertex enters the queue once and each edge is
              looked at twice, giving O(V + E).
            </p>
          </TheoremProof>
          <p className="text-sm leading-relaxed text-muted-foreground">
            Depth-first search makes no such promise about distances, but it explores with a frontier no bigger than the path it is on, and its order of discovery and retreat reveals
            structure: cycles, bridges, and the order of tasks below. Solving mazes by depth-first search, marking each passage as you go, is older than computers: Charles Pierre
            Trémaux described the method in the nineteenth century.
          </p>
        </section>

        <section className="space-y-4">
          <SectionHeader
            title="Connected Components and Percolation"
            description={
              <p>
                Each cell of this grid is open with probability p. Running a search from every open cell not yet reached splits the cells into connected components, coloured here.
                Raise p and watch islands merge.
              </p>
            }
          />
          <ClientOnly minHeight={680}>
            <PercolationDemo />
          </ClientOnly>
          <p className="text-sm leading-relaxed text-muted-foreground">
            Labelling every component takes one search per component and touches each cell once, so the whole job is linear in the size of the grid. The sudden appearance of a giant
            component is <em>percolation</em>, studied by Simon Broadbent and John Hammersley in 1957 as a model of gas seeping through a porous filter. The threshold for this grid,
            about 0.5927, has no known formula and is known only by simulation; random graphs show the same kind of jump, as{' '}
            <ModuleLink href="/graph-theory">Graph Theory</ModuleLink> shows.
          </p>
        </section>

        <section className="space-y-4">
          <SectionHeader
            title="Putting Tasks in Order"
            description={
              <p>
                An arrow from one task to another means the first must be done before the second. Step through Kahn’s algorithm to find an order that respects every arrow. Tap two
                tasks to add or remove an arrow, and try making a cycle.
              </p>
            }
          />
          <ClientOnly minHeight={600}>
            <TopoSortDemo />
          </ClientOnly>
          <p className="text-sm leading-relaxed text-muted-foreground">
            Arthur Kahn published this method in 1962 for scheduling large projects. The same problem arises whenever things depend on each other: build systems compiling source files,
            spreadsheets recalculating cells, and package managers installing libraries. When the dependencies contain a cycle there is no valid order, and the
            algorithm reports which tasks are caught in it.
          </p>
          <DeepDive title="Topological order from depth-first search" accentColor="indigo">
            <p>
              Depth-first search gives a second algorithm (Robert Tarjan, 1976). Run DFS from every unvisited vertex, and list each vertex when the search finishes with it, after all
              its descendants. In a graph with no cycle, an arrow u → v always has v finished before u, so reversing the finishing order puts every arrow forwards. If DFS ever meets
              an arrow back to a vertex still on its stack, that arrow closes a cycle. Both methods take O(V + E) time.
            </p>
          </DeepDive>
        </section>

        <SummaryCard title="Key Takeaways">
          <ul className="space-y-2 text-sm">
            <li>Graph search grows a frontier from a start vertex; a queue gives breadth-first search, a stack gives depth-first search.</li>
            <li>Breadth-first search visits vertices in order of distance, so it finds paths with the fewest edges; both searches take O(V + E) time.</li>
            <li>Searching from every unvisited vertex labels the connected components in linear time; on random grids a giant component appears suddenly near p ≈ 0.593.</li>
            <li>A directed graph has a topological order exactly when it has no cycle; Kahn’s algorithm finds one by repeatedly taking a vertex with no remaining incoming arrows.</li>
          </ul>
          <p className="mt-3 text-sm text-muted-foreground">
            See also:{' '}
            <Link href="/algorithms/shortest-paths" className={LINK}>
              Shortest Paths
            </Link>{' '}
            for searching with weighted edges,{' '}
            <Link href="/algorithms/minimum-spanning-trees" className={LINK}>
              Minimum Spanning Trees
            </Link>{' '}
            for connecting everything cheaply, and <ModuleLink href="/graph-theory">Graph Theory</ModuleLink> for the mathematics of graphs.
          </p>
        </SummaryCard>
      </div>
    </AlgorithmsPageLayout>
  );
}
