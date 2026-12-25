import React from 'react';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Theorem, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { GraphTheoryPageLayout } from '@/components/GraphTheory/GraphTheoryPageLayout';
import { DemoSection, LessonLink, Prose } from '@/components/GraphTheory/shared/DemoSection';
import { SmallWorldDemo } from '@/components/GraphTheory/SmallWorlds/SmallWorldDemo';
import { ScaleFreeDemo } from '@/components/GraphTheory/SmallWorlds/ScaleFreeDemo';
import { PassTheLetter } from '@/components/GraphTheory/SmallWorlds/PassTheLetter';

export default function RandomNetworksPage() {
  return (
    <GraphTheoryPageLayout slug="random-networks">
      <PageHeader title="Small Worlds and Hubs" theme="teal">
        <p>
          You meet a stranger far from home, and it turns out that you have a friend in common. Networks of people, computers and cells often share two features: any two members are only a few steps apart, and a few members have far more links than the rest. Simple rules are enough to bring each of these about.
        </p>
      </PageHeader>

      <DemoSection title="A Few Shortcuts" try="Start with no moved links and raise the chance slowly. Tap round the ring to see how far the others are." demo={<SmallWorldDemo />} minHeight={1110}>
        <Prose>
          In the ring everyone knows only their nearest neighbours. Friends of a person are then mostly friends with each other, but the far side is a long way off. Move every link to a random place and it is the other way round. In 1998 Duncan Watts and Steven Strogatz looked at what lies between, and found that the two do not change together. Moving one link in a hundred is enough to shrink the distances, while the neighbourhoods hardly notice.
        </Prose>
        <Prose>
          The teal vertices are close to the white one and the rose ones are far. The scale of the colours stays the same, so you can watch the rose disappear.
        </Prose>
      </DemoSection>

      <DemoSection title="The Rich Get Richer" try="Watch the network grow under both rules. Pull on a hub, and find out when it arrived." demo={<ScaleFreeDemo />} minHeight={1130}>
        <Prose>
          Many networks grow. Suppose that newcomers prefer those who already have many links, as a new web page is likelier to point to a famous one. Derek de Solla Price described this for scientific papers in 1976, and Albert-László Barabási and Réka Albert for networks in general in 1999.
        </Prose>
        <Theorem name="Bollobás, Riordan, Spencer and Tusnády, 2001">
          Let each newcomer make m links, each to a vertex picked in proportion to its links. As the network grows, the share of vertices with exactly k links tends to 2m(m + 1)/(k(k + 1)(k + 2)), for every k from m on.
        </Theorem>
        <Prose>
          For large k that falls off like 1/k<sup>3</sup>, a power of k, and very large numbers of links do occur. If newcomers choose evenly, the share falls off exponentially, and hubs do not form.
        </Prose>
        <DeepDive title="How common are such networks?" accentColor="teal">
          <p>
            Networks whose numbers of links follow a power law are called scale-free, and for some years they were reported everywhere. In 2019 Anna Broido and Aaron Clauset tested nearly a thousand networks with strict statistics. They found strong evidence for a power law in only about 4% of them, and another curve fitted most as well or better. Others hold that the tests were too strict for networks of limited size. That many networks have
            hubs is not in dispute. What is disputed is whether one simple law describes them.
          </p>
        </DeepDive>
      </DemoSection>

      <DemoSection title="Passing a Letter On" try="Tap someone in the town to send the letter there. Then change how quickly acquaintances thin out with distance." demo={<PassTheLetter />} minHeight={1130}>
        <Prose>
          In the 1960s Stanley Milgram and Jeffrey Travers asked 296 people to get a letter to a stranger near Boston, by handing it only to someone they knew personally. 64 letters arrived, with about five people in between on average. In 2011 the average distance between two users of Facebook was measured at 4.74 steps.
        </Prose>
        <Prose>
          Short chains exist, then. But how do people find them, knowing only their own acquaintances? In the demo everyone knows the people next door and one person further off. Whoever has the letter gives it to the acquaintance nearest the goal.
        </Prose>
        <TheoremProof kind="Theorem" name="Kleinberg, 2000" statement={<>In a square town of side n, let the chance to know someone at distance d fall off like 1/d<sup>2</sup>. Then the expected number of steps is at most a constant times (ln n)<sup>2</sup>. For every other power of d it grows at least like some fixed power of n.</>}>
          <p>
            Here is the first part. Let the holder be at distance d from the goal, and ask for the chance to know someone within d/2 of it. There are at least a constant times d<sup>2</sup> such people, each at most 3d/2 from the holder. Each of them is the distant acquaintance with a chance of at least a constant times 1/(d<sup>2</sup> ln n), because the chances for all distances together must add up to 1. So the chance is at least a constant
            divided by ln n, whatever d is, and on average a constant times ln n steps are enough to halve the distance. After about ln n/ln 2 halvings the goal is next door.
          </p>
        </TheoremProof>
        <Prose>
          So it is not enough that shortcuts exist. They must come in all lengths, evenly over the scales, for anyone to find the way without a map. In towns as small as these the best power is still below 2.
        </Prose>
      </DemoSection>

      <SummaryCard title="Key Takeaways" theme="teal">
        <ul className="space-y-2 text-sm">
          <li>A few random shortcuts make a large network small, and leave its neighbourhoods as they are.</li>
          <li>When newcomers prefer the well connected, hubs form and the numbers of links follow a power law.</li>
          <li>Short ways can be found without a map only if acquaintances are spread over all distances in the right way.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also: <LessonLink slug="random-graphs">Random Graphs</LessonLink>, <LessonLink slug="real-networks">Real Networks</LessonLink>, <LessonLink slug="properties">Degrees and Connections</LessonLink>, on why your friends have more friends than you, and <ModuleLink href="/probability">Probability</ModuleLink>.
        </p>
      </SummaryCard>
    </GraphTheoryPageLayout>
  );
}
