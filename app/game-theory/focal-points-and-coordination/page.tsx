import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { GameTheoryPageLayout } from '@/components/GameTheory/GameTheoryPageLayout';
import { Closing, Drawer, Fact, LINK, Opening, Part, Prose } from '@/components/GameTheory/shared/Part';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { PickTheSameTile } from '@/components/GameTheory/Focal/PickTheSameTile';
import { TrustOrPlaySafe } from '@/components/GameTheory/Focal/TrustOrPlaySafe';
import { TrafficLight } from '@/components/GameTheory/Focal/TrafficLight';

export const metadata: Metadata = {
  title: 'Focal Points, the Stag Hunt and Correlated Equilibrium | Game Theory | MathAtlas',
  description: 'Pick the same tile as a silent partner, find the tipping point of trust in a stag hunt, and design a traffic light that both drivers obey.',
};

export default function FocalPointsPage() {
  return (
    <GameTheoryPageLayout slug="focal-points-and-coordination">
      <Opening title="Meeting Without Talking">
        Sometimes nobody is an opponent. You both want to meet, to drive on the same side or to use the same plug, and it matters far less which way than that it is the same way. Every agreement is then an equilibrium. The puzzle is how two minds land on the same one.
      </Opening>

      <Part
        title="The Odd Tile Out"
        intro={<>Choose a tile. Your partner is doing the same, perhaps with the board turned round. If you pick the same one, you both win.</>}
        demo={<PickTheSameTile />}
        minHeight={700}
      >
        <Prose>
          Thomas Schelling asked people where they would go to meet a friend in New York with no way to agree beforehand. The commonest answer was the information booth at Grand Central station, at noon. Asked to name heads or tails so as to match a partner, 36 out of 42 said heads. He called such answers focal points in The Strategy of Conflict (1960).
        </Prose>
      </Part>

      <Part
        title="Trust Against Safety"
        intro={<>A stag feeds everybody, but only if everybody helps. A hare can be caught alone. How sure must you be of the others before you join the hunt?</>}
        demo={<TrustOrPlaySafe />}
        minHeight={820}
      >
        <Fact kind="Tipping point">
          If the stag is worth <em>S</em>, the hare <em>H</em> and all <em>n</em> hunters are needed, joining pays when each of the others comes with chance above (<em>H</em> ⁄ <em>S</em>)<sup>1 ⁄ (<em>n</em> − 1)</sup>.
        </Fact>
        <Prose>
          The best equilibrium for everybody is called payoff-dominant, and the one that survives doubt is called risk-dominant. They can be different, and then history and trust matter. <ModuleLink href="/bubbles-and-panics/bank-runs">A bank run</ModuleLink> is a stag hunt in which the hunters have lost their nerve.
        </Prose>
      </Part>

      <Part
        title="A Light You Would Obey"
        intro={<>Two drivers reach a crossing. A signal draws a cell of the table and tells each driver only their own part. Adjust how often it draws each cell, and see whether both would still do as they are told.</>}
        demo={<TrafficLight />}
        minHeight={960}
      >
        <Fact kind="Definition">
          A <strong>correlated equilibrium</strong> is a way of drawing instructions such that each player, told only their own, does best by following it if the others follow theirs.
        </Fact>
        <Drawer title="Why this is a different idea from Nash’s">
          <p>In a Nash equilibrium with mixing, each player’s chances are independent. Learning your own choice tells you nothing about mine. A shared signal can link the two, and rule out the crash that independent mixing would sometimes cause.</p>
          <p>Correlated equilibria are also easier to find. Every condition is a straight-line one, so linear programming does it, for tables of any size. Simple learning rules lead there too: if every player keeps their regrets low in a suitable sense, the record of play approaches the set of correlated equilibria.</p>
        </Drawer>
      </Part>

      <Closing
        points={[
          'Coordination games have several equilibria, and the payoffs alone do not choose between them.',
          'Whatever stands out can settle the matter, if both sides expect it to.',
          'An equilibrium that is better for all can lose to one that is safer.',
          'A trusted signal that tells each player only their own part can beat every Nash equilibrium.',
        ]}
      >
        <Link href="/game-theory/nash-equilibrium" className={LINK}>Nash Equilibrium</Link> for the idea underneath, <Link href="/game-theory/how-machines-learned-poker" className={LINK}>How Machines Learned Poker</Link> for learning from regret, and <ModuleLink href="/emergent-economies/segregation">Segregation</ModuleLink> for another of Schelling’s models.
      </Closing>
    </GameTheoryPageLayout>
  );
}
