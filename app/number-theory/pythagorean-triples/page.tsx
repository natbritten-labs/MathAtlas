import React from 'react';
import type { Metadata } from 'next';
import { NumberTheoryPageLayout } from '@/components/NumberTheory/NumberTheoryPageLayout';
import { Closing, Drawer, Fact, LessonLink, Opening, Part, Prose } from '@/components/NumberTheory/shared/Part';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { SwingTheLine } from '@/components/NumberTheory/Triples/SwingTheLine';
import { TreeOfTriples } from '@/components/NumberTheory/Triples/TreeOfTriples';
import { CloudOfTriples } from '@/components/NumberTheory/Triples/CloudOfTriples';

export const metadata: Metadata = {
  title: 'Pythagorean Triples and Rational Points | Number Theory | MathAtlas',
  description: 'Find every right triangle with whole sides: swing a line about a point of the circle, climb Berggren’s tree and plot thousands of triples at once.',
};

export default function PythagoreanTriplesPage() {
  return (
    <NumberTheoryPageLayout slug="pythagorean-triples">
      <Opening title="Pythagorean Triples">
        3<sup>2</sup> + 4<sup>2</sup> = 5<sup>2</sup>, so a triangle with sides 3, 4 and 5 has a right angle. So has one with sides 119, 120 and 169. A Babylonian clay tablet, Plimpton 322, lists such triangles from about 1800 BC. There are infinitely many. One idea finds all of them, and the same idea works on many other curves.
      </Opening>

      <Part
        title="Swing a Line"
        intro={<>Divide <em>a</em><sup>2</sup> + <em>b</em><sup>2</sup> = <em>c</em><sup>2</sup> by <em>c</em><sup>2</sup>, and each triangle becomes a point with rational coordinates on a circle of radius 1. Start from the obvious point (−1, 0) and swing a line about it.</>}
        demo={<SwingTheLine />}
        minHeight={880}
      >
        <Fact kind="Theorem" name="Euclid’s formula">
          Every triangle with whole sides, a right angle and no common factor has sides <em>m</em><sup>2</sup> − <em>n</em><sup>2</sup>, 2<em>mn</em> and <em>m</em><sup>2</sup> + <em>n</em><sup>2</sup>, for exactly one pair <em>m</em> &gt; <em>n</em> &gt; 0 without a common factor, one even and one odd.
        </Fact>
        <Prose>
          The line of slope <em>n</em> ⁄ <em>m</em> leads to this triangle. On a curve given by an equation of degree two, one rational point always leads to all the others. Curves of degree three behave quite differently, and they are among the most studied objects in number theory.
        </Prose>
      </Part>

      <Part
        title="One Tree Holds Them All"
        intro={<>Three simple rules turn any triple into three larger ones. Start from 3, 4, 5 and the family tree that grows contains every primitive triple once. Touch a ring to move into it.</>}
        demo={<TreeOfTriples />}
        minHeight={900}
      >
        <Drawer title="Running the tree backwards">
          <p>From (<em>a</em>, <em>b</em>, <em>c</em>) the second child is (<em>a</em> + 2<em>b</em> + 2<em>c</em>, 2<em>a</em> + <em>b</em> + 2<em>c</em>, 2<em>a</em> + 2<em>b</em> + 3<em>c</em>). The other two come from the same rule with −<em>b</em> or −<em>a</em> put in for <em>b</em> or <em>a</em>.</p>
          <p>Each rule can be undone. The parent has longest side 3<em>c</em> − 2<em>a</em> − 2<em>b</em>, which is positive and smaller than <em>c</em>, because <em>a</em> + <em>b</em> is greater than <em>c</em> and less than <em>c</em>√2. So going back again and again must end, and the only primitive triple with nowhere to go is 3, 4, 5. The signs that appear on the way tell you which child you came from, so the route is the only one.</p>
        </Drawer>
      </Part>

      <Part
        title="All at Once"
        intro={<>Plot thousands of triangles, one leg across and the other up. The dots fall into curves. Zoom out until there are tens of thousands and look for more patterns.</>}
        demo={<CloudOfTriples />}
        minHeight={960}
      >
        <Drawer title="What the curves are">
          <p>Fix <em>m</em> in Euclid’s formula and let <em>n</em> run. The point (<em>m</em><sup>2</sup> − <em>n</em><sup>2</sup>, 2<em>mn</em>) travels along a parabola that has its focus at the corner. Fix <em>n</em> and let <em>m</em> run, and it travels along another one. The two families cross at right angles. In the language of complex numbers the point is (<em>m</em> + <em>ni</em>)<sup>2</sup>, so the whole picture is a square grid after squaring.</p>
        </Drawer>
      </Part>

      <Closing
        points={[
          'Triangles with whole sides and a right angle match rational points on a circle.',
          'A line of rational slope through one rational point of a conic finds another.',
          'Two numbers m and n produce every primitive triple.',
          'Every primitive triple has one place in a tree that starts at 3, 4, 5.',
        ]}
      >
        <LessonLink slug="sums-of-squares">Sums of Squares</LessonLink> for the numbers that can be a longest side, <LessonLink slug="gaussian-integers">Gaussian Integers</LessonLink> for the squaring trick, <ModuleLink href="/fermats-last-theorem">Fermat’s Last Theorem</ModuleLink> for higher powers, and <ModuleLink href="/birch-swinnerton-dyer">The Birch and Swinnerton-Dyer Conjecture</ModuleLink> for rational points on cubic curves.
      </Closing>
    </NumberTheoryPageLayout>
  );
}
