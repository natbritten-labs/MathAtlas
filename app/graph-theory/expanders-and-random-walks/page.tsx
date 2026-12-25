import React from 'react';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Theorem, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { GraphTheoryPageLayout } from '@/components/GraphTheory/GraphTheoryPageLayout';
import { DemoSection, LessonLink, Prose } from '@/components/GraphTheory/shared/DemoSection';
import { ForgetfulWalk } from '@/components/GraphTheory/Expanders/ForgetfulWalk';
import { FindTheBottleneck } from '@/components/GraphTheory/Expanders/FindTheBottleneck';
import { RoomToGrow } from '@/components/GraphTheory/Expanders/RoomToGrow';

export default function ExpandersAndRandomWalksPage() {
  return (
    <GraphTheoryPageLayout slug="expanders-and-random-walks">
      <PageHeader title="Expanders and Random Walks" theme="teal">
        <p>
          Let a walker wander through a graph, turning at random at every vertex. After a while nobody can tell where it began. In some graphs that takes a few steps, in others hundreds, although they have the same number of vertices. What holds the walker up is a bottleneck. Graphs that have few edges and no bottleneck anywhere are called <strong>expanders</strong>.
        </p>
      </PageHeader>

      <DemoSection title="A Walk That Forgets" try="Let the walk go on until it has forgotten its start. Then try the ring and the two crowds." demo={<ForgetfulWalk />} minHeight={1120}>
        <Prose>
          This walker is a little lazy. At each step it stays where it is half of the time, and otherwise goes along a random edge. The dots show the exact chances of finding it at each vertex, not one walk. They settle down to the same values wherever it starts: each vertex gets a share in proportion to its number of edges. The chart shows how far the chances are from that. A distance of 1% means that no question about the walker’s place has an answer whose chance differs by more than 1%.
        </Prose>
        <Theorem name="forgetting">
          In a connected graph, let μ be the second eigenvalue of the matrix that has 1 on its diagonal and −1/√(d<sub>a</sub>d<sub>b</sub>) for each edge ab, where d counts the edges at a vertex. Then the distance after t steps of the lazy walk is at most some constant times (1 − μ/2)<sup>t</sup>, whatever t is.
        </Theorem>
        <Prose>
          Shuffling cards is a walk of this kind, on a graph whose vertices are all the orders of the pack. So is the way a search engine once ranked pages, which is in <ModuleLink href="/linear-algebra/markov-and-pagerank">Markov Chains and PageRank</ModuleLink>.
        </Prose>
      </DemoSection>

      <DemoSection title="Find the Bottleneck" try="Tap vertices to move them to the other side, and make the share as small as you can. Then ask the vibration." demo={<FindTheBottleneck />} minHeight={920}>
        <Prose>
          To measure a cut, count the edges it severs and divide by the number of edge ends on the smaller side. The smallest share over all cuts is the <strong>conductance</strong> of the graph. Finding it is hard for large graphs. But the slowest vibration of the graph knows roughly where to look: line up the vertices by their height in that vibration, and try only the cuts that split this line in two.
        </Prose>
        <Theorem name="Cheeger’s inequality for graphs">
          If h is the conductance and μ the second eigenvalue from the theorem above, then μ/2 ≤ h ≤ √(2μ). The cut found from the vibration also has a share of at most √(2μ).
        </Theorem>
        <Prose>
          So a graph has a narrow bottleneck exactly when a walk on it forgets slowly. Jeff Cheeger proved such an inequality for curved surfaces in 1970. Noga Alon and Vitali Milman, and Jozef Dodziuk, carried it over to graphs in the 1980s. Cutting by the slowest vibration is also a common way to sort data into groups, known as spectral clustering.
        </Prose>
      </DemoSection>

      <DemoSection title="Few Links, No Bottleneck" try="Raise the number of steps and compare the three graphs. Then look at the one made by a rule on a circle." demo={<RoomToGrow />} minHeight={1130}>
        <Prose>
          All three graphs have about a thousand vertices with three links each. That is as sparse as an interesting graph can be, and yet two of them are hard to cut. Mark Pinsker showed in 1973 that graphs drawn at random are almost always expanders. To build one by a rule took deep mathematics: that the graph of numbers and inverses expands, for every prime, follows from a theorem of Atle Selberg on the vibrations of certain curved
          surfaces.
        </Prose>
        <TheoremProof kind="Theorem" name="expanders are small worlds" statement="In a graph where everyone has d links and which has conductance h, the number of vertices within reach is multiplied by at least 1 + h with every step, until it is more than half of them.">
          <p>
            Let S be the vertices within reach, at most half of all. Together they have d|S| edge ends, so at least h·d|S| edges leave S. Each vertex outside can take at most d of these edges. So at least h|S| new vertices are reached with the next step.
          </p>
        </TheoremProof>
        <Prose>
          Expanders are used in networks, in <ModuleLink href="/error-correcting-codes">error-correcting codes</ModuleLink>, and to save random numbers in computations. In 2005 Omer Reingold used them to show that a computer with hardly any memory can find out whether two vertices of a graph are connected.
        </Prose>
        <DeepDive title="As good as possible" accentColor="teal">
          <p>
            With d links each, the second eigenvalue of the table of links can’t stay below 2√(d − 1) as the graphs grow. For three links that is about 2.828. Graphs that meet this bound are called Ramanujan graphs. Alexander Lubotzky, Ralph Phillips and Peter Sarnak, and independently Grigory Margulis, constructed some in 1988. In 2008 Joel Friedman proved that random graphs come as close to it as you like.
          </p>
          <p>
            How many random graphs meet the bound exactly? Jiaoyang Huang, Theo McKenzie and Horng-Tzer Yau posted a proof in December 2024 that for large graphs the share settles at about 69%, by linking the question to the edge of the spectrum of <ModuleLink href="/random-matrix/tracy-widom">random matrices</ModuleLink>. As of December 2026 we know it as a preprint.
          </p>
        </DeepDive>
      </DemoSection>

      <SummaryCard title="Key Takeaways" theme="teal">
        <ul className="space-y-2 text-sm">
          <li>A random walk forgets where it began, at a speed given by the second eigenvalue.</li>
          <li>What slows it down is a bottleneck: a cut with few edges for the size of its sides.</li>
          <li>Expanders have few edges and no bottleneck, and most sparse random graphs of this kind are expanders.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also: <LessonLink slug="spectral">The Spectrum of a Graph</LessonLink>, <LessonLink slug="random-networks">Small Worlds and Hubs</LessonLink>, <ModuleLink href="/probability/random-walks">Random Walks</ModuleLink> and <ModuleLink href="/probability/markov-chains">Markov Chains</ModuleLink> in Probability.
        </p>
      </SummaryCard>
    </GraphTheoryPageLayout>
  );
}
