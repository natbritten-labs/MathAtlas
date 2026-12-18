import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { AlgorithmsPageLayout } from '@/components/Algorithms/AlgorithmsPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { DijkstraDemo } from '@/components/Algorithms/ShortestPaths/DijkstraDemo';
import { TerrainDemo } from '@/components/Algorithms/ShortestPaths/TerrainDemo';
import { NegativeEdgesDemo } from '@/components/Algorithms/ShortestPaths/NegativeEdgesDemo';

export const metadata: Metadata = {
  title: 'Shortest Paths | Algorithms | MathAtlas',
  description:
    'Step through Dijkstra’s algorithm on a road map with lengths you set, race Dijkstra against A* across terrain you paint, and watch Bellman–Ford fix what Dijkstra gets wrong when roads have negative lengths.',
};

const LINK = 'text-module hover:underline';

export default function ShortestPathsPage() {
  return (
    <AlgorithmsPageLayout slug="shortest-paths">
      <div className="space-y-12">
        <PageHeader title="Shortest Paths">
          <p>
            Breadth-first search finds the route with the fewest steps, but real steps have different costs: a motorway mile is quicker than a mile of mountain track. When each edge of a
            graph carries a length, the shortest route is the one with the smallest total, and finding it is one of the most used computations there is, run every time a phone plans a
            journey or a network routes a packet.
          </p>
        </PageHeader>

        <section className="space-y-4">
          <SectionHeader
            title="Dijkstra’s Algorithm"
            description={
              <p>
                Each town carries a tentative distance, the shortest route found so far. Step through the algorithm, pick a different start, or change a road’s length and run it again.
              </p>
            }
          />
          <ClientOnly minHeight={640}>
            <DijkstraDemo />
          </ClientOnly>
          <TheoremProof
            accent="indigo"
            name="Dijkstra’s algorithm is correct"
            statement={<>If every edge length is non-negative, the distance Dijkstra’s algorithm gives a vertex when it settles it is the true shortest distance from the source.</>}
          >
            <p>
              Suppose not, and let v be the first vertex settled with a distance larger than its true one. Take a truly shortest route from the source to v. It starts among settled
              vertices and ends outside them, so it has a first edge x → y leaving the settled set. Vertex x was settled correctly, since v is the first mistake, and settling x
              relaxed the edge, so y’s tentative distance is at most the true distance to y. Every edge after y has non-negative length, so that is at most the true distance to v,
              which is less than v’s tentative distance. Then y, not v, had the smallest tentative distance in the queue and would have been settled first: a contradiction.
            </p>
          </TheoremProof>
          <p className="text-sm leading-relaxed text-muted-foreground">
            Edsger Dijkstra designed the algorithm in 1956, by his own account in about twenty minutes at a café in Amsterdam, and published it in 1959. With a <ModuleLink href="/data-structures/heaps-and-priority-queues">binary heap</ModuleLink> for the
            queue it takes O((V + E) log V) time on a graph with V vertices and E edges. A Fibonacci heap (Michael Fredman and Robert Tarjan, 1984) lowers that to O(E + V log V).
          </p>
          <DeepDive title="Recent results: is Dijkstra the end of the story?" accentColor="indigo">
            <p>
              Dijkstra’s algorithm outputs the vertices in sorted order of distance, so it seemed it could not beat the cost of sorting them, about V log V comparisons. Two recent
              results moved that picture. In 2024 Bernhard Haeupler, Richard Hladík, Václav Rozhoň, Robert Tarjan and Jakub Tětek showed that Dijkstra’s algorithm with a suitably
              designed heap is <em>universally optimal</em> for the problem of producing the vertices in distance order: on every graph, it is as fast as any algorithm can be on that
              graph’s worst choice of edge lengths (best paper at FOCS 2024). Then in 2025 Ran Duan, Jiayi Mao, Xiao Mao, Xinkai Shu and Longhui Yin gave a deterministic algorithm for
              directed graphs with non-negative real lengths running in O(E log<sup>2/3</sup> V) time, the first to beat Dijkstra’s bound on sparse graphs in the comparison-addition model, by not sorting the
              vertices at all (best paper at STOC 2025). It is a theoretical advance; for road maps, practical route planners instead precompute shortcuts so that each query explores
              only a tiny part of the map.
            </p>
          </DeepDive>
        </section>

        <section className="space-y-4">
          <SectionHeader
            title="Heading for the Goal with A*"
            description={
              <p>
                Paint open ground, hills, marsh and walls, then compare how many cells each algorithm examines before it is sure of the cheapest route from S to G.
              </p>
            }
          />
          <ClientOnly minHeight={700}>
            <TerrainDemo />
          </ClientOnly>
          <p className="text-sm leading-relaxed text-muted-foreground">
            Dijkstra’s algorithm spreads out evenly because it knows nothing about where the goal is. A* (Peter Hart, Nils Nilsson and Bertram Raphael, 1968, written for the Shakey
            robot at the Stanford Research Institute) ranks each cell by its cost so far plus an estimate of the cost still to go. If the estimate never exceeds the true remaining
            cost, A* still returns the cheapest route, and the better the estimate, the fewer cells it examines; with an estimate of zero it is Dijkstra’s algorithm. Inflating the
            estimate, as weighted A* does, examines fewer cells still but may return a route up to that factor more expensive, a trade that video games and robots often accept.
          </p>
        </section>

        <section className="space-y-4">
          <SectionHeader
            title="Negative Lengths and Bellman–Ford"
            description={
              <p>
                Some lengths can be negative: a payment rather than a cost, or a gain in an exchange rate. Make one road negative and compare Dijkstra’s answers with Bellman–Ford’s.
              </p>
            }
          />
          <ClientOnly minHeight={640}>
            <NegativeEdgesDemo />
          </ClientOnly>
          <p className="text-sm leading-relaxed text-muted-foreground">
            The proof above breaks at one sentence: with a negative edge, a route can get shorter after it leaves the settled set. The Bellman–Ford algorithm (Richard Bellman, 1958;
            Lester Ford, 1956; Edward Moore, 1959) gives up on settling anything early. It relaxes every edge, V − 1 times over. A shortest route uses at most V − 1 edges, and after
            round k every route of k edges has been accounted for, so V − 1 rounds suffice: O(VE) time in all, slower than Dijkstra but indifferent to signs. If a further round still
            improves a distance, some cycle has negative total length, and then no shortest route exists at all.
          </p>
          <DeepDive title="All pairs at once: Floyd–Warshall" accentColor="indigo">
            <p>
              To know the distance between every pair of vertices, the Floyd–Warshall algorithm (Robert Floyd and Stephen Warshall, both 1962) fills a V × V table. In round k it asks,
              for every pair i and j, whether going through vertex k is shorter than the best route found so far: d[i][j] = min(d[i][j], d[i][k] + d[k][j]). After round k the table
              holds the shortest routes whose stopovers all lie among the first k vertices, so after V rounds it is complete, in O(V³) time and three nested loops. The library tests
              behind this lesson check Dijkstra and Bellman–Ford against it on random graphs.
            </p>
          </DeepDive>
        </section>

        <SummaryCard title="Key Takeaways">
          <ul className="space-y-2 text-sm">
            <li>Dijkstra’s algorithm settles vertices in order of distance using a priority queue; with non-negative lengths each settled distance is final.</li>
            <li>A* adds an estimate of the distance still to go; if it never overestimates, A* still finds the shortest route and examines fewer vertices.</li>
            <li>Negative lengths break Dijkstra; Bellman–Ford handles them in O(VE) time and detects negative cycles, when no shortest route exists.</li>
            <li>The question of how fast single-source shortest paths can be computed is still moving: new bounds appeared in 2024 and 2025.</li>
          </ul>
          <p className="mt-3 text-sm text-muted-foreground">
            See also:{' '}
            <Link href="/algorithms/graph-search" className={LINK}>
              Graph Search
            </Link>{' '}
            for routes counted in steps,{' '}
            <Link href="/algorithms/dynamic-programming" className={LINK}>
              Dynamic Programming
            </Link>
            , the idea behind Bellman–Ford, and <ModuleLink href="/graph-theory">Graph Theory</ModuleLink>.
          </p>
        </SummaryCard>
      </div>
    </AlgorithmsPageLayout>
  );
}
