import React from 'react';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Theorem, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { GraphTheoryPageLayout } from '@/components/GraphTheory/GraphTheoryPageLayout';
import { DemoSection, LessonLink, Prose } from '@/components/GraphTheory/shared/DemoSection';
import { PlanarityTester } from '@/components/GraphTheory/Planar/PlanarityTester';
import { KuratowskiTheorem } from '@/components/GraphTheory/Planar/KuratowskiTheorem';
import { EulerFormulaDemo } from '@/components/GraphTheory/Planar/EulerFormulaDemo';
import { TouchingCoins } from '@/components/GraphTheory/Planar/TouchingCoins';
import { FewestCrossings } from '@/components/GraphTheory/Planar/FewestCrossings';

export default function PlanarPage() {
  return (
    <GraphTheoryPageLayout slug="planar">
      <PageHeader title="Planar Graphs" theme="teal">
        <p>
          Some tangles are only tangles. Move the vertices about and every crossing disappears. Others can never be freed, however long you try. A graph that can be drawn in the plane without crossings is called <strong>planar</strong>, and a great deal follows from that one property.
        </p>
      </PageHeader>

      <DemoSection title="Untangle It" try="Drag the vertices until no edges cross. Then try the three houses and three wells." demo={<PlanarityTester />} minHeight={960}>
        <Prose>
          A computer can tell in a moment whether a tangle can be freed. One method draws a single cycle and then adds the rest path by path, always taking first the piece that has the fewest faces to go through. If a piece fits nowhere, the graph is not planar. Methods found since 1974 take only as many steps as there are vertices, up to a
          constant factor.
        </Prose>
        <Prose>
          Once the faces are known, springs do the drawing. Pin the corners of one face to a convex polygon, replace each edge by a spring, and let go.
        </Prose>
        <Theorem name="Tutte, 1963">
          Take a planar graph that cannot be disconnected by removing two vertices, and pin the corners of one face to a convex polygon. Put every other vertex at the average of its neighbours. Then no edges cross, and every face is convex.
        </Theorem>
      </DemoSection>

      <DemoSection title="What Gets in the Way" try="Look for the culprit in the Petersen graph, then line it up. Then cut edges until the graph can be drawn flat." demo={<KuratowskiTheorem />} minHeight={920}>
        <Prose>
          Five vertices all joined to one another, called K<sub>5</sub>, cannot be drawn without a crossing. Nor can three houses joined to three wells, called K<sub>3,3</sub>. Putting extra vertices along their edges changes nothing. Remarkably, there is no third obstacle.
        </Prose>
        <Theorem name="Kuratowski, 1930">A graph is planar if and only if it does not contain K<sub>5</sub> or K<sub>3,3</sub>, possibly with extra vertices along the edges.</Theorem>
        <Prose>
          So whichever way the question comes out, there is evidence that anybody can check. If the answer is yes, it is a drawing. If it is no, it is one of the two culprits. The demo finds one by taking edges away for as long as the rest still cannot be drawn. What remains is exactly the culprit. Another way to look for K<sub>5</sub> and
          K<sub>3,3</sub>, by shrinking edges, leads to <LessonLink slug="minors-and-structure">minors</LessonLink>.
        </Prose>
      </DemoSection>

      <DemoSection title="Counting Faces" try="Tap a face to turn the drawing inside out. Then change the graph and watch the last number. Then look at the two trees." demo={<EulerFormulaDemo />} minHeight={940}>
        <TheoremProof kind="Theorem" name="Euler’s formula, 1750s" statement="If a connected graph is drawn in the plane without crossings, then vertices minus edges plus faces is 2, where the region outside counts as a face.">
          <p>
            Choose a spanning tree of the graph. With V vertices it has V − 1 edges. Now walk between faces, crossing only edges that are not in the tree. You can reach every face, because the tree has no cycle that could fence one off. And there is only one way to go from face to face, because a round walk would enclose part of the tree and separate it from the rest.
          </p>
          <p>So the crossings used form a tree on the F faces, with F − 1 edges. Every edge of the graph is counted once, either in the first tree or in the second. Hence E = (V − 1) + (F − 1).</p>
        </TheoremProof>
        <Prose>
          The formula limits how many edges a planar graph can have. In a graph without loops or double edges, every face has at least three sides, and every edge has two sides to give. That leaves at most 3V − 6 edges. Five vertices all joined need 10, and only 9 fit. For the houses and wells every cycle has at least four edges, so at most 2V − 4 = 8 fit, and 9 are needed.
        </Prose>
        <Prose>
          It also follows that some vertex has at most five neighbours, which is where the proofs of the <ModuleLink href="/four-color-theorem">four color theorem</ModuleLink> begin. On other surfaces the 2 changes to another number, as <LessonLink slug="graphs-on-surfaces">Graphs on Surfaces</LessonLink> shows.
        </Prose>
      </DemoSection>

      <DemoSection title="A Sheet of Touching Coins" try="Drag inside the disc. Shrink the coins to see the graph, and tap a coin to take it away." demo={<TouchingCoins />} minHeight={1040}>
        <Theorem name="Koebe, 1936">Every planar graph can be laid out as round coins that do not overlap, one for each vertex, so that two coins touch exactly when their vertices are joined.</Theorem>
        <Prose>
          You can’t choose the sizes. If every face is a triangle, the graph determines the coins completely, up to maps that take circles to circles. Those maps are what you apply when you drag. To find the sizes, the demo looks at each coin in turn and asks whether its neighbours close up around it. If they leave a gap it shrinks the coin,
          and if they overlap it makes it larger, over and over until all of them fit.
        </Prose>
        <DeepDive title="From coins to conformal maps" accentColor="teal">
          <p>
            The square sheet shows something deeper. Cover a region with a honeycomb of small equal coins, then lay the same graph out in a disc. In 1985 William Thurston suggested that, as the coins get smaller, this approaches the map that the Riemann mapping theorem promises, one that preserves all angles. Burton Rodin and Dennis Sullivan proved it in 1987. Small squares of the
            chessboard keep their right angles, though they change in size. Near the four corners of the sheet the squares are squeezed hardest, because there a right angle has to be opened out flat. More about such maps is in <ModuleLink href="/complex-analysis">Complex Analysis</ModuleLink>.
          </p>
        </DeepDive>
      </DemoSection>

      <DemoSection title="The Fewest Crossings" try="Turn the can and add vertices. Then try to get rid of crossings by hand." demo={<FewestCrossings />} minHeight={900}>
        <Prose>
          If crossings can’t be avoided, how few will do? Pál Turán met the question in 1944 as a forced labourer at a brickworks near Budapest. Tracks led from every kiln to every storage yard, and where two tracks crossed the trucks jumped the rails. He wondered how the tracks could have been laid with fewer crossings.
        </Prose>
        <Prose>
          Kazimierz Zarankiewicz published an answer for kilns and yards in 1954. His drawing is good, but his proof that nothing better exists had a gap. For all vertices joined to all, the artist Anthony Hill found the drawing on the can, and nobody has found a better one. The conjectures say that both drawings are the best possible. In refereed work this is known for complete graphs with up to 12 vertices, and for
          houses and wells when one side has at most 6, with a few cases beyond.
        </Prose>
        <DeepDive title="Where the two conjectures stand" accentColor="teal">
          <p>
            In October 2026 OpenAI released proofs of both conjectures, for all sizes, written out in the proof assistant Lean. MathVet, an independent reviewer, ran the Lean proofs again and found that the formal statements say what the conjectures say. Martin Balko and Gelasio Salazar have each posted an exposition of the proof for all vertices joined to all. As of December 2026 none of this has been through peer review. The status is
            therefore: <strong>Lean proof, re-checked independently, not yet refereed</strong>.
          </p>
          <p>For edges that must be straight the question is different and remains open. Ten vertices then need 62 crossings, though curved edges manage with 60.</p>
        </DeepDive>
      </DemoSection>

      <SummaryCard title="Key Takeaways" theme="teal">
        <ul className="space-y-2 text-sm">
          <li>A graph is planar unless it hides K<sub>5</sub> or K<sub>3,3</sub>, perhaps with extra vertices along the edges.</li>
          <li>For a connected planar drawing, vertices minus edges plus faces is always 2.</li>
          <li>Springs draw a well-connected planar graph with straight edges and convex faces.</li>
          <li>Every planar graph is a pattern of touching coins.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also: <LessonLink slug="graphs-on-surfaces">Graphs on Surfaces</LessonLink>, where tangles come free that no plane can free, <LessonLink slug="coloring">Coloring</LessonLink>, and <ModuleLink href="/four-color-theorem">The Four Color Theorem</ModuleLink>.
        </p>
      </SummaryCard>
    </GraphTheoryPageLayout>
  );
}
