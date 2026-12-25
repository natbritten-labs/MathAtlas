import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { FastMultiplicationPageLayout } from '@/components/FastMultiplication/FastMultiplicationPageLayout';
import { Closing, Drawer, Fact, LINK, Opening, Part, Prose } from '@/components/FastMultiplication/shared/Part';
import { TwoForThree } from '@/components/FastMultiplication/Almost/TwoForThree';
import { SchonhageTwoForOne } from '@/components/FastMultiplication/Almost/SchonhageTwoForOne';
import { RemoveEpsilon } from '@/components/FastMultiplication/Almost/RemoveEpsilon';

export const metadata: Metadata = {
  title: 'Almost Is Good Enough: Border Rank | Fast Multiplication | MathAtlas',
  description: 'Two products that come as close as you like to a job needing three, Schönhage’s two jobs for the price of one, and how the small ε is removed exactly at the end.',
};

export default function AlmostPage() {
  return (
    <FastMultiplicationPageLayout slug="almost-is-good-enough">
      <Opening title="Almost Is Good Enough">
        In 1979 Dario Bini and three colleagues in Pisa found a scheme that was not quite right. Its answer was off by an amount proportional to a small number ε, which could be made as small as you liked but never zero. Surprisingly, such
        schemes are just as good as exact ones for bounding ω, and they lowered it to 2.78.
      </Opening>

      <Part
        title="Two Products for a Job of Three"
        intro="Multiply two first-degree polynomials and keep only the bottom two coefficients. Exactly, that takes three products; approximately, two."
        demo={<TwoForThree />}
        minHeight={620}
      >
        <Fact kind="Definition">
          The border rank of a tensor is the fewest blocks whose sum, with coefficients depending on ε, tends to the tensor as ε → 0. It is never more than the rank, and can be less: this tensor has rank 3 and border rank 2.
        </Fact>
      </Part>

      <Part
        title="Schönhage’s Two for One"
        intro="A column times a row, and an unrelated dot product: together they come almost for the price of the first."
        demo={<SchonhageTwoForOne />}
        minHeight={700}
      >
        <Prose>
          Neither job can be done exactly with fewer products than its size, so the saving is invisible to exact schemes. Schönhage showed in 1981 that it still counts, which was the first time sums of separate products were used to lower ω.
        </Prose>
      </Part>

      <Part
        title="Removing ε Exactly"
        intro="Run the approximate scheme at a few values of ε and combine the answers so that every trace of ε cancels."
        demo={<RemoveEpsilon />}
        minHeight={760}
      >
        <Prose>
          Removing ε costs a factor that grows only in proportion to the number of copies, while the saving grows like a power. When schemes are nested to build large products, the cost disappears into the exponent.
        </Prose>
        <Drawer title="Why limits are natural here">
          <p>
            The tensors of rank at most r are not a closed set: their limits can have higher rank, as the first demo shows. Algebraic geometers prefer closed sets, called varieties, and the tensors of border rank at most r form one, the
            r-th secant variety. Much of the modern theory of ω, including the asymptotic spectrum that the 2026 papers build on, is phrased in terms of border rank and degenerations rather than rank.
          </p>
        </Drawer>
      </Part>

      <Closing
        points={[
          'An approximate scheme can use fewer products than any exact one, with an error proportional to ε.',
          'The fewest products in an approximate scheme is the border rank; Bini and colleagues used it to reach ω < 2.78.',
          'Schönhage combined unrelated products to save on both at once.',
          'Evaluating at several values of ε and combining removes it exactly, at a cost too small to change the exponent.',
        ]}
      >
        <Link href="/fast-multiplication/the-exponent" className={LINK}>The Exponent ω</Link> for how these savings become bounds, and <Link href="/fast-multiplication/three-products-instead-of-four" className={LINK}>Three Products Instead of Four</Link>{' '}
        for the same interpolation with points instead of ε.
      </Closing>
    </FastMultiplicationPageLayout>
  );
}
