import React from 'react';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Theorem, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { GraphTheoryPageLayout } from '@/components/GraphTheory/GraphTheoryPageLayout';
import { DemoSection, LessonLink, Prose } from '@/components/GraphTheory/shared/DemoSection';
import { MakeAMinor } from '@/components/GraphTheory/Minors/MakeAMinor';
import { CopsAndRobber } from '@/components/GraphTheory/Minors/CopsAndRobber';
import { TreeOfBags } from '@/components/GraphTheory/Minors/TreeOfBags';

export default function MinorsAndStructurePage() {
  return (
    <GraphTheoryPageLayout slug="minors-and-structure">
      <PageHeader title="Minors and Structure" theme="teal">
        <p>
          Shrink an edge of a graph until its two ends become one vertex. Delete an edge here and a vertex there. Whatever you can make in this way is called a <strong>minor</strong> of the graph. It sounds like a game, and it led to one of the longest and deepest proofs in the subject.
        </p>
      </PageHeader>

      <DemoSection title="Shrink It" try="Turn the Petersen graph into five vertices, all joined, by shrinking edges. Then find out which graphs a cube contains." demo={<MakeAMinor />} minHeight={960}>
        <Prose>
          Shrinking keeps some properties alive. If a graph can be drawn in the plane without crossings, then so can all its minors: pull the two ends of the edge together and nothing else has to cross. So a planar graph never has K<sub>5</sub>, five vertices all joined, as a minor. Nor does it have K<sub>3,3</sub>, the three houses and three wells. Klaus Wagner showed in 1937 that this is the whole story.
        </Prose>
        <Theorem name="Wagner, 1937">A graph is planar exactly when neither K<sub>5</sub> nor K<sub>3,3</sub> is a minor of it.</Theorem>
        <Prose>
          Two forbidden graphs describe all planar ones. Wagner wondered whether other families can be described as briefly. The answer took Neil Robertson and Paul Seymour twenty papers, published between 1983 and 2004.
        </Prose>
        <Theorem name="Robertson and Seymour, 2004">
          In every infinite collection of graphs, one is a minor of another. Therefore every family that is closed under taking minors is described by a finite list of forbidden ones.
        </Theorem>
        <DeepDive title="A list that nobody has finished" accentColor="teal">
          <p>
            The theorem says that the list is finite, and no more. Take the graphs that can be drawn on a <LessonLink slug="graphs-on-surfaces">torus</LessonLink>. There is a finite list of forbidden minors for them, more than seventeen thousand are known, and nobody can say whether that is all of them.
          </p>
          <p>
            For each fixed graph there is still a quick test of whether it is a minor of a given large graph. Robertson and Seymour’s took a number of steps growing like the cube of the size. In 2024 Tuukka Korhonen, Michał Pilipczuk and Giannos Stamoulis found one that needs hardly more than time in proportion to the size. In both, the constant is far too large for practical use.
          </p>
        </DeepDive>
        <DeepDive title="Hadwiger’s conjecture, and a claimed counterexample" accentColor="teal">
          <p>
            Hugo Hadwiger suggested in 1943 that a graph which needs t <LessonLink slug="coloring">colours</LessonLink> must have t vertices, all joined, as a minor. For t up to 4 this is not hard. For t = 5 it is equivalent to the four color theorem, and for t = 6 Robertson, Seymour and Robin Thomas proved it in 1993. For larger t it stayed open.
          </p>
          <p>
            In October 2026 OpenAI released a proof, written in the proof assistant Lean, that the conjecture is false. For some very large t there are graphs that need t colours and have no t vertices, all joined, as a minor. The proof doesn’t say how large t must be, and it says nothing about small t: the cases up to 6 stand, and t = 7 is open.
          </p>
          <p>
            MathVet, an independent reviewer, ran the proof again and found that the part about Hadwiger’s conjecture says what it should. Its verdict on the whole group of papers is “partial”, because another claim made there, about a number named after Yves Colin de Verdière, has no formal statement. Édouard Bonnet has put the proof into a second archive of formal proofs, where it was checked again. That version takes over OpenAI’s construction, so it is not an independent proof. As of December 2026 none of this has been refereed.
          </p>
        </DeepDive>
      </DemoSection>

      <DemoSection title="Cops in Helicopters" try="Try to catch the robber with three cops. Then add a fourth. Tap a vertex to land a cop, and tap a cop to lift it off." demo={<CopsAndRobber />} minHeight={920}>
        <Prose>
          The robber can run along the edges as fast as you like, but not through a cop. The cops travel by helicopter, so they can come down anywhere, and the robber hears them coming. How many cops are needed? On a tree two are always enough: they walk along the branches and shut off one part after another. On a grid the number grows with its shorter side.
        </Prose>
        <Theorem name="Seymour and Thomas, 1993">
          The cops can force a win if and only if there is at least one more of them than the treewidth of the graph.
        </Theorem>
        <Prose>
          The number measures how far a graph is from being a tree. When there are too few cops, the robber in the demo isn’t lucky. The computer has worked out every position from which the robber can stay free for ever, and never leaves them.
        </Prose>
      </DemoSection>

      <DemoSection title="A Tree of Bags" try="Tap the bags in the lower picture. Then take the vertices out one at a time, in an order that keeps the numbers small." demo={<TreeOfBags />} minHeight={1080}>
        <Prose>
          A graph can be cut into overlapping bags of vertices that hang together like a tree. Every edge must lie inside some bag, and the bags that contain a given vertex must be next to one another in the tree. The <strong>treewidth</strong> is the size of the largest bag, less one, when the bags are chosen as well as possible. Trees have treewidth 1.
        </Prose>
        <TheoremProof kind="Theorem" name="bags cut the graph" statement="Let two bags be neighbours in the tree. The vertices they share separate everything on one side of the tree from everything on the other.">
          <p>
            Suppose an edge joined a vertex found only on the one side to a vertex found only on the other. The edge lies in some bag, and this bag is on one of the two sides. So both of its ends occur on that side, which contradicts the choice of one of them. A route from side to side therefore has to pass through a vertex that occurs on both. The bags of such a vertex are connected in the tree, so it is in both of the two bags.
          </p>
        </TheoremProof>
        <Prose>
          This is why small treewidth is worth having. A problem such as colouring with three colours can be solved bag by bag, remembering only what happens in the present bag. The time then grows in proportion to the number of bags. Bruno Courcelle proved in 1990 that this works for a whole language of questions at once. Finding the treewidth is itself NP-complete in general. The
          demo does it exactly by going through all sets of vertices, which is why its graphs are small.
        </Prose>
      </DemoSection>

      <SummaryCard title="Key Takeaways" theme="teal">
        <ul className="space-y-2 text-sm">
          <li>A minor is what you get by shrinking edges and deleting.</li>
          <li>A family of graphs closed under taking minors has a finite list of forbidden ones, though the proof does not produce the list.</li>
          <li>Treewidth measures how far a graph is from a tree, and one more cop than that catches the robber.</li>
          <li>Many hard problems are quick to solve on graphs of small treewidth.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also: <LessonLink slug="planar">Planar Graphs</LessonLink>, <LessonLink slug="graphs-on-surfaces">Graphs on Surfaces</LessonLink>, and <ModuleLink href="/algorithms/dynamic-programming">Dynamic Programming</ModuleLink>, the method that works from bag to bag.
        </p>
      </SummaryCard>
    </GraphTheoryPageLayout>
  );
}
