import React from 'react';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { GraphTheoryPageLayout } from '@/components/GraphTheory/GraphTheoryPageLayout';
import { DemoSection, LessonLink, Prose } from '@/components/GraphTheory/shared/DemoSection';
import { EulerianPathFinder } from '@/components/GraphTheory/Paths/EulerianPathFinder';
import { OneStroke } from '@/components/GraphTheory/Paths/OneStroke';
import { DijkstraShortestPath } from '@/components/GraphTheory/Paths/DijkstraShortestPath';

export default function PathsCyclesPage() {
  return (
    <GraphTheoryPageLayout slug="paths-cycles">
      <PageHeader title="Paths and Cycles" theme="teal">
        <p>
          Graph theory began with a stroll. The people of Königsberg wondered whether they could cross each of their seven bridges once and only once. In 1735 Leonhard Euler explained to the academy in Saint Petersburg why they could not. What struck him was that lengths and angles had nothing to do with
          it. Only the connections counted.
        </p>
      </PageHeader>

      <DemoSection title="The Bridges of Königsberg" try="Tap a bridge to cross it. Then try the city as it is today, or build a bridge of your own." demo={<EulerianPathFinder />} minHeight={820}>
        <Prose>
          Two of the seven bridges were destroyed in the Second World War, and a motorway bridge replaced two others at the same places. The city is now called Kaliningrad. Counting only crossings at Euler’s seven sites, five are left, and the walk has become possible. Other bridges have been built since, which this map leaves out.
        </Prose>
        <TheoremProof
          kind="Theorem"
          name="Euler 1736, Hierholzer 1873"
          statement="A connected graph has a closed walk that uses every edge exactly once if and only if every degree is even. It has an open one if and only if exactly two degrees are odd, and the walk then runs between those two vertices."
        >
          <p>Each time a walk passes through a vertex it uses two edges there. So every vertex has even degree, except the two ends of an open walk. That is why the condition is necessary, and it is the part that Euler proved.</p>
          <p>
            For the converse, let all degrees be even. Start anywhere and walk along unused edges. You can only get stuck at your starting vertex, since on entering any other an odd number of its edges has been used and one is left. If some edges are still unused, one of them touches your loop, because the graph is connected. Take a
            detour from there along unused edges, which must come back to the same place, and splice it in. Repeat until nothing is left. If two degrees are odd, join those vertices by an extra edge, find the closed walk, and take the edge out again.
          </p>
        </TheoremProof>
      </DemoSection>

      <DemoSection title="Every Street Once" try="Tap from corner to corner and cover the whole town. Then compare with the shortest round." demo={<OneStroke />} minHeight={860}>
        <Prose>
          A person who delivers post, clears snow or reads meters has to go along every street. If all corners were even, no step need be wasted. Real towns have odd corners, and some streets must be walked twice. The question is which. Kwan Mei-Ko posed and studied it in 1960, and it has been called the Chinese postman problem since.
        </Prose>
        <Prose>
          The walk made longer by repeats is a closed walk in a graph with doubled edges, so in that graph every corner is even. The repeated streets must therefore form routes that join the odd corners in pairs. Finding the shortest round comes down to pairing them off so that the routes are as short as possible in total. That is a{' '}
          <LessonLink slug="matchings">matching problem</LessonLink>, and it can be solved quickly even for large towns.
        </Prose>
      </DemoSection>

      <DemoSection title="Across Venice on Foot" try="Raise the price of a bridge and watch the route change. Tap the map to go somewhere else." demo={<DijkstraShortestPath />} minHeight={1000}>
        <Prose>
          Here is a city as a graph. The vertices are corners and bends, the edges are stretches of street with a length, and the rose edges are bridges. Edsger Dijkstra’s method, published in 1959, finds the shortest way by spreading out from the start like water on a floor. The next place it reaches is always the nearest one not yet
          reached, and once reached, its distance is settled. Colours from amber to violet show the order.
        </Prose>
        <Prose>
          Nothing forces the numbers on the edges to be metres. They can be minutes, money or effort, as long as none is negative. Set a price on bridges and the same method finds the way that is best for tired legs. How the method works step by step, and what happens when costs may be negative, is shown in <ModuleLink href="/algorithms/shortest-paths">Shortest Paths</ModuleLink>.
        </Prose>
      </DemoSection>

      <SummaryCard title="Key Takeaways" theme="teal">
        <ul className="space-y-2 text-sm">
          <li>Whether every edge can be walked exactly once depends only on how many vertices have odd degree: none or two.</li>
          <li>When more are odd, the shortest round repeats the cheapest set of routes that pairs them off.</li>
          <li>With a cost on every edge, the cheapest routes from one place are found by always settling the nearest place next.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also: <LessonLink slug="tours">Tours</LessonLink> for visiting every vertex, which is far harder than using every edge, <LessonLink slug="real-networks">Real Networks</LessonLink> for the bridges that Venice depends on, and <ModuleLink href="/topology/basics">Topology</ModuleLink>, which also traces its beginnings to
          Königsberg.
        </p>
      </SummaryCard>
    </GraphTheoryPageLayout>
  );
}
