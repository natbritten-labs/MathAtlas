import React from 'react';
import Link from 'next/link';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { GaloisTheoryPageLayout } from '@/components/GaloisTheory/GaloisTheoryPageLayout';
import { DemoSection, Drawer, LINK, Opening, Prose, Result, Takeaways } from '@/components/GaloisTheory/shared/DemoSection';
import { PairTheRoots } from '@/components/GaloisTheory/Lagrange/PairTheRoots';
import { ThreeRealRoots } from '@/components/GaloisTheory/Lagrange/ThreeRealRoots';
import { TurnTheRoots } from '@/components/GaloisTheory/Lagrange/TurnTheRoots';

export default function SolvingTheCubicAndQuarticPage() {
  return (
    <GaloisTheoryPageLayout slug="solving-the-cubic-and-quartic">
      <Opening title="Solving the Cubic and the Quartic">
        The old formulas look like lucky tricks. Lagrange found one idea behind all of them. Build a number from the solutions that changes under shuffles, but changes so simply that some power of it does not change at all. You know that power. Then take a root.
      </Opening>

      <DemoSection title="Turn the Solutions" try="Turn the order of three roots and watch L. Then count the colours for 3, 4 and 5 roots." demo={<TurnTheRoots />} minHeight={1150}>
        <Prose>
          For two solutions take L = A − B. Swap them and L becomes −L, so L<sup>2</sup> does not change. It is (A + B)<sup>2</sup> − 4AB, which you know from the coefficients. One square root gives L, and A = ((A + B) + L)/2. That is the formula for quadratics.
        </Prose>
        <Prose>
          For three solutions take L = A + ωB + ω<sup>2</sup>C, where ω is a third of a full turn, so ω<sup>3</sup> = 1. If the letters move round, L is multiplied by a power of ω and L<sup>3</sup> stays. There are six orders but only two values of L<sup>3</sup>. So they solve a quadratic with coefficients that you know.
        </Prose>
        <Result
          name="the cubic by averages"
          statement={<>Let L = A + ωB + ω<sup>2</sup>C and M = A + ω<sup>2</sup>B + ωC. Then L<sup>3</sup> and M<sup>3</sup> are the two solutions of a quadratic whose coefficients come from those of the cubic, and 3A = (A + B + C) + L + M.</>}
        >
          <p>Turning the letters round multiplies L by ω<sup>2</sup> or ω and M by the other one. So L<sup>3</sup> and M<sup>3</sup> do not change. Swapping B and C swaps L and M. Every order of three letters comes from turns and this swap. So L<sup>3</sup> + M<sup>3</sup> and L<sup>3</sup>M<sup>3</sup> are symmetric, and symmetric expressions can be made from the coefficients.</p>
          <p>For the last claim add the three lines. B is counted 1 + ω + ω<sup>2</sup> = 0 times, and so is C.</p>
          <p>The product LM = A<sup>2</sup> + B<sup>2</sup> + C<sup>2</sup> − AB − AC − BC is symmetric as well. So once you have chosen a cube root for L, the one for M is fixed.</p>
        </Result>
        <Prose>
          With five letters there are 120 orders and L<sup>5</sup> takes 24 values. You would have to solve an equation of degree 24 to solve one of degree 5. Lagrange saw this in 1770 and began to doubt that it could be done.
        </Prose>
      </DemoSection>

      <DemoSection title="Three Real Solutions, by Way of the Complex Numbers" try="Set p to −3 and move q. Watch the two cube roots become mirror images." demo={<ThreeRealRoots />} minHeight={1150}>
        <Prose>
          When a cubic has three real solutions, the number under the square root is negative. The formula then leaves the real line, takes a cube root in the complex plane, and comes back. The cube roots u and v are mirror images, so their sum is real. In 1572 Rafael Bombelli did this for x<sup>3</sup> = 15x + 4 and came out at 4.
        </Prose>
        <Drawer title="Can the detour be avoided?">
          <p>Not with roots. If a cubic with fractions as coefficients has three real solutions and none of them is a fraction, no expression with real roots only gives any of them. The case got the Latin name <em>casus irreducibilis</em>, and Pierre Wantzel published a proof in 1843. Others found it again near the end of the century.</p>
          <p>The idea: a real root of prime degree p that is new brings an extension of degree p. For the cubic to split in the last step, that degree has to be 3. But three real solutions come together: with the square root of the discriminant, which is real here, one of them brings the others. So the last field would contain all cube roots of a number along with one of them, and two of the three are not real.</p>
          <p>With cosines there is no detour. The solutions of x<sup>3</sup> + px + q are then 2√(−p/3) · cos of three angles a third of a turn apart.</p>
        </Drawer>
      </DemoSection>

      <DemoSection title="Pair Them Off" try="Go through the 24 shuffles, and find the ones that keep all three pairings." demo={<PairTheRoots />} minHeight={1250}>
        <Prose>
          Four solutions can be split into two pairs in three ways. So AB + CD takes only three values under all 24 shuffles. These three values solve a cubic, and you know its coefficients. Solve that cubic, and two more rounds of square roots give A, B, C and D. This is why degree four needs degree three on the way, as Ferrari found in 1540.
        </Prose>
        <Prose>
          It is a piece of good luck that happens only once. The 24 shuffles of four letters move three pairings, and so the large group maps onto a smaller one. For five letters, nothing of this kind exists apart from the difference between even and odd.
        </Prose>
      </DemoSection>

      <Takeaways points={[
        <>Weighted sums of the solutions turn simply when the solutions turn. A power of the sum stands still.</>,
        <>Degree three rests on a quadratic, and degree four on a cubic. The same recipe turns degree five into something worse.</>,
        <>Even when all solutions are real, the cubic formula may have to pass through the complex numbers.</>,
      ]}>
        <Link href="/galois-theory/solvability" className={LINK}>Solvability and Radicals</Link> for the same steps seen from the group, <ModuleLink href="/group-theory/homomorphisms">Homomorphisms</ModuleLink> for the map from four letters to three pairings, <ModuleLink href="/number-systems/the-square-root-of-minus-one">The Square Root of Minus One</ModuleLink> for Bombelli’s numbers, and <ModuleLink href="/fourier">Fourier Analysis</ModuleLink> for weighted sums of this kind with many more letters.
      </Takeaways>
    </GaloisTheoryPageLayout>
  );
}
