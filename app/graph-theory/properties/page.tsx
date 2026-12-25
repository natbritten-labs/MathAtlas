import React from 'react';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Theorem, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { GraphTheoryPageLayout } from '@/components/GraphTheory/GraphTheoryPageLayout';
import { DemoSection, LessonLink, Prose } from '@/components/GraphTheory/shared/DemoSection';
import { DegreeCalculator } from '@/components/GraphTheory/Properties/DegreeCalculator';
import { ConnectedComponentsDemo } from '@/components/GraphTheory/Properties/ConnectedComponentsDemo';
import { FriendshipParadox } from '@/components/GraphTheory/Properties/FriendshipParadox';

export default function PropertiesPage() {
  return (
    <GraphTheoryPageLayout slug="properties">
      <PageHeader title="Degrees and Connections" theme="teal">
        <p>
          The first thing to ask about a vertex is how many edges it has. The first thing to ask about a graph is whether it hangs together, and how firmly. Both questions sound too simple to be interesting. Both have answers that took until the twentieth century to find.
        </p>
      </PageHeader>

      <DemoSection title="Can These Be the Degrees?" try="Drag the bars. Can you find a list that adds up to an even number and still belongs to no graph?" demo={<DegreeCalculator />} minHeight={820}>
        <Prose>
          The degrees of a graph always have an even sum. That is not enough. If somebody wants six friends in a group of eight, and two others want as many, most of the quiet ones have to be willing to know all three. Paul Erdős and Tibor Gallai found the exact rule in 1960: the only way to fail, besides an odd
          sum, is for the greediest few to want more than they and the rest can give.
        </Prose>
        <TheoremProof
          kind="Theorem"
          name="Havel 1955, Hakimi 1962"
          statement="A list of degrees belongs to some graph exactly when the following shorter list does: remove the largest degree d, and lower the next d largest by one."
        >
          <p>If the shorter list has a graph, add a new vertex and join it to the d vertices that were lowered. That graph has the longer list.</p>
          <p>
            Now suppose the longer list has a graph, and let v have the largest degree d. If v is already joined to the next d largest, remove it and we are done. If not, there are vertices x and y with deg x ≥ deg y, where v is joined to y and not to x. Since x has at least as many edges as y, and one of y’s goes to v, some
            vertex z is joined to x and not to y. Replace the edges vy and xz with vx and yz. No degree has changed, and v now has one more of the neighbours it should have. Repeat until it has them all.
          </p>
        </TheoremProof>
        <Prose>
          The swap in that proof does more. Any graph can be turned into any other with the same degrees by such swaps alone, which is how people make random networks to compare a real one with.
        </Prose>
      </DemoSection>

      <DemoSection title="Take It Apart" try="Tap edges to cut them. Part S from T with as few cuts as you can." demo={<ConnectedComponentsDemo />} minHeight={780}>
        <Prose>
          A connected graph can hang by a thread, and it can be so thoroughly tied together that no small loss matters. To measure this, choose two vertices and ask two questions. How few edges must go before they are parted? How many routes run between them with no edge in common? Every such route needs a cut of its own, so
          the first number is at least the second.
        </Prose>
        <Theorem name="Menger, 1927">The fewest edges that part two vertices are exactly as many as the most routes between them that share no edge. The same is true of vertices, when the two are not neighbours.</Theorem>
        <Prose>
          Karl Menger’s theorem says that there is never a gap. If you cannot find a cut as small as you hoped, there are routes to prove you wrong, and if you cannot find another route, there is a cut to explain it. A proof falls out of the theory of <LessonLink slug="flow">flows and cuts</LessonLink>, and the program behind
          this demo uses it.
        </Prose>
      </DemoSection>

      <DemoSection title="Why Your Friends Have More Friends" try="Tap a few people, then compare the last two numbers in the panel." demo={<FriendshipParadox />} minHeight={900}>
        <Prose>
          Most people have fewer friends than their friends have on average. The sociologist Scott Feld pointed this out in 1991. It says nothing sad about anybody. A person with twenty friends is on twenty people’s lists, and a person with one is on a single list, so lists of friends are full of the popular.
        </Prose>
        <TheoremProof
          kind="Theorem"
          name="Feld, 1991"
          statement={<>Pick a friendship at random, and then one of its two people. That person has on average m + s<sup>2</sup>/m friends, where m is the mean number of friends in the whole group and s<sup>2</sup> is the variance.</>}
        >
          <p>A person with d friends is at one end of d friendships, so they are picked with chance in proportion to d. The mean of d, weighted by d, is the sum of all d<sup>2</sup> divided by the sum of all d.</p>
          <p>Divide above and below by the number of people. The bottom becomes m. The top is the mean of d<sup>2</sup>, which is m<sup>2</sup> + s<sup>2</sup> by the definition of variance. The quotient is m + s<sup>2</sup>/m, and it exceeds m unless everyone has the same number of friends.</p>
        </TheoremProof>
        <Prose>
          The effect is useful. To find well-connected people in a network that nobody has mapped, ask anyone at random to name a friend. That trick is tried out in <LessonLink slug="spreading">Spreading</LessonLink>.
        </Prose>
      </DemoSection>

      <SummaryCard title="Key Takeaways" theme="teal">
        <ul className="space-y-2 text-sm">
          <li>A list of numbers is a list of degrees exactly when its sum is even and no group of vertices asks for more than there is to give.</li>
          <li>Two vertices can be parted by k cuts and no fewer exactly when k separate routes join them.</li>
          <li>Picking a friend is not the same as picking a person. It favours those with many friends.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also: <LessonLink slug="flow">Flows and Cuts</LessonLink> for the theory behind the cuts, <LessonLink slug="random-networks">Small Worlds and Hubs</LessonLink> for how hubs come about, and <ModuleLink href="/ramsey-theory">Ramsey Theory</ModuleLink> for order that no graph can avoid.
        </p>
      </SummaryCard>
    </GraphTheoryPageLayout>
  );
}
