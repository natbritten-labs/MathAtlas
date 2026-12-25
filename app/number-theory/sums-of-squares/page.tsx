import React from 'react';
import type { Metadata } from 'next';
import { NumberTheoryPageLayout } from '@/components/NumberTheory/NumberTheoryPageLayout';
import { Closing, Drawer, Fact, LessonLink, Opening, Part, Prose } from '@/components/NumberTheory/shared/Part';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { GrowingCircle } from '@/components/NumberTheory/Squares/GrowingCircle';
import { Windmills } from '@/components/NumberTheory/Squares/Windmills';
import { FourSquaresFloor } from '@/components/NumberTheory/Squares/FourSquaresFloor';
import { PointsInACircle } from '@/components/NumberTheory/Squares/PointsInACircle';

export const metadata: Metadata = {
  title: 'Sums of Two and Four Squares, and Gauss’s Circle Problem | Number Theory | MathAtlas',
  description: 'Grow a circle through whole points, prove Fermat’s two-square theorem with windmills, tile four square floors with any number of tiles and count points in a circle.',
};

export default function SumsOfSquaresPage() {
  return (
    <NumberTheoryPageLayout slug="sums-of-squares">
      <Opening title="Sums of Squares">
        13 is 9 + 4, and 29 is 25 + 4. But nobody can write 7 or 11 as a sum of two squares. Which numbers can be written that way, in how many ways, and how many squares does it take to reach every number? The questions are about adding. The answers depend entirely on primes.
      </Opening>

      <Part
        title="A Circle That Meets the Grid"
        intro={<>Writing <em>n</em> as <em>x</em><sup>2</sup> + <em>y</em><sup>2</sup> means finding a whole point on a circle of radius √<em>n</em>. Grow the circle. Most of the time it slips between the points, and now and then it meets many at once.</>}
        demo={<GrowingCircle />}
        minHeight={860}
      >
        <Fact kind="Theorem" name="Sums of two squares">
          A whole number <em>n</em> &gt; 0 is a sum of two squares exactly when every prime that leaves 3 on division by 4 divides <em>n</em> an even number of times.
        </Fact>
        <Prose>
          Two numbers of the form <em>x</em><sup>2</sup> + <em>y</em><sup>2</sup> have a product of the same form, so it is enough to understand primes. In 1640 Fermat announced that every prime leaving 1 on division by 4 is a sum of two squares. Euler published the first proof more than a century later.
        </Prose>
      </Part>

      <Part
        title="The Proof by Windmills"
        intro={<>Build a prime from small squares: one square in the middle and four equal arms. Pair the windmills off in two different ways. Follow the trail, and it ends at two squares.</>}
        demo={<Windmills />}
        minHeight={940}
      >
        <Drawer title="The argument in full">
          <p>Let <em>p</em> = 4<em>k</em> + 1 be prime and list every way of writing <em>p</em> = <em>x</em><sup>2</sup> + 4<em>yz</em>. The list is finite. Some windmills have the same outline but are cut up differently, with a larger or smaller square in the middle. This pairs them off, with a single exception: the cross with <em>x</em> = <em>y</em> = 1. It has no partner because <em>p</em> is prime. So the list has an odd number of entries.</p>
          <p>Now pair them off in another way, by exchanging <em>y</em> and <em>z</em>. An odd list cannot be paired off completely, so some windmill has <em>y</em> = <em>z</em>. Then <em>p</em> = <em>x</em><sup>2</sup> + (2<em>y</em>)<sup>2</sup>.</p>
          <p>Taking the two pairings in turn, starting from the cross, gives a trail that can only stop at a windmill of this last kind. It is a way to find the two squares, though a slow one.</p>
        </Drawer>
      </Part>

      <Part
        title="Four Squares Are Always Enough"
        intro={<>Give each of four rooms a square floor, some perhaps empty, and use up all your tiles. It can be done with any number of tiles. Type a number of up to sixty digits.</>}
        demo={<FourSquaresFloor />}
        minHeight={760}
      >
        <Fact kind="Theorem" name="Lagrange 1770">
          Every whole number is a sum of four squares, some of which may be 0.
        </Fact>
        <Prose>
          Behind it lies an identity of Euler’s: a sum of four squares times a sum of four squares is again a sum of four squares. William Hamilton later explained it with quaternions, numbers with one ordinary part and three imaginary ones. Carl Jacobi counted the ways in 1834.
        </Prose>
      </Part>

      <Part
        title="How Many Points in a Circle?"
        intro={<>Add up the points on every circle so far and you count the whole points inside. The count is close to the area. How close? Gauss asked, and the exact answer is still unknown.</>}
        demo={<PointsInACircle />}
        minHeight={800}
      >
        <Drawer title="How large can the error be?">
          <p>The points and the area can only disagree along the edge, so the error is no more than a multiple of the radius <em>r</em>. That was Gauss’s own bound. The conjecture is that it grows no faster than any power of <em>r</em> above ½. Godfrey Hardy and Edmund Landau showed in 1915 that ½ itself is not enough.</p>
          <p>Progress has been slow. Martin Huxley reached the power 131 ⁄ 208 ≈ 0.6298 in 2003, and Xiaochun Li and Xuerui Yang about 0.6290 in 2023. A preprint of 15 October 2026 by Cen, Gao, Zhang and Zhang (arXiv 2610.21730) claims 209 ⁄ 335 ≈ 0.6239. It had not been refereed on 25 December 2026.</p>
        </Drawer>
      </Part>

      <Closing
        points={[
          'A prime other than 2 is a sum of two squares exactly when it leaves 1 on division by 4.',
          'The primes that divide a number decide in how many ways it is a sum of two squares.',
          'Every whole number is a sum of four squares, and those of the form 4^a(8b + 7) need all four.',
          'Whole points in a circle number about πr², with an error whose true size is unknown.',
        ]}
      >
        <LessonLink slug="gaussian-integers">Gaussian Integers</LessonLink> for the factorisation behind two squares, <LessonLink slug="pythagorean-triples">Pythagorean Triples</LessonLink> for squares that add to a square, <ModuleLink href="/sphere-packing">Sphere Packing</ModuleLink> for grids of points in more dimensions, and <ModuleLink href="/proof-techniques">Proof Techniques</ModuleLink> for other proofs by pairing.
      </Closing>
    </NumberTheoryPageLayout>
  );
}
