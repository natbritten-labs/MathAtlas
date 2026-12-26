import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula } from '@/components/ProofTechniques/shared/Proof';
import { NumberSystemsPageLayout } from '@/components/NumberSystems/NumberSystemsPageLayout';
import { DemoSection, Drawer, LINK, Opening, Prose, Result, Takeaways } from '@/components/NumberSystems/shared/DemoSection';
import { BracketGapDemo } from '@/components/NumberSystems/Eight/BracketGapDemo';
import { FanoDemo } from '@/components/NumberSystems/Eight/FanoDemo';
import { TripleCubeDemo } from '@/components/NumberSystems/Eight/TripleCubeDemo';

export const metadata: Metadata = {
  title: 'The Last of the Family | Number Systems | MathAtlas',
  description:
    'Multiply octonions on seven points and seven lines, find where the brackets matter among 343 triples, and see how much of the law survives.',
};

export default function TheLastOfTheFamilyPage() {
  return (
    <NumberSystemsPageLayout slug="the-last-of-the-family">
      <Opening title="The Last of the Family">
        Two parts make a complex number, four make a quaternion. If doubling worked twice, why stop? With eight parts there is a new kind of number, and it still divides. But now even the brackets matter: (ab)c and a(bc) can be different.
      </Opening>

      <DemoSection title="Seven Points, Seven Lines" try="Tap three points that are not on one line, and compare the two answers." demo={<FanoDemo />} minHeight={950}>
        <Prose>
          An octonion is a sum of eight parts: a real number and multiples of seven units e<sub>1</sub> to e<sub>7</sub>. Each unit has the square −1. To multiply two different units, find the line through them. The answer is the third point on it, with a minus sign if you go against the arrows. The circle in the middle counts as a line.
        </Prose>
        <Prose>
          Each line on its own is a set of quaternions. The lines 1, 2, 3 could be called i, j, k. What makes the octonions different happens between the lines.
        </Prose>
        <Formula>(e<sub>1</sub> e<sub>2</sub>) e<sub>4</sub> = e<sub>7</sub>&nbsp;&nbsp;but&nbsp;&nbsp;e<sub>1</sub> (e<sub>2</sub> e<sub>4</sub>) = −e<sub>7</sub></Formula>
        <Drawer title="Graves, Cayley and a letter in December">
          <p>Hamilton wrote to his friend John Graves about the quaternions on the day after he found them. Graves replied by asking why one should stop there, and by December 1843 he had numbers with eight parts, which he called octaves. Hamilton promised to publish them and was slow to do so. Arthur Cayley found them on his own and got into print in March 1845, so they were long known as Cayley numbers.</p>
          <p>It was Hamilton who noticed what had been lost. He pointed out to Graves that the brackets could no longer be moved, and the word “associative” for the law that had failed goes back to him.</p>
        </Drawer>
      </DemoSection>

      <DemoSection title="All 343 at Once" try="Turn the cube and press “Count them all”. Then look at one layer at a time." demo={<TripleCubeDemo />} minHeight={1200}>
        <Prose>
          One failure would be enough to kill the law. In fact it fails for nearly half of all choices. The cube has a dot for every way of choosing a, b and c among the seven units, and a machine has checked both ways of bracketing for each.
        </Prose>
      </DemoSection>

      <DemoSection title="How Much of the Law Is Left" try="Start with z made from x and y, where nothing goes wrong. Then turn it towards something new." demo={<BracketGapDemo />} minHeight={1050}>
        <Prose>
          The law does not vanish altogether. As long as only two octonions are involved, the brackets never matter, however long the product. It takes a third one that has nothing to do with the first two.
        </Prose>
        <Result
          kind="Fact"
          name="the octonions are alternative, and divide"
          statement={<>For all octonions x and y: x(xy) = (xx)y and (yx)x = y(xx). Sizes multiply, |xy| = |x| |y|. And if x ≠ 0, the equation xy = c has exactly one solution y = x<sup>−1</sup>c, where x<sup>−1</sup> = x*/|x|<sup>2</sup>.</>}
          label="Why division survives"
        >
          <p>Write x* for x with its imaginary parts reversed. Then x* = 2r − x, where r is the real part of x. So x*(xy) = 2r(xy) − x(xy) = (2r − x)x y = (x*x)y = |x|<sup>2</sup>y, where the first law was used to move the brackets in x(xy).</p>
          <p>If xy = c, multiply by x* and divide by |x|<sup>2</sup>: y must be x<sup>−1</sup>c. The same calculation with the roles exchanged shows that this y works. No brackets had to be moved except round a repeated factor.</p>
        </Result>
        <Drawer title="What are they good for?">
          <p>The octonions stand behind some exceptions in mathematics. The turns of eight-dimensional space have a threefold symmetry that no other dimension has. The smallest of the five exceptional families of symmetry, G<sub>2</sub>, is the group of all symmetries of octonion multiplication. The densest packing of balls in eight dimensions, settled by Maryna Viazovska in 2016, uses a lattice that can be made of octonions.</p>
          <p>People have also hoped to find the particles of physics among them, since the 1970s and again in recent years. Those ideas are being worked on, and they are speculative. No experiment has called for octonions so far.</p>
        </Drawer>
      </DemoSection>

      <Takeaways points={[
        <>Octonions have seven imaginary units. Seven lines through seven points hold their whole multiplication table.</>,
        <>For units that do not lie on one line, moving the brackets changes the sign. That is 168 of the 343 triples.</>,
        <>Any two octonions, and everything made from them, still obey the associative law. That is enough to divide.</>,
      ]}>
        <Link href="/number-systems/why-it-stops-at-eight" className={LINK}>Why It Stops at Eight</Link> for the next doubling, <ModuleLink href="/combinatorics/designs-and-finite-planes">Designs and Finite Planes</ModuleLink> for the seven points and lines in their own right, and <ModuleLink href="/lie-groups/root-systems">Root Systems</ModuleLink> for the exceptional symmetries.
      </Takeaways>
    </NumberSystemsPageLayout>
  );
}
