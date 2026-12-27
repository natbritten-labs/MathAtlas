import React from 'react';
import Link from 'next/link';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { GaloisTheoryPageLayout } from '@/components/GaloisTheory/GaloisTheoryPageLayout';
import { DemoSection, Drawer, LINK, Opening, Prose, Result, Takeaways } from '@/components/GaloisTheory/shared/DemoSection';
import { OneNumberForAll } from '@/components/GaloisTheory/Fields/OneNumberForAll';
import { TowerBuilder } from '@/components/GaloisTheory/Fields/TowerBuilder';
import { UntangleRoots } from '@/components/GaloisTheory/Fields/UntangleRoots';

export default function TowersOfFieldsPage() {
  return (
    <GaloisTheoryPageLayout slug="towers-of-fields">
      <Opening title="Towers of Fields">
        Adjoin √2 to the fractions, and then <sup>3</sup>√2 to the result. How many parts does a number have now? And is √(5 + 2√6) really a root inside a root, or does it only look like one?
      </Opening>

      <DemoSection title="Floor by Floor" try="Swap two floors. Then add √6 to a tower that has √2 and √3." demo={<TowerBuilder />} minHeight={1300}>
        <Prose>
          Each brick is one of the numbers from which the others are made. If the first floor has 2 bricks and the next step has degree 3, the second floor has 3 copies of the first: 6 bricks. Degrees multiply.
        </Prose>
        <Result
          name="on towers"
          statement={<>If L is an extension of K of degree m, and M an extension of L of degree n, then M has degree mn over K.</>}
        >
          <p>Let a<sub>1</sub>, …, a<sub>m</sub> be the bricks of L over K, and b<sub>1</sub>, …, b<sub>n</sub> those of M over L. Take the mn products a<sub>i</sub>b<sub>j</sub>.</p>
          <p>Every number of M is a sum of the b<sub>j</sub> with factors from L, and each of these factors is a sum of the a<sub>i</sub> with factors from K. Multiply out: the products are enough.</p>
          <p>And in one way only. If a sum of c<sub>ij</sub>a<sub>i</sub>b<sub>j</sub> is 0, collect what belongs to each b<sub>j</sub>. The b<sub>j</sub> are independent over L, so each collected factor is 0. The a<sub>i</sub> are independent over K, so all c<sub>ij</sub> are 0.</p>
        </Result>
        <Prose>
          This simple rule has teeth. A field of degree 4 cannot contain <sup>3</sup>√2, because 3 does not divide 4. No tower of square roots, however tall, ever contains <sup>3</sup>√2, since its degree is a power of 2. That is why ruler and compasses cannot double a cube.
        </Prose>
      </DemoSection>

      <DemoSection title="One Number Is Enough" try="Slide t, and look for the values where images fall together." demo={<OneNumberForAll />} minHeight={1150}>
        <Prose>
          You adjoined two numbers, √2 and √3. But √2 + √3 alone gives the same field. Its cube is 11√2 + 9√3, so both roots can be found again from its powers. Almost any combination would do.
        </Prose>
        <Result
          name="on a single generator"
          statement={<>Let a and b solve equations with fractions as coefficients. Then there is a fraction t such that ℚ(a, b) = ℚ(a + tb).</>}
        >
          <p>Let f and g be the lowest equations of a and b, with solutions a = a<sub>1</sub>, a<sub>2</sub>, … and b = b<sub>1</sub>, b<sub>2</sub>, …. The b<sub>j</sub> are all different, because an unsplittable g has no factor in common with its derivative. Choose t so that a + tb is different from a<sub>i</sub> + tb<sub>j</sub> whenever b<sub>j</sub> ≠ b. Each pair rules out one value of t at most, so there is one left.</p>
          <p>Put x = a + tb, and look at the two polynomials g(y) and f(x − ty), with coefficients in ℚ(x). Both are 0 at y = b. At another b<sub>j</sub> the second one is f(a + tb − tb<sub>j</sub>), which is not 0 by the choice of t. So their greatest common divisor is y − b. It is found by arithmetic in ℚ(x), so b lies in ℚ(x), and so does a = x − tb.</p>
        </Result>
      </DemoSection>

      <DemoSection title="Roots Inside Roots" try="Tap a green cell and read off the two roots. Then find a yellow one." demo={<UntangleRoots />} minHeight={1300}>
        <Prose>
          √(5 + 2√6) is √2 + √3. Square the right side to see it. But √(2 + √2) is no such sum. A square of area a + b√n shows the difference. You want to cut it into two smaller squares and two rectangles, with fractions as the areas of the two squares.
        </Prose>
        <Prose>
          The colours show more than that. Where the roots untangle, the four conjugates can be moved by two independent swaps of sign. Where they stay nested, they turn in a ring of four, or move like the corners of a square. So the group of the equation already knows whether the roots can be untangled. This is a small example of the whole theory.
        </Prose>
        <Drawer title="Untangling the general case">
          <p>For deeper nests you can work with the group of the number, since it knows how the field breaks into floors. Susan Landau built an algorithm on this in 1989. It finds a way to write a nested root with less nesting, if there is one, and it may use roots of 1 on the way. It is slow in bad cases, because the group can be large.</p>
          <p>Ramanujan left many surprising examples, such as <sup>3</sup>√(<sup>3</sup>√2 − 1) = <sup>3</sup>√(1/9) − <sup>3</sup>√(2/9) + <sup>3</sup>√(4/9). Cube both sides if you like exact arithmetic.</p>
        </Drawer>
      </DemoSection>

      <Takeaways points={[
        <>In a tower the degrees multiply, whatever the order of the floors.</>,
        <>A field made with several algebraic numbers can always be made with one.</>,
        <>Whether nested roots can be untangled is a question about the symmetry of the conjugates.</>,
      ]}>
        <Link href="/galois-theory/constructions-and-cyclotomy" className={LINK}>Constructions and Cyclotomy</Link> for towers of square roots, <Link href="/galois-theory/splitting-fields" className={LINK}>Splitting Fields</Link> for fields with all solutions, <ModuleLink href="/linear-algebra/vectors-space">Vectors and Spaces</ModuleLink> for bricks as directions, and <ModuleLink href="/number-systems/algebraic-and-transcendental">Algebraic and Transcendental</ModuleLink> for numbers that no such tower reaches.
      </Takeaways>
    </GaloisTheoryPageLayout>
  );
}
