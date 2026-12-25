import React from 'react';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Theorem, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { GraphTheoryPageLayout } from '@/components/GraphTheory/GraphTheoryPageLayout';
import { DemoSection, Prose } from '@/components/GraphTheory/shared/DemoSection';
import { ChromaticNumberExplorer } from '@/components/GraphTheory/Coloring/ChromaticNumberExplorer';
import { GreedyColoringDemo } from '@/components/GraphTheory/Coloring/GreedyColoringDemo';
import { CountingColorings } from '@/components/GraphTheory/Coloring/CountingColorings';
import { SudokuGraph } from '@/components/GraphTheory/Coloring/SudokuGraph';

export default function ColoringPage() {
  return (
    <GraphTheoryPageLayout slug="coloring">
      <PageHeader title="Coloring" theme="teal">
        <p>
          Give every vertex a colour so that no edge joins two of the same. That is all there is to the rule, and it covers exams that share students, radio masts that would disturb each other, countries on a map, and sudoku. The fewest colours that work is the <strong>chromatic number</strong> of the graph.
        </p>
      </PageHeader>

      <DemoSection title="As Few as You Can" try="Finish the colouring with three colours, or find out why it can’t be done. Then colour the Petersen graph." demo={<ChromaticNumberExplorer />} minHeight={960}>
        <Prose>
          If some vertices are all joined to one another, each needs its own colour. That is the plainest reason for needing many colours, and often it is not the real one. The Grötzsch graph has no three vertices all joined, yet it needs four colours. There are graphs with no triangle that need a thousand.
        </Prose>
        <TheoremProof kind="Theorem" name="Kőnig, 1936" statement="Two colours are enough exactly when the graph has no cycle of odd length.">
          <p>Going round a cycle the two colours have to alternate, so an odd cycle can’t be coloured with two.</p>
          <p>
            If there is no odd cycle, start anywhere and colour each vertex by its distance from the start: even distances one colour, odd distances the other. An edge between two vertices of the same colour would close a round trip of odd length, made of the two shortest routes and the edge. Where the routes share a stretch, it can be cut off, and an odd cycle remains. There is none, so no such edge exists. Do the same
            in every piece of the graph.
          </p>
        </TheoremProof>
        <Prose>
          So two colours are easy to decide. Three are not. Whether a graph can be coloured with three colours is an NP-complete question, and no quick test for it is known.
        </Prose>
        <DeepDive title="Maps are different" accentColor="teal">
          <p>
            For graphs that can be drawn without crossings four colours are always enough. That is the <ModuleLink href="/four-color-theorem">four color theorem</ModuleLink>, proved in 1976 with a computer going through many cases. The proof also gives a method. For a long time the best needed a number of steps growing like the square of the number of vertices. In 2026 a team around Ken-ichi Kawarabayashi and Mikkel Thorup
            presented one that needs little more than time in proportion to the number of vertices, at the conference FOCS. A paper posted as a preprint in October 2026 claims to remove the last extra factor.
          </p>
        </DeepDive>
      </DemoSection>

      <DemoSection title="First Come, First Served" try="Tap the vertices in an order that wastes colours. Then switch to the talks and drag them about." demo={<GreedyColoringDemo />} minHeight={980}>
        <Prose>
          The simplest method takes the vertices one after the other and gives each the first colour that is still free. It is never stuck, but it can be led astray. In the first example two colours are enough for any size, and a bad order uses one for every pair.
        </Prose>
        <Theorem name="greedy bound; Brooks, 1941">
          If no vertex has more than d neighbours, the method never uses more than d + 1 colours, whatever the order. For a connected graph d colours are enough, unless all its vertices are joined to one another or it is a single odd cycle.
        </Theorem>
        <Prose>
          For some graphs a good order is known in advance. Talks at a conference clash when they overlap in time. Take them by starting time, and a new room is opened only when all the open ones are busy at that very moment. So the number of rooms equals the largest number of talks going on at once, and nobody can do with fewer.
        </Prose>
      </DemoSection>

      <DemoSection title="Counting the Colourings" try="Move the slider for the number of colours. Then tap an edge to see where the polynomial comes from." demo={<CountingColorings />} minHeight={1240}>
        <Prose>
          With k colours to choose from, in how many ways can the graph be coloured? George Birkhoff noticed in 1912 that the answer is always a polynomial in k. He hoped it would settle the four color problem, by showing that for a map it is never zero at 4.
        </Prose>
        <TheoremProof
          kind="Theorem"
          name="deletion and contraction"
          statement={<>For every edge e of a graph G, the number of colourings satisfies P(G, k) = P(G without e, k) − P(G with e shrunk to a point, k). Hence P(G, k) is a polynomial in k.</>}
        >
          <p>
            Colour the graph without the edge. Either its two ends have different colours, and this is a colouring of G. Or they have the same colour, and it is a colouring of the graph in which the two ends have become one vertex. The first kind is therefore the total minus the second.
          </p>
          <p>
            Both graphs on the other side have fewer edges. Repeat until no edges are left. A graph with n vertices and no edges has k<sup>n</sup> colourings, so the result is a sum of powers of k with whole-number coefficients.
          </p>
        </TheoremProof>
        <DeepDive title="A pattern in the coefficients" accentColor="teal">
          <p>
            Look at the sizes of the coefficients, without their signs. They climb to a peak and then fall, and never dip in between. Ronald Read guessed in 1968 that this is so for every graph. June Huh proved it in 2012, with ideas from algebraic geometry that nobody had connected with colouring before. He was awarded a Fields Medal in 2022 for this and the work that grew out of it.
          </p>
        </DeepDive>
      </DemoSection>

      <DemoSection title="Sudoku Is a Colouring" try="Tap an empty cell and look at the cells it is joined to. Then solve the puzzle as a colouring." demo={<SudokuGraph />} minHeight={1080}>
        <Prose>
          Make every cell a vertex, and join two when they share a row, a column or a box. A finished sudoku is then a colouring of this graph with nine colours, and a puzzle is a colouring that somebody has begun. A proper puzzle can be finished in exactly one way. The demo counts the ways as you go, so it notices a mistake long before two equal
          digits meet.
        </Prose>
        <Prose>
          How few digits can a puzzle give away? Puzzles with 17 given digits exist. That 16 are never enough was shown in 2012 by Gary McGuire, Bastian Tugemann and Gilles Civario, in a search through all the essentially different grids that kept a large computer busy for most of a year.
        </Prose>
      </DemoSection>

      <SummaryCard title="Key Takeaways" theme="teal">
        <ul className="space-y-2 text-sm">
          <li>Two colours are enough exactly when there is no odd cycle. For three colours no quick test is known.</li>
          <li>A graph can need many colours without having even a triangle.</li>
          <li>Colouring in a fixed order is quick, and the order decides how well it does.</li>
          <li>The number of colourings with k colours is a polynomial in k.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also: <ModuleLink href="/four-color-theorem">The Four Color Theorem</ModuleLink>, <ModuleLink href="/coloring-the-plane">Coloring the Plane</ModuleLink>, where Moser’s spindle comes from, and <ModuleLink href="/ramsey-theory">Ramsey Theory</ModuleLink>, which colours edges instead.
        </p>
      </SummaryCard>
    </GraphTheoryPageLayout>
  );
}
