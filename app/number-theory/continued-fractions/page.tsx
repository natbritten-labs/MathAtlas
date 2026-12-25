import React from 'react';
import type { Metadata } from 'next';
import { NumberTheoryPageLayout } from '@/components/NumberTheory/NumberTheoryPageLayout';
import { Closing, Drawer, Fact, LessonLink, Opening, Part, Prose } from '@/components/NumberTheory/shared/Part';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ContinuedFractionBuilder } from '@/components/NumberTheory/Fractions/ContinuedFractionBuilder';
import { KeepingInStep } from '@/components/NumberTheory/Fractions/KeepingInStep';
import { PellEquationSolver } from '@/components/NumberTheory/Fractions/PellEquationSolver';
import { CattleOfTheSun } from '@/components/NumberTheory/Fractions/CattleOfTheSun';

export const metadata: Metadata = {
  title: 'Continued Fractions and Pell’s Equation | Number Theory | MathAtlas',
  description: 'Unfold π, e and square roots into nested fractions, design a calendar, solve Pell’s equation by an ancient Indian method and count Archimedes’ cattle to the last digit.',
};

export default function ContinuedFractionsPage() {
  return (
    <NumberTheoryPageLayout slug="continued-fractions">
      <Opening title="Continued Fractions and Pell’s Equation">
        π is 3 and a bit. Turn the bit upside down and you get 7 and a bit. Do that again and you get 15 and a bit. The whole numbers 3, 7, 15, 1, 292, … describe π without any choice of base. Cut the list short and you have an excellent fraction: 22 / 7, then 333 / 106, then 355 / 113. The same process sets calendars, builds planetariums and solves an equation that Archimedes hid in a poem about cattle.
      </Opening>

      <Part
        title="Unfold a Number"
        intro={<>Take off the whole part, turn over what is left and repeat. Cut the fraction at any level to see how close it comes. Try the golden ratio, which is the hardest number to pin down.</>}
        demo={<ContinuedFractionBuilder />}
        minHeight={940}
      >
        <Fact kind="Theorem" name="Best approximations">
          If <em>p</em> / <em>q</em> is a convergent of <em>x</em>, then |<em>x</em> − <em>p</em> / <em>q</em>| &lt; 1 / <em>q</em><sup>2</sup>, and no fraction with a smaller bottom is closer to <em>x</em>.
        </Fact>
        <Prose>
          The list ends exactly when the number is a fraction. Lagrange proved in 1770 that it repeats for ever exactly when the number is irrational and solves a quadratic equation with whole coefficients. Nobody has found a pattern in the list for π.
        </Prose>
      </Part>

      <Part
        title="Design a Calendar"
        intro={<>A year is not a whole number of days, and it is not a whole number of months either. Which short cycle keeps them in step? The same question decides how many keys a piano has and how many teeth a gear needs.</>}
        demo={<KeepingInStep />}
        minHeight={820}
      />

      <Part
        title="Pell’s Equation"
        intro={<>Find whole numbers with <em>x</em><sup>2</sup> − <em>dy</em><sup>2</sup> = 1. For <em>d</em> = 60 the smallest answer is 31 and 4. For <em>d</em> = 61 it has ten digits. Step through a method that Indian mathematicians used centuries before the question reached Europe.</>}
        demo={<PellEquationSolver />}
        minHeight={1080}
      >
        <Fact kind="Theorem" name="Lagrange 1768">
          If <em>d</em> &gt; 0 is not a square, then <em>x</em><sup>2</sup> − <em>dy</em><sup>2</sup> = 1 has infinitely many whole solutions. All of the positive ones are powers of the smallest: (<em>x</em> + <em>y</em>√<em>d</em>)<sup><em>n</em></sup> for <em>n</em> = 1, 2, 3, …
        </Fact>
        <Drawer title="How the cyclic method works">
          <p>Suppose <em>a</em><sup>2</sup> − <em>db</em><sup>2</sup> = <em>k</em>. For any <em>m</em> it is also true that <em>m</em><sup>2</sup> − <em>d</em> · 1<sup>2</sup> = <em>m</em><sup>2</sup> − <em>d</em>. Brahmagupta’s identity combines the two into (<em>am</em> + <em>db</em>)<sup>2</sup> − <em>d</em>(<em>a</em> + <em>bm</em>)<sup>2</sup> = <em>k</em>(<em>m</em><sup>2</sup> − <em>d</em>).</p>
          <p>Choose <em>m</em> so that <em>k</em> divides <em>a</em> + <em>bm</em>, with <em>m</em><sup>2</sup> as close to <em>d</em> as possible. Then everything can be divided by <em>k</em>, and you have a new triple with the smaller number (<em>m</em><sup>2</sup> − <em>d</em>) / <em>k</em> at the end. Repeat until it is 1.</p>
          <p>The name Pell is a mistake of Euler’s. John Pell had little to do with the equation. William Brouncker solved it in answer to Fermat’s challenge.</p>
        </Drawer>
      </Part>

      <Part
        title="The Cattle of the Sun"
        intro={<>In a poem addressed to Eratosthenes, Archimedes asks for the number of the Sun god’s cattle: four colours, bulls and cows, and nine conditions. The first seven are easy. The last two lead to Pell’s equation, and here is the whole answer.</>}
        demo={<CattleOfTheSun />}
        minHeight={1000}
      >
        <Prose>
          A herd of this size would not fit in the observable universe. Whether Archimedes knew how large the answer is, nobody can say. The poem was found in a library in Wolfenbüttel by Gotthold Ephraim Lessing, who published it in 1773.
        </Prose>
      </Part>

      <Closing
        points={[
          'A continued fraction lists whole numbers that describe a number exactly.',
          'Cutting it before a large term gives a fraction that is unusually good.',
          'Good calendars, tunings and gear trains come from convergents.',
          'The continued fraction of √d solves Pell’s equation, sometimes with enormous numbers.',
        ]}
      >
        <LessonLink slug="euclidean">The Euclidean Algorithm</LessonLink> for the same steps on whole numbers, <ModuleLink href="/diophantine-approximation">Diophantine Approximation</ModuleLink> for how well numbers can be approximated, <ModuleLink href="/billiards">Billiards</ModuleLink> for another place where rational and irrational part ways, and <ModuleLink href="/computational-complexity">Computational Complexity</ModuleLink> for what long answers cost.
      </Closing>
    </NumberTheoryPageLayout>
  );
}
