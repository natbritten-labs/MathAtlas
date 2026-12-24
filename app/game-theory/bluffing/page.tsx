import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { GameTheoryPageLayout } from '@/components/GameTheory/GameTheoryPageLayout';
import { Closing, Drawer, Fact, LINK, Opening, Part, Prose } from '@/components/GameTheory/shared/Part';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { SetTheBluffs } from '@/components/GameTheory/Bluffing/SetTheBluffs';
import { PlayKuhn } from '@/components/GameTheory/Bluffing/PlayKuhn';
import { SizeOfTheBet } from '@/components/GameTheory/Bluffing/SizeOfTheBet';

export const metadata: Metadata = {
  title: 'Kuhn Poker: Why Bluffing Is Arithmetic | Game Theory | MathAtlas',
  description: 'Set the bluffing rates in three-card poker, play against the exact solution, and see how the size of a bet decides how often it should be a bluff.',
};

export default function BluffingPage() {
  return (
    <GameTheoryPageLayout slug="bluffing">
      <Opening title="Bluffing Is Arithmetic">
        A bluff looks like courage or cunning. In a small enough game you can compute exactly how often to do it, and the answer owes nothing to the look on anybody’s face. If you never bluff, your honest bets are never paid. If you bluff too much, they are always called.
      </Opening>

      <Part
        title="Three Cards and One Bet"
        intro={<>The first player starts out honest here: they bet with the king and with nothing else. Watch what that costs, then add bluffs.</>}
        demo={<SetTheBluffs />}
        minHeight={960}
      >
        <Fact kind="Theorem" name="Kuhn, 1950">
          In Kuhn poker the first player loses 1 ⁄ 18 of a chip a hand on average, with best play on both sides. They bet the jack with some chance <em>α</em> between 0 and 1 ⁄ 3, bet the king with chance 3<em>α</em>, and call with the queen with chance <em>α</em> + 1 ⁄ 3.
        </Fact>
      </Part>

      <Part
        title="Play the Exact Solution"
        intro={<>The solver knows its own card and follows a fixed, published plan. After each hand you see what your choices gave up on average, whatever the cards did.</>}
        demo={<PlayKuhn />}
        minHeight={820}
      >
        <Prose>
          The chips here are only counters. Real gambling adds a house that takes a share of every pot, so even perfect play can lose money.
        </Prose>
      </Part>

      <Part
        title="How Big, How Often"
        intro={<>Take the last bet of a hand. You hold either a sure winner or nothing, and the other player cannot tell which. Change the size of the bet and see how much bluffing it can carry.</>}
        demo={<SizeOfTheBet />}
        minHeight={780}
      >
        <Fact kind="Rule">
          With a pot of <em>P</em> and a bet of <em>b</em>, a caller breaks even if a share <em>b</em> ⁄ (<em>P</em> + 2<em>b</em>) of the bets are bluffs. The bettor breaks even on a bluff if a share <em>P</em> ⁄ (<em>P</em> + <em>b</em>) of the bets are called.
        </Fact>
        <Drawer title="Bluffs, signals and honesty">
          <p>A bet is a signal: it changes what the other player believes about your cards. If weak hands never bet, the signal is perfectly clear, and useless to you. Bluffing keeps it blurred by just the right amount.</p>
          <p>Elsewhere signals can stay honest because they cost more to fake than to send. <ModuleLink href="/lemons-and-signals/signaling">Signalling</ModuleLink> looks at diplomas in that light, and <ModuleLink href="/lemons-and-signals/cheap-talk">Cheap Talk</ModuleLink> at messages that cost nothing. Amotz Zahavi’s idea that animals advertise by waste, from 1975, belongs to the same family.</p>
        </Drawer>
      </Part>

      <Closing
        points={[
          'Without bluffs a bet gives your hand away, so nobody pays it.',
          'At equilibrium bluffs are just common enough that calling and folding cost the other player the same.',
          'Bigger bets carry more bluffs and should be called less often.',
          'Playing an equilibrium protects you. It does not punish a weak opponent as much as you could.',
        ]}
      >
        <Link href="/game-theory/how-machines-learned-poker" className={LINK}>How Machines Learned Poker</Link> for games too big to solve by hand, <Link href="/game-theory/mixing-it-up" className={LINK}>Mixing It Up</Link> for mixing in general, and <ModuleLink href="/probability/bayes-theorem">Bayes’ Theorem</ModuleLink> for what a bet tells you about a hand.
      </Closing>
    </GameTheoryPageLayout>
  );
}
