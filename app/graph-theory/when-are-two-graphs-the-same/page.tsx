import React from 'react';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Theorem, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { GraphTheoryPageLayout } from '@/components/GraphTheory/GraphTheoryPageLayout';
import { DemoSection, LessonLink, Prose } from '@/components/GraphTheory/shared/DemoSection';
import { DragToMatch } from '@/components/GraphTheory/Same/DragToMatch';
import { SpreadingColours } from '@/components/GraphTheory/Same/SpreadingColours';
import { Symmetries } from '@/components/GraphTheory/Same/Symmetries';

export default function WhenAreTwoGraphsTheSamePage() {
  return (
    <GraphTheoryPageLayout slug="when-are-two-graphs-the-same">
      <PageHeader title="When Are Two Graphs the Same?" theme="teal">
        <p>
          A graph is its connections, and a drawing is only one way to show them. So two drawings that look nothing alike can be the same graph, and two that look alike can be different. Graphs that agree up to the names of their vertices are called <strong>isomorphic</strong>. Telling whether two are is easy to ask, and nobody knows exactly how hard it is.
        </p>
      </PageHeader>

      <DemoSection title="Drag One onto the Other" try="Put each vertex of the first drawing onto one of the second, so that every edge fits. Then try the pairs that may be different." demo={<DragToMatch />} minHeight={900}>
        <Prose>
          If the graphs are the same, a matching of their vertices proves it, and anyone can check it in a moment. If they are not, you need something that comes out differently for the two: the numbers of neighbours, the number of triangles, the length of the shortest cycle. The trouble is that no list of such numbers is known that always works and is quick to compute.
        </Prose>
      </DemoSection>

      <DemoSection title="Let the Colours Spread" try="Go through the rounds and see whether the counts of the colours come apart. Then try sixteen and sixteen." demo={<SpreadingColours />} minHeight={1080}>
        <Prose>
          Here is a test that does well most of the time. All vertices begin with one colour. In each round two vertices keep the same colour only if they already had it and see the same colours among their neighbours. After a while nothing changes any more. Then count.
        </Prose>
        <TheoremProof kind="Theorem" name="colour refinement" statement="If two graphs are the same, then after every round they have equally many vertices of each colour.">
          <p>
            Take a renaming that turns the first graph into the second. At the start every vertex has the colour of its partner. If that is so in one round, the neighbours of a vertex have the same colours as the neighbours of its partner, since the renaming carries the one set to the other. So the two get the same colour in the next round too. The counts therefore agree in every round.
          </p>
        </TheoremProof>
        <Prose>
          When the counts differ, the graphs differ. When they agree, you have learned nothing for certain. The test can’t tell a ring of six from two rings of three, because every vertex there sees two others that look like itself. In 1968 Boris Weisfeiler and Andrei Leman strengthened it by colouring pairs of vertices. That settles the rings, but not the last example in the demo, the two graphs with
          sixteen vertices.
        </Prose>
        <DeepDive title="What a neural network can’t see" accentColor="teal">
          <p>
            The common kind of neural network for graphs lets every vertex gather messages from its neighbours, round after round. In 2019 two groups showed that such a network can never tell apart two graphs that colour refinement leaves alike. Whatever it has learned, one ring and two rings are the same to it. Networks that work on pairs or larger groups see more and cost more. For every size of group, Jin-Yi Cai, Martin
            Fürer and Neil Immerman had constructed graphs in 1992 that still look alike.
          </p>
        </DeepDive>
      </DemoSection>

      <DemoSection title="The Symmetries of a Graph" try="Watch the letters change places while every edge lands on an edge. Then pin a vertex, and look for a graph with no symmetry." demo={<Symmetries />} minHeight={1080}>
        <Prose>
          A graph can also be matched with itself. Each way of doing so is a symmetry: a rearrangement of the vertices that no one could notice from the connections alone. The symmetries of a graph form a <ModuleLink href="/group-theory">group</ModuleLink>. The number shown is exact. It comes from pinning the vertices one after the other and multiplying the numbers of places to which each can still go.
        </Prose>
        <Theorem name="Frucht, 1939">For every finite group there is a graph whose symmetries form exactly that group.</Theorem>
        <Prose>
          Famous graphs tend to have many symmetries, and that is misleading. Paul Erdős and Alfréd Rényi proved in 1963 that a large graph drawn at random almost certainly has none. You can watch this set in with only a dozen vertices.
        </Prose>
        <DeepDive title="How hard is the question?" accentColor="teal">
          <p>
            In practice, programs such as Brendan McKay’s nauty settle graphs with thousands of vertices at once by spreading colours and pinning vertices, as here. In theory the question has an odd place. It is in the class NP, yet nobody has a fast method for all graphs, and there is good evidence that it is not among the hardest problems there. In 2015 László Babai announced a method that takes a number of steps growing hardly
            faster than a power of the size. An error found by Harald Helfgott in 2017 was repaired within days. How this question fits with the others is part of the story of <ModuleLink href="/p-versus-np">P versus NP</ModuleLink>.
          </p>
        </DeepDive>
      </DemoSection>

      <SummaryCard title="Key Takeaways" theme="teal">
        <ul className="space-y-2 text-sm">
          <li>Two graphs are the same if their vertices can be matched so that edges go to edges.</li>
          <li>Spreading colours tells most pairs of different graphs apart, and there are pairs it can never tell apart.</li>
          <li>Symmetries are the ways to match a graph with itself, and most large graphs have none.</li>
          <li>No fast method is known that is guaranteed to work for all graphs, but Babai’s comes close.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also: <LessonLink slug="spectral">The Spectrum of a Graph</LessonLink>, another fingerprint that sometimes fails, <LessonLink slug="coloring">Coloring</LessonLink>, and <ModuleLink href="/group-theory">Group Theory</ModuleLink>.
        </p>
      </SummaryCard>
    </GraphTheoryPageLayout>
  );
}
