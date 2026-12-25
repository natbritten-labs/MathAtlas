import React from 'react';
import type { Metadata } from 'next';
import { NumberTheoryPageLayout } from '@/components/NumberTheory/NumberTheoryPageLayout';
import { Closing, Drawer, Fact, LessonLink, Opening, Part, Prose } from '@/components/NumberTheory/shared/Part';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { QuadraticResidueGrid } from '@/components/NumberTheory/Reciprocity/QuadraticResidueGrid';
import { QuadraticReciprocityVisualizer } from '@/components/NumberTheory/Reciprocity/QuadraticReciprocityVisualizer';
import { EisensteinsPoints } from '@/components/NumberTheory/Reciprocity/EisensteinsPoints';
import { ThreeDeals } from '@/components/NumberTheory/Reciprocity/ThreeDeals';

export const metadata: Metadata = {
  title: 'Quadratic Residues and Quadratic Reciprocity | Number Theory | MathAtlas',
  description: 'Find the squares on a clock, read quadratic reciprocity off a table of primes, and see two proofs: Eisenstein’s grid of points and Zolotarev’s three deals of cards.',
};

export default function QuadraticResiduesPage() {
  return (
    <NumberTheoryPageLayout slug="quadratic-residues">
      <Opening title="Quadratic Reciprocity">
        On a clock of 7 hours, 2 is a square, because 3 × 3 = 9 is 2 o’clock. The number 3 is not a square there. Now take two odd primes. Is the first a square on the clock of the second? Is the second a square on the clock of the first? The two clocks seem to have nothing to do with each other, yet one answer decides the other. Gauss found eight proofs, and called the result his golden theorem.
      </Opening>

      <Part
        title="Squares on a Clock"
        intro={<>Join each hour to its square. Opposite hours land in the same place, so only half of the hours can be squares. Then keep one number fixed, such as −1, and ask on which clocks it is a square.</>}
        demo={<QuadraticResidueGrid />}
        minHeight={860}
      >
        <Fact kind="Theorem" name="Euler’s criterion">
          For an odd prime <em>p</em> that does not divide <em>a</em>, the power <em>a</em><sup>(<em>p</em>−1)/2</sup> is 1 (mod <em>p</em>) if <em>a</em> is a square and −1 if it is not.
        </Fact>
        <Prose>
          The Legendre symbol (<em>a</em> | <em>p</em>) stands for this 1 or −1. The symbol of a product is the product of the symbols. So it is enough to know the symbols of −1, of 2 and of the odd primes. −1 is a square when <em>p</em> leaves 1 on division by 4, and 2 is a square when <em>p</em> leaves 1 or 7 on division by 8.
        </Prose>
      </Part>

      <Part
        title="A Table with a Hidden Mirror"
        intro={<>Each row is a clock and each column a prime. The pattern looks random. Fold it along the diagonal, though, and it nearly matches itself. Sort the primes by remainder to see exactly where it fails.</>}
        demo={<QuadraticReciprocityVisualizer />}
        minHeight={1050}
      >
        <Fact kind="Theorem" name="Quadratic reciprocity, Gauss 1801">
          Let <em>p</em> and <em>q</em> be different odd primes. If at least one of them is 1 (mod 4), then (<em>p</em> | <em>q</em>) = (<em>q</em> | <em>p</em>). If both are 3 (mod 4), then (<em>p</em> | <em>q</em>) = −(<em>q</em> | <em>p</em>).
        </Fact>
        <Prose>
          Euler and Legendre had stated the law without a complete proof. Gauss found one in 1796, when he was 18. The lower part of the demo uses it to settle questions about large numbers. Swap the two numbers, take a remainder and repeat, much as in Euclid’s algorithm.
        </Prose>
      </Part>

      <Part
        title="Counting Points Twice"
        intro={<>Here is a proof you can see. Draw a <em>p</em> by <em>q</em> rectangle and its diagonal. The points under the diagonal settle one question, and the points over it settle the other. Drag the corner to change the primes, or give the points a half turn to see why it works.</>}
        demo={<EisensteinsPoints />}
        minHeight={800}
      >
        <Drawer title="Why the points know about squares">
          <p>Take the even hours 2, 4, …, <em>p</em> − 1 on the clock of <em>p</em> and multiply each by <em>q</em>. For each one, write down how many whole times <em>p</em> goes into the product. Multiplying all the results together shows that (<em>q</em> | <em>p</em>) is 1 if those whole parts have an even sum and −1 if the sum is odd.</p>
          <p>The whole part of <em>qx</em> / <em>p</em> is the number of points in column <em>x</em> under the diagonal. So the symbol depends only on whether the number of points under the diagonal, in the even columns, is even or odd. Each full column holds <em>q</em> − 1 points, an even number. This lets you turn the even columns in the second half round to become odd columns in the first half. What remains is the block of points in the corner.</p>
          <p>That block has (<em>p</em> − 1) / 2 columns and (<em>q</em> − 1) / 2 rows. The product of the two numbers is odd only when both primes leave 3 on division by 4.</p>
        </Drawer>
      </Part>

      <Part
        title="Three Ways to Deal the Cards"
        intro={<>Lay out <em>p</em> × <em>q</em> cards by rows, by columns or along the diagonal. Each change of layout is an even or an odd rearrangement. Choose a layout and watch the cards cross.</>}
        demo={<ThreeDeals />}
        minHeight={820}
      >
        <Drawer title="From shuffles to symbols">
          <p>Multiplying every hour of a <em>p</em>-hour clock by <em>q</em> rearranges the hours. Zolotarev noticed that this rearrangement is even exactly when <em>q</em> is a square there. So a Legendre symbol is the sign of a shuffle.</p>
          <p>Going from the deal by rows to the deal along the diagonal shuffles each column by itself. Every column undergoes a multiplication by <em>q</em> on the clock of <em>p</em>, followed by a turn, which is an even shuffle because <em>p</em> is odd. There are <em>q</em> columns, an odd number, so the overall sign is (<em>q</em> | <em>p</em>). In the same way the other deal gives (<em>p</em> | <em>q</em>).</p>
          <p>Going from rows to columns reverses one pair of cards for each choice of two rows and two columns. That makes <em>p</em>(<em>p</em> − 1) / 2 × <em>q</em>(<em>q</em> − 1) / 2 reversals, which is odd only when both primes leave 3 on division by 4.</p>
        </Drawer>
        <Prose>
          More than two hundred proofs of the law have been published. The search for laws of the same kind for cubes, fourth powers and beyond grew into class field theory, and then into the Langlands program.
        </Prose>
      </Part>

      <Closing
        points={[
          'On the clock of an odd prime, half of the non-zero hours are squares.',
          'Euler’s criterion tests for a square with one power.',
          'Two odd primes give each other the same answer unless both leave 3 on division by 4.',
          'Swapping and taking remainders settles the question for large numbers quickly.',
        ]}
      >
        <LessonLink slug="powers-and-primitive-roots">Powers and Primitive Roots</LessonLink> for the powers behind Euler’s test, <LessonLink slug="sums-of-squares">Sums of Squares</LessonLink> for what −1 being a square leads to, <ModuleLink href="/langlands-program">The Langlands Program</ModuleLink> for reciprocity on a grand scale, and <ModuleLink href="/cryptography">Cryptography</ModuleLink> for clocks put to work.
      </Closing>
    </NumberTheoryPageLayout>
  );
}
