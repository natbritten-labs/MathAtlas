import React from 'react';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula } from '@/components/ProofTechniques/shared/Proof';
import { CombinatoricsPageLayout } from '@/components/Combinatorics/CombinatoricsPageLayout';
import { Closing, DemoSection, Drawer, LessonLink, Opening, Prose, Result } from '@/components/Combinatorics/shared/Lesson';
import { CityRoutes } from '@/components/Combinatorics/Combinations/CityRoutes';
import { PascalTriangleDemo } from '@/components/Combinatorics/Combinations/PascalTriangleDemo';
import { BinomialTheoremDemo } from '@/components/Combinatorics/Combinations/BinomialTheoremDemo';

export default function CombinationsPage() {
  return (
    <CombinatoricsPageLayout slug="combinations">
      <Opening title="Combinations and Pascal’s Triangle">
        In how many ways can you choose k things out of n, if their order does not matter? The answer, C(n, k), turns up in city streets, in the powers of a sum, and in a triangle of numbers with a pattern inside it that never ends.
      </Opening>

      <DemoSection title="Routes Through a City" try="Tap a corner to close it, or drag from the start to walk a route. Then send the walkers." demo={<CityRoutes />} minHeight={980}>
        <Prose>
          Count the ways to reach each corner and write the number on it. You can only have come from the corner before or the corner below, so the numbers add. With every corner open they are the entries of Pascal’s triangle.
        </Prose>
        <Formula>
          C(n, k) = n! / (k! (n − k)!) &nbsp;&nbsp;and&nbsp;&nbsp; C(n, k) = C(n − 1, k − 1) + C(n − 1, k)
        </Formula>
        <Prose>
          The first formula comes from <LessonLink slug="counting-principles">dividing</LessonLink>: pick k things in order in n × (n − 1) × … ways, then divide by the k! orders of each choice. The second asks one question of the last thing in the list: was it chosen or
          not? Once streets are closed, the first formula is lost and the second still works.
        </Prose>
      </DemoSection>

      <DemoSection title="Falling into Pascal’s Triangle" try="Drag, zoom and change the prime. Then go to a row in the billions and look around." demo={<PascalTriangleDemo />} minHeight={1080}>
        <Prose>
          Colour each entry by its remainder after division by 2 and Sierpiński’s triangle appears. It has no smallest or largest scale, so row 1,073,741,824 looks like row 4. The colours down there were not found by adding up a billion rows. They come from the
          digits of n and k alone.
        </Prose>
        <Result
          name="Edouard Lucas, 1878"
          proof={
            <p>
              Put n beads into rings of p, with n<sub>0</sub> beads left over, and turn each ring by one place. Choices of k beads that are not fixed fall into groups of p, so they do not affect the remainder. A choice that is fixed takes whole rings and some of the loose
              beads. So C(n, k) leaves the same remainder as C(⌊n/p⌋, ⌊k/p⌋) × C(n<sub>0</sub>, k<sub>0</sub>). Repeat with the smaller numbers until the digits run out.
            </p>
          }
        >
          For a prime p, C(n, k) leaves the same remainder as the product of the C(n<sub>i</sub>, k<sub>i</sub>), where n<sub>i</sub> and k<sub>i</sub> are the digits of n and k in base p.
        </Result>
        <Prose>
          A single digit of k larger than the digit of n above it makes the product 0. That is why the triangle is mostly holes: far down, almost every entry is divisible by p. Fractals like this one have a <ModuleLink href="/fractals/fractal-geometry">geometry of their own</ModuleLink>.
        </Prose>
      </DemoSection>

      <DemoSection title="A Cube Cut Three Times" try="Move the cut, pull the pieces apart, and pick a term to light the pieces it counts." demo={<BinomialTheoremDemo />} minHeight={900}>
        <Prose>
          Cut a cube of side a + b once in each direction. In every direction a piece takes either the a part or the b part, so the pieces are the eight words of three letters. Those with one b have the same volume, a<sup>2</sup>b, and there are three of them. Isaac
          Newton later found what replaces C(n, k) when n is not a whole number, but for whole powers the theorem is only this picture.
        </Prose>
        <Formula>
          (a + b)<sup>n</sup> = Σ C(n, k) a<sup>n−k</sup> b<sup>k</sup>
        </Formula>
        <Drawer title="Two sums in one line">
          <p>
            Put a = b = 1. The right-hand side becomes the sum of row n, and the left-hand side 2<sup>n</sup>: a set of n things has 2<sup>n</sup> subsets in all. Put a = 1 and b = −1 and the left side is 0 for n ≥ 1, so a set has as many subsets of even size as of odd size.
          </p>
          <p>
            The second fact also has a proof with no algebra. Choose one member of the set. Take it out of a subset if it is there, and put it in if it is not. That pairs every even subset with an odd one. Pairings of this sort are the subject of{' '}
            <LessonLink slug="identities">Identities and Why They Hold</LessonLink>.
          </p>
        </Drawer>
      </DemoSection>

      <Closing
        points={[
          'C(n, k) counts the ways to choose k things from n, and also the shortest routes across a grid.',
          'Each entry of Pascal’s triangle is the sum of the two above it, because the last thing is either chosen or not.',
          'Modulo a prime, the entry depends only on the digits of n and k, which is why the pattern repeats at every scale.',
          'The binomial theorem sorts the 2ⁿ words in a and b by how many letters b they have.',
        ]}
      >
        <ModuleLink href="/probability">Probability</ModuleLink> for the bell curve in a row of the triangle, <ModuleLink href="/number-theory">Number Theory</ModuleLink> for arithmetic with remainders, and{' '}
        <LessonLink slug="catalan-numbers">Catalan Numbers</LessonLink> for routes that keep to one side of the diagonal.
      </Closing>
    </CombinatoricsPageLayout>
  );
}
