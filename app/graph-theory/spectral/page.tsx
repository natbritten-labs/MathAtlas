import React from 'react';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Theorem, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { GraphTheoryPageLayout } from '@/components/GraphTheory/GraphTheoryPageLayout';
import { DemoSection, LessonLink, Prose } from '@/components/GraphTheory/shared/DemoSection';
import { HearTheGraph } from '@/components/GraphTheory/Spectral/HearTheGraph';
import { DrawnByVibrations } from '@/components/GraphTheory/Spectral/DrawnByVibrations';
import { NetOfWires } from '@/components/GraphTheory/Spectral/NetOfWires';

export default function SpectralPage() {
  return (
    <GraphTheoryPageLayout slug="spectral">
      <PageHeader title="The Spectrum of a Graph" theme="teal">
        <p>
          Put a ball at every vertex and a spring along every edge, and give it a push. The graph swings, and like a bell it has its own set of pure notes. Those notes are the <strong>spectrum</strong> of the graph. They tell how many pieces it has, how it would like to be drawn, and how well it conducts a current.
        </p>
      </PageHeader>

      <DemoSection title="Pluck a Graph" try="Listen to all the notes of the two soundalikes. Then pluck a vertex, or change an edge and hear the difference." demo={<HearTheGraph />} minHeight={950}>
        <Prose>
          Each ball is pulled towards its neighbours. How strongly is written in a table called the <strong>Laplacian</strong>: the number of neighbours of each vertex along the diagonal, and −1 wherever two vertices are joined. Its eigenvectors are the pure vibrations, and the pitch of each goes with the square root of its eigenvalue. A graph with n vertices has n of them, counting the silent ones.
        </Prose>
        <TheoremProof kind="Theorem" name="silent notes" statement="The number of eigenvalues 0 of the Laplacian is the number of pieces of the graph.">
          <p>
            Let the ball at vertex v be at height x<sub>v</sub>. Multiplying the Laplacian L by x from both sides gives the sum of (x<sub>a</sub> − x<sub>b</sub>)<sup>2</sup> over all edges ab. If Lx = 0, that sum is 0, so the two ends of every edge are at the same height, and then every piece is at one height throughout. In the other direction, lifting a whole piece stretches no spring. So the solutions are exactly the choices of one height for each piece.
          </p>
        </TheoremProof>
        <Prose>
          In 1966 Mark Kac asked whether one can hear the shape of a drum. For graphs the answer is no, and the two soundalikes show it. For drums it is no as well, as Carolyn Gordon, David Webb and Scott Wolpert showed in 1992. But whether such pairs are rare among large graphs is open.
        </Prose>
      </DemoSection>

      <DemoSection title="A Graph Draws Itself" try="Let the vibrations place the jumbled dots, and turn the result with a finger. Then use faster vibrations." demo={<DrawnByVibrations />} minHeight={900}>
        <Prose>
          In a slow vibration, neighbours move almost together. That makes the slow ones good coordinates: they put joined vertices close to each other. Take three of them, read off three numbers for each vertex, and you have a drawing in space, made from the list of edges alone. Kenneth Hall proposed this in 1970.
        </Prose>
        <TheoremProof kind="Theorem" name="the slowest vibration" statement={<>Give each vertex of a connected graph a number so that the numbers sum to 0 and their squares sum to 1. Then the sum of (x<sub>a</sub> − x<sub>b</sub>)<sup>2</sup> over all edges is at least the second eigenvalue, and the second eigenvector reaches it.</>}>
          <p>
            Since L is symmetric, x is a mixture of eigenvectors of length 1 at right angles to each other, with weights c<sub>1</sub>, c<sub>2</sub>, … whose squares sum to 1. The first eigenvector is constant, and since the numbers sum to 0, c<sub>1</sub> = 0. The sum over the edges is then λ<sub>2</sub>c<sub>2</sub><sup>2</sup> + λ<sub>3</sub>c<sub>3</sub><sup>2</sup> + …, an average of eigenvalues that are all at least λ<sub>2</sub>.
          </p>
        </TheoremProof>
        <DeepDive title="One number for how well a graph holds together" accentColor="teal">
          <p>
            The second eigenvalue is 0 exactly when the graph is in pieces, and it is small when the graph nearly is. Miroslav Fiedler studied it in 1973 and called it the algebraic connectivity. Adding an edge never lowers it. How it is tied to bottlenecks, and to the time in which a random walk forgets its start, is the subject of <LessonLink slug="expanders-and-random-walks">Expanders and Random Walks</LessonLink>.
          </p>
        </DeepDive>
      </DemoSection>

      <DemoSection title="A Net of Wires" try="Move the contacts and read the resistance. Then add a wire, and try to make the resistance go up." demo={<NetOfWires />} minHeight={900}>
        <Prose>
          Let every edge be a wire of one ohm, and send a current from one vertex to another. The voltages are the solution of an equation with the same Laplacian. The answer is always a fraction, and Gustav Kirchhoff knew in 1847 what it counts.
        </Prose>
        <Theorem name="Kirchhoff, 1847">
          The resistance between the two ends of an edge is the share of all <LessonLink slug="trees">spanning trees</LessonLink> that contain this edge.
        </Theorem>
        <Prose>
          So an edge with a resistance of 1 is in every spanning tree, and the graph falls apart without it. An edge with a small resistance has many ways round it. A graph with n vertices in one piece has n − 1 edges in every spanning tree, so the resistances along all its edges add up to n − 1, whatever the graph.
        </Prose>
        <DeepDive title="Resistance and wandering" accentColor="teal">
          <p>
            Let a walker go from vertex to vertex, each time along a random edge. On average, the walk from one vertex to another and back takes exactly twice the number of edges times the resistance between the two. Ashok Chandra and four colleagues proved this in 1989. In the cube, with twelve edges, the resistance between opposite corners is 5/6, so the round trip takes 20 steps on average.
          </p>
        </DeepDive>
        <DeepDive title="Throwing edges away" accentColor="teal">
          <p>
            A dense graph can be replaced by a sparse one that behaves almost the same, with the edges kept given more weight. Daniel Spielman and Nikhil Srivastava showed in 2008 that it is enough to keep edges by chance, each in proportion to its resistance. The edges with no way round are then nearly always kept. Ideas of this kind are behind today’s fastest methods for <LessonLink slug="flow">flows</LessonLink>.
          </p>
        </DeepDive>
      </DemoSection>

      <SummaryCard title="Key Takeaways" theme="teal">
        <ul className="space-y-2 text-sm">
          <li>The eigenvalues of the Laplacian are the notes of a graph of balls and springs.</li>
          <li>The silent notes count the pieces, and the slowest vibrations draw the graph.</li>
          <li>Two different graphs can have exactly the same notes.</li>
          <li>The resistance of an edge is the share of spanning trees that use it.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also: <LessonLink slug="when-are-two-graphs-the-same">When Are Two Graphs the Same?</LessonLink>, <ModuleLink href="/linear-algebra/symmetric-matrices">Symmetric Matrices</ModuleLink> in Linear Algebra, and <ModuleLink href="/random-matrix">Random Matrix Theory</ModuleLink>, on the spectra of tables filled by chance.
        </p>
      </SummaryCard>
    </GraphTheoryPageLayout>
  );
}
