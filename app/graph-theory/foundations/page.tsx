import React from 'react';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { GraphTheoryPageLayout } from '@/components/GraphTheory/GraphTheoryPageLayout';
import { DemoSection, LessonLink, Prose } from '@/components/GraphTheory/shared/DemoSection';
import { InteractiveGraphBuilder } from '@/components/GraphTheory/Foundations/InteractiveGraphBuilder';
import { ShapeFromLinks } from '@/components/GraphTheory/Foundations/ShapeFromLinks';
import { AdjacencyMatrixDemo } from '@/components/GraphTheory/Foundations/AdjacencyMatrixDemo';

export default function FoundationsPage() {
  return (
    <GraphTheoryPageLayout slug="foundations">
      <PageHeader title="Dots and Lines" theme="teal">
        <p>
          Take a railway map and forget the distances, the bends and the place names. What is left is a set of dots, some of them joined by lines. That is a <strong>graph</strong>. James Joseph Sylvester gave it the name in 1878, after the diagrams of molecules that chemists were drawing. It
          seems too little to be worth studying, and yet a surprising amount can be known about a thing from its connections alone.
        </p>
      </PageHeader>

      <DemoSection title="The Graph Studio" try="Drag the vertices about, then switch to Draw and add something of your own." demo={<InteractiveGraphBuilder />} minHeight={1100}>
        <Prose>
          The dots are called <strong>vertices</strong> and the lines <strong>edges</strong>. A graph is only the list of who is joined to whom. Move the dots as you please: the numbers below the picture stay as they are, except for the crossings, which belong to the drawing. Everything else belongs to
          the graph.
        </Prose>
        <TheoremProof kind="Theorem" name="the handshake lemma, Euler 1736" statement="In every graph the degrees add up to twice the number of edges. So the number of vertices of odd degree is even.">
          <p>The degree of a vertex is the number of edge ends at it. Count all the edge ends in the graph. Vertex by vertex, you get the sum of the degrees. Edge by edge, you get two for each edge. It is the same count.</p>
          <p>The sum is therefore even. The even degrees contribute an even amount, so the odd ones must too, and that takes an even number of them.</p>
        </TheoremProof>
        <Prose>
          The first graph here is named after Julius Petersen, who drew it in 1898 as an exception to a rule that others had thought obvious. It has been an exception to a good many rules since. Three colours are needed for it, though it has no triangle. It cannot be drawn without a crossing. It looks the
          same from each of its ten vertices, and 120 different relabellings leave it unchanged.
        </Prose>
      </DemoSection>

      <DemoSection title="Shape From Links Alone" try="Let the cloth unfold, then take hold of a corner and pull." demo={<ShapeFromLinks />} minHeight={960}>
        <Prose>
          Nobody told these vertices where to go. All the program has is a list of pairs, and at first the vertices lie in a heap. Then those that are linked pull together, all of them push one another away, and the shape that was hidden in the list comes out. Corners, holes and hubs are facts about
          connections, and a picture made this way shows them.
        </Prose>
        <DeepDive title="How thousands of vertices can push one another at once" accentColor="teal">
          <p>
            With 3,000 vertices there are about four and a half million pairs, too many to add up for every picture on a slow phone. Josh Barnes and Piet Hut found the remedy in 1986 for stars in a galaxy. Divide the plane into four squares, each of those into four more, and go on until every square holds at
            most one vertex. For the push on a given vertex, a square that is small compared with its distance is treated as one heavy point. Far crowds then cost no more than single vertices, and the work for each picture grows only a little faster than the number of vertices.
          </p>
          <p>Pushes and pulls alone would leave a big cloth crumpled, because every vertex feels only its own surroundings. So at the start the program also counts the steps from every vertex to a few landmarks far apart from one another, and moves the vertices towards places that agree with the counts. The result is a good picture and not a unique one: throw the links down again and they may settle differently.</p>
        </DeepDive>
      </DemoSection>

      <DemoSection title="The Same Graph as a Table" try="Press Sort the rows, and watch the blocks come together." demo={<AdjacencyMatrixDemo />} minHeight={860}>
        <Prose>
          A computer cannot look at a picture. It can store a table with a row and a column for every vertex, and a filled square where two are joined. This is the <strong>adjacency matrix</strong>. It is symmetric, since an edge joins both ways, and its diagonal is empty, since nobody is joined to
          themselves.
        </Prose>
        <TheoremProof kind="Theorem" name="powers count walks" statement={<>Let A be the adjacency matrix of a graph. The entry of A<sup>k</sup> in row u and column v is the number of walks of k steps from u to v.</>}>
          <p>For k = 1 this is what the table says. A walk of k + 1 steps from u to v is a walk of k steps from u to some vertex w, followed by an edge from w to v. So the number of them is the sum, over all w, of the entry of A<sup>k</sup> at (u, w) times the entry of A at (w, v).</p>
          <p>That sum is exactly how the product of A<sup>k</sup> and A is defined, so if the claim holds for k it holds for k + 1.</p>
        </TheoremProof>
        <Prose>
          So arithmetic on the table answers questions about the graph. How a computer stores graphs with millions of vertices, most of whose squares would be empty, is told in <ModuleLink href="/data-structures/graphs-as-data">Graphs as Data</ModuleLink>.
        </Prose>
      </DemoSection>

      <SummaryCard title="Key Takeaways" theme="teal">
        <ul className="space-y-2 text-sm">
          <li>A graph is a set of vertices and a list of which pairs are joined. Where the dots are drawn does not matter.</li>
          <li>The degrees add up to twice the number of edges, so the vertices of odd degree always come in an even number.</li>
          <li>Links by themselves carry a shape, and simple forces can bring it out.</li>
          <li>Written as a table, a graph can be multiplied by itself, and the powers count its walks.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also: <LessonLink slug="properties">Degrees and Connections</LessonLink> for how firmly a graph holds together, <LessonLink slug="when-are-two-graphs-the-same">When Are Two Graphs the Same?</LessonLink> for seeing through different drawings, and <LessonLink slug="spectral">The Spectrum of a
          Graph</LessonLink> for what else the table knows.
        </p>
      </SummaryCard>
    </GraphTheoryPageLayout>
  );
}
