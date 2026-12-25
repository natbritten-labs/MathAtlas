import React from 'react';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Theorem, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { GraphTheoryPageLayout } from '@/components/GraphTheory/GraphTheoryPageLayout';
import { DemoSection, LessonLink, Prose } from '@/components/GraphTheory/shared/DemoSection';
import { HallsCondition } from '@/components/GraphTheory/Matchings/HallsCondition';
import { Blossoms } from '@/components/GraphTheory/Matchings/Blossoms';
import { DominoBoard } from '@/components/GraphTheory/Matchings/DominoBoard';

export default function MatchingsPage() {
  return (
    <GraphTheoryPageLayout slug="matchings">
      <PageHeader title="Matchings" theme="teal">
        <p>
          Seven people, seven jobs, and a list of who can do what. Can everyone have a job? A <strong>matching</strong> is a set of edges in which no two share a vertex. Each edge pairs two vertices off, and nobody is in two pairs. It turns out that whenever a full matching is impossible, there is a short and convincing reason.
        </p>
      </PageHeader>

      <DemoSection title="People and Jobs" try="Give everybody a job. If you cannot, ask for the reason, then teach somebody one new skill." demo={<HallsCondition />} minHeight={900}>
        <Prose>
          If three people can only do the same two jobs, one of them goes without. That is plain. The surprise is that nothing else can go wrong.
        </Prose>
        <TheoremProof
          kind="Theorem"
          name="Hall’s marriage theorem, 1935"
          statement="Everybody can be given a job exactly when every group of people can, between them, do at least as many jobs as there are people in the group."
        >
          <p>If all are placed, the people of any group hold as many different jobs as they are, so the condition is needed.</p>
          <p>
            Now take a matching that cannot be made larger, and suppose Ada has no job. List every job she can do, the people who hold those jobs, the jobs those people can do, their holders, and so on. If a free job ever appeared, everyone along the way could move over by one and Ada would be placed, so the matching could be made larger.
            Hence every job on the list is held by somebody on the list. The people listed are the holders and Ada. They are one more than the jobs, and those are all the jobs they can do. The condition fails for this group.
          </p>
        </TheoremProof>
        <Prose>
          The proof is also a method. It either finds a chain of moves that places one more person, or it hands you the group that explains why nobody could.
        </Prose>
      </DemoSection>

      <DemoSection title="Blossoms" try="Look for a longer pairing, then swap along the path. When nothing more is possible, ask why." demo={<Blossoms />} minHeight={900}>
        <Prose>
          Now let anyone pair with anyone, as with players in a chess club. The same idea works: look for a path whose edges are by turns outside and inside the matching, with a lonely vertex at both ends. Swapping the two kinds of edges along it gives one pair more. Claude Berge proved in 1957 that a matching is as large as possible
          exactly when no such path exists.
        </Prose>
        <Prose>
          Finding the path is harder now, because of odd rings. A search that enters an odd ring can go round it either way and arrive at the same vertex on an even step and on an odd one, and loses track. Jack Edmonds found the way out in the early 1960s. Shrink the whole ring to a single point and search on. He called such a ring a blossom.
        </Prose>
        <Theorem name="Tutte 1947, Berge 1958">
          Remove any set of k vertices from a graph and count the pieces left with an odd number of vertices. If there are o of them, then at least o − k vertices are alone in every matching. For the best choice of the set, exactly that many are.
        </Theorem>
        <DeepDive title="What “efficient” came to mean" accentColor="teal">
          <p>
            Edmonds’s paper of 1965, “Paths, Trees, and Flowers”, did more than solve the problem. It argued for a distinction that few had made. One can always try every matching, but their number grows exponentially. His method takes a number of steps that grows only like a power of the size of the graph, and he proposed that this is what should count as a good
            algorithm. The class of problems with such algorithms is now called P, and whether finding a matching is typical or exceptional among the problems people care about is the subject of <ModuleLink href="/p-versus-np">P versus NP</ModuleLink>.
          </p>
        </DeepDive>
      </DemoSection>

      <DemoSection title="Dominoes" try="Saw squares out of the board and see the count change. Then switch to the Aztec diamond and let it grow." demo={<DominoBoard />} minHeight={1040}>
        <Prose>
          Lay a domino over two neighbouring squares and you have paired them off. Covering a whole board with dominoes is a perfect matching of its squares. An ordinary chessboard can be covered in exactly 12,988,816 ways. In 1961 Pieter Kasteleyn, and independently Neville Temperley and Michael Fisher, found that such numbers are determinants.
          They were interested in molecules that lie on the surface of a crystal and take up two sites each.
        </Prose>
        <Prose>
          A determinant adds up products with plus and minus signs, and in general the signs make matchings cancel one another. Kasteleyn’s discovery was that for a graph drawn without crossings you can change the signs of some edges so that every matching counts with the same sign. For most other graphs no quick way of counting is
          known. Leslie Valiant proved in 1979 that a fast method for all of them would bring a fast method for every problem in the class NP with it, and for much more besides.
        </Prose>
      </DemoSection>

      <SummaryCard title="Key Takeaways" theme="teal">
        <ul className="space-y-2 text-sm">
          <li>People and jobs can be matched unless some group of people has too few jobs among them.</li>
          <li>In any graph, a matching that is not the largest can be improved along an alternating path.</li>
          <li>When a perfect matching does not exist, a few vertices whose removal leaves too many odd pieces prove it.</li>
          <li>In planar graphs the perfect matchings can be counted with one determinant.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also: <LessonLink slug="flow">Flows and Cuts</LessonLink>, of which matching people to jobs is a special case, <ModuleLink href="/auctions-and-market-design/stable-matching">Stable Matching</ModuleLink> for matchings in which people have preferences, and <LessonLink slug="trees">Trees</LessonLink> for another count by
          determinant.
        </p>
      </SummaryCard>
    </GraphTheoryPageLayout>
  );
}
