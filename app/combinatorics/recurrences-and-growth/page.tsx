import React from 'react';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula } from '@/components/ProofTechniques/shared/Proof';
import { CombinatoricsPageLayout } from '@/components/Combinatorics/CombinatoricsPageLayout';
import { Closing, DemoSection, Drawer, LessonLink, Opening, Prose, Result } from '@/components/Combinatorics/shared/Lesson';
import { RecurrenceRoots } from '@/components/Combinatorics/Recurrences/RecurrenceRoots';
import { TileTheStrip } from '@/components/Combinatorics/Recurrences/TileTheStrip';
import { CauchyCircle } from '@/components/Combinatorics/Recurrences/CauchyCircle';

export default function RecurrencesAndGrowthPage() {
  return (
    <CombinatoricsPageLayout slug="recurrences-and-growth">
      <Opening title="Recurrences and Growth">
        Many counts are built from smaller counts of the same kind: take one piece off, and what is left is the same problem again. Such a rule looks like it only steps forward one term at a time. Hidden in it are a few fixed numbers that know the whole future.
      </Opening>

      <DemoSection title="Two Numbers Behind a Sequence" try="Drag a root round the plane. Push it over the dashed circle, or down onto the axis." demo={<RecurrenceRoots />} minHeight={960}>
        <Prose>
          Suppose every term is a fixed mix of the two before it. Try a(n) = r<sup>n</sup>. It works exactly when r<sup>2</sup> = c<sub>1</sub> r + c<sub>2</sub>, an equation with two roots, r and s. All other solutions are mixtures of these two.
        </Prose>
        <Result name="linear recurrences of order two">
          If r and s are different roots of x<sup>2</sup> = c<sub>1</sub>x + c<sub>2</sub>, then every sequence with a(n) = c<sub>1</sub>a(n − 1) + c<sub>2</sub>a(n − 2) has the form A r<sup>n</sup> + B s<sup>n</sup>.
        </Result>
        <Prose>
          For the Fibonacci numbers the roots are 1.618… and −0.618…, and powers of the second fade away so fast that the nth Fibonacci number is simply the nearest whole number to 1.618…<sup>n</sup> / √5. Roots off the axis turn as well as stretch, and the sequence swings.
        </Prose>
      </DemoSection>

      <DemoSection title="Your Own Tiles" try="Give yourself more kinds of tile, or take one away, and see which strips can be covered." demo={<TileTheStrip />} minHeight={1100}>
        <Prose>
          With tiles of length one and two the counts are Fibonacci numbers. The Indian scholar Hemachandra found them around 1150 while counting rhythms of short and long syllables, half a century before Fibonacci’s rabbits. Every covering ends in a last tile, so the
          coverings sort themselves into groups, and each group is a shorter strip with that tile put on.
        </Prose>
        <Prose>
          The growth rate x is the positive number at which the shares c<sub>1</sub>/x + c<sub>2</sub>/x<sup>2</sup> + c<sub>3</sub>/x<sup>3</sup> + … add up to exactly 1. The same shares have a second meaning: they are how often each length turns up in a long random strip.
        </Prose>
      </DemoSection>

      <DemoSection title="One Coefficient, Once Round" try="Change the radius. Then push the circle past a cross and see what the average loses." demo={<CauchyCircle />} minHeight={1080}>
        <Prose>
          A function keeps all its coefficients mixed together. To pull out number n, divide by z<sup>n</sup> and walk once round a circle about 0. Every other term turns a whole number of times on the way and cancels itself out. Only the one you want stands still.
        </Prose>
        <Formula>
          a<sub>n</sub> = the average of f(z) / z<sup>n</sup> over a circle around 0
        </Formula>
        <Drawer title="From an average to an estimate">
          <p>
            This is Cauchy’s formula, and it turns counting into a question about size. The average can be no larger than the largest value on the circle, so any radius gives an upper bound for a<sub>n</sub>, and the best radius gives a good one.
          </p>
          <p>
            For e<sup>z</sup> the best radius is n, which leads to n! being close to n<sup>n</sup>e<sup>−n</sup> √(2πn), Stirling’s formula. Hardy and Ramanujan applied the same idea to partitions in 1918, choosing the circle with great care, because there every point at
            distance 1 with a rational angle is singular. Hans Rademacher turned their estimate into an exact formula in 1937.
          </p>
        </Drawer>
      </DemoSection>

      <Closing
        points={[
          'A recurrence of order two is governed by two numbers. The one further from zero wins in the end.',
          'Taking the last piece off an object is the quickest way to find a recurrence.',
          'Every coefficient is an average round a circle, whichever circle you take, up to the nearest singularity.',
          'What a function does near its closest singularity decides how its coefficients grow.',
        ]}
      >
        <LessonLink slug="generating-functions">Generating Functions</LessonLink> for the functions used here, <LessonLink slug="tilings">Random Tilings</LessonLink> for what happens in two dimensions, and <ModuleLink href="/complex-analysis">Complex Analysis</ModuleLink> for
        integrals round singularities.
      </Closing>
    </CombinatoricsPageLayout>
  );
}
