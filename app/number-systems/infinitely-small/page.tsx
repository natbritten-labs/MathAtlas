import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula } from '@/components/ProofTechniques/shared/Proof';
import { NumberSystemsPageLayout } from '@/components/NumberSystems/NumberSystemsPageLayout';
import { DemoSection, Drawer, LINK, Opening, Prose, Result, Takeaways } from '@/components/NumberSystems/shared/DemoSection';
import { DualDemo } from '@/components/NumberSystems/Small/DualDemo';
import { InfiniteNDemo } from '@/components/NumberSystems/Small/InfiniteNDemo';
import { ThreePlanesDemo } from '@/components/NumberSystems/Small/ThreePlanesDemo';

export const metadata: Metadata = {
  title: 'Infinitely Small | Number Systems | MathAtlas',
  description:
    'Let a number whose square is zero do your calculus, turn, slide and squeeze three planes, and look at infinite numbers through a microscope.',
};

export default function InfinitelySmallPage() {
  return (
    <NumberSystemsPageLayout slug="infinitely-small">
            <Opening title="Infinitely Small">
              Newton and Leibniz calculated with quantities that were smaller than anything, but not zero. It worked, and nobody could say what they were. On the real line there is no such number. But who says that you have to stay on the line? Here are two ways to have them after all.
            </Opening>

            <DemoSection title="Let ε Do Your Calculus" try="Move x along the curve and read the number in front of ε. Then look closer." demo={<DualDemo />} minHeight={1300}>
              <Prose>
                Add to the real numbers one new number ε, which is not 0 but whose square is 0. Every number now has the form a + bε. Put x + ε into a formula and multiply out. Whatever contains ε<sup>2</sup> is gone. What is left in front of ε is the slope of the curve.
              </Prose>
              <Result
                name="why it is the slope"
                statement={<>For every polynomial f and all real x and b, f(x + bε) = f(x) + b f′(x) ε.</>}
              >
                <p>For powers, (x + bε)<sup>n</sup> = x<sup>n</sup> + nx<sup>n−1</sup>bε, since all further terms contain ε<sup>2</sup>. Multiply by coefficients and add, and you have it for every polynomial.</p>
                <p>For other functions, such as the sine, one takes the formula as the definition of f(x + bε). The product rule and the chain rule then come out by themselves.</p>
              </Result>
              <Drawer title="This is how machines take derivatives">
                <p>The method is called automatic differentiation. A program runs once on pairs (value, slope) in place of numbers, and at the end the slope is there, exact up to ordinary rounding. R. E. Wengert described it in 1964. William Clifford had introduced dual numbers in 1873, for the geometry of moving bodies. The training of neural networks uses a relative of the method that works from the end of the calculation backwards.</p>
              </Drawer>
              <Prose>
                There is a price. You cannot divide by ε, so these numbers are no field. An ε whose square is 0 is good for slopes, but it is not the infinitely small number of Leibniz, which had a square, only a much smaller one.
              </Prose>
            </DemoSection>

            <DemoSection title="Turn, Slide, Squeeze" try="Press Play and compare what the three planes do to the same house." demo={<ThreePlanesDemo />} minHeight={900}>
              <Prose>
                The dual numbers are the middle one of three siblings. If the square of the new number is −1, multiplying by a number of size 1 turns the plane. If it is 0, the plane slides along itself. If it is 1, the plane is squeezed in one direction and stretched in the other.
              </Prose>
              <Formula>i<sup>2</sup> = −1,  ε<sup>2</sup> = 0,  j<sup>2</sup> = 1</Formula>
            </DemoSection>

            <DemoSection title="An Infinite Number and Its Inverse" try="Compare 1/N with 1/N². Then compare N² with 100N, and see from where on the order holds." demo={<InfiniteNDemo />} minHeight={1350}>
              <Prose>
                The second way keeps division. Think of a number N that is larger than 1, 2, 3 and every other whole number. Then 1/N is positive and smaller than every fraction, and its square is smaller still. To find out something about N, look at n = 1, 2, 3 and so on. What is true from some n on is true for N.
              </Prose>
              <Result
                kind="Theorem"
                name="Jerzy Łoś, 1955, and Abraham Robinson, 1961"
                label="How it is built"
                statement={<>There is an ordered field that contains the real numbers and infinite numbers, in which every statement about real numbers in the first-order language of arithmetic and order, with names for all real functions and sets, holds exactly when it holds for the real numbers.</>}
              >
                <p>Take all sequences of real numbers. Call two of them equal if they agree at “most” places. What counts as most is fixed by an ultrafilter: of any set of places and its complement, exactly one is large, a set that contains a large one is large, two large sets overlap in a large set, and no finite set is large. The number N is the sequence 1, 2, 3, …</p>
                <p>Different ultrafilters may give different systems. If one assumes the continuum hypothesis, all of those built from sequences in this way have the same shape as ordered fields.</p>
              </Result>
              <Drawer title="Was Leibniz right, then?">
                <p>His rules can be made rigorous, which hardly anyone had expected any more. In the nineteenth century calculus had been rebuilt on limits, without any infinitely small numbers. In 1961 Robinson showed that they can come back. Every theorem about real numbers that is proved with their help also has a proof without them, so it is a matter of taste and of convenience. Edwin Hewitt had given such numbers the name hyperreal in 1948.</p>
              </Drawer>
            </DemoSection>

            <Takeaways points={[
              <>With ε<sup>2</sup> = 0, one run through a formula gives its value and its slope together.</>,
              <>What the square of the new number is decides whether a plane turns, slides or squeezes.</>,
              <>Hyperreal numbers have infinite and infinitely small members with all the usual laws. To build them you need a choice that nobody can write down.</>,
            ]}>
              <Link href="/number-systems/surreal-numbers" className={LINK}>Surreal Numbers</Link> for a third way, <Link href="/number-systems/the-square-root-of-minus-one" className={LINK}>The Square Root of Minus One</Link> for the choice of i<sup>2</sup>, <ModuleLink href="/differential-calculus/the-derivative">The Derivative</ModuleLink> and <ModuleLink href="/differential-calculus/limits">Limits</ModuleLink> for the usual road to calculus, and <ModuleLink href="/relativity/lorentz">Lorentz Transformations</ModuleLink> for squeezing at work.
            </Takeaways>
    </NumberSystemsPageLayout>
  );
}
