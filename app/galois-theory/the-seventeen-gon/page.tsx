import React from 'react';
import Link from 'next/link';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { GaloisTheoryPageLayout } from '@/components/GaloisTheory/GaloisTheoryPageLayout';
import { DemoSection, Drawer, LINK, Opening, Prose, Result, Takeaways } from '@/components/GaloisTheory/shared/DemoSection';
import { DrawSeventeen } from '@/components/GaloisTheory/Seventeen/DrawSeventeen';
import { FoldTheHeptagon } from '@/components/GaloisTheory/Seventeen/FoldTheHeptagon';
import { GaussSplits } from '@/components/GaloisTheory/Seventeen/GaussSplits';

export default function TheSeventeenGonPage() {
  return (
    <GaloisTheoryPageLayout slug="the-seventeen-gon">
      <Opening title="The Seventeen-gon">
        On 30 March 1796, a month before his nineteenth birthday, Carl Friedrich Gauss found that a polygon with 17 equal sides can be drawn with ruler and compasses. Nobody had found a new polygon since antiquity. He did it by sorting the corners into heaps in just the right order.
      </Opening>

      <DemoSection title="Split the Heaps" try="Split 16 corners into 8 and 8. Go on halving until one corner and its mirror image are left." demo={<GaussSplits />} minHeight={1450}>
        <Prose>
          Leave out the corner 1. The other sixteen are ζ, ζ<sup>2</sup>, …, ζ<sup>16</sup>. Put them in a ring by multiplying the exponent by 3 each time, modulo 17. Now give the places in this ring to two heaps by turns. The sums of the two heaps solve a quadratic equation with whole coefficients. Halve each heap in the same way, and its sums solve a quadratic equation again.
        </Prose>
        <Result
          name="on Gauss’s heaps"
          statement={<>The sum of the first heap of 8 is a square root away from the fractions, the sum of a heap of 4 a square root away from the heaps of 8, and so on down to a single corner.</>}
        >
          <p>The Galois group is a ring of 16, made by the symmetry σ that sends ζ to ζ<sup>3</sup>. It moves each corner one place on in the ring.</p>
          <p>Look at a heap that is split in two halves with sums s and t. The members of the group that keep the heap also keep the halves or swap them. So they leave s + t and st alone. They are the only ones that leave the sum of the larger heap alone, since the sixteen powers of ζ are linearly independent. By the fundamental theorem, s + t and st lie in the field that this sum generates. So s and t solve the quadratic equation x<sup>2</sup> − (s + t)x + st = 0 over it.</p>
          <p>For the first step, s + t = −1 and st = −4. So the sums are (−1 ± √17)/2.</p>
        </Result>
        <Prose>
          Four square roots, one inside another, give the corner. This is 2 · 2 · 2 · 2 = 16 seen as a tower of fields. The same method works for any prime, with other heap sizes. For 17 all the steps are halvings.
        </Prose>
      </DemoSection>

      <DemoSection title="Draw It" try="Go through the steps, or play them. Every point is made from the ones before." demo={<DrawSeventeen />} minHeight={1300}>
        <Prose>
          Gauss showed that a construction exists. This short one was published by Herbert William Richmond in 1893. It cuts one angle into quarters and then draws two more circles. Each of these steps stands for square roots, and all of them together for the four in the tower.
        </Prose>
        <Drawer title="The number itself">
          <p>Gauss wrote down the cosine. In modern signs, 16 cos(360°/17) is equal to</p>
          <p>−1 + √17 + √(34 − 2√17) + 2√(17 + 3√17 − √(34 − 2√17) − 2√(34 + 2√17)).</p>
          <p>The value is about 14.9196, so the cosine is about 0.93247. There is only one number under the root signs from which all grows, and that is 17.</p>
        </Drawer>
      </DemoSection>

      <DemoSection title="Fold a 7-gon" try="Move the crease until P and Q both land on their lines. Then switch to the doubled cube." demo={<FoldTheHeptagon />} minHeight={1400}>
        <Prose>
          The 7-gon is out of reach for ruler and compasses, because its group has 6 members and 6 = 2 · 3. A sheet of paper can do more. One fold that puts two points on two lines at once solves a cubic equation. With it you can make the step of size 3.
        </Prose>
        <Drawer title="Which polygons can be folded?">
          <p>With one such fold at a time you can take square roots and solve cubics. So the group must come apart into steps of size 2 and 3. That is possible exactly when φ(n) has no other prime factors.</p>
          <p>So n is a product of powers of 2 and 3 and of different primes of the form 2<sup>a</sup>3<sup>b</sup> + 1, such as 7, 13, 19 and 37. James Pierpont found this list in 1895, for constructions that may use conic sections. The first polygon that cannot be folded in this way has 11 sides: 10 = 2 · 5.</p>
        </Drawer>
      </DemoSection>

      <Takeaways points={[
        <>The sixteen corners stand in a ring in which each is the cube of the one before.</>,
        <>Halving the heaps four times gives four quadratic equations, and so a construction.</>,
        <>Folding paper solves cubics too, and reaches the 7-gon and the 9-gon.</>,
      ]}>
        <Link href="/galois-theory/constructions-and-cyclotomy" className={LINK}>Constructions and Cyclotomy</Link> for the rule about all polygons, <Link href="/galois-theory/solvability" className={LINK}>Solvability and Radicals</Link> for heaps of other sizes, <ModuleLink href="/number-theory/powers-and-primitive-roots">Powers and Primitive Roots</ModuleLink> for why 3 reaches all sixteen, and <ModuleLink href="/geometry/constructions">Constructions</ModuleLink> for the 5-gon and others.
      </Takeaways>
    </GaloisTheoryPageLayout>
  );
}
