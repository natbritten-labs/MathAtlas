import React from 'react';
import type { Metadata } from 'next';
import { NumberTheoryPageLayout } from '@/components/NumberTheory/NumberTheoryPageLayout';
import { Closing, Drawer, Fact, LessonLink, Opening, Part } from '@/components/NumberTheory/shared/Part';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ChineseRemainderDemo } from '@/components/NumberTheory/Remainders/ChineseRemainderDemo';
import { WheelsOfTime } from '@/components/NumberTheory/Remainders/WheelsOfTime';
import { ShareASecret } from '@/components/NumberTheory/Remainders/ShareASecret';

export const metadata: Metadata = {
  title: 'Chinese Remainder Theorem, Visualised | Number Theory | MathAtlas',
  description: 'See the Chinese remainder theorem as a thread on a doughnut, find a year from three calendar wheels and share a secret that no small group can open.',
};

export default function ChineseRemaindersPage() {
  return (
    <NumberTheoryPageLayout slug="chinese-remainders">
      <Opening title="The Chinese Remainder Theorem">
        A box of beads: count them by threes and two are left over, by fives and three are left, by sevens and two are left. How many beads? The puzzle is in Sunzi’s Mathematical Manual, written in China between the third and fifth centuries, and the smallest answer is 23. Behind it is a principle that turns one large clock into several small ones.
      </Opening>

      <Part
        title="A Thread on a Doughnut"
        intro={<>Count on two clocks at once. One runs round the tube and the other round the hole, so counting winds a thread. See when it reaches every place, and choose two clocks that share a factor to see it fail.</>}
        demo={<ChineseRemainderDemo />}
        minHeight={900}
      >
        <Fact kind="Theorem" name="The Chinese remainder theorem">
          If <em>a</em> and <em>b</em> have no common factor, then for any remainders <em>r</em> and <em>s</em> exactly one number from 0 to <em>ab</em> − 1 leaves <em>r</em> on division by <em>a</em> and <em>s</em> on division by <em>b</em>.
        </Fact>
        <Drawer title="Finding the number">
          <p>Bézout’s identity gives whole numbers with <em>ax</em> + <em>by</em> = 1. The number <em>by</em> leaves 1 on the clock of <em>a</em> hours and 0 on the clock of <em>b</em>. The number <em>ax</em> does the opposite. So <em>r</em> · <em>by</em> + <em>s</em> · <em>ax</em> has both remainders, and it can be reduced by <em>ab</em>.</p>
          <p>Sunzi’s text gives the matching numbers for 3, 5 and 7: they are 70, 21 and 15. Then 2 · 70 + 3 · 21 + 2 · 15 = 233, and taking away 210 leaves 23. Qin Jiushao published a general method in 1247.</p>
        </Drawer>
      </Part>

      <Part
        title="Three Wheels That Name a Year"
        intro={<>Old calendars gave each year a place in a 28-year cycle of weekdays, a 19-year cycle of moons and a 15-year cycle of taxes. Turn the wheels. Only one year in nearly eight thousand fits.</>}
        demo={<WheelsOfTime />}
        minHeight={780}
      />

      <Part
        title="A Secret in Pieces"
        intro={<>A code can be split so that any three of five people can open the safe, while two learn nothing at all. Bring people to the table and take them away.</>}
        demo={<ShareASecret />}
        minHeight={860}
      >
        <Drawer title="Why two people learn nothing">
          <p>The dealer hides the code inside a much larger number. Three remainders pin that number down. Two leave a long list of candidates, evenly spaced, with a spacing that shares no factor with 10,007. Going along the list, the remainder on division by 10,007 runs through every value in turn, so every code turns up almost equally often.</p>
          <p>The clocks have to be chosen with care: the product of the smallest three must exceed 10,007 times the product of the largest two. Computers use the same theorem for speed, too. Working on two clocks of half the length makes signing with RSA about four times as fast.</p>
        </Drawer>
      </Part>

      <Closing
        points={[
          'If two clocks share no factor, a pair of remainders names one number below their product.',
          'If they share a factor, some pairs of remainders contradict each other.',
          'Three wheels of 28, 19 and 15 places return to the same position only after 7,980 years.',
          'Remainders can share out a secret so that too few people learn nothing about it.',
        ]}
      >
        <LessonLink slug="modular-arithmetic">Modular Arithmetic</LessonLink> for one clock at a time, <LessonLink slug="multiplicative">Multiplicative Functions</LessonLink> for counting on two clocks at once, <ModuleLink href="/group-theory/products-and-quotients">Products and Quotients</ModuleLink> for the same idea in groups, and <ModuleLink href="/cryptography/rsa">RSA</ModuleLink> for a use in secret messages.
      </Closing>
    </NumberTheoryPageLayout>
  );
}
