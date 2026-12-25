import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { FastMultiplicationPageLayout } from '@/components/FastMultiplication/FastMultiplicationPageLayout';
import { Closing, Drawer, Fact, LINK, Opening, Part, Prose } from '@/components/FastMultiplication/shared/Part';
import { SkipAnEntry } from '@/components/FastMultiplication/Floor/SkipAnEntry';
import { FloorChart } from '@/components/FastMultiplication/Floor/FloorChart';
import { StatusBoard } from '@/components/FastMultiplication/Floor/StatusBoard';

export const metadata: Metadata = {
  title: 'The Floor: Lower Bounds for Matrix Multiplication | Fast Multiplication | MathAtlas',
  description: 'Why every method must read every entry, how far refereed lower bounds reach, and the 2026 claim that ω is exactly 9/4, with its evidence kept apart from the upper bound’s.',
};

export default function FloorPage() {
  return (
    <FastMultiplicationPageLayout slug="the-floor">
      <Opening title="The Floor">
        Upper bounds need one clever method. Lower bounds must rule out every method, including ones nobody has thought of. For fifty years the floor under matrix multiplication barely rose above the obvious n<sup>2</sup>. In November 2026
        OpenAI claimed to have raised it all the way to n<sup>9/4</sup>, meeting the upper bound.
      </Opening>

      <Part
        title="The Obvious Floor"
        intro="A method that skips even one entry of the input can be fooled. Pick the entry, change it, and watch."
        demo={<SkipAnEntry />}
        minHeight={760}
      >
        <Fact kind="Fact">ω ≥ 2: every method must at least read 2n<sup>2</sup> numbers and write n<sup>2</sup>.</Fact>
      </Part>

      <Part
        title="Refereed and Claimed Floors"
        intro="How many multiplications must any method use? Refereed bounds grow like a constant times n squared, the claimed one like n to the power 9/4."
        demo={<FloorChart />}
        minHeight={760}
      >
        <Prose>
          A floor that grows faster wins eventually, but only eventually: for the small sizes where record schemes live, the claimed floor is the weakest of the three. Its power matters for ω, which is about the growth, not the constant.
        </Prose>
      </Part>

      <Part
        title="Two Halves, Kept Apart"
        intro="“ω = 9/4” is two claims, released seven weeks apart, with different evidence. Choose what to accept and see where ω can be."
        demo={<StatusBoard />}
        minHeight={720}
      >
        <Drawer title="How the floor is claimed to work">
          <p>
            The paper works in the model of formal arithmetic circuits: additions, subtractions, multiplications and divisions, with the answer required to be the right polynomial, not just right for the numbers of one field. It shows that every
            such circuit for n × n matrices needs at least n<sup>9/4</sup>/2 multiplication or division gates.
          </p>
          <p>
            The argument runs backwards: if matrices could be multiplied with a smaller exponent, then certain networks of tensors could be compressed so much that they would test whether the numbers in several separate lists are all different
            faster than is possible. The impossibility of that is the heart of the proof.
          </p>
        </Drawer>
      </Part>

      <Closing
        points={[
          <>Every method must read every entry, so ω ≥ 2; refereed bounds on the number of products grow only like a constant times n<sup>2</sup>.</>,
          <>OpenAI’s claim of 24 November 2026 gives at least n<sup>9/4</sup>/2 multiplication or division gates, which would make ω exactly 9/4.</>,
          'The floor has a Lean proof and one outside check, with caveats; the upper bound has been re-checked and written out afresh in four outside papers. Neither is refereed yet.',
        ]}
      >
        <Link href="/fast-multiplication/nine-quarters" className={LINK}>Nine Quarters</Link> for the upper bound, and <Link href="/fast-multiplication/where-it-stands" className={LINK}>Where It Stands</Link> for the whole story in one place.
      </Closing>
    </FastMultiplicationPageLayout>
  );
}
