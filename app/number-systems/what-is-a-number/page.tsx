import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula } from '@/components/ProofTechniques/shared/Proof';
import { NumberSystemsPageLayout } from '@/components/NumberSystems/NumberSystemsPageLayout';
import { DemoSection, Drawer, LINK, Opening, Prose, Result, Takeaways } from '@/components/NumberSystems/shared/DemoSection';
import { EquationMapDemo } from '@/components/NumberSystems/Tower/EquationMapDemo';
import { NumberTowerDemo } from '@/components/NumberSystems/Tower/NumberTowerDemo';
import { WithoutCountingDemo } from '@/components/NumberSystems/Tower/WithoutCountingDemo';

export const metadata: Metadata = {
  title: 'What Is a Number? | Number Systems | MathAtlas',
  description:
    'Climb a tower of number systems with a wish in hand, find the smallest home of every quadratic equation, and compare two herds without counting.',
};

export default function WhatIsANumberPage() {
  return (
    <NumberSystemsPageLayout slug="what-is-a-number">
      <Opening title="What Is a Number?">
        You can hold three apples. Nobody has ever held minus three apples, the square root of two apples, or i apples. Yet we call all of these numbers, and they work. So what makes something a number, and who decides?
      </Opening>

      <DemoSection title="A Tower of Numbers" try="Press “Next wish” and watch the tower change colour. Then tap a system and ask it why." demo={<NumberTowerDemo />} minHeight={1100}>
        <Prose>
          There is no official definition of “number”. What there is instead is a family of systems, each made because the one before could not do something. Going up the tower you gain solutions, and from the complex numbers on you also lose laws. No system has everything.
        </Prose>
        <Prose>
          Not every system stands on the main line. A clock face has numbers that you can add and multiply, and yet nothing there is larger than anything else. The 5-adic numbers fill the gaps between the fractions in a way that has nothing to do with a line. The surreal numbers hold all the real ones and more, so many more that they are too large to be a set.
        </Prose>
        <Formula>ℕ → ℤ → ℚ → ℝ → ℂ → ℍ → 𝕆</Formula>
        <Prose>
          The arrows are copies. Strictly speaking the whole number 2, the fraction 2/1 and the real number 2.000… are built in different ways, and each system holds an exact copy of the one before it. In daily use nobody minds, and nobody should.
        </Prose>
      </DemoSection>

      <DemoSection title="Which Numbers Does an Equation Need?" try="Drag the white square over the map. Then change a and watch the green squares multiply." demo={<EquationMapDemo />} minHeight={1150}>
        <Prose>
          Each square is an equation ax<sup>2</sup> + bx + c = 0 with whole numbers in it. Its colour is the first system that has a solution. Below the white curve the solutions are real. Above it they have left the line, and they stand as a pair, one above the other.
        </Prose>
        <Result
          name="where a quadratic equation is solved"
          statement={<>Let a, b and c be whole numbers with a ≠ 0, and let D = b<sup>2</sup> − 4ac. If D is a square of a whole number, the solutions are fractions. If D is positive and not a square, they are real numbers but not fractions. If D is negative, they are complex and not real.</>}
        >
          <p>Multiply the equation by 4a and add b<sup>2</sup> − 4ac to both sides. It becomes (2ax + b)<sup>2</sup> = D. So x = (−b + s)/2a, where s is a number whose square is D.</p>
          <p>If x is a fraction then so is s = 2ax + b, and a fraction whose square is a whole number must be a whole number itself. So x is a fraction exactly when D is the square of a whole number. If D is negative, no real s will do, since the square of a real number is never negative.</p>
        </Result>
        <Prose>
          With higher powers of x the complex numbers still suffice, whatever the equation. That is a much deeper fact, and <Link href="/number-systems/every-polynomial-has-a-root" className={LINK}>Every Polynomial Has a Root</Link> shows it at work.
        </Prose>
      </DemoSection>

      <DemoSection title="More, Fewer or the Same?" try="Guess which crowd is larger. Then pair them off." demo={<WithoutCountingDemo />} minHeight={720}>
        <Prose>
          Before “seventeen” there was “as many as”. A notch for each sheep or a pebble for each jar needs no names for numbers. All it needs is that you pair things off and see what is left.
        </Prose>
        <Drawer title="From pairing to a definition">
          <p>In 1884 Gottlob Frege tried to say what the number of a crowd is without using numbers, by way of all the crowds that can be paired off with it. The idea of comparing by pairs goes back to David Hume, and Georg Cantor used it to compare infinite collections.</p>
          <p>Pairing even works where counting never ends. There are as many even numbers as whole numbers, since n can be paired with 2n and nothing is left over. <ModuleLink href="/set-theory/infinite-sets">Infinite Sets</ModuleLink> takes that further.</p>
        </Drawer>
      </DemoSection>

      <Takeaways points={[
        <>A new kind of number is made when the old ones cannot grant a wish. What makes it worthy of the name is that it can be calculated with.</>,
        <>Every system further up the main line than the real numbers has given up a law. The complex numbers cannot be put in order, and the quaternions depend on the order of the factors.</>,
        <>The systems in the tower are copied into each other, one inside the next. Clocks, 5-adic numbers and surreal numbers stand beside the main line.</>,
      ]}>
        <Link href="/number-systems/writing-numbers-down" className={LINK}>Writing Numbers Down</Link> for what people made of them, <Link href="/number-systems/starting-from-one-rule" className={LINK}>Starting from One Rule</Link> for the counting numbers from scratch, and <ModuleLink href="/rings-and-fields/ring-fundamentals">Ring Fundamentals</ModuleLink> for systems described by their laws alone.
      </Takeaways>
    </NumberSystemsPageLayout>
  );
}
