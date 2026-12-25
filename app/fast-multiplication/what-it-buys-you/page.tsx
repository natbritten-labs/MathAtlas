import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { FastMultiplicationPageLayout } from '@/components/FastMultiplication/FastMultiplicationPageLayout';
import { Closing, Drawer, Fact, LINK, Opening, Part, Prose } from '@/components/FastMultiplication/shared/Part';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { WalksAndTriangles } from '@/components/FastMultiplication/Uses/WalksAndTriangles';
import { FreivaldsCheck } from '@/components/FastMultiplication/Uses/FreivaldsCheck';
import { NetworkWork } from '@/components/FastMultiplication/Uses/NetworkWork';

export const metadata: Metadata = {
  title: 'What It Buys You | Fast Multiplication | MathAtlas',
  description: 'Matrix powers count walks and triangles in networks, a random vector checks a claimed product cheaply, and neural networks spend most of their arithmetic on matrix products.',
};

export default function UsesPage() {
  return (
    <FastMultiplicationPageLayout slug="what-it-buys-you">
      <Opening title="What It Buys You">
        A faster way to multiply matrices is a faster way to do everything that reduces to it, and a surprising amount does: solving linear equations, inverting matrices, computing determinants, counting patterns in networks, and the
        arithmetic of neural networks.
      </Opening>

      <Part
        title="Walks and Triangles"
        intro="Draw a network. The square of its table of links counts two-step walks, and the diagonal of the cube counts triangles."
        demo={<WalksAndTriangles />}
        minHeight={820}
      >
        <Fact kind="Fact">
          Inverting an n × n matrix and computing its determinant have the same exponent as multiplying, so each takes about n<sup>ω</sup> operations. Solving n linear equations takes no more than that.
        </Fact>
        <Prose>
          For more on networks as matrices, see <ModuleLink href="/graph-theory">Graph Theory</ModuleLink>.
        </Prose>
      </Part>

      <Part
        title="Checking Is Cheaper Than Doing"
        intro={<>Is C really A times B? A random vector answers in about n<sup>2</sup> steps, with a chance of being fooled that halves with every try.</>}
        demo={<FreivaldsCheck />}
        minHeight={720}
      >
        <Prose>
          Without randomness, no method is known that checks every product with certainty in about n<sup>2</sup> steps. Freivalds’s check is one of the first and simplest examples of how much randomness can help.
        </Prose>
      </Part>

      <Part
        title="Neural Networks"
        intro="Every layer of a neural network is a matrix product. Draw a shape for a small one to name, then see how much a fast method could save on big ones."
        demo={<NetworkWork />}
        minHeight={760}
      >
        <Drawer title="Why accelerators multiply the ordinary way">
          <p>
            A chip built for neural networks has thousands of small multipliers wired in a grid, each multiplying and adding as numbers flow past. The ordinary method fits that grid perfectly: no extra additions, no irregular memory traffic. Fast
            methods would need both, and with the low-precision numbers neural networks use, their larger rounding errors matter more.
          </p>
        </Drawer>
      </Part>

      <Closing
        points={[
          <>Linear equations, inverses, determinants and many graph problems cost about n<sup>ω</sup>, so every improvement to ω improves them all, in principle.</>,
          <>Powers of the adjacency matrix count walks; the trace of A<sup>3</sup> counts triangles six times over.</>,
          'Freivalds’s random check verifies a product with three matrix–vector products and a chance of error that halves with each trial.',
          'Neural networks are chains of matrix products, but their hardware uses the ordinary method.',
        ]}
      >
        <Link href="/fast-multiplication/fast-in-practice" className={LINK}>Fast in Practice</Link> for what decides speed on real machines, and <Link href="/fast-multiplication/where-it-stands" className={LINK}>Where It Stands</Link> for the state of the question.
      </Closing>
    </FastMultiplicationPageLayout>
  );
}
