import React from 'react';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { GraphTheoryPageLayout } from '@/components/GraphTheory/GraphTheoryPageLayout';
import { DemoSection, LessonLink, Prose } from '@/components/GraphTheory/shared/DemoSection';
import { TourRace } from '@/components/GraphTheory/Tours/TourRace';
import { KnightsTour } from '@/components/GraphTheory/Tours/KnightsTour';
import { HamiltonianPathExplorer } from '@/components/GraphTheory/Tours/HamiltonianPathExplorer';

export default function ToursPage() {
  return (
    <GraphTheoryPageLayout slug="tours">
      <PageHeader title="Tours" theme="teal">
        <p>
          To use every edge once is easy to plan. To visit every <em>vertex</em> once and come home looks like the same kind of puzzle, and it is one of the hardest that mathematics knows. No quick method is known for it, and most experts believe there is none. That has not kept people from solving enormous examples.
        </p>
      </PageHeader>

      <DemoSection title="Race the Computer" try="Tap the cities in the order you would visit them. Then switch on the computer’s tour and the lower bound." demo={<TourRace />} minHeight={1000}>
        <Prose>
          With 24 cities there are more than 10<sup>22</sup> different round trips. Trying them all is out of the question. Good tours are easy to find all the same: start with any, and as long as some stretch can be turned round to save distance, turn it round. A tour with two edges that cross is never the shortest, and your eye knows this
          already.
        </Prose>
        <Prose>
          The difficult part is to be sure. How can you tell that no tour is shorter, without looking at them all? You need a <strong>lower bound</strong>, a length that every tour must exceed.
        </Prose>
        <TheoremProof kind="Theorem" name="Held and Karp, 1970" statement="Set one city aside. Join the others by a cheapest tree, and add the two shortest links from the city set aside. No tour is shorter than this.">
          <p>
            Take any tour. The city set aside has two links in it, which together are at least as long as its two shortest. Remove them, and what remains is a path through all the other cities. A path is a tree, so it is at least as long as the cheapest tree.
          </p>
          <p>
            The bound gets better with a trick. Charge a toll for every link at a city. A tour has exactly two links at each city, so tolls raise the length of every tour by the same amount, and the shortest tour stays the shortest. The cheapest tree does change. By raising tolls where it has too many links and lowering them where it has
            too few, you push it towards looking like a tour.
          </p>
        </TheoremProof>
        <DeepDive title="How far this has been taken" accentColor="teal">
          <p>
            Bounds of this kind, much refined, led to a program called Concorde by David Applegate, Robert Bixby, Vašek Chvátal and William Cook. In 2006 it settled a problem with 85,900 points from the making of a computer chip: the best tour, with proof. More recently, Cook’s group found the shortest walking tour of 81,998 bars in South Korea and
            proved it shortest. The round trip takes 178 days without stops.
          </p>
          <p>
            In theory the picture is different. A method found by Nicos Christofides in 1976, and by Anatoliy Serdyukov independently, never gives a tour more than half as long again as the best, whenever the direct way is the shortest way. For more than forty years nobody could guarantee better. Anna Karlin, Nathan Klein and Shayan Oveis Gharan did so in 2020, and
            lowered the factor 3/2 by a little more than 10<sup>−36</sup>.
          </p>
        </DeepDive>
      </DemoSection>

      <DemoSection title="The Knight’s Tour" try="Jump from circle to circle, or let the computer finish. Then saw some squares out of the board." demo={<KnightsTour />} minHeight={1060}>
        <Prose>
          Make every square of a chessboard a vertex, and join two when a knight can jump between them. A tour of the board is a path through all 64 vertices. Players have looked for such tours for more than a thousand years, and Euler wrote a long paper on them in 1759.
        </Prose>
        <Prose>
          The colours of the board settle some cases at once. A knight always jumps from light to dark or from dark to light. A round trip therefore visits as many light squares as dark ones, so on a board of five by five there is none. Saw two opposite corners out of an ordinary board and even a one-way tour is impossible, since both corners have the
          same colour.
        </Prose>
      </DemoSection>

      <DemoSection title="Hamilton’s Game" try="Turn the solid, tap a corner to begin, and visit every corner once. Then try the rhombic dodecahedron." demo={<HamiltonianPathExplorer />} minHeight={880}>
        <Prose>
          William Rowan Hamilton showed this puzzle in 1857 and sold it to a London toymaker, who brought it out in 1859 with little success. The corners of a dodecahedron stood for twenty cities, and the player was to travel round the world. Hamilton knew that any first five corners in a row can be completed to a full tour. A round trip through all the vertices of a
          graph has been called a <strong>Hamiltonian cycle</strong> ever since, although Thomas Kirkman had asked about such tours on solids two years earlier.
        </Prose>
        <Prose>
          Euler’s condition for using every edge is a glance at the degrees. For Hamilton’s question there is no such test. Deciding it is NP-complete, which means that a fast method for it would be a fast method for thousands of other problems. What that would mean is told in <ModuleLink href="/p-versus-np">P versus NP</ModuleLink>.
        </Prose>
      </DemoSection>

      <SummaryCard title="Key Takeaways" theme="teal">
        <ul className="space-y-2 text-sm">
          <li>Visiting every vertex once is far harder than using every edge once. No fast method is known.</li>
          <li>Good tours come from improving bad ones. Proof that a tour is good comes from a lower bound.</li>
          <li>Two colours can show at a glance that a tour is impossible.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also: <LessonLink slug="paths-cycles">Paths and Cycles</LessonLink> for the easy question about edges, <ModuleLink href="/algorithms/hard-problems">Hard Problems</ModuleLink> for what to do when exact answers take too long, and <ModuleLink href="/optimization">Optimization</ModuleLink> for bounds in general.
        </p>
      </SummaryCard>
    </GraphTheoryPageLayout>
  );
}
