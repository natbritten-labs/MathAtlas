import React from 'react';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { GraphTheoryPageLayout } from '@/components/GraphTheory/GraphTheoryPageLayout';
import { DemoSection, LessonLink, Prose } from '@/components/GraphTheory/shared/DemoSection';
import { FordFulkersonDemo } from '@/components/GraphTheory/Flow/FordFulkersonDemo';
import { CutItOut } from '@/components/GraphTheory/Flow/CutItOut';
import { OutOfTheRace } from '@/components/GraphTheory/Flow/OutOfTheRace';

export default function FlowPage() {
  return (
    <GraphTheoryPageLayout slug="flow">
      <PageHeader title="Flows and Cuts" theme="teal">
        <p>
          Water runs through a network of pipes from a spring to a town. Each pipe can carry only so much. How much can reach the town? The answer has a twin: how little must you destroy to cut the town off? The two numbers are always the same, and that one fact settles questions that seem to have nothing to do with water.
        </p>
      </PageHeader>

      <DemoSection title="As Much as the Pipes Can Bear" try="Lay a route from S to T by tapping the places along it. In the first network you will have to undo a mistake." demo={<FordFulkersonDemo />} minHeight={900}>
        <Prose>
          The obvious method is to look for a route with room to spare, send what fits, and repeat. It can get stuck too early, because an early route may have used a pipe badly. The remedy is to allow a step <em>against</em> a flow. Pushing three units back along a pipe means telling three units already there to go somewhere else.
        </Prose>
        <TheoremProof kind="Theorem" name="Ford and Fulkerson, 1956" statement="The greatest flow from S to T equals the least capacity of a cut: a set of pipes whose removal leaves no way from S to T.">
          <p>Whatever flows must cross the cut, so no flow exceeds the capacity of any cut.</p>
          <p>
            Now take a flow that cannot be improved, where backward steps count as allowed. Mark every place that you could still reach from S with some more water. T is not marked. Look at the pipes that lead from a marked place to an unmarked one. Each is full, or its far end would be marked. A pipe that leads from an unmarked place to a marked one is
            empty, or you could push back along it and mark its beginning. So the full pipes carry everything that crosses, and nothing comes back. The flow equals the capacity of this cut, and therefore no flow is greater and no cut is smaller.
          </p>
        </TheoremProof>
        <DeepDive title="How fast can it be done?" accentColor="teal">
          <p>
            Always taking a shortest route, as this demo does, keeps the number of rounds within reasonable bounds (Edmonds and Karp, 1972). Faster and faster methods followed for fifty years. In 2022 Li Chen, Rasmus Kyng, Yang Liu, Richard Peng, Maximilian Probst Gutenberg and Sushant Sachdeva found one whose time grows hardly faster than the number of pipes, when the
            capacities are whole numbers of moderate size. A version without random choices followed in 2023. Whether the same can be done with a time that does not depend on the sizes of the capacities at all was still open in 2025.
          </p>
          <p>The question came to Ford and Fulkerson in 1955 from T. E. Harris, who had modelled a railway network with F. S. Ross. Their report, marked secret at the time and since declassified, looks at it from the other side: it seeks the least cut in the railways of the western Soviet Union and Eastern Europe.</p>
        </DeepDive>
      </DemoSection>

      <DemoSection title="Cut It Out" try="Add strokes of teal and rose where the cut goes wrong. Then change the price of the border." demo={<CutItOut />} minHeight={1080}>
        <Prose>
          Here every small patch of the picture is a vertex. It is tied to its four neighbours, strongly when the colours are alike and weakly when they differ. It is also tied to S if its colour resembles your teal strokes, and to T if it resembles the rose ones. A cut then sorts the patches into two groups, and its cost adds up everything that is
          unnatural about the division: patches on the side that does not suit them, and neighbours of like colour torn apart. The least cut is the most natural outline, and it is found exactly, among more possible outlines than anyone could count.
        </Prose>
        <Prose>
          D. M. Greig, B. T. Porteous and A. H. Seheult used flows in this way to clean up noisy pictures in 1989. Yuri Boykov and Marie-Pierre Jolly made it a tool that people steer with strokes in 2001.
        </Prose>
      </DemoSection>

      <DemoSection title="Out of the Race" try="Tap a block to turn a game round, and try to keep Colorado alive on September 8, 2001." demo={<OutOfTheRace />} minHeight={1080}>
        <Prose>
          A baseball team is out of the race when it cannot finish first even if it wins every game it has left. The usual way to tell is to compare totals: if the leader has already won more than you can reach, you are out. That is correct, and it often comes too late. The teams above you still play each other, and somebody must win those games.
        </Prose>
        <Prose>
          Let the games be water. Each remaining game between two rivals flows to one of them as a win, and each rival has room only up to the total that you can still reach. If all the games fit, you are alive. If they do not, the least cut names a group of rivals who will between them win too much. Benjamin Schwartz saw this in 1966. In the 2001 season Colorado was out
          of its division on September 8, though a comparison of totals did not show it until September 17.
        </Prose>
      </DemoSection>

      <SummaryCard title="Key Takeaways" theme="teal">
        <ul className="space-y-2 text-sm">
          <li>The most that can flow from S to T equals the least that must be cut to stop it.</li>
          <li>To reach the greatest flow you must be ready to push back against what already flows.</li>
          <li>Cutting out a picture and settling a pennant race are both questions about a least cut.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also: <LessonLink slug="matchings">Matchings</LessonLink>, where every pipe carries one person, <LessonLink slug="properties">Degrees and Connections</LessonLink> for Menger’s theorem, which follows from this one, and <ModuleLink href="/optimization/linear-programming">Linear Programming</ModuleLink> for the twin problems behind it all.
        </p>
      </SummaryCard>
    </GraphTheoryPageLayout>
  );
}
