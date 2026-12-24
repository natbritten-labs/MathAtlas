import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { GameTheoryPageLayout } from '@/components/GameTheory/GameTheoryPageLayout';
import { Closing, Drawer, Fact, LINK, Opening, Part, Prose } from '@/components/GameTheory/shared/Part';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { TournamentArena } from '@/components/GameTheory/Repeated/TournamentArena';
import { WhoEnteredMatters } from '@/components/GameTheory/Repeated/WhoEnteredMatters';
import { DesignAStrategy } from '@/components/GameTheory/Repeated/DesignAStrategy';
import { WhatPatienceAllows } from '@/components/GameTheory/Repeated/WhatPatienceAllows';

export const metadata: Metadata = {
  title: 'Iterated Prisoner’s Dilemma Tournament | Game Theory | MathAtlas',
  description: 'Enter strategies in a repeated prisoner’s dilemma tournament, see how the winner depends on the field, and design a strategy that extorts.',
};

export default function RepeatedGamesPage() {
  return (
    <GameTheoryPageLayout slug="repeated-games">
      <Opening title="Playing Again Tomorrow">
        In a single prisoner’s dilemma defecting always pays. But neighbours, trading partners and rival firms meet again tomorrow. Then today’s choice has consequences, and kindness can be a sensible policy for someone who cares only about themselves.
      </Opening>

      <Part
        title="The Tournament"
        intro={<>Choose who enters. Everybody plays everybody, 200 rounds at a time. Try adding a few slips, so that a move sometimes comes out wrong.</>}
        demo={<TournamentArena />}
        minHeight={1080}
      >
        <Prose>
          Robert Axelrod ran two such tournaments around 1980 and invited experts to send in programs. Anatol Rapoport’s Tit for Tat, the shortest entry, won both. Axelrod’s book The Evolution of Cooperation (1984) drew lessons from it: be nice, hit back, forgive, be clear.
        </Prose>
      </Part>

      <Part
        title="Who Else Turned Up"
        intro={<>How much does the winner depend on the field? Take fourteen strategies and hold a separate tournament for every possible group of them.</>}
        demo={<WhoEnteredMatters />}
        minHeight={820}
      >
        <Prose>
          Critics made this point early, and it has been checked on the original programs. Amnon Rapoport, Darryl Seale and Andrew Colman re-examined the first tournament in 2015. In a preprint of October 2025 Vincent Knight and colleagues restored the original code of the second one. Tit for Tat still wins that field, but when they added modern strategies the best of the original entries came 16th.
        </Prose>
      </Part>

      <Part
        title="Design Your Own"
        intro={<>A strategy that remembers one round is only four numbers. Set them, and see how it does against hundreds of others. The first setting has a sinister property.</>}
        demo={<DesignAStrategy />}
        minHeight={980}
      >
        <Fact kind="Theorem" name="Press and Dyson, 2012">
          A player who remembers only the last round can choose four chances that force <em>s</em> − <em>P</em> = <em>χ</em>(<em>t</em> − <em>P</em>) in the long run, where <em>s</em> and <em>t</em> are the two average scores, <em>P</em> is the pay for mutual defection and <em>χ</em> ≥ 1 is chosen freely.
        </Fact>
        <Prose>
          Extortion wins matches and does badly in a crowd, because extortioners meet one another and other stubborn players. Christoph Adami and Arend Hintze showed in 2013 that it does not last in evolving populations. The generous relatives of these strategies do much better there.
        </Prose>
      </Part>

      <Part
        title="What Patience Allows"
        intro={<>If you both care enough about tomorrow, which averages could you agree on, with nothing but the threat of ending cooperation to hold you to them?</>}
        demo={<WhatPatienceAllows />}
        minHeight={820}
      >
        <Drawer title="The folk theorem and what it does not say">
          <p>If both sides are patient enough, any pair of averages that gives each more than mutual defection can be an equilibrium. So cooperation is possible, and so is a deal in which one side does most of the giving.</p>
          <p>The theorem has no opinion on which of them will happen. It also relies on threats that hurt the punisher too, and on players seeing what was done. And if both know which round is the last, the argument collapses from the end: defect in the last round, therefore in the one before, and so on. Real people cooperate for most of a game with a known end anyway.</p>
        </Drawer>
      </Part>

      <Closing
        points={[
          'When a game is repeated, today’s choice can be rewarded or punished tomorrow.',
          'Tit for Tat won Axelrod’s tournaments, but which strategy wins depends on who else plays.',
          'Slips turn strict retaliation into feuds, so some forgiveness pays.',
          'Enough patience makes many outcomes stable, fair and unfair alike.',
        ]}
      >
        <Link href="/game-theory/payoff-matrices" className={LINK}>Payoffs and Dominance</Link> for the game being repeated, <Link href="/game-theory/evolutionary" className={LINK}>Games Without Thinking</Link> for strategies that spread by success, and <ModuleLink href="/firms-and-markets/oligopoly">Oligopoly</ModuleLink> for firms that keep prices high without a word.
      </Closing>
    </GameTheoryPageLayout>
  );
}
