import React from 'react';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Theorem, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { GraphTheoryPageLayout } from '@/components/GraphTheory/GraphTheoryPageLayout';
import { DemoSection, LessonLink, Prose } from '@/components/GraphTheory/shared/DemoSection';
import { TheGiant } from '@/components/GraphTheory/RandomGraphs/TheGiant';
import { OneEdgeAtATime } from '@/components/GraphTheory/RandomGraphs/OneEdgeAtATime';
import { SuddenChange } from '@/components/GraphTheory/RandomGraphs/SuddenChange';

export default function RandomGraphsPage() {
  return (
    <GraphTheoryPageLayout slug="random-graphs">
      <PageHeader title="Random Graphs" theme="teal">
        <p>
          Take many vertices and join pairs of them at random, one pair after another. You might expect a slow drift from nothing to everything. Paul Erdős and Alfréd Rényi found around 1960 that it goes in leaps. At one moment there are only crumbs, and a little later one giant piece holds most of the graph.
        </p>
      </PageHeader>

      <DemoSection title="The Birth of a Giant" try="Start from nothing and let pairs be joined. Watch what happens near one link per vertex." demo={<TheGiant />} minHeight={1150}>
        <Prose>
          Each dot is a vertex, and dots of one piece lie together, with the largest piece in the middle. When every vertex has fewer than one link on average, the largest piece stays tiny: among a hundred thousand vertices it has perhaps a few hundred. Beyond one link per vertex, a single piece takes over.
        </Prose>
        <Theorem name="Erdős and Rényi, 1960">
          Let the vertices have c links on average. If c is less than 1, the largest piece has a size of the order of ln n. If c is greater than 1, one piece contains a share s of all vertices, where s is the positive solution of s = 1 − e<sup>−cs</sup>, and all the others have a size of the order of ln n.
        </Theorem>
        <Prose>
          The equation can be guessed. A vertex is outside the giant if none of its links leads there. The number of its links follows a <ModuleLink href="/probability/distributions">Poisson distribution</ModuleLink> with mean c, and a share s of them would lead to the giant, so the chance that none does is e<sup>−cs</sup>. The number of links at the turning point, where one follow-up is expected for each vertex reached, is the same as in <LessonLink slug="spreading">models of outbreaks</LessonLink>.
        </Prose>
      </DemoSection>

      <DemoSection title="One Edge at a Time" try="Let the graph grow, or jump from event to event. Then see in which order things happen in another graph." demo={<OneEdgeAtATime />} minHeight={1040}>
        <Prose>
          With eighty vertices you can follow the whole story. At first there are only small trees. The first cycle closes, then a large tangled piece forms and swallows the others. It soon becomes so tangled that it can no longer be drawn without crossings. A few stragglers hold out for a long time.
        </Prose>
        <DeepDive title="Proof that something exists, by chance" accentColor="teal">
          <p>
            Erdős used random graphs to prove theorems in which chance does not appear. If a random graph has a property with a chance above zero, some graph must have it. In this way he showed in 1959 that there are graphs without any short cycle that still need as many colours as you like, long before anyone could build one. The same idea gives the best bounds in <ModuleLink href="/ramsey-theory">Ramsey theory</ModuleLink>, and it is called the
            probabilistic method.
          </p>
        </DeepDive>
      </DemoSection>

      <DemoSection title="Sudden or Gradual" try="Drag the line across the rise and watch the three graphs. Then switch from being in one piece to containing a triangle." demo={<SuddenChange />} minHeight={1160}>
        <Prose>
          Now let each pair be joined with the same chance p. For each p, the chart shows in how many of the random graphs a property holds. For being in one piece, the curves get steeper as the graphs grow. For containing a triangle, they don’t.
        </Prose>
        <TheoremProof kind="Theorem" name="nobody alone" statement={<>If p is (1 + ε)(ln n)/n for a fixed ε above 0, then the chance that a random graph has a vertex without links goes to 0 as n grows.</>}>
          <p>
            A given vertex has no link with chance (1 − p)<sup>n − 1</sup>, which is at most e<sup>−p(n − 1)</sup>. There are n vertices, so the expected number without links is at most n·e<sup>−p(n − 1)</sup> = n<sup>−ε</sup>·e<sup>p</sup>. That goes to 0, and the chance that there is at least one is no larger than the expected number.
          </p>
        </TheoremProof>
        <Prose>
          With a little more work the same is shown for being in one piece. Ehud Friedgut proved in 1999 which properties can have a gentle threshold: roughly speaking, only those that come down to containing some small pattern, such as a triangle.
        </Prose>
        <DeepDive title="Where is the threshold?" accentColor="teal">
          <p>
            For each property that new edges can’t destroy there is a natural guess for the p at which it begins, from counting how many copies to expect of the patterns that bring it about. Jeff Kahn and Gil Kalai conjectured in 2006 that the guess is never wrong by more than a factor of the order of ln n. Most people thought that this was too good to be true. Jinyoung Park and Huy Tuan Pham proved it in 2022, in a paper of six pages.
          </p>
        </DeepDive>
        <DeepDive title="The random graph" accentColor="teal">
          <p>
            Take infinitely many vertices, numbered 1, 2, 3 and so on, and toss a coin for every pair. Then take another such set and toss again. With probability 1 the two graphs are the same, up to the names of the vertices. So there is only one infinite random graph, and Richard Rado described it in 1964 without any chance: join two numbers x and y, with x smaller, if the binary digit of y that stands for 2<sup>x</sup> is 1.
          </p>
        </DeepDive>
      </DemoSection>

      <SummaryCard title="Key Takeaways" theme="teal">
        <ul className="space-y-2 text-sm">
          <li>A giant piece appears when the mean number of links per vertex passes 1.</li>
          <li>A random graph becomes whole when its last lonely vertex finds a link, almost always.</li>
          <li>Properties of the whole graph can switch on suddenly, while small patterns appear gradually.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also: <LessonLink slug="random-networks">Small Worlds and Hubs</LessonLink>, <LessonLink slug="spreading">Spreading</LessonLink>, and <ModuleLink href="/ramsey-theory">Ramsey Theory</ModuleLink>, on order that no graph can avoid.
        </p>
      </SummaryCard>
    </GraphTheoryPageLayout>
  );
}
