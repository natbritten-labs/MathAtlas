import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { GameTheoryPageLayout } from '@/components/GameTheory/GameTheoryPageLayout';
import { Closing, Drawer, Fact, LINK, Opening, Part, Prose } from '@/components/GameTheory/shared/Part';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ChaseTheBestReply } from '@/components/GameTheory/Nash/ChaseTheBestReply';
import { NashEquilibriumVisualizer } from '@/components/GameTheory/Nash/NashEquilibriumVisualizer';
import { FindEveryEquilibrium } from '@/components/GameTheory/Nash/FindEveryEquilibrium';

export const metadata: Metadata = {
  title: 'Nash Equilibrium: Find Every One | Game Theory | MathAtlas',
  description: 'Follow best replies around a table, watch two best-reply curves cross, and find every Nash equilibrium of a game you type, in exact fractions.',
};

export default function NashEquilibriumPage() {
  return (
    <GameTheoryPageLayout slug="nash-equilibrium">
      <Opening title="Nash Equilibrium">
        Put a counter on any cell of a payoff table and ask each player in turn whether they would rather be somewhere else. If both say no, the counter stays. Such a resting place is a Nash equilibrium. Some tables have several, some have none, and John Nash showed in 1950 what has to be added so that there is always at least one.
      </Opening>

      <Part
        title="Would You Rather Be Elsewhere?"
        intro={<>You may move the counter up or down its column, and the other player along its row. Take turns until nobody wants to move, if that ever happens.</>}
        demo={<ChaseTheBestReply />}
        minHeight={720}
      >
        <Fact kind="Definition">
          A pair of strategies (<em>s</em>, <em>t</em>) is a <strong>Nash equilibrium</strong> if neither player can gain by changing their own strategy alone: <em>u</em>(<em>s</em>, <em>t</em>) ≥ <em>u</em>(<em>r</em>, <em>t</em>) for every <em>r</em>, and the same for the other player.
        </Fact>
        <Prose>
          Read the definition for what it leaves out. It does not say that the players will get there, that they should, or that the result is good for them.
        </Prose>
      </Part>

      <Part
        title="Where Two Curves Cross"
        intro={<>When a table has no resting place, let the players choose at random, with chances they pick. Each player then has a best reply to every mix of the other, and the replies make two curves.</>}
        demo={<NashEquilibriumVisualizer />}
        minHeight={800}
      >
        <Fact kind="Theorem" name="Nash, 1950">
          Every game with finitely many players, each with finitely many strategies, has at least one Nash equilibrium if players may choose at random.
        </Fact>
        <Drawer title="Why the curves have to meet">
          <p>For two strategies each, the first curve runs from the bottom edge of the square to the top without a break, and the second from one side to the other. Two such curves cannot avoid each other.</p>
          <p>Nash’s proof for the general case uses a fixed-point theorem. His note of 1950 used Kakutani’s, and his paper of 1951 used Brouwer’s: a continuous map of a solid ball to itself leaves some point where it was. The proof says that an equilibrium exists and gives no quick way to find one.</p>
          <p>Nash received the Nobel prize in economics in 1994, together with John Harsanyi and Reinhard Selten.</p>
        </Drawer>
      </Part>

      <Part
        title="Find Every One"
        intro={<>Type any payoffs. The solver lists every equilibrium, with exact fractions. Ties between payoffs can create whole lines of equilibria, and it reports those as families.</>}
        demo={<FindEveryEquilibrium />}
        minHeight={820}
      >
        <Drawer title="How hard is it to find one?">
          <p>The solver here tries every corner of two polytopes, which is fine for a table with four rows and hopeless for one with four hundred. The method of Lemke and Howson is usually quick, but there are games on which it takes exponentially many steps.</p>
          <p>Daskalakis, Goldberg and Papadimitriou, and Chen and Deng, showed in 2006 that the problem is complete for a class called PPAD. A fast method for it would give fast methods for a long list of other problems that nobody can solve quickly. <ModuleLink href="/computational-complexity">Computational Complexity</ModuleLink> has more on what such statements mean.</p>
        </Drawer>
      </Part>

      <Closing
        points={[
          'At a Nash equilibrium no player gains by switching alone.',
          'A table may have several resting places or none; with random choices there is always at least one equilibrium.',
          'In a mixed equilibrium every strategy a player uses pays the same against the other player’s mix.',
          'An equilibrium need not be good for anybody, and nothing guarantees that real players reach it.',
        ]}
      >
        <Link href="/game-theory/mixing-it-up" className={LINK}>Mixing It Up</Link> for what random play means, <Link href="/game-theory/focal-points-and-coordination" className={LINK}>Meeting Without Talking</Link> for choosing among several equilibria, and <ModuleLink href="/economic-geography/hotelling">Hotelling’s beach</ModuleLink> for an equilibrium in space.
      </Closing>
    </GameTheoryPageLayout>
  );
}
