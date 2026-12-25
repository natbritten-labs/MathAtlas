import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { FastMultiplicationPageLayout } from '@/components/FastMultiplication/FastMultiplicationPageLayout';
import { Closing, Drawer, Fact, LINK, Opening, Part, Prose } from '@/components/FastMultiplication/shared/Part';
import { ExponentMachine } from '@/components/FastMultiplication/Exponent/ExponentMachine';
import { Compounding } from '@/components/FastMultiplication/Exponent/Compounding';
import { TauTheorem } from '@/components/FastMultiplication/Exponent/TauTheorem';

export const metadata: Metadata = {
  title: 'The Exponent ω of Matrix Multiplication | Fast Multiplication | MathAtlas',
  description: 'Turn real matrix multiplication schemes into bounds on ω, see how few products a small scheme needs to beat Strassen, and solve Schönhage’s equation for the bound 2.548.',
};

export default function ExponentPage() {
  return (
    <FastMultiplicationPageLayout slug="the-exponent">
      <Opening title="The Exponent ω">
        The cost of multiplying n × n matrices is about n<sup>ω</sup> operations, for some number ω between 2 and 3. Every scheme, exact or approximate, gives an upper bound on ω. This lesson turns schemes into bounds and shows why small
        schemes stopped being enough.
      </Opening>

      <Part
        title="The Exponent Machine"
        intro="Every scheme bundled in this module, from Strassen’s to ones found by computer in 2025, ranked by the exponent it gives. Nest two and see what comes out."
        demo={<ExponentMachine />}
        minHeight={900}
      >
        <Fact kind="Definition">
          ω is the smallest number such that, for every ε &gt; 0, n × n matrices can be multiplied with O(n<sup>ω + ε</sup>) arithmetic operations. A scheme for m × n × p with r products shows ω ≤ 3 log r / log(mnp).
        </Fact>
        <Prose>
          The definition has an infimum built in: ω may not be reached by any single method. Every method gives a bound slightly above it, and nobody expects an algorithm that runs in exactly n<sup>ω</sup> steps.
        </Prose>
      </Part>

      <Part
        title="What a Small Scheme Would Need"
        intro="Propose a scheme for matrices from 2 × 2 to 6 × 6 by choosing how many products it uses. Is it known, open or impossible, and what exponent would it give?"
        demo={<Compounding />}
        minHeight={620}
      >
        <Prose>
          Even 3 × 3 schemes would need 21 products to beat Strassen, and nobody has found fewer than 23. The bounds below 2.8 came from a different idea: work with huge tensors built from many copies, where approximate schemes and sums of
          products start to pay.
        </Prose>
      </Part>

      <Part
        title="Two Jobs, One Bound"
        intro="Schönhage’s τ-theorem turns an approximate scheme for several unrelated products into a bound on ω. Solve his equation for his own example."
        demo={<TauTheorem />}
        minHeight={620}
      >
        <Drawer title="Why sums of products help">
          <p>
            Take the N-th power of Schönhage’s construction. It becomes a sum of many products of matrices of various shapes, done together with (kn + 1)<sup>N</sup> products. By the symmetries of the tensor and by nesting, the pieces can be
            rearranged into square products of nearly equal size. Counting how many square products of what size come out, and letting N grow, gives exactly the equation in the demo.
          </p>
          <p>
            The same argument, refined and applied to ever more cleverly chosen tensors, drove every record from 1981 to 2026.
          </p>
        </Drawer>
      </Part>

      <Closing
        points={[
          <>ω is the exponent of matrix multiplication: n × n products take about n<sup>ω</sup> operations, and 2 ≤ ω ≤ 3.</>,
          'An m × n × p scheme with r products gives ω ≤ 3 log r / log(mnp); nesting schemes never beats the better one.',
          'Small square schemes would need very few products to go far below 2.8, and none are known.',
          'Schönhage’s τ-theorem gets bounds from approximate sums of products; his own example already gives 2.548.',
        ]}
      >
        <Link href="/fast-multiplication/the-laser-method" className={LINK}>The Laser Method</Link> for the construction that dominated from 1986, and <Link href="/fast-multiplication/where-it-stands" className={LINK}>Where It Stands</Link> for
        every record.
      </Closing>
    </FastMultiplicationPageLayout>
  );
}
