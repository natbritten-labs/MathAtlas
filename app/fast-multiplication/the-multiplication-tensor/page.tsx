import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { FastMultiplicationPageLayout } from '@/components/FastMultiplication/FastMultiplicationPageLayout';
import { Closing, Drawer, Fact, LINK, Opening, Part, Prose } from '@/components/FastMultiplication/shared/Part';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { TensorCube } from '@/components/FastMultiplication/lazyDemos';
import { Symmetries } from '@/components/FastMultiplication/Tensor/Symmetries';
import { RandomRank } from '@/components/FastMultiplication/Tensor/RandomRank';

export const metadata: Metadata = {
  title: 'The Multiplication Tensor and Tensor Rank | Fast Multiplication | MathAtlas',
  description: 'Turn the 2 × 2 multiplication tensor in 3D and cover it with Strassen’s seven blocks, make new schemes by symmetry, and draw random tensors whose rank depends on chance.',
};

export default function TensorPage() {
  return (
    <FastMultiplicationPageLayout slug="the-multiplication-tensor">
      <Opening title="The Multiplication Tensor">
        Every scheme so far has been a list of products. There is a single object behind all of them: a cube of numbers that says which entry of A meets which entry of B in which entry of C. A scheme is a way of writing that cube as a sum of
        simple blocks, and the fewest blocks possible is the true cost of the product.
      </Opening>

      <Part
        title="The Cube and Its Blocks"
        intro="The 2 × 2 multiplication tensor is a 4 × 4 × 4 cube with eight ones. Add a scheme’s blocks one at a time and watch them build it."
        demo={<TensorCube />}
        minHeight={820}
      >
        <Fact kind="Definition">
          A rank-one tensor, or block, is u ⊗ v ⊗ w: the cell (a, b, c) holds u<sub>a</sub>v<sub>b</sub>w<sub>c</sub>. The rank of a tensor is the fewest blocks that add up to it. A scheme with r products is exactly a way of writing the
          multiplication tensor as r blocks, so the rank is the fewest products any scheme can use.
        </Fact>
        <Prose>
          The ordinary method covers each one with its own block. Strassen’s blocks are bigger: each covers several ones and some cells that should be zero, and the leftovers cancel between blocks. Watch the violet cells come and go.
        </Prose>
      </Part>

      <Part
        title="One Scheme, Many Disguises"
        intro="Change the coordinates the matrices are written in, or let A, B and C swap roles. Strassen’s scheme turns into a different list of seven products, still correct."
        demo={<Symmetries />}
        minHeight={720}
      >
        <Prose>
          These symmetries of the tensor are why searches find so many schemes of the same size: most are the same scheme in different clothes. They also mean a scheme for m × n × p sizes gives schemes for all six orders of the three numbers,
          which is how a rectangular scheme becomes a bound on <Link href="/fast-multiplication/the-exponent" className={LINK}>the exponent</Link>.
        </Prose>
      </Part>

      <Part
        title="Rank by Chance"
        intro="For matrices, almost every matrix of a given shape has the same rank. For tensors, even the smallest case behaves differently: draw real 2 × 2 × 2 tensors at random and count."
        demo={<RandomRank />}
        minHeight={560}
      >
        <Prose>
          Tensor rank is a strange quantity. Over the real numbers it depends on more than the shape. Computing it is NP-hard in general, as Johan Håstad proved in 1990. And, as <Link href="/fast-multiplication/almost-is-good-enough" className={LINK}>Almost Is Good Enough</Link> shows, a tensor of rank 3 can be the limit of
          tensors of rank 2, something that never happens for matrices.
        </Prose>
        <Drawer title="Matrices are the easy case">
          <p>
            A matrix is a two-dimensional tensor, and its rank in this sense is the usual rank: the fewest column-times-row tables that add up to it. Gaussian elimination finds it quickly, random matrices almost always have full rank, and a limit
            of matrices of rank at most r still has rank at most r. All three facts fail for tensors with three directions.
          </p>
        </Drawer>
      </Part>

      <Closing
        points={[
          'The multiplication tensor holds a 1 wherever a·b belongs in c, and 0 elsewhere.',
          'A scheme with r products writes the tensor as r rank-one blocks; the fewest possible is the tensor’s rank.',
          'Changing coordinates and swapping the roles of A, B and C turn one scheme into many.',
          'Tensor rank behaves badly: it depends on chance over the reals and is NP-hard to compute.',
        ]}
      >
        <ModuleLink href="/linear-algebra/rank-and-null-space">Rank and Null Space</ModuleLink> for the rank of a matrix, <ModuleLink href="/linear-algebra/change-of-basis">Change of Basis</ModuleLink> for coordinates, and{' '}
        <Link href="/fast-multiplication/almost-is-good-enough" className={LINK}>Almost Is Good Enough</Link> for tensors that are limits of simpler ones.
      </Closing>
    </FastMultiplicationPageLayout>
  );
}
