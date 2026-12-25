import React from 'react';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Theorem, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { GraphTheoryPageLayout } from '@/components/GraphTheory/GraphTheoryPageLayout';
import { DemoSection, LessonLink, Prose } from '@/components/GraphTheory/shared/DemoSection';
import { CloseTheAirports } from '@/components/GraphTheory/RealNetworks/CloseTheAirports';
import { GroupsInABrain } from '@/components/GraphTheory/RealNetworks/GroupsInABrain';
import { BusyBridges } from '@/components/GraphTheory/RealNetworks/BusyBridges';

export default function RealNetworksPage() {
  return (
    <GraphTheoryPageLayout slug="real-networks">
      <PageHeader title="Real Networks" theme="teal">
        <p>
          Airports and flights, nerve cells and synapses, streets and bridges: here are three networks that exist. Each is given as nothing but a list of links, and the same few questions work for all of them. What falls apart if a piece goes missing? Which parts belong together? Where does everything have to pass through?
        </p>
      </PageHeader>

      <DemoSection title="Close the Airports" try="Close the best connected airports one after another. Then close as many at random and compare." demo={<CloseTheAirports />} minHeight={1080}>
        <Prose>
          The map is drawn without any coastlines, since the airports draw them for you. A few hubs have hundreds of direct connections, and most airports have a handful. In 2000 Réka Albert, Hawoong Jeong and Albert-László Barabási pointed out what that means. Networks with hubs shrug off failures that strike at random, because they mostly hit small places. If the hubs go one by one, they hold for a while and then fall apart.
        </Prose>
        <Prose>
          Real air traffic would adapt, with new routes in place of the lost ones. The demo only asks what is left of the old network.
        </Prose>
      </DemoSection>

      <DemoSection title="Groups in a Brain" try="Tap a cell to see its partners. Then compare the groups with what the cells do, and shuffle the wiring." demo={<GroupsInABrain />} minHeight={1010}>
        <Prose>
          The worm <em>Caenorhabditis elegans</em> is a millimetre long and the first animal whose nervous system was mapped completely. John White, Sydney Brenner and colleagues published the wiring in 1986 after more than a decade of work with an electron microscope. Can one read the parts of this nervous system from the list of connections?
        </Prose>
        <Theorem kind="Definition" name="modularity">
          For a grouping of the vertices, take the share of links that stay within a group. Subtract the share that would be expected if all links were joined at random, with everyone keeping their number of links. The difference is the modularity.
        </Theorem>
        <Prose>
          Finding the grouping with the largest modularity is hard, so the demo uses a quick method that finds a good one, not always the best. It moves single cells between groups as long as that helps, then treats whole groups as cells and starts again. Such methods find groups in any network, even a random one. That is why the shuffled wiring matters: only what goes clearly beyond it says something about the worm.
        </Prose>
        <DeepDive title="Larger brains" accentColor="teal">
          <p>
            In October 2024 the FlyWire project published the wiring of the whole brain of an adult fruit fly, with about 140,000 nerve cells and more than 50 million synapses. A human brain has some 86 billion nerve cells. Knowing all the links is not the same as knowing how the thing works, as the worm shows. Its map has been complete for decades, and much of its behaviour is still unexplained.
          </p>
        </DeepDive>
      </DemoSection>

      <DemoSection title="The Bridges That Carry a City" try="Look at the streets that most walks share. Then close the Rialto bridge and see where the walks go." demo={<BusyBridges />} minHeight={1050}>
        <Prose>
          In a graph of streets nobody has many links, so counting links finds no important places. Linton Freeman suggested another measure in 1977: count how many shortest routes between other points pass through a place. It is called <strong>betweenness</strong>. The junctions of Venice make about two and a half million pairs, and your browser goes through all of them, using a method that Ulrik Brandes found in 2001.
        </Prose>
        <TheoremProof kind="Theorem" name="counting walks twice" statement="For each street, multiply its length by the number of pairs whose shortest walk uses it. The sum over all streets is the sum of the distances of all pairs.">
          <p>
            The length of a walk is the sum of the lengths of its streets. Add this up over the shortest walks of all pairs. A street then occurs once for every pair whose walk uses it, so it contributes its length times that number. If a pair has several shortest walks, give each an equal share, and the sum is the same.
          </p>
        </TheoremProof>
        <Prose>
          The mean walk in the demo is computed in just this way, from the thickness of the lines. Only four bridges cross the Grand Canal, so a large share of all walks is squeezed through them. Close all four and the map falls into two halves.
        </Prose>
      </DemoSection>

      <SummaryCard title="Key Takeaways" theme="teal">
        <ul className="space-y-2 text-sm">
          <li>Networks with hubs survive random losses well and lose their connection when the hubs go.</li>
          <li>Groups can be found from links alone, and have to be compared with those in shuffled networks.</li>
          <li>What matters in a network can be a place with few links that many routes must pass.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also: <LessonLink slug="random-networks">Small Worlds and Hubs</LessonLink>, <LessonLink slug="paths-cycles">Paths and Cycles</LessonLink>, on finding a shortest walk through the same streets, and <ModuleLink href="/linear-algebra/markov-and-pagerank">Markov Chains and PageRank</ModuleLink> in Linear Algebra, on another way to rank the members of a network.
        </p>
      </SummaryCard>
    </GraphTheoryPageLayout>
  );
}
