import React from 'react';
import type { Metadata } from 'next';
import { NumberTheoryPageLayout } from '@/components/NumberTheory/NumberTheoryPageLayout';
import { Closing, Drawer, Fact, LessonLink, Opening, Part, Prose } from '@/components/NumberTheory/shared/Part';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { EulerTotientExplorer } from '@/components/NumberTheory/Multiplicative/EulerTotientExplorer';
import { MultiplicativeFunctionPlotter } from '@/components/NumberTheory/Multiplicative/MultiplicativeFunctionPlotter';
import { MobiusInversionDemo } from '@/components/NumberTheory/Multiplicative/MobiusInversionDemo';

export const metadata: Metadata = {
  title: 'Euler’s Totient, Multiplicative Functions and Möbius Inversion | Number Theory | MathAtlas',
  description: 'Sort fractions into rings to see Euler’s totient, design a multiplicative function of your own and discover the Möbius function by switching lamps.',
};

export default function MultiplicativePage() {
  return (
    <NumberTheoryPageLayout slug="multiplicative">
      <Opening title="Multiplicative Functions">
        How many divisors does a number have? What do they add up to? How many smaller numbers share no factor with it? The answers leap about wildly from one number to the next. Yet all of them follow one simple rule: work out the answer for each prime power in the number, then multiply.
      </Opening>

      <Part
        title="Fractions Sorted into Rings"
        intro={<>Write out all fractions with bottom <em>n</em> and cancel each one as far as it goes. Each bottom that appears gets a ring. The outer ring holds those that would not cancel, and their number is Euler’s φ(<em>n</em>).</>}
        demo={<EulerTotientExplorer />}
        minHeight={900}
      >
        <Fact kind="Theorem" name="Euler and Gauss">
          φ(<em>n</em>) = <em>n</em> (1 − 1 ⁄ <em>p</em><sub>1</sub>)(1 − 1 ⁄ <em>p</em><sub>2</sub>)⋯ over the different primes dividing <em>n</em>. Adding φ(<em>d</em>) over all divisors <em>d</em> of <em>n</em> gives <em>n</em>.
        </Fact>
      </Part>

      <Part
        title="Values at Prime Powers Decide Everything"
        intro={<>Pick a function, or type its value at <em>p<sup>k</sup></em> and make a new one. Drag along the plot to see any value taken apart.</>}
        demo={<MultiplicativeFunctionPlotter />}
        minHeight={900}
      >
        <Fact kind="Definition">
          A function <em>f</em> is multiplicative if <em>f</em>(1) = 1 and <em>f</em>(<em>ab</em>) = <em>f</em>(<em>a</em>) <em>f</em>(<em>b</em>) whenever <em>a</em> and <em>b</em> have no common factor.
        </Fact>
        <Drawer title="Why counting coprime numbers is multiplicative">
          <p>Take two clocks with no common factor, <em>a</em> and <em>b</em>. By the Chinese remainder theorem each number below <em>ab</em> is a pair of remainders, and each pair occurs once. The number has no factor in common with <em>ab</em> exactly when both remainders are free of common factors with their clocks. That gives φ(<em>a</em>) choices for the first and φ(<em>b</em>) for the second.</p>
        </Drawer>
      </Part>

      <Part
        title="Forty-Eight Lamps"
        intro={<>Button <em>k</em> adds one unit of light to every <em>k</em>-th lamp. Button 1 has been pressed, so all are lit. Put out everything except lamp 1. You will need buttons that take light away too.</>}
        demo={<MobiusInversionDemo />}
        minHeight={820}
      >
        <Fact kind="Theorem" name="Möbius inversion">
          If <em>g</em>(<em>n</em>) = Σ <em>f</em>(<em>d</em>) over the divisors <em>d</em> of <em>n</em>, then <em>f</em>(<em>n</em>) = Σ μ(<em>n</em> ⁄ <em>d</em>) <em>g</em>(<em>d</em>).
        </Fact>
        <Prose>
          August Möbius introduced his function in 1832. It turns up wherever things have been counted several times and the extra copies have to be taken off again: in counting necklaces, irreducible polynomials and numbers without square factors.
        </Prose>
      </Part>

      <Closing
        points={[
          'A multiplicative function is fixed by its values at prime powers.',
          'Euler’s φ counts the fractions with a given bottom that cannot be cancelled.',
          'The φ’s of the divisors of n add up to n.',
          'The Möbius function undoes a sum over divisors.',
        ]}
      >
        <LessonLink slug="chinese-remainders">The Chinese Remainder Theorem</LessonLink> for why the parts are independent, <LessonLink slug="zeta-function">The Zeta Function</LessonLink> for turning these functions into series, <ModuleLink href="/combinatorics/inclusion-exclusion">Inclusion–Exclusion</ModuleLink> for the same bookkeeping with sets, and <ModuleLink href="/riemann-hypothesis/disguises">Disguises</ModuleLink> for what the Möbius function says about primes.
      </Closing>
    </NumberTheoryPageLayout>
  );
}
