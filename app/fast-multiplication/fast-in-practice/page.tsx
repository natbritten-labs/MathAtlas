import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { FastMultiplicationPageLayout } from '@/components/FastMultiplication/FastMultiplicationPageLayout';
import { Closing, Drawer, Fact, LINK, Opening, Part, Prose } from '@/components/FastMultiplication/shared/Part';
import { CacheOrders } from '@/components/FastMultiplication/Practice/CacheOrders';
import { CutoffSweep } from '@/components/FastMultiplication/Practice/CutoffSweep';
import { RoundingError } from '@/components/FastMultiplication/Practice/RoundingError';

export const metadata: Metadata = {
  title: 'Fast in Practice | Fast Multiplication | MathAtlas',
  description: 'A simulated cache shows why loop order and blocks matter more than multiplication counts, real timings find Strassen’s best cutoff on your device, and rounding errors grow with recursion.',
};

export default function PracticePage() {
  return (
    <FastMultiplicationPageLayout slug="fast-in-practice">
      <Opening title="Fast in Practice">
        Counting multiplications is the mathematician’s measure. A computer’s is time, and most of that goes into moving numbers between memory and the processor. The methods behind ω ≤ 9/4 would only pay off for matrices far too large to
        store; even Strassen’s is used with care. This lesson measures what really decides the speed.
      </Opening>

      <Part
        title="The Order of the Loops"
        intro="The ordinary method has three nested loops, and they can go in six orders. Same arithmetic, very different traffic."
        demo={<CacheOrders />}
        minHeight={760}
      >
        <Prose>
          Blocking uses the block matrices of <Link href="/fast-multiplication/rows-columns-and-blocks" className={LINK}>Rows, Columns and Blocks</Link> for a different purpose: not to save multiplications, but to finish with a small piece of each matrix while it is still close at hand.
        </Prose>
      </Part>

      <Part
        title="Where Strassen Pays"
        intro="Strassen’s method, switching to the ordinary one for small blocks. Measure on this device which switch-over point is fastest."
        demo={<CutoffSweep />}
        minHeight={720}
      >
        <Fact kind="Fact">
          Methods like Coppersmith and Winograd’s, and those after them, hide enormous constants. They are called galactic algorithms: they would win only for matrices bigger than any computer could hold.
        </Fact>
      </Part>

      <Part
        title="The Price in Accuracy"
        intro="With decimals, every addition rounds. Fast methods use more additions and subtractions; how far does their answer drift?"
        demo={<RoundingError />}
        minHeight={700}
      >
        <Drawer title="What libraries do">
          <p>
            Libraries for numerical work, such as the many implementations of BLAS, use the ordinary method with careful blocking for every level of cache and inner loops tuned to the processor. A few offer Strassen-like methods for very large
            matrices. Graphics processors and AI accelerators multiply small blocks in hardware, again the ordinary way.
          </p>
        </Drawer>
      </Part>

      <Closing
        points={[
          'On real machines, memory traffic matters more than the number of multiplications: loop order and blocking change the speed many times over.',
          'Strassen’s method pays only for large matrices and only when the recursion stops early; the best cutoff depends on the machine.',
          'Fast methods drift further from the exact answer in floating point, more so the deeper they recurse.',
          'The methods behind the bounds on ω are galactic: their value is in what they say, not in running them.',
        ]}
      >
        <Link href="/fast-multiplication/strassens-seven" className={LINK}>Strassen’s Seven</Link> for the method itself, and <Link href="/fast-multiplication/what-it-buys-you" className={LINK}>What It Buys You</Link> for where fast multiplication matters
        anyway.
      </Closing>
    </FastMultiplicationPageLayout>
  );
}
