import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { GameTheoryPageLayout } from '@/components/GameTheory/GameTheoryPageLayout';
import { Closing, Drawer, Fact, LINK, Opening, Part, Prose } from '@/components/GameTheory/shared/Part';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { CutTheStalks } from '@/components/GameTheory/Numbers/CutTheStalks';
import { BornDayByDay } from '@/components/GameTheory/Numbers/BornDayByDay';
import { HottestFirst } from '@/components/GameTheory/Numbers/HottestFirst';
import { PoisonedChocolate } from '@/components/GameTheory/Numbers/PoisonedChocolate';
import { JoinYourSides } from '@/components/GameTheory/Numbers/JoinYourSides';

export const metadata: Metadata = {
  title: 'Hackenbush, Surreal Numbers, Chomp and Hex | Game Theory | MathAtlas',
  description: 'Cut coloured stalks worth half a move, watch Conway’s numbers appear day by day, and play Chomp and Hex, where a win is known to exist.',
};

export default function GamesAsNumbersPage() {
  return (
    <GameTheoryPageLayout slug="games-as-numbers">
      <Opening title="Games as Numbers">
        How far ahead are you? In most games that is a figure of speech. In some it is a number, and it need not be a whole one. John Conway noticed in the early 1970s that adding up positions behaves just like arithmetic, and that the games contain all the ordinary numbers and many more.
      </Opening>

      <Part
        title="Half a Move Ahead"
        intro={<>You own the blue edges and the computer owns the red ones. The first picture looks as if it might favour you. It is worth exactly nothing to either side.</>}
        demo={<CutTheStalks />}
        minHeight={820}
      >
        <Fact kind="Fact">
          A blue edge with a red one on top is worth ½. Two of them beside a single red edge make a game worth ½ + ½ − 1 = 0, which whoever starts will lose.
        </Fact>
      </Part>

      <Part
        title="Numbers Born Day by Day"
        intro={<>Start with nothing. Each day, make every new game you can out of the ones you have. Zero comes first, then 1 and −1, then a half.</>}
        demo={<BornDayByDay />}
        minHeight={780}
      >
        <Fact kind="Definition" name="Conway">
          A number is a pair {'{'} <em>L</em> | <em>R</em> {'}'} of sets of earlier numbers, with nothing in <em>L</em> as large as anything in <em>R</em>. Its value is the simplest number that lies strictly between them.
        </Fact>
        <Prose>
          Donald Knuth heard of this from Conway and wrote a short novel about two people who discover it on a beach, Surreal Numbers (1974). The name stuck. Conway’s own book, On Numbers and Games, came out in 1976.
        </Prose>
      </Part>

      <Part
        title="Too Hot to Be a Number"
        intro={<>In Hackenbush nobody is eager to move. In other games everybody is, because moving first gains something. Settle these cards in the best order.</>}
        demo={<HottestFirst />}
        minHeight={760}
      >

      </Part>

      <Part
        title="A Win Without a Move"
        intro={<>Eat chocolate, but not the poisoned square. You can always win if you start. There is a proof of it that fits in two sentences, and it does not tell you what to do.</>}
        demo={<PoisonedChocolate />}
        minHeight={800}
      >
        <Drawer title="How to steal a strategy">
          <p>Suppose the second player had a winning strategy. Then they have a winning answer to your smallest possible bite, the far corner. But whatever that answer is, you could have made the same bite on your very first move, since it swallows the corner anyway. You would then be the one with the winning position. So the second player has no such strategy, and somebody must have one.</p>
          <p>The argument works for Hex in a similar way. There an extra stone never hurts, so the first player could place one anywhere and then pretend to be second. It works for noughts and crosses too, where it shows only that the second player cannot force a win.</p>
        </Drawer>
      </Part>

      <Part
        title="Hex"
        intro={<>Join your two sides before the computer joins its own. On a board this small every line of play can be tried.</>}
        demo={<JoinYourSides />}
        minHeight={800}
      >

      </Part>

      <Closing
        points={[
          'Some positions are worth an exact number of moves, and side by side the numbers add.',
          'A game whose best moves leave two numbers in the right order is worth the simplest number between them.',
          'In a hot game moving first is worth something, and the hottest part usually comes first.',
          'Strategy stealing proves that the first player can win at Chomp and Hex without saying how.',
        ]}
      >
        <Link href="/game-theory/combinatorial-games" className={LINK}>Nim and Its Relatives</Link> for games where both sides share the same moves, <ModuleLink href="/set-theory">Set Theory</ModuleLink> for numbers beyond the whole numbers, and <ModuleLink href="/ramsey-theory">Ramsey Theory</ModuleLink> for games that cannot end in a draw.
      </Closing>
    </GameTheoryPageLayout>
  );
}
