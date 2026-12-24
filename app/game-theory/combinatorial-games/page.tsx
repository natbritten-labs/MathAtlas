import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { GameTheoryPageLayout } from '@/components/GameTheory/GameTheoryPageLayout';
import { Closing, Drawer, Fact, LINK, Opening, Part, Prose } from '@/components/GameTheory/shared/Part';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { NimGame } from '@/components/GameTheory/Combinatorial/NimGame';
import { FindThePattern } from '@/components/GameTheory/Combinatorial/FindThePattern';
import { AddGamesTogether } from '@/components/GameTheory/Combinatorial/AddGamesTogether';

export const metadata: Metadata = {
  title: 'Nim, Kayles and the Sprague–Grundy Theorem | Game Theory | MathAtlas',
  description: 'Play Nim against a perfect opponent, find the hidden number behind any taking game, and add different games together.',
};

export default function CombinatorialGamesPage() {
  return (
    <GameTheoryPageLayout slug="combinatorial-games">
      <Opening title="Nim and Its Relatives">
        No chance, no secrets, and the last player able to move wins. Games like these leave nothing to psychology. One of them was solved completely in 1901, and a generation later the solution turned out to fit all the others.
      </Opening>

      <Part
        title="Nim"
        intro={<>Take counters from one heap at a time. The table under the heaps writes each one in ones, twos, fours and eights. Watch the last row.</>}
        demo={<NimGame />}
        minHeight={780}
      >
        <Fact kind="Theorem" name="Bouton, 1901">
          In Nim the player about to move loses, against perfect play, exactly when the heaps have nim-sum zero: <em>a</em> ⊕ <em>b</em> ⊕ <em>c</em> ⊕ … = 0, where ⊕ adds in twos without carrying.
        </Fact>
        <Prose>
          The proof is short. From zero every move changes some column to odd. From anything else there is always a heap that can be cut down to make every column even again. The end of the game, with nothing left, is zero.
        </Prose>
      </Part>

      <Part
        title="Every Such Game Is a Heap"
        intro={<>Invent a rule for taking counters, or knock down skittles. Each size gets a number: the smallest one that no move leads to.</>}
        demo={<FindThePattern />}
        minHeight={820}
      >
        <Fact kind="Theorem" name="Sprague, 1935, and Grundy, 1939">
          Every finite game in which both players have the same moves, and whoever cannot move loses, is equivalent to a single Nim heap. Its size is the smallest whole number missing from the values its moves lead to.
        </Fact>
        <Drawer title="Patterns that are still open">
          <p>Kayles repeats with period 12 after a few exceptions, the last of them at size 70, and Dawson’s Kayles repeats with period 34. Richard Guy and Cedric Smith worked these out in 1956 and named a large family of such games by strings of digits.</p>
          <p>For many games in that family nobody knows whether the values ever repeat, though some have been computed for billions of sizes. Guy asked whether every game described by a finite string must repeat in the end. The question is still open.</p>
        </Drawer>
      </Part>

      <Part
        title="Adding Games"
        intro={<>Put several different games on one table. On your turn you move in just one of them. The hidden numbers are all you need.</>}
        demo={<AddGamesTogether />}
        minHeight={800}
      >

      </Part>

      <Closing
        points={[
          'In Nim, leave an even number of ones in every binary column.',
          'The value of a position is the smallest whole number missing from the values you can move to.',
          'Side by side, values combine by nim-sum, even for games with different rules.',
          'A value of zero means that whoever has to move loses.',
        ]}
      >
        <Link href="/game-theory/games-as-numbers" className={LINK}>Games as Numbers</Link> for games in which the two sides have different moves, <ModuleLink href="/number-theory/modular-arithmetic">Modular Arithmetic</ModuleLink> for more patterns that repeat, and <ModuleLink href="/error-correcting-codes/codes-and-other-maths">Codes and Other Maths</ModuleLink> for Nim’s link with error-correcting codes.
      </Closing>
    </GameTheoryPageLayout>
  );
}
