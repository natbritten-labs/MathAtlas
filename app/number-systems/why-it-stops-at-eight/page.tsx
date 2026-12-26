import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula } from '@/components/ProofTechniques/shared/Proof';
import { NumberSystemsPageLayout } from '@/components/NumberSystems/NumberSystemsPageLayout';
import { DemoSection, Drawer, LINK, Opening, Prose, Result, Takeaways } from '@/components/NumberSystems/shared/DemoSection';
import { DoublingDemo } from '@/components/NumberSystems/Eight/DoublingDemo';
import { SquareSumsDemo } from '@/components/NumberSystems/Eight/SquareSumsDemo';
import { ZeroHuntDemo } from '@/components/NumberSystems/Eight/ZeroHuntDemo';

export const metadata: Metadata = {
  title: 'Why It Stops at Eight | Number Systems | MathAtlas',
  description:
    'Keep doubling and watch one law go at a time, hunt for two numbers whose product is nothing, and multiply sums of squares.',
};

export default function WhyItStopsAtEightPage() {
  return (
    <NumberSystemsPageLayout slug="why-it-stops-at-eight">
      <Opening title="Why It Stops at Eight">
        One part, two parts, four, eight. The machine that doubles numbers has no off switch, so sixteen parts are easy to make. What comes out can no longer be divided: two of these numbers can multiply to nothing, though neither is nothing. Is that bad luck, or could a cleverer rule have saved us?
      </Opening>

      <DemoSection title="The Doubling Machine" try="Start at one part and keep pressing “Double it”. Watch the green ticks go." demo={<DoublingDemo />} minHeight={1350}>
        <Prose>
          One rule makes every system from the one before it. A new number is a pair of old ones, and the star flips the signs of all imaginary parts.
        </Prose>
        <Formula>(a, b)(c, d) = (ac − d*b, da + bc*)</Formula>
        <Prose>
          Starting from the real numbers it gives the complex numbers, the quaternions, the octonions, and then systems with 16, 32 and 64 parts. It is named after Arthur Cayley and Leonard Dickson. Each step has a price, and the table above shows the machine finding it, by looking for numbers that break the law.
        </Prose>
      </DemoSection>

      <DemoSection title="Two Somethings Make Nothing" try="Choose two pairs of units whose product is 0. The four terms have to cancel." demo={<ZeroHuntDemo />} minHeight={1050}>
        <Prose>
          The numbers with sixteen parts are called sedenions. If xy = 0 while neither x nor y is 0, then you cannot divide by x: from xy = 0 you could not tell whether y was 0 or not. There are infinitely many such pairs, but they are thin on the ground. Numbers picked at random never find one, and it takes a search with a plan.
        </Prose>
        <Drawer title="How the zeros hang together">
          <p>The pairs in the demo are only the simplest ones. In 1998 Guillermo Moreno described all of them: the pairs of sedenions of size 1 with product 0 form a smooth space of 14 dimensions, which is a copy of G<sub>2</sub>, the group of symmetries of the octonions. The failure of one system has the shape of the symmetry of the one before.</p>
        </Drawer>
      </DemoSection>

      <DemoSection title="Sums of Squares" try="Look at 3 × 5 with three squares. Then switch to two, four and eight." demo={<SquareSumsDemo />} minHeight={850}>
        <Prose>
          The size of a complex number a + bi is √(a<sup>2</sup> + b<sup>2</sup>). That sizes multiply is the same thing as a rule for squares: a sum of two squares times a sum of two squares is again a sum of two squares. Quaternions do it for four and octonions for eight. If numbers with three parts had such sizes, there would be a rule for three squares. The failure of 3 × 5 = 15 rules out every such rule with whole numbers in it. That no other rule works either is part of the first theorem below.
        </Prose>
        <Formula>(a<sup>2</sup> + b<sup>2</sup>)(c<sup>2</sup> + d<sup>2</sup>) = (ac − bd)<sup>2</sup> + (ad + bc)<sup>2</sup></Formula>
        <Prose>
          That it cannot be done, and that eight is the end, has been proved in more than one sense. The statements are often mixed up. They are three different theorems.
        </Prose>
        <Result
          name="Hurwitz, 1898"
          statement={<>Suppose that numbers with n real parts can be multiplied, that the product respects sums and real multiples, that there is a 1, and that sizes multiply: |xy| = |x| |y| for the usual size. Then n is 1, 2, 4 or 8, and the system is ℝ, ℂ, ℍ or 𝕆.</>}
        ></Result>
        <Result
          name="Frobenius, 1877"
          statement={<>Suppose that numbers with n real parts can be multiplied and divided, that the product respects sums and real multiples, that there is a 1, and that the brackets never matter. Nothing is said about sizes. Then the system is ℝ, ℂ or ℍ.</>}
        ></Result>
        <Result
          name="Bott and Milnor, Kervaire, 1958"
          statement={<>Suppose that numbers with n real parts can be multiplied, the product respects sums and real multiples, and xy = 0 only if x or y is 0. No other law is asked for. Then n is 1, 2, 4 or 8.</>}
        ></Result>
        <Drawer title="Why the last one needs topology">
          <p>The third theorem allows any rule of multiplication, however strange, and there are endless different systems with 2, 4 and 8 parts that satisfy it. Only the number of parts is limited.</p>
          <p>If you can divide in n parts, then you can comb the hair on a sphere in n-dimensional space smoothly in n − 1 independent directions at every point. Raoul Bott and John Milnor, and independently Michel Kervaire, showed that this is possible only for the spheres in 1, 2, 4 and 8 dimensions. Frank Adams settled a stronger question in 1960. The proofs use the topology of high-dimensional spheres. No proof of the third theorem by algebra alone is known.</p>
        </Drawer>
      </DemoSection>

      <Takeaways points={[
        <>The doubling rule never stops, but laws do: order goes at 2, commuting at 4, moving brackets at 8, and division at 16.</>,
        <>Among the sedenions two numbers other than 0 can multiply to 0.</>,
        <>Three different theorems say that 1, 2, 4 and 8 are special. One is about sizes, one about brackets, and one about nothing but division.</>,
      ]}>
        <Link href="/number-systems/the-last-of-the-family" className={LINK}>The Last of the Family</Link> for the octonions, <ModuleLink href="/number-theory/sums-of-squares">Sums of Squares</ModuleLink> for which numbers are such sums, and <ModuleLink href="/topology/fixed-points">Fixed Points</ModuleLink> for combing a sphere.
      </Takeaways>
    </NumberSystemsPageLayout>
  );
}
