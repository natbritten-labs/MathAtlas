import React from 'react';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { GroupTheoryPageLayout } from '@/components/GroupTheory/GroupTheoryPageLayout';
import { PerfectShuffles } from '@/components/GroupTheory/Permutations/PerfectShuffles';
import { SlidingTiles } from '@/components/GroupTheory/Permutations/SlidingTiles';
import { StringDiagram } from '@/components/GroupTheory/Permutations/StringDiagram';
import { Closing, Drawer, Fact, Opening, Part, Prose } from '@/components/GroupTheory/shared/Lesson';

export default function PermutationsAndShufflesPage() {
  return (
    <GroupTheoryPageLayout slug="permutations-and-shuffles">
      <Opening title="Permutations and Shuffles">
        A permutation puts things in a new order. Do one after another and the result is a permutation again, so the ways to rearrange <em>n</em> things form a group, called S<sub><em>n</em></sub>. Every finite group is hiding inside one of these.
      </Opening>

      <Part title="Strings and Cycles" intro="Drag the lower end of any string to another place, or type a permutation in cycles. (1 3 5) sends 1 to 3, 3 to 5 and 5 back to 1." demo={<StringDiagram />} minHeight={1000}>
        <Prose>
          Each small circle marks two strings that cross. Swapping two ends can change the number of crossings by one, or three, or five, but never by an even number. So every permutation is <strong>even</strong> or <strong>odd</strong> for good, and which it is depends on nothing but where things end up.
        </Prose>
        <Fact kind="Fact" name="cycles tell you the order">
          Every permutation is a product of cycles that share no numbers, in only one way. It must be repeated as many times as the least common multiple of their lengths before everything is home.
        </Fact>
        <Prose>
          This module reads products from left to right: <em>ab</em> means do <em>a</em>, then <em>b</em>. Many books read them the other way, as one does with functions, so check before comparing answers. Press <em>Change their order</em> to see that it matters.
        </Prose>
      </Part>

      <Part title="The Perfect Shuffle" intro="Cut the deck exactly in half and drop the cards alternately. Each strand is a card, followed from shuffle to shuffle. Tap one to pick it out." demo={<PerfectShuffles />} minHeight={1000}>
        <Prose>
          A skilled hand can do this with 52 cards, and eight out-shuffles bring a new deck back to new. Fifty-two in-shuffles are needed for the same thing. Try 64 cards, then 66: the size of the group jumps from 384 to a number with dozens of digits.
        </Prose>
        <Drawer title="Why powers of two decide it">
          <p>
            Number the places from 0 to <em>n</em> − 1. An out-shuffle sends the card in place <em>i</em> to place 2<em>i</em>, less <em>n</em> − 1 if that runs off the end. So <em>k</em> out-shuffles multiply every place by 2<sup><em>k</em></sup> modulo <em>n</em> − 1, and the deck is home when
            2<sup><em>k</em></sup> leaves remainder 1. For 52 cards, 2<sup>8</sup> = 256 = 5 × 51 + 1.
          </p>
          <p>
            An in-shuffle does the same to places numbered from 1, modulo <em>n</em> + 1. The trick with binary numbers is due to the magician Alex Elmsley, who also named the two shuffles in the 1950s. Which group the two of them generate was settled for every deck by Persi Diaconis, Ronald
            Graham and William Kantor in 1983.
          </p>
        </Drawer>
      </Part>

      <Part title="A Puzzle With No Solution" intro="Tap a tile to slide it. This one starts with 14 and 15 the wrong way round and everything else in place. Before you try it, ask for a solution." demo={<SlidingTiles />} minHeight={860}>
        <Fact name="Johnson and Story, 1879">
          The tiles of the fifteen puzzle can be slid from one arrangement to another exactly when the permutation between them, counting the gap as a tile, is even or odd according to whether the gap has moved an even or odd number of steps.
        </Fact>
        <Prose>
          The puzzle was a craze in 1880, and a prize offered for the position with 14 and 15 exchanged was never in danger. The even permutations are a group on their own, called the <strong>alternating group</strong> A<sub><em>n</em></sub>, with half the members of S<sub><em>n</em></sub>.
        </Prose>
      </Part>

      <Closing
        points={[
          'Permutations combine by doing one after another. Here ab means a first, then b.',
          'Cycles that share nothing describe a permutation completely, and the least common multiple of their lengths is its order.',
          'Every permutation is either even or odd. Even times even is even, and odd times odd is even.',
          'Something that no move can change, like the two readings of the sliding puzzle, proves that a goal is out of reach.',
        ]}
      >
        <ModuleLink href="/simple-groups/alternating-groups">Alternating Groups</ModuleLink>, <ModuleLink href="/simple-groups/sporadic-groups">Sporadic Groups</ModuleLink> for M<sub>12</sub> and its relatives, and <ModuleLink href="/combinatorics">Combinatorics</ModuleLink> for counting arrangements.
      </Closing>
    </GroupTheoryPageLayout>
  );
}
