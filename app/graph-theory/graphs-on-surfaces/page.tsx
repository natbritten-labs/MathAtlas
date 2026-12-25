import React from 'react';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Theorem, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { GraphTheoryPageLayout } from '@/components/GraphTheory/GraphTheoryPageLayout';
import { DemoSection, LessonLink, Prose } from '@/components/GraphTheory/shared/DemoSection';
import { DrawOnTorus } from '@/components/GraphTheory/Surfaces/DrawOnTorus';
import { BandsAndHandles } from '@/components/GraphTheory/Surfaces/BandsAndHandles';
import { SevenCountries } from '@/components/GraphTheory/Surfaces/SevenCountries';

export default function GraphsOnSurfacesPage() {
  return (
    <GraphTheoryPageLayout slug="graphs-on-surfaces">
      <PageHeader title="Graphs on Surfaces" theme="teal">
        <p>
          Three houses and three wells can’t be joined without crossings on a sheet of paper. On a doughnut they can. Give a surface enough handles and every graph fits on it. So we can ask of any graph how many handles it needs, and of any surface which maps can be drawn there.
        </p>
      </PageHeader>

      <DemoSection title="Off One Side, Back on the Other" try="One path is missing. Drag from B to E, leaving the sheet to reach one of the repeats. Then try seven vertices, all joined." demo={<DrawOnTorus />} minHeight={1180}>
        <Prose>
          Roll a square sheet into a tube, then bend the tube until its ends meet. You have a <strong>torus</strong>. On the flat sheet this means that whatever leaves on one side comes back on the opposite one. That gives an edge two new ways to get past others, through the hole and around it. The dim squares repeat the sheet, so that you can see
          where a path will come back.
        </Prose>
        <Prose>
          Five vertices all joined fit on the torus, and so do six, and even seven. Eight do not. Euler’s formula shows why.
        </Prose>
        <TheoremProof kind="Theorem" name="edges on a surface" statement="A graph with V ≥ 3 vertices, drawn without crossings on a surface with g handles, has at most 3V − 6 + 6g edges.">
          <p>
            On a surface with g handles, vertices minus edges plus faces is 2 − 2g, provided that every face can be flattened to a disc. If some face can’t, cut the surface open there and cap the holes, which leaves fewer handles. Every face has at least three sides and every edge has two to give, so 3F ≤ 2E. Put this into V − E + F = 2 − 2g and the bound follows.
          </p>
        </TheoremProof>
        <Prose>
          With seven vertices and one handle that allows 21 edges, which is exactly the number needed. With eight it allows 24, but 28 are needed.
        </Prose>
      </DemoSection>

      <DemoSection title="Bands and Handles" try="Drag the end of a band round its disc, and watch the coloured curves join and split." demo={<BandsAndHandles />} minHeight={1080}>
        <Prose>
          Here is a way to build a surface out of a graph. Make a disc for every vertex and a band for every edge. Where two bands meet, let one pass over the other. The rim of the whole thing is a set of closed curves. Glue a new disc to each of them, and you have a closed surface with the graph drawn on it without crossings.
        </Prose>
        <Prose>
          Which surface it is depends only on the order of the bands round each disc. That turns a question about drawing into one about finitely many arrangements. The least number of handles among them is called the <strong>genus</strong> of the graph.
        </Prose>
        <Theorem name="Ringel and Youngs, 1968">
          The complete graph on n ≥ 3 vertices has genus (n − 3)(n − 4)/12, rounded up to a whole number.
        </Theorem>
        <DeepDive title="How hard is it to find the genus?" accentColor="teal">
          <p>
            There are finitely many orders, but a great many. For the complete graph on seven vertices there are 120<sup>7</sup>, more than 300 trillion. The computer’s search in the demo tries changes at random and keeps the good ones, so it can miss the best. Carsten Thomassen proved in 1989 that finding the genus is NP-complete, so no method is expected to be fast for all graphs. If the number of handles is fixed
            in advance the picture changes. Bojan Mohar gave a method in 1999 whose time grows only in proportion to the size of the graph, although the constant is enormous.
          </p>
        </DeepDive>
      </DemoSection>

      <DemoSection title="Seven Countries" try="Six colours are in use and two neighbours clash. Try to repair the map without the seventh colour." demo={<SevenCountries />} minHeight={1140}>
        <Prose>
          In the plane four colours are enough for every map, as the <ModuleLink href="/four-color-theorem">four color theorem</ModuleLink> says. On a torus they are not. This map has seven countries, each with a border to all six others. It is the drawing of seven vertices, all joined, seen from the other side: each vertex has grown into a country.
        </Prose>
        <Prose>
          Percy Heawood found in 1890 that seven colours are always enough on the torus. He also gave a formula for surfaces with more handles. That his number is really needed on each of them took until 1968, when Gerhard Ringel and Ted Youngs found drawings of all the complete graphs. Strangely, the sphere was the last to be settled. There the upper
          bound was the difficult part, and it came in 1976.
        </Prose>
        <DeepDive title="One surface breaks the rule" accentColor="teal">
          <p>
            Heawood’s formula depends only on the number vertices − edges + faces of the surface. The torus and the Klein bottle both have 0, so the formula gives 7 for both. But Philip Franklin showed in 1934 that six colours are enough for every map on the Klein bottle. It is the only exception among all closed surfaces. What these surfaces look like is shown in <ModuleLink href="/topology/surfaces">Surfaces</ModuleLink>.
          </p>
        </DeepDive>
      </DemoSection>

      <SummaryCard title="Key Takeaways" theme="teal">
        <ul className="space-y-2 text-sm">
          <li>Every graph can be drawn without crossings on a surface with enough handles.</li>
          <li>The order of the edges round each vertex settles which surface you get.</li>
          <li>On a torus up to seven vertices can all be joined to one another, so some maps there need seven colours.</li>
          <li>Finding the fewest handles for a graph is NP-complete.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also: <LessonLink slug="planar">Planar Graphs</LessonLink>, <LessonLink slug="minors-and-structure">Minors and Structure</LessonLink> for what all graphs on a surface have in common, and <ModuleLink href="/topology/gluing-and-quotients">Gluing and Quotients</ModuleLink>.
        </p>
      </SummaryCard>
    </GraphTheoryPageLayout>
  );
}
