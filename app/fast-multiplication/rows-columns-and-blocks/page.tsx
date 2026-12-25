import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { FastMultiplicationPageLayout } from '@/components/FastMultiplication/FastMultiplicationPageLayout';
import { Closing, Fact, LINK, Opening, Part, Prose } from '@/components/FastMultiplication/shared/Part';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { FourWays } from '@/components/FastMultiplication/Blocks/FourWays';
import { BlockCut } from '@/components/FastMultiplication/Blocks/BlockCut';
import { EightHalves } from '@/components/FastMultiplication/Blocks/EightHalves';

export const metadata: Metadata = {
  title: 'Rows, Columns and Blocks | Fast Multiplication | MathAtlas',
  description: 'Four ways to read one matrix product, cutting matrices into blocks that multiply like numbers, and why halving alone saves nothing until a level needs fewer than eight products.',
};

export default function BlocksPage() {
  return (
    <FastMultiplicationPageLayout slug="rows-columns-and-blocks">
      <Opening title="Rows, Columns and Blocks">
        The same product can be read in several ways, and one of them, cutting the matrices into blocks, is what turns any trick for small matrices into a method for large ones. This lesson sets up that machinery. The trick itself comes next.
      </Opening>

      <Part
        title="Four Ways to Read One Product"
        intro="Build C entry by entry, column by column, row by row, or as a sum of tables. Step through each."
        demo={<FourWays />}
        minHeight={560}
      >
        <Prose>
          All four make the same 27 products for 3 × 3 matrices and differ only in order. The last, C as a sum of column-times-row tables, says that C is built from rank-one pieces. Fast methods build it from fewer such pieces, made from sums
          of entries.
        </Prose>
      </Part>

      <Part
        title="Blocks Multiply Like Numbers"
        intro="Cut a 6 × 6 product into blocks. Each block of C is a sum of products of blocks, by the same rule as for numbers."
        demo={<BlockCut />}
        minHeight={620}
      >
        <Fact kind="Fact">
          Cut A, B and C into an m × m grid of blocks. Then C<sub>ij</sub> = A<sub>i1</sub>B<sub>1j</sub> + … + A<sub>im</sub>B<sub>mj</sub>, with matrix products in place of number products. Any formula for m × m matrices that never swaps the
          order of a product works on blocks too.
        </Fact>
      </Part>

      <Part
        title="Halving Alone Saves Nothing"
        intro={<>Halve the matrices again and again. With eight half-size products a level, the work stays at n<sup>3</sup>. With seven, it shrinks at every level.</>}
        demo={<EightHalves />}
        minHeight={760}
      >
        <Prose>
          This is the whole case for Strassen’s method in one picture. A rule for 2 × 2 matrices with r products, used on blocks all the way down, costs n<sup>log<sub>2</sub> r</sup> products. Eight gives the exponent 3, seven gives 2.807, and nobody can
          do six, as <Link href="/fast-multiplication/why-not-six" className={LINK}>Why Not Six?</Link> shows.
        </Prose>
      </Part>

      <Closing
        points={[
          <>Entry by entry, column by column, row by row or table by table: the same n<sup>3</sup> products in different orders.</>,
          'Blocks multiply like numbers, as long as the order of each product is kept.',
          <>A 2 × 2 rule with r products, used recursively, costs about n<sup>log<sub>2</sub> r</sup> products.</>,
          'With eight products halving changes nothing; every product saved at the bottom pays off at every level.',
        ]}
      >
        <ModuleLink href="/linear-algebra/composition-inverses">Composition and Inverses</ModuleLink> for why order matters, <ModuleLink href="/algorithms/recurrences">Recurrences and the Master Theorem</ModuleLink> for T(n) = 7T(n/2) + n<sup>2</sup>, and{' '}
        <Link href="/fast-multiplication/strassens-seven" className={LINK}>Strassen’s Seven</Link> for the rule that saves one.
      </Closing>
    </FastMultiplicationPageLayout>
  );
}
