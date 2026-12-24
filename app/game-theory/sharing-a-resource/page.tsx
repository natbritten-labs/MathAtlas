import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { GameTheoryPageLayout } from '@/components/GameTheory/GameTheoryPageLayout';
import { Closing, Drawer, Fact, LINK, Opening, Part, Prose } from '@/components/GameTheory/shared/Part';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { PayIntoThePot } from '@/components/GameTheory/Sharing/PayIntoThePot';
import { FishingGround } from '@/components/GameTheory/Sharing/FishingGround';
import { BuildARoad } from '@/components/GameTheory/Sharing/BuildARoad';
import { WorstCaseRoads } from '@/components/GameTheory/Sharing/WorstCaseRoads';

export const metadata: Metadata = {
  title: 'Tragedy of the Commons and Braess’s Paradox | Game Theory | MathAtlas',
  description: 'Pay into a common pot, fish a shared sea and open a road that makes every journey longer. Measure what selfish choice costs a group.',
};

export default function SharingAResourcePage() {
  return (
    <GameTheoryPageLayout slug="sharing-a-resource">
      <Opening title="Sharing a Resource">
        Clean air, fish stocks, a quiet street and an empty motorway have something in common. Each user takes the whole benefit of using a little more and shares the harm with everybody else. Add up many sensible choices and the result can be one that nobody wanted.
      </Opening>

      <Part
        title="The Common Pot"
        intro={<>Each of four players gets 20 tokens a round. Whatever goes into the pot grows and is shared equally. Try giving a lot, then nothing, and watch how the others respond.</>}
        demo={<PayIntoThePot />}
        minHeight={880}
      >

      </Part>

      <Part
        title="Too Many Boats"
        intro={<>Fish breed, and boats catch them. Every boat chooses the effort that suits it best. Add boats, then try a fine for taking more than an agreed share.</>}
        demo={<FishingGround />}
        minHeight={800}
      >
        <Fact kind="Result">
          If <em>n</em> boats each choose their own best effort, together they fish 2<em>n</em> ⁄ (<em>n</em> + 1) times as much as would be best for all of them. With one boat the factor is 1, and with many it approaches 2.
        </Fact>
        <Drawer title="Ostrom’s answer">
          <p>Garrett Hardin argued in 1968 that shared resources are doomed unless they are owned privately or run by the state. Elinor Ostrom went and looked. In Governing the Commons (1990) she described alpine meadows, irrigation systems and forests that villagers had managed together for centuries.</p>
          <p>The lasting ones had features in common: clear limits on who may use the resource, rules that suit the place and that users can change, monitoring by people who answer to the users, and penalties that start small. In 1992 she reported laboratory experiments with James Walker and Roy Gardner in which groups that could talk and agree on their own penalties did well. She shared the Nobel prize in economics in 2009.</p>
        </Drawer>
      </Part>

      <Part
        title="A Road That Makes Things Worse"
        intro={<>Drivers go from Home to Work and pick the quickest way. Open and close the shortcut. Then edit the roads.</>}
        demo={<BuildARoad />}
        minHeight={1000}
      >
        <Prose>
          There are stories of cities where traffic improved after a road was closed, such as Seoul and Stuttgart. Few were measured carefully enough to rule out other causes. Gregory Valiant and Tim Roughgarden proved in 2010 that the paradox is likely in large networks built at random, but how common it is on real roads is much less clear. The effect itself is easy to show in models and with networks of springs or pipes.
        </Prose>
      </Part>

      <Part
        title="How Bad Can It Get?"
        intro={<>The price of anarchy compares what selfish drivers get with the best a planner could arrange. Two parallel roads turn out to be enough for the worst case.</>}
        demo={<WorstCaseRoads />}
        minHeight={780}
      >
        <Fact kind="Theorem" name="Roughgarden and Tardos, 2002">
          If the time on every road is a straight-line function <em>a</em> + <em>bx</em> of its traffic, with <em>a</em> and <em>b</em> not negative, then selfish routing is never more than 4 ⁄ 3 times as slow on average as the best routing, on any network.
        </Fact>
      </Part>

      <Closing
        points={[
          'When each user takes the full benefit and shares the cost, selfish use goes too far.',
          'Communities have run shared resources for centuries by monitoring and modest penalties they chose themselves.',
          'Adding a road can make every journey longer, though no driver makes a mistake.',
          'For straight-line delays selfish routing costs at most a third more time on average.',
        ]}
      >
        <Link href="/game-theory/repeated-games" className={LINK}>Playing Again Tomorrow</Link> for cooperation between two people, <Link href="/game-theory/designing-the-rules" className={LINK}>Designing the Rules</Link> for paying for shared things, <ModuleLink href="/supply-and-demand/surplus-and-efficiency">Surplus and Efficiency</ModuleLink> for when self-interest works well, and <ModuleLink href="/graph-theory">Graph Theory</ModuleLink> for networks.
      </Closing>
    </GameTheoryPageLayout>
  );
}
