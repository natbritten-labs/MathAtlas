import React from 'react';
import type { Metadata } from 'next';
import { NumberTheoryPageLayout } from '@/components/NumberTheory/NumberTheoryPageLayout';
import { Closing, Drawer, Fact, LessonLink, Opening, Part } from '@/components/NumberTheory/shared/Part';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { EuclideanAlgorithmStepper } from '@/components/NumberTheory/Euclid/EuclideanAlgorithmStepper';
import { BezoutIdentityFinder } from '@/components/NumberTheory/Euclid/BezoutIdentityFinder';
import { GCDLCMRelationship } from '@/components/NumberTheory/Euclid/GCDLCMRelationship';
import { GCDGridVisualization } from '@/components/NumberTheory/Euclid/GCDGridVisualization';

export const metadata: Metadata = {
  title: 'Euclidean Algorithm, GCD, LCM and Bézout’s Identity | Number Theory | MathAtlas',
  description: 'Tile a rectangle with squares to find a greatest common divisor, measure water with two jugs, mesh two gears and look out over Euclid’s orchard.',
};

export default function EuclideanPage() {
  return (
    <NumberTheoryPageLayout slug="euclidean">
      <Opening title="The Euclidean Algorithm">
        You want to tile a floor with square tiles, all the same size, as large as possible, and without cutting any. The answer is the greatest common divisor of the two sides. Euclid’s way of finding it is about 2,300 years old, needs no factoring, and still runs inside almost every computer that shops or banks online.
      </Opening>

      <Part
        title="Squares in a Rectangle"
        intro={<>Drag the corner. The largest square that fits is cut off again and again, and each strip left over is treated the same way. The last and smallest square is the answer.</>}
        demo={<EuclideanAlgorithmStepper />}
        minHeight={780}
      >
        <Fact kind="Theorem" name="Euclid">
          If <em>a</em> = <em>qb</em> + <em>r</em>, then gcd(<em>a</em>, <em>b</em>) = gcd(<em>b</em>, <em>r</em>). Repeat until the remainder is 0, and the last divisor is the greatest common divisor.
        </Fact>
        <Drawer title="How long can it take?">
          <p>Neighbouring Fibonacci numbers are the worst case, because every division has quotient 1 and removes as little as it can. Gabriel Lamé used this in 1844 to show that the number of divisions is never more than five times the number of digits of the smaller number. For two 100-digit numbers that is at most 500 divisions. It was one of the first results on how fast a method runs.</p>
        </Drawer>
      </Part>

      <Part
        title="Two Jugs and a Tap"
        intro={<>One jug holds <em>a</em> litres, the other <em>b</em>, and neither has any marks. Fill, pour and empty them. Which amounts can you measure?</>}
        demo={<BezoutIdentityFinder />}
        minHeight={760}
      >
        <Fact kind="Theorem" name="Bézout’s identity">
          For any whole numbers <em>a</em> and <em>b</em> there are whole numbers <em>x</em> and <em>y</em> with <em>ax</em> + <em>by</em> = gcd(<em>a</em>, <em>b</em>). The numbers of the form <em>ax</em> + <em>by</em> are exactly the multiples of the gcd.
        </Fact>
      </Part>

      <Part
        title="When Two Gears Meet Again"
        intro={<>A tooth on each gear is marked. Turn them until the marks touch once more. How many teeth have gone by?</>}
        demo={<GCDLCMRelationship />}
        minHeight={720}
      >
        <Fact kind="Result">
          gcd(<em>a</em>, <em>b</em>) × lcm(<em>a</em>, <em>b</em>) = <em>a</em> × <em>b</em>. For each prime, the gcd takes the smaller of the two exponents and the lcm the larger, so together they use both.
        </Fact>
      </Part>

      <Part
        title="Euclid’s Orchard"
        intro={<>A tree stands at every whole point. From the corner, some are hidden exactly behind others. Drag your line of sight across the orchard.</>}
        demo={<GCDGridVisualization />}
        minHeight={760}
      >
        <Fact kind="Theorem" name="Mertens, 1874">
          The chance that two whole numbers have no common factor, picked from 1 to <em>N</em>, tends to 6 ⁄ π² ≈ 0.6079 as <em>N</em> grows.
        </Fact>
        <Drawer title="Where π comes from">
          <p>Two numbers are both even with chance 1 ⁄ 4, both multiples of 3 with chance 1 ⁄ 9, and in general both multiples of <em>p</em> with chance 1 ⁄ <em>p</em>². Avoiding all of these at once has chance (1 − 1 ⁄ 4)(1 − 1 ⁄ 9)(1 − 1 ⁄ 25)⋯. Euler showed that this product is one over 1 + 1 ⁄ 4 + 1 ⁄ 9 + 1 ⁄ 16 + ⋯, a sum he had found in 1734 to be π² ⁄ 6.</p>
        </Drawer>
      </Part>

      <Closing
        points={[
          'Replacing the larger number by a remainder never changes the greatest common divisor.',
          'The number of divisions is at most five times the number of digits of the smaller number.',
          'Combinations ax + by reach the multiples of the gcd and nothing else.',
          'About 61% of pairs of whole numbers have no factor in common.',
        ]}
      >
        <LessonLink slug="continued-fractions">Continued Fractions</LessonLink> for what the quotients mean, <LessonLink slug="chinese-remainders">The Chinese Remainder Theorem</LessonLink> for a use of Bézout’s identity, <ModuleLink href="/algorithms/what-is-an-algorithm">What Is an Algorithm?</ModuleLink> for a map of how long Euclid takes, and <ModuleLink href="/cryptography/rsa">RSA</ModuleLink> for the same method guarding messages.
      </Closing>
    </NumberTheoryPageLayout>
  );
}
