import React from 'react';
import type { Metadata } from 'next';
import { NumberTheoryPageLayout } from '@/components/NumberTheory/NumberTheoryPageLayout';
import { Closing, Drawer, Fact, LessonLink, Opening, Part, Prose } from '@/components/NumberTheory/shared/Part';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { GaussianIntegerPlotter } from '@/components/NumberTheory/Gaussian/GaussianIntegerPlotter';
import { DivideOnTheGrid } from '@/components/NumberTheory/Gaussian/DivideOnTheGrid';
import { WalkAcrossTheMoat } from '@/components/NumberTheory/Gaussian/WalkAcrossTheMoat';

export const metadata: Metadata = {
  title: 'Gaussian Integers and Gaussian Primes | Number Theory | MathAtlas',
  description: 'Explore the primes among complex whole numbers, divide on a tilted grid and try to walk to infinity from Gaussian prime to Gaussian prime.',
};

export default function GaussianIntegersPage() {
  return (
    <NumberTheoryPageLayout slug="gaussian-integers">
      <Opening title="Gaussian Integers">
        Let <em>i</em> be a square root of −1 and allow every number <em>a</em> + <em>bi</em> with <em>a</em> and <em>b</em> whole. These numbers fill a square grid instead of a line. They can be added, multiplied and divided with a remainder, and they have primes of their own. Some of the old primes break up here: 5 becomes (2 + <em>i</em>)(2 − <em>i</em>). Others, such as 3 and 7, survive.
      </Opening>

      <Part
        title="The Landscape of Gaussian Primes"
        intro={<>Drag and zoom across the grid. Every lit cell is a prime, and the whole picture repeats eight times round the centre. Touch a number to see it taken apart.</>}
        demo={<GaussianIntegerPlotter />}
        minHeight={860}
      >
        <Fact kind="Theorem" name="Gauss 1832">
          Up to multiplication by 1, −1, <em>i</em> and −<em>i</em>, the Gaussian primes are 1 + <em>i</em>, the ordinary primes that leave 3 on division by 4, and two factors <em>a</em> + <em>bi</em> and <em>a</em> − <em>bi</em> for each ordinary prime <em>a</em><sup>2</sup> + <em>b</em><sup>2</sup> that leaves 1.
        </Fact>
      </Part>

      <Part
        title="Division with a Remainder"
        intro={<>The multiples of <em>b</em> form a tilted grid. To divide <em>a</em> by <em>b</em>, go to the nearest corner of that grid. What is left over is always smaller than <em>b</em>. Drag either number to test this.</>}
        demo={<DivideOnTheGrid />}
        minHeight={860}
      >
        <Prose>
          Because the remainder is always smaller than the divisor, Euclid’s algorithm works here and comes to an end. Unique factorisation follows just as it does for ordinary whole numbers.
        </Prose>
        <Drawer title="Why 3 survives and 5 does not">
          <p>The norm of <em>a</em> + <em>bi</em> is <em>a</em><sup>2</sup> + <em>b</em><sup>2</sup>, and the norm of a product is the product of the norms. The norm of 3 is 9. If 3 split into two smaller factors, each would have norm 3, and 3 is not a sum of two squares. The norm of 5 is 25, and 5 = 2<sup>2</sup> + 1<sup>2</sup>, so 2 + <em>i</em> and 2 − <em>i</em> do the job.</p>
          <p>A square leaves 0 or 1 on division by 4. A sum of two squares therefore never leaves 3, and every prime that leaves 3 survives. For a prime <em>p</em> that leaves 1, the number −1 is a square on its clock, so <em>p</em> divides some <em>x</em><sup>2</sup> + 1 = (<em>x</em> + <em>i</em>)(<em>x</em> − <em>i</em>). It divides neither factor, so it cannot be a Gaussian prime.</p>
        </Drawer>
      </Part>

      <Part
        title="Can You Walk to Infinity?"
        intro={<>Start near 0 and step only on Gaussian primes, with a limit on the length of each step. Lengthen your stride and see how far you get before a moat stops you.</>}
        demo={<WalkAcrossTheMoat />}
        minHeight={840}
      >
        <Prose>
          Basil Gordon asked in 1962 whether any fixed limit on the step lets you walk for ever. Ellen Gethner, Stan Wagon and Brian Wick showed by computer in 1998 that steps of up to √26 are not enough, and Nobuyuki Tsuchimura raised that to 6 in 2004.
        </Prose>
        <Drawer title="Where the question stands">
          <p>In a paper dated 26 September 2026 and released on 6 October 2026, OpenAI presented a proof that no limit is large enough: every such walk is shut in. The proof is written in Lean, a language in which a computer checks each step.</p>
          <p>Status on 25 December 2026: Lean proof, re-checked independently, not yet refereed. MathVet, an outside review service run by Tejpal Virk, ran it again on 8 October 2026 and judged that the formal statement says what the paper claims, for every limit on the step. The proof gives no figure for how wide the moats must be.</p>
        </Drawer>
      </Part>

      <Closing
        points={[
          'Gaussian integers have division with a remainder, so they factor into primes in only one way.',
          'An ordinary prime that leaves 3 on division by 4 stays prime.',
          'A prime that leaves 1 splits in two, which writes it as a sum of two squares.',
          'Every walk on Gaussian primes tried here is stopped by a moat.',
        ]}
      >
        <LessonLink slug="unique-factorisation">Unique Factorisation</LessonLink> for grids where it fails, <LessonLink slug="sums-of-squares">Sums of Squares</LessonLink> for what the splitting tells you, <ModuleLink href="/rings-and-fields">Rings and Fields</ModuleLink> for number systems in general, and <ModuleLink href="/fermats-last-theorem">Fermat’s Last Theorem</ModuleLink> for a famous attempt that needed unique factorisation.
      </Closing>
    </NumberTheoryPageLayout>
  );
}
