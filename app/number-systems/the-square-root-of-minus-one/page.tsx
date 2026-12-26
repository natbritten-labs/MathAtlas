import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula } from '@/components/ProofTechniques/shared/Proof';
import { NumberSystemsPageLayout } from '@/components/NumberSystems/NumberSystemsPageLayout';
import { DemoSection, Drawer, LINK, Opening, Prose, Result, Takeaways } from '@/components/NumberSystems/shared/DemoSection';
import { ChooseSquareDemo } from '@/components/NumberSystems/Plane/ChooseSquareDemo';
import { OrderDemo } from '@/components/NumberSystems/Plane/OrderDemo';
import { TurnStretchDemo } from '@/components/NumberSystems/Plane/TurnStretchDemo';

export const metadata: Metadata = {
  title: 'The Square Root of Minus One | Number Systems | MathAtlas',
  description:
    'Choose where i squared goes and see the plane change its nature, multiply by turning and stretching, and try to put the plane in order.',
};

export default function TheSquareRootOfMinusOnePage() {
  return (
    <NumberSystemsPageLayout slug="the-square-root-of-minus-one">
            <Opening title="The Square Root of Minus One">
              A square is never negative, so −1 has no square root on the line. Then leave the line. Add one new number i, and let it obey all the laws of arithmetic. You get a whole plane of numbers. But who decides that i<sup>2</sup> has to be −1, and what would happen if it were something else?
            </Opening>

            <DemoSection title="Choose Where i Squared Goes" try="Drag the pink handle across the white curve, and see what becomes of the numbers of size 1." demo={<ChooseSquareDemo />} minHeight={1300}>
              <Prose>
                Numbers of the form a + bi can be added without any further rule. To multiply them you only need to know what i<sup>2</sup> is. It has to be in the plane too, so i<sup>2</sup> = p + qi for some p and q. The choice is yours, and all of them give a system with the usual laws for + and ×.
              </Prose>
              <Result
                name="there are only three"
                statement={<>Whatever you choose, the system is, up to a change of names, one of these three: the complex numbers with i<sup>2</sup> = −1, the dual numbers with ε<sup>2</sup> = 0, or the split numbers with j<sup>2</sup> = 1. Only in the complex numbers can you divide by everything except 0.</>}
              >
                <p>Put u = i − q/2. Then u<sup>2</sup> = i<sup>2</sup> − qi + q<sup>2</sup>/4 = p + q<sup>2</sup>/4, which is a plain real number d. If d is not 0, divide u by √|d|, and its square becomes 1 or −1. If d is 0, then u<sup>2</sup> = 0 already.</p>
                <p>If j<sup>2</sup> = 1, then (1 + j)(1 − j) = 0, so 1 + j can have no inverse. If ε<sup>2</sup> = 0, then ε has none. And if i<sup>2</sup> = −1, then (a + bi)(a − bi) = a<sup>2</sup> + b<sup>2</sup>, which is 0 only for a = b = 0, so you can always divide.</p>
              </Result>
              <Drawer title="The other two are not failures">
                <p>Dual numbers do calculus for you, as <Link href="/number-systems/infinitely-small" className={LINK}>Infinitely Small</Link> shows. Split numbers describe space and time in special relativity, where the curve of the numbers of size 1 is a hyperbola instead of a circle.</p>
              </Drawer>
            </DemoSection>

            <DemoSection title="Multiplying Is Turning" try="Choose z = i and multiply again and again. Then make z a little longer, and watch the spiral." demo={<TurnStretchDemo />} minHeight={1050}>
              <Prose>
                To multiply by a complex number, turn by its angle and stretch by its length. That is all. A negative number turns by half a turn, which is why minus times minus is plus. And a number that does half of that, a quarter turn, has to square to −1.
              </Prose>
              <Formula>(r, angle α) · (s, angle β) = (rs, angle α + β)</Formula>
              <Drawer title="It took them centuries">
                <p>In 1545 Girolamo Cardano asked for two numbers with sum 10 and product 40, found 5 + √−15 and 5 − √−15, checked that they work, and called the result as subtle as it is useless. In 1572 Rafael Bombelli gave rules for such numbers. He needed them, because the formula for cubic equations can lead through roots of negative numbers even when the solution is as plain as 4.</p>
                <p>Nobody had a picture. Caspar Wessel, a surveyor, presented the plane and the rule of angles to the Danish Academy in 1797, and hardly anyone read it. Jean-Robert Argand published it again in 1806, and Gauss made it common property in 1831.</p>
              </Drawer>
            </DemoSection>

            <DemoSection title="What Is Lost: Larger and Smaller" try="Turn the white handle and look for a position without any rose. There is none." demo={<OrderDemo />} minHeight={1050}>
              <Prose>
                On the line, some numbers are positive, and sums and products of positive numbers are positive again. That is what makes “larger” useful. Could you choose a positive half of the plane as well?
              </Prose>
              <Prose>
                No, and one line is enough to see it. Either i or −i would have to be positive. Its square is −1, so −1 would be positive. Then so would (−1)<sup>2</sup> = 1. But 1 and −1 cannot both be positive.
              </Prose>
              <Prose>
                You can still put complex numbers in some order, as in a dictionary. But no order gets on with + and × together. So a sentence such as “z is larger than w” has no meaning, and one compares lengths instead.
              </Prose>
            </DemoSection>

            <Takeaways points={[
              <>One new number whose square is −1 turns the line into a plane, and all the laws of + and × stay.</>,
              <>Multiplying by a complex number is a turn together with a stretch.</>,
              <>The price is the order. No complex number is larger than another.</>,
            ]}>
              <Link href="/number-systems/every-polynomial-has-a-root" className={LINK}>Every Polynomial Has a Root</Link> for the great reward, <Link href="/number-systems/numbers-that-turn-space" className={LINK}>Numbers That Turn Space</Link> for turns in three dimensions, <ModuleLink href="/complex-analysis/basics">Complex Analysis</ModuleLink> for functions on this plane, <ModuleLink href="/number-theory/gaussian-integers">Gaussian Integers</ModuleLink> for its whole numbers, and <ModuleLink href="/relativity/lorentz">Lorentz Transformations</ModuleLink> for split numbers at work.
            </Takeaways>
    </NumberSystemsPageLayout>
  );
}
