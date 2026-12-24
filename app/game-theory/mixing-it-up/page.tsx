import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { GameTheoryPageLayout } from '@/components/GameTheory/GameTheoryPageLayout';
import { Closing, Drawer, Fact, LINK, Opening, Part, Prose } from '@/components/GameTheory/shared/Part';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { PredictableYou } from '@/components/GameTheory/Mixing/PredictableYou';
import { MakeThemIndifferent } from '@/components/GameTheory/Mixing/MakeThemIndifferent';
import { ThreeWayMix } from '@/components/GameTheory/Mixing/ThreeWayMix';

export const metadata: Metadata = {
  title: 'Mixed Strategies: Why Being Random Pays | Game Theory | MathAtlas',
  description: 'Play rock, paper, scissors against a program that hunts for your habits, and see why the best mix is set by the other player’s payoffs.',
};

export default function MixingItUpPage() {
  return (
    <GameTheoryPageLayout slug="mixing-it-up">
      <Opening title="Mixing It Up">
        In some games any habit can be used against you. A tennis player who always serves wide, a tax office that always checks in March and a child who always opens with rock share the same problem. The cure is to be unpredictable, and there is an exact amount of unpredictability that works.
      </Opening>

      <Part
        title="Can You Be Random?"
        intro={<>Play thirty rounds or more, quickly. The program chooses before you do, and only from the rounds already finished.</>}
        demo={<PredictableYou />}
        minHeight={780}
      >
        <Prose>
          Most people avoid repeating a move and switch after a loss, and a short memory is enough to notice. Handing your choices to a die is a real defence. Chance cannot be outguessed, whatever the opponent knows about you.
        </Prose>
      </Part>

      <Part
        title="Set by the Other Side"
        intro={<>Some passengers dodge the fare and an inspector sometimes checks. Suppose the fine doubles. Which changes, the dodging or the checking?</>}
        demo={<MakeThemIndifferent />}
        minHeight={820}
      >
        <Fact kind="Principle">
          If you mix in equilibrium, your chances are the ones that make the <em>other</em> player’s choices pay the same. With a fare <em>f</em>, a fine <em>F</em>, an effort <em>c</em> for each check and a catch worth <em>w</em>, tickets are checked with chance <em>f</em> ⁄ <em>F</em> and dodged with chance <em>c</em> ⁄ <em>w</em>.
        </Fact>
        <Prose>
          Laboratory players do not follow this part of the theory well. When one of their own payoffs is raised they lean towards it, though in equilibrium their mix should not move at all. Jacob Goeree and Charles Holt reported a striking case in 2001.
        </Prose>
      </Part>

      <Part
        title="Three Ways to Go"
        intro={<>The triangle holds every mix of rock, paper and scissors. Its colours show your best reply. Pay extra for winning with rock and see which move the safe mix leans on.</>}
        demo={<ThreeWayMix />}
        minHeight={820}
      >
        <Drawer title="What does it mean to mix?">
          <p>Nobody needs to toss a coin in their head. The chances can describe how unsure your opponent is about you. John Harsanyi showed in 1973 that if every player has small private quirks that others cannot see, each can act with certainty and the crowd still looks random from outside.</p>
          <p>A mix can also describe a population: a third of the players always choose rock, and you do not know which kind you have met. <Link href="/game-theory/evolutionary" className={LINK}>Games Without Thinking</Link> takes that reading seriously.</p>
        </Drawer>
      </Part>

      <Closing
        points={[
          'If a habit can be exploited, playing at random with the right chances removes it.',
          'In a mixed equilibrium your chances depend on the other player’s payoffs, and not on your own.',
          'A bigger prize for one move can make another move more common.',
          'People are poor at being random, and drawn to their own large payoffs more than the theory says.',
        ]}
      >
        <Link href="/game-theory/zero-sum-games" className={LINK}>One Side’s Gain Is the Other’s Loss</Link> for the minimax theorem, <Link href="/game-theory/bluffing" className={LINK}>Bluffing Is Arithmetic</Link> for mixing with cards, and <ModuleLink href="/probability">Probability</ModuleLink> for chance itself.
      </Closing>
    </GameTheoryPageLayout>
  );
}
