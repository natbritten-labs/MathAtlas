import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { FastMultiplicationPageLayout } from '@/components/FastMultiplication/FastMultiplicationPageLayout';
import { Closing, Drawer, Fact, LINK, Opening, Part, Prose } from '@/components/FastMultiplication/shared/Part';
import { RecordTimeline } from '@/components/FastMultiplication/Stands/RecordTimeline';
import { BiggestJumps } from '@/components/FastMultiplication/Stands/BiggestJumps';
import { WhenItPays } from '@/components/FastMultiplication/Stands/WhenItPays';

export const metadata: Metadata = {
  title: 'Where It Stands | Fast Multiplication | MathAtlas',
  description: 'Every record on the matrix multiplication exponent from 1969 to 2026 with its source and standing, how much each stretch of the story gained, and how large matrices would have to be for the savings to show, as of December 2026.',
};

export default function StandsPage() {
  return (
    <FastMultiplicationPageLayout slug="where-it-stands">
      <Opening title="Where It Stands">
        Fifty-seven years after Strassen, the exponent of matrix multiplication may be settled: 9/4, if two claims from 2026 survive refereeing. This lesson gathers the whole record, with a source for every step and a plain label for how
        well each is established, as of December 2026.
      </Opening>

      <Part
        title="Every Record"
        intro="The best proved upper bound on ω, from 1969 to 2026. Zoom in on the long, slow decades of the laser method, and on the autumn of 2026."
        demo={<RecordTimeline />}
        minHeight={860}
      >
        <Fact kind="Status" name="December 2026">
          Refereed: 2 ≤ ω ≤ 2.371339. Claimed with Lean proofs, not yet refereed: ω ≤ 9/4 (re-checked, and written out afresh in four outside papers) and ω ≥ 9/4 (one outside check).
        </Fact>
      </Part>

      <Part
        title="The Biggest Jumps"
        intro="Most records shaved off a few thousandths or less. A handful of ideas did nearly all the work. Sweep across the staircase to add records up."
        demo={<BiggestJumps />}
        minHeight={640}
      >
        <Prose>
          The big drops each came with a new idea: Strassen’s seven products, approximate schemes and Schönhage’s τ-theorem, the laser method, and in 2026 packings that went past the laser method’s limits. The decades in between refined
          those ideas.
        </Prose>
      </Part>

      <Part
        title="When Would It Pay?"
        intro="An exponent of 9/4 says nothing about where the savings begin. That depends on a hidden constant. Choose one and see how large the matrices would have to be."
        demo={<WhenItPays />}
        minHeight={760}
      >
        <Prose>
          Small matrices are a separate question, and an open one: among square sizes only 2 × 2 is settled for every kind of number, at seven products. <Link href="/fast-multiplication/why-not-six" className={LINK}>Why Not Six?</Link> compares the best schemes and the best lower bounds for 3 × 3, 4 × 4 and 5 × 5.
        </Prose>
        <Drawer title="What could still change">
          <p>
            Refereeing could find gaps in either 2026 claim; the floor depends on a formal model of computation and on a chain of results that had one outside check. If both stand, the open questions move elsewhere: the constants hidden in
            n<sup>9/4</sup>, practical methods that beat the ordinary one by more than Strassen’s, and exact counts for small sizes.
          </p>
          <p>
            The arXiv also holds a claim that contradicts the floor: Zhi-Wei Sun argued in September 2026 that ω = 2 (<a href="https://arxiv.org/abs/2610.13971" className={LINK} target="_blank" rel="noreferrer">arXiv:2610.13971</a>), without a Lean proof. Both cannot be right.
          </p>
          <p>The status labels on this page were last checked on 25 December 2026.</p>
        </Drawer>
      </Part>

      <Closing
        points={[
          'From 1969 to 2025 the refereed bound fell from 3 to 2.371339, most of it by 1990.',
          'In 2026 OpenAI released Lean proofs of ω ≤ 9/4 and ω ≥ 9/4. Both have been re-checked from outside, the first more thoroughly; neither is refereed yet.',
          'The biggest single drops were Schönhage’s in 1981 and Strassen’s in 1969.',
          'Only 2 × 2 is settled among small sizes: seven products, no fewer.',
        ]}
      >
        <Link href="/fast-multiplication/three-products-instead-of-four" className={LINK}>Three Products Instead of Four</Link> to start the story from the beginning, and <Link href="/fast-multiplication/nine-quarters" className={LINK}>Nine Quarters</Link> for
        the 2026 bound.
      </Closing>
    </FastMultiplicationPageLayout>
  );
}
