import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { FastMultiplicationPageLayout } from '@/components/FastMultiplication/FastMultiplicationPageLayout';
import { Closing, Drawer, Fact, LINK, Opening, Part, Prose } from '@/components/FastMultiplication/shared/Part';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { DigitGrid } from '@/components/FastMultiplication/Karatsuba/DigitGrid';
import { KaratsubaTree } from '@/components/FastMultiplication/Karatsuba/KaratsubaTree';
import { SplitMoreWays } from '@/components/FastMultiplication/Karatsuba/SplitMoreWays';

export const metadata: Metadata = {
  title: 'Three Products Instead of Four: Karatsuba | Fast Multiplication | MathAtlas',
  description: 'Count the digit products in school multiplication, then save one in four with Karatsuba’s trick and watch the saving compound, and cut numbers into more pieces with Toom and Cook.',
};

export default function ThreeProductsPage() {
  return (
    <FastMultiplicationPageLayout slug="three-products-instead-of-four">
      <Opening title="Three Products Instead of Four">
        In 1960 Andrey Kolmogorov ran a seminar in Moscow where he suggested that multiplying two n-digit numbers needs about n<sup>2</sup> steps, as it does at school. Within a week a student in the audience, Anatoly Karatsuba, had found a way
        to do it with far fewer. The trick fits in one line, and the same idea, applied to matrices, is what this whole module is about.
      </Opening>

      <Part
        title="The Work in School Multiplication"
        intro="Type two numbers. Every digit of one meets every digit of the other once, so the work is the area of the grid."
        demo={<DigitGrid />}
        minHeight={720}
      >
        <Prose>
          The grid is the honest cost of the school method: n digits times n digits is n<sup>2</sup> small products. Additions follow along the slanting lines, but there are fewer of them, and every product has to be made before it can be added.
        </Prose>
      </Part>

      <Part
        title="Karatsuba’s Trick"
        intro="Cut each number in half. Four half-size products seem necessary, but three are enough, and the trick works again inside each of them."
        demo={<KaratsubaTree />}
        minHeight={860}
      >
        <Fact kind="Identity">
          Write x = x<sub>1</sub>·B + x<sub>0</sub> and y = y<sub>1</sub>·B + y<sub>0</sub>. Then xy = x<sub>1</sub>y<sub>1</sub>·B<sup>2</sup> + (x<sub>1</sub>y<sub>0</sub> + x<sub>0</sub>y<sub>1</sub>)·B + x<sub>0</sub>y<sub>0</sub>, and the middle
          bracket equals (x<sub>1</sub> + x<sub>0</sub>)(y<sub>1</sub> + y<sub>0</sub>) − x<sub>1</sub>y<sub>1</sub> − x<sub>0</sub>y<sub>0</sub>. Three products, a few additions.
        </Fact>
        <Prose>
          Saving one product in four sounds small. But the saving applies at every level: doubling the length multiplies the work by 3 instead of 4, so n-digit numbers take about n<sup>log<sub>2</sub> 3</sup> ≈ n<sup>1.585</sup> digit products. For a
          million digits that is about 3 billion instead of a trillion.
        </Prose>
        <Drawer title="Why three products give the exponent 1.585">
          <p>
            Let n = 2<sup>k</sup>. Each level triples the number of products and halves their size, so after k levels there are 3<sup>k</sup> single-digit products. Since 3<sup>k</sup> = (2<sup>k</sup>)<sup>log<sub>2</sub> 3</sup> = n<sup>log<sub>2</sub> 3</sup>,
            that is the count. The additions at each level cost a fixed multiple of the length, and they add up to the same order.
          </p>
          <p>
            The same sum appears again and again in this module. If a product of size n is made from r products of size n/s, the work grows like n<sup>log r / log s</sup>. Karatsuba has r = 3 and s = 2. Strassen’s method for matrices has r = 7
            and s = 2.
          </p>
        </Drawer>
      </Part>

      <Part
        title="Cutting Into More Pieces"
        intro="Cut each number into k pieces instead of two. Treat the pieces as the coefficients of a polynomial, and multiply values instead of pieces."
        demo={<SplitMoreWays />}
        minHeight={900}
      >
        <Prose>
          This is the first appearance of an idea that runs through this whole module: a product can be rebuilt from a few cleverly chosen products of sums. With more pieces the exponent creeps towards 1, and <Link href="/fast-multiplication/multiplying-through-values" className={LINK}>Multiplying Through Values</Link> takes the
          idea to its end by using very many points at once.
        </Prose>
      </Part>

      <Closing
        points={[
          <>School multiplication of two n-digit numbers takes n<sup>2</sup> digit products.</>,
          <>Karatsuba makes a product of two halves with three half-size products instead of four, so the work grows like n<sup>1.585</sup>.</>,
          'Toom and Cook cut into k pieces and need 2k − 1 products, because a polynomial is fixed by that many values.',
          'Every saving here comes from trading multiplications for additions, which are cheaper.',
        ]}
      >
        <ModuleLink href="/algorithms/recurrences">Recurrences and the Master Theorem</ModuleLink> for solving T(n) = 3T(n/2) + n, <ModuleLink href="/algorithms/fft">Fast Multiplication and the FFT</ModuleLink> for the race between methods on long numbers, and{' '}
        <Link href="/fast-multiplication/multiplying-through-values" className={LINK}>Multiplying Through Values</Link> for the transform that takes Toom’s idea all the way.
      </Closing>
    </FastMultiplicationPageLayout>
  );
}
