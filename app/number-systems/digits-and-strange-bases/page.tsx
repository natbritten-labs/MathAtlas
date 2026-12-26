import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula } from '@/components/ProofTechniques/shared/Proof';
import { NumberSystemsPageLayout } from '@/components/NumberSystems/NumberSystemsPageLayout';
import { DemoSection, Drawer, LINK, Opening, Prose, Result, Takeaways } from '@/components/NumberSystems/shared/DemoSection';
import { ScalesDemo } from '@/components/NumberSystems/Bases/ScalesDemo';
import { StrangeCounterDemo } from '@/components/NumberSystems/Bases/StrangeCounterDemo';
import { TwindragonDemo } from '@/components/NumberSystems/Bases/TwindragonDemo';

export const metadata: Metadata = {
  title: 'Digits in Strange Bases | Number Systems | MathAtlas',
  description:
    'Count in base minus two, in the golden ratio and in a complex number, grow a dragon out of digits, and weigh anything with powers of three.',
};

export default function DigitsAndStrangeBasesPage() {
  return (
    <NumberSystemsPageLayout slug="digits-and-strange-bases">
      <Opening title="Digits in Strange Bases">
        We count in tens because we have ten fingers. A computer counts in twos. But who says that the base has to be a whole number, or positive, or even real? In base −2 no number ever needs a minus sign, and counting in base i − 1 draws a dragon.
      </Opening>

      <DemoSection title="A Counter for Any Base" try="Count upwards in base −2. Then go below 0, and try the golden ratio." demo={<StrangeCounterDemo />} minHeight={950}>
        <Prose>
          A numeral is a recipe for a sum: so many of this place, so many of that. In base ten the places are worth 1, 10, 100. Any other list of worths may do as well, as long as every number comes out, and comes out in only one way.
        </Prose>
        <Formula>23 = 1101011 in base −2, since 64 − 32 − 8 − 2 + 1 = 23</Formula>
        <Result
          name="base minus b"
          statement={<>Let b be a whole number, at least 2. Every integer, positive or negative, can be written in exactly one way as d<sub>0</sub> + d<sub>1</sub>(−b) + d<sub>2</sub>(−b)<sup>2</sup> + … with finitely many digits d<sub>k</sub> from 0 to b − 1 that are not 0.</>}
        >
          <p>The last digit has to be the remainder of n on division by b, so there is no choice about it. Take it away and divide by −b. That gives a new integer, whose last digit is the next one, and so on.</p>
          <p>It remains to see that this ends. The new number is (d<sub>0</sub> − n)/b, whose size is at most (|n| + b − 1)/b. That is smaller than |n| whenever |n| &gt; 1. And 1 has the single digit 1, while −1 gives the digit b − 1 and then 1. So sooner or later 0 is reached.</p>
        </Result>
        <Drawer title="Who thinks of such things?">
          <p>Vittorio Grünwald described negative bases in 1885, and hardly anybody noticed. They were found again several times in the 1950s. George Bergman published the golden-ratio base in 1957. He had worked it out at the age of twelve. Donald Knuth proposed base 2i in 1960, and Walter Penney base i − 1 in 1965, so that a computer could treat a complex number as one row of bits.</p>
        </Drawer>
      </DemoSection>

      <DemoSection title="The Dragon in the Digits" try="Start from one and press play. Then tap squares to read off their digits." demo={<TwindragonDemo />} minHeight={950}>
        <Prose>
          With base i − 1 and the digits 0 and 1, each row of digits is a point of the complex plane. Write all the rows in order, as if they were ordinary binary numbers, and colour the square of each. What grows has a ragged edge that never becomes smooth, and yet copies of it fit together without gaps.
        </Prose>
        <Formula>(i − 1)<sup>2</sup> = −2i,&nbsp;&nbsp;(i − 1)<sup>4</sup> = −4,&nbsp;&nbsp;(i − 1)<sup>8</sup> = 16</Formula>
        <Drawer title="Why not base i + 1?">
          <p>It looks just as good, but it fails. With the digits 0 and 1, some numbers never come to an end. Take i. It is odd, in the sense that i − 1 is divisible by 1 + i, so its last digit is 1, and (i − 1)/(1 + i) = i again. The digits go on as 1, 1, 1 for ever. With i − 1 that never happens, and every a + bi has a row of digits that ends.</p>
        </Drawer>
      </DemoSection>

      <DemoSection title="Weighing with Powers of Three" try="Drag weights to either pan until the beam is level. A weight may go beside the load." demo={<ScalesDemo />} minHeight={800}>
        <Prose>
          With the weights 1, 3, 9, 27 and 81 you can weigh every load up to 121, if weights are allowed on both pans. The reason is a base: three, with the digits −1, 0 and 1. Rounding is free here, since cutting off the last digits already gives the nearest number, and changing the sign of a number means swapping 1 and −1 throughout.
        </Prose>
      </DemoSection>

      <Takeaways points={[
        <>A base is a list of worths and a set of digits. It works if every number comes out in exactly one way.</>,
        <>Negative bases need no minus sign, and base i − 1 writes complex numbers without an i.</>,
        <>Balanced ternary is what a pair of scales does with weights that are powers of three.</>,
      ]}>
        <Link href="/number-systems/writing-numbers-down" className={LINK}>Writing Numbers Down</Link> for how people have really done it, <Link href="/number-systems/another-way-to-be-close" className={LINK}>Another Way to Be Close</Link> for digits that go on to the front for ever, <ModuleLink href="/fractals/fractal-geometry">Fractal Geometry</ModuleLink> for ragged edges, and <ModuleLink href="/how-computers-work/bits-and-binary">Bits and Binary</ModuleLink> for base two at work.
      </Takeaways>
    </NumberSystemsPageLayout>
  );
}
