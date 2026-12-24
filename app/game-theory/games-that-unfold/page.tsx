import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { GameTheoryPageLayout } from '@/components/GameTheory/GameTheoryPageLayout';
import { Closing, Drawer, Fact, LINK, Opening, Part, Prose } from '@/components/GameTheory/shared/Part';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { EmptyThreats } from '@/components/GameTheory/Unfold/EmptyThreats';
import { BurnTheBridge } from '@/components/GameTheory/Unfold/BurnTheBridge';
import { CentipedeGame } from '@/components/GameTheory/Unfold/CentipedeGame';

export const metadata: Metadata = {
  title: 'Backward Induction, Credible Threats and the Centipede Game | Game Theory | MathAtlas',
  description: 'Draw a game as a tree, work backwards from its ends, separate real threats from empty ones, and compare the centipede game with experiments.',
};

export default function GamesThatUnfoldPage() {
  return (
    <GameTheoryPageLayout slug="games-that-unfold">
      <Opening title="Games That Unfold">
        Chess, negotiations and arguments with toddlers have something in common: you see what the other side did before you move. Such games are trees. If you know what would happen at every end, you can work backwards and find out what should happen at the start. Working backwards also shows which threats are worth believing.
      </Opening>

      <Part
        title="Would They Really Do It?"
        intro={<>A newcomer thinks of opening a shop. The shop already there swears it will start a price war. Choose a plan for both and see whether the threat holds.</>}
        demo={<EmptyThreats />}
        minHeight={820}
      >
        <Fact kind="Definition">
          An equilibrium is <strong>subgame perfect</strong> if it is also an equilibrium of every smaller game inside the tree, including those that play never reaches.
        </Fact>
        <Drawer title="From chess to subgame perfection">
          <p>Ernst Zermelo studied chess as a mathematical object in 1913. The statement that carries his name today says that in a finite game without chance or secrets, either one side can force a win or both can force at least a draw. His paper did not use the method of working backwards, though it is often said to. That came later.</p>
          <p>Working backwards fails when a player cannot tell which point of the tree they are at, as in poker. Such points are grouped into an information set, a notion Harold Kuhn made precise in the early 1950s, and a plan must do the same thing at every point of the group. Reinhard Selten’s subgame perfection, from 1965, still applies to the parts that can be cut off cleanly.</p>
        </Drawer>
      </Part>

      <Part
        title="Better Off with Fewer Choices"
        intro={<>An army stands across the river and there is one bridge behind you. Try keeping it, burning it where they can see, and burning it in secret.</>}
        demo={<BurnTheBridge />}
        minHeight={780}
      >
        <Prose>
          For a person alone, a choice removed is at best harmless. In a game it can be worth a great deal, because the others respond to what you can do as well as to what you do.
        </Prose>
      </Part>

      <Part
        title="The Centipede"
        intro={<>Two piles of money grow with every pass. Working backwards says to take the first pile at once. Here is what people did when real money was on the table.</>}
        demo={<CentipedeGame />}
        minHeight={900}
      >
        <Prose>
          The gap has several possible explanations. Some players may be generous, some may expect others to be, and some may simply not look far ahead. It is no comfort that both would earn more by passing: the argument for taking at once is valid if each is sure that the other is selfish and careful, and people are not sure of that.
        </Prose>
      </Part>

      <Closing
        points={[
          'A game with moves in sequence is a tree, and working back from its ends solves it when nothing is hidden.',
          'A Nash equilibrium may rest on a threat that nobody would carry out. Subgame perfection rules that out.',
          'Giving up an option can help you, if the other side sees you do it.',
          'People depart from the backwards argument in long games, and they do so in regular ways.',
        ]}
      >
        <Link href="/game-theory/bargaining" className={LINK}>Bargaining</Link> for offers worked back from the last, <Link href="/game-theory/bluffing" className={LINK}>Bluffing Is Arithmetic</Link> for trees with hidden cards, <ModuleLink href="/reinforcement-learning/planning-and-search">Planning and Search</ModuleLink> for machines that look ahead, and <ModuleLink href="/lemons-and-signals/signaling">Signalling</ModuleLink> for moves that reveal what you know.
      </Closing>
    </GameTheoryPageLayout>
  );
}
