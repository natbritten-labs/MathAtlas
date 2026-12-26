import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { NumberSystemsPageLayout } from '@/components/NumberSystems/NumberSystemsPageLayout';
import { DemoSection, Drawer, LINK, Opening, Prose, Result, Takeaways } from '@/components/NumberSystems/shared/DemoSection';
import { DigitHuntDemo } from '@/components/NumberSystems/Leftward/DigitHuntDemo';
import { EveryRulerDemo } from '@/components/NumberSystems/Leftward/EveryRulerDemo';
import { LeftwardDemo } from '@/components/NumberSystems/Leftward/LeftwardDemo';

export const metadata: Metadata = {
  title: 'Another Way to Be Close | Number Systems | MathAtlas',
  description:
    'Add one to an endless row of nines, hunt for a square root one digit at a time from the wrong end, and measure one distance with every ruler at once.',
};

export default function AnotherWayToBeClosePage() {
  return (
    <NumberSystemsPageLayout slug="another-way-to-be-close">
            <Opening title="Another Way to Be Close">
              Take a row of nines that goes on to the left for ever, …9999, and add 1. In every place you get 0 and carry 1, and the carry never arrives. All that is left is …0000. So …9999 behaves like −1. Is that a trick, or is there a world in which it is simply true?
            </Opening>

            <DemoSection title="Digits without End, to the Left" try="Work through …999 + 1. Then multiply …6667 by 3." demo={<LeftwardDemo />} minHeight={1250}>
              <Prose>
                On the ordinary line, 9, 99, 999 and so on run away. But the last digits of 9 + 1, 99 + 1, 999 + 1 have more and more zeros. Suppose that you call a number small when it ends in many zeros. Then these sums get closer and closer to 0, and the row of nines gets closer to −1.
              </Prose>
              <Prose>
                That is a strange idea of size, but a consistent one. Adding and multiplying work digit by digit from the end, just as you do it on paper. Negative numbers need no sign, and 1/3 needs no fraction line.
              </Prose>
              <Drawer title="Why a prime base">
                <p>In base ten there is a number …8212890625 that is its own square, and it is neither 0 nor 1. So x(x − 1) = 0 has too many solutions, and you cannot divide by everything. The reason is that 10 is 2 × 5. In a prime base this does not happen.</p>
                <p>With a prime p, and with finitely many digits allowed after the point, you get a field. It is written ℚ<sub>p</sub>, and its members are called p-adic numbers. Kurt Hensel introduced them in 1897.</p>
              </Drawer>
            </DemoSection>

            <DemoSection title="Hunt a Root from the Wrong End" try="Press “Next digit” until all places are full. Then try √2 in base 5." demo={<DigitHuntDemo />} minHeight={1250}>
              <Prose>
                Is there a square root of 2 in base 7 with digits to the left? The last digit must have a square that ends in 2, and 3 does, since 3 × 3 is 9, which is 12 in base 7. Then look for the digit before it so that the last two digits come out right. And so on.
              </Prose>
              <Result
                name="Hensel’s lemma, for square roots"
                statement={<>Let p be an odd prime and let a be a whole number that p does not divide. If a has a square root on the clock with p hours, then it has a square root among the p-adic numbers, and each choice of the last digit can be continued in exactly one way.</>}
              >
                <p>Suppose x<sup>2</sup> − a is divisible by p<sup>k</sup>. Try x + dp<sup>k</sup>. Its square is x<sup>2</sup> + 2xdp<sup>k</sup> plus something divisible by p<sup>k+1</sup>. So we need (x<sup>2</sup> − a)/p<sup>k</sup> + 2xd to be divisible by p. Since p is odd and does not divide x, you can divide by 2x on the clock with p hours, and there is exactly one digit d.</p>
              </Result>
              <Prose>
                So 2 has a square root in base 7 and none in base 5, and −1 has one in base 5. Whether a number has a root depends on the world you ask in.
              </Prose>
            </DemoSection>

            <DemoSection title="Every Ruler at Once" try="Move the two numbers. Can you bring them close by several rulers at the same time?" demo={<EveryRulerDemo />} minHeight={1150}>
              <Prose>
                There is one ruler for every prime. The ruler for 2 calls two whole numbers close when their difference can be halved many times, and it puts 1 and 1025 only 1/1024 apart. The ruler for 3 sees nothing special about them. Can two numbers be close by every ruler?
              </Prose>
              <Result
                name="the product formula"
                statement={<>Take two different whole numbers. Multiply their ordinary distance by their distances for all the primes 2, 3, 5, 7 and so on. The result is always 1.</>}
              >
                <p>Let D be the ordinary distance and write it as a product of powers of primes. If p<sup>k</sup> is the power of p in it, the ruler for p says 1/p<sup>k</sup>, and for primes that do not divide D it says 1. So the product of all the prime distances is 1/D.</p>
              </Result>
              <Prose>
                What you gain by one ruler you pay for by another. No other kinds of ruler are waiting to be found, either.
              </Prose>
              <Result
                kind="Theorem"
                name="Alexander Ostrowski, 1916"
                label="What this says"
                statement={<>Every notion of size on the fractions with |xy| = |x| |y| and |x + y| ≤ |x| + |y|, in which not all numbers except 0 have size 1, is one of these, up to taking a fixed power of it: the ordinary one, or for one prime p the one in which x is small when it is divisible by a high power of p.</>}
              >
                <p>So the holes between the fractions can be filled in one ordinary way, which gives the real numbers, and in one further way for each prime. There are no others. Together they pin a fraction down except for its sign, and each alone sees one side of it.</p>
              </Result>
            </DemoSection>

            <Takeaways points={[
              <>If numbers are small when a high power of p divides them, digits may go on to the left for ever.</>,
              <>In that world …999 is −1 in base ten, and fractions and roots can be found digit by digit from the end.</>,
              <>The ordinary size and one for each prime are the only sizes of this kind that fractions have, and for one fraction other than 0 they always multiply to 1.</>,
            ]}>
              <Link href="/number-systems/the-holes-in-the-line" className={LINK}>The Holes in the Line</Link> for the ordinary way to fill the gaps, <Link href="/number-systems/clock-numbers-and-finite-worlds" className={LINK}>Clock Numbers</Link> for what the last digit sees, and <ModuleLink href="/p-adic-numbers/what-are-p-adic-numbers">What Are p-adic Numbers?</ModuleLink>, <ModuleLink href="/p-adic-numbers/hensels-lemma">Hensel’s Lemma</ModuleLink>, <ModuleLink href="/p-adic-numbers/ultrametric-space">Ultrametric Space</ModuleLink> and <ModuleLink href="/p-adic-numbers/the-p-adic-universe">The p-adic Universe</ModuleLink> for a full tour.
            </Takeaways>
    </NumberSystemsPageLayout>
  );
}
