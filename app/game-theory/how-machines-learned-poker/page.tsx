import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { GameTheoryPageLayout } from '@/components/GameTheory/GameTheoryPageLayout';
import { Closing, Drawer, Fact, LINK, Opening, Part, Prose } from '@/components/GameTheory/shared/Part';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { LearnFromRegret } from '@/components/GameTheory/Poker/LearnFromRegret';
import { TrainASolver } from '@/components/GameTheory/Poker/TrainASolver';
import { PlayLeduc } from '@/components/GameTheory/Poker/PlayLeduc';
import { WhenLearningCircles } from '@/components/GameTheory/Poker/WhenLearningCircles';

export const metadata: Metadata = {
  title: 'How Computers Solved Poker: Regret and CFR | Game Theory | MathAtlas',
  description: 'Train a poker strategy from nothing in your browser with counterfactual regret minimisation, measure how exploitable it is, and play against it.',
};

export default function HowMachinesLearnedPokerPage() {
  return (
    <GameTheoryPageLayout slug="how-machines-learned-poker">
      <Opening title="How Machines Learned Poker">
        Chess programs look ahead. In poker that alone is not enough, because a program does not know which cards it is looking ahead from. The breakthrough was a different kind of learning. Play yourself again and again, keep a note of what you wish you had done, and lean towards it next time.
      </Opening>

      <Part
        title="Learning from Regret"
        intro={<>After each round, work out what every move would have earned. The differences add up to a running regret. Play each move in proportion to how much you regret not having played it.</>}
        demo={<LearnFromRegret />}
        minHeight={820}
      >

      </Part>

      <Part
        title="A Player from Nothing"
        intro={<>Now give every decision in a poker game its own regrets. The program below starts out playing at random and knows only the rules. It trains while you watch.</>}
        demo={<TrainASolver />}
        minHeight={960}
      >
        <Fact kind="Theorem" name="Zinkevich, Johanson, Bowling and Piccione, 2007">
          In a two-player zero-sum game, if after <em>T</em> rounds each player’s average regret is at most <em>ε</em>, then their average strategies are within 2<em>ε</em> of an equilibrium. With counterfactual regret minimisation <em>ε</em> shrinks at least as fast as 1 ⁄ √<em>T</em>.
        </Fact>
        <Drawer title="What “solved” means">
          <p>In January 2015 Michael Bowling, Neil Burch, Michael Johanson and Oskari Tammelin announced in Science that heads-up limit hold’em, a two-player game with fixed bet sizes, was “essentially weakly solved”. A lifetime of play would not be enough to beat their strategy with confidence. That is a statement about a real game that people play, though not a proof that the strategy is exactly perfect.</p>
          <p>No-limit hold’em has far too many positions for that and is not solved. Libratus beat four professionals over 120,000 hands in 2017, and DeepStack reported wins over professionals in the same year. Pluribus beat professionals at a six-player table in 2019. All of these play very well, and none comes with a proof of being close to an equilibrium of the full game. With six players the theory does not even promise that an equilibrium would keep you safe.</p>
          <p>The methods have moved on to games with more hidden information. A program called Ataraxos beat the Stratego player Pim Niemeijer with 15 wins, 1 loss and 4 draws, as reported in Nature on 30 September 2026.</p>
        </Drawer>
      </Part>

      <Part
        title="Play What It Learned"
        intro={<>This opponent trained for a moment when the page loaded. Set it back to a single pass and look for its mistakes.</>}
        demo={<PlayLeduc />}
        minHeight={860}
      >
        <Prose>
          Leduc hold’em was made up by researchers at the University of Alberta in 2005, as a game small enough to check and rich enough to have bluffs, raises and a shared card.
        </Prose>
      </Part>

      <Part
        title="When Learning Goes in Circles"
        intro={<>It is tempting to think that self-play always leads somewhere sensible. Here are two learners who follow each other round for ever.</>}
        demo={<WhenLearningCircles />}
        minHeight={820}
      >

      </Part>

      <Closing
        points={[
          'Regret matching turns “I wish I had played that” into a rule for the next round.',
          'In two-player zero-sum games the average of self-play approaches an equilibrium. The latest strategy need not.',
          'Exploitability measures how far a strategy is from safe, and needs no opponent.',
          'Heads-up limit hold’em is essentially solved. No-limit hold’em is not.',
        ]}
      >
        <Link href="/game-theory/bluffing" className={LINK}>Bluffing Is Arithmetic</Link> for the solution of the smallest poker, <Link href="/game-theory/zero-sum-games" className={LINK}>One Side’s Gain Is the Other’s Loss</Link> for why averages settle, and <ModuleLink href="/reinforcement-learning">Reinforcement Learning</ModuleLink> for other ways to learn by doing.
      </Closing>
    </GameTheoryPageLayout>
  );
}
