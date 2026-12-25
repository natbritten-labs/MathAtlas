import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { FastMultiplicationPageLayout } from '@/components/FastMultiplication/FastMultiplicationPageLayout';
import { Closing, Drawer, Fact, LINK, Opening, Part, Prose } from '@/components/FastMultiplication/shared/Part';
import { PolynomialPacking } from '@/components/FastMultiplication/NineQuarters/PolynomialPacking';
import { PackingLimit } from '@/components/FastMultiplication/NineQuarters/PackingLimit';
import { ThinMatrices } from '@/components/FastMultiplication/NineQuarters/ThinMatrices';
import { NINE_QUARTERS_UPPER, OUTSIDE_PROOFS } from '@/lib/fast-multiplication/records';

export const metadata: Metadata = {
  title: 'Nine Quarters: ω ≤ 9/4 | Fast Multiplication | MathAtlas',
  description: 'The polynomial packing behind the 2026 bound ω ≤ 9/4, checked exactly; how the bound falls towards 9/4 as the packing grows; and the claimed exact exponent for thin matrices.',
};

export default function NineQuartersPage() {
  return (
    <FastMultiplicationPageLayout slug="nine-quarters">
      <Opening title="Nine Quarters">
        On 6 October 2026 OpenAI released a proof that ω ≤ 9/4 over the complex numbers, checked in the Lean proof assistant. After thirty-five years of tiny gains, from 2.3755 to 2.3713, the bound dropped by more than a tenth in one step.
        Within weeks mathematicians elsewhere had written the argument out in their own ways, some for every field. None of these papers had been refereed by December 2026.
      </Opening>

      <Part
        title="Packing Products"
        intro="The idea in its simplest form, from Rafael Pass’s note: a few products of slightly longer polynomials, each carrying a small extra piece, do the work of two more."
        demo={<PolynomialPacking />}
        minHeight={1000}
      >
        <Prose>
          Polynomial products are themselves tensors, and the packing is a way of fitting c + 1 of them, and one more, into c. Applied to the right tensors, raised to high powers and combined with the τ-theorem, this gives bounds on ω.
        </Prose>
      </Part>

      <Part
        title="Towards 9/4"
        intro="Each choice of c gives a bound on ω. Slide c up and watch the bound fall towards 9/4."
        demo={<PackingLimit />}
        minHeight={640}
      >
        <Fact kind="Claim" name="OpenAI, released 6 October 2026">
          ω ≤ 9/4 over the complex numbers. Lean proof, re-checked independently, not yet refereed.{' '}
          <a href={NINE_QUARTERS_UPPER} className={LINK} target="_blank" rel="noreferrer">The paper</a>.
        </Fact>
        <Drawer title="The proof in other hands">
          <ul className="list-disc space-y-1 pl-5">
            {OUTSIDE_PROOFS.map((p) => (
              <li key={p.source}>
                {p.who}, {p.date}: {p.what}.{' '}
                <a href={p.source} className={LINK} target="_blank" rel="noreferrer">arXiv</a>
              </li>
            ))}
          </ul>
          <p>
            All four start from OpenAI’s ideas, so they are fresh accounts of one proof rather than separate discoveries. Amanov, van den Berg and Zuiddam also showed that these ingredients cannot give a bound below 9/4: getting lower would need
            a new idea, not a better packing.
          </p>
        </Drawer>
      </Part>

      <Part
        title="Thin Matrices"
        intro="How much does it cost to multiply a square matrix by a thin one? The claim of 24 November 2026 gives an exact formula for every shape."
        demo={<ThinMatrices />}
        minHeight={700}
      >
        <Prose>
          The same announcement claimed that 9/4 is exactly right: no method does better. That claim is the subject of <Link href="/fast-multiplication/the-floor" className={LINK}>The Floor</Link>, and it rests on weaker outside support than the upper
          bound.
        </Prose>
      </Part>

      <Closing
        points={[
          'In 2026 OpenAI proved ω ≤ 9/4 over the complex numbers, with a Lean proof that has been re-checked; four outside papers have written the argument out afresh, and none is refereed yet.',
          'The key is a packing: c products of slightly longer polynomials give c + 2 products, one of them in the part proportional to ε.',
          'The packing’s bound beats the laser method’s record from ten products on and tends to 9/4.',
          <>A claimed formula gives the exponent for every shape of product; up to n<sup>1/2</sup> columns would come almost free.</>,
        ]}
      >
        <Link href="/fast-multiplication/the-floor" className={LINK}>The Floor</Link> for the matching lower bound, and <Link href="/fast-multiplication/where-it-stands" className={LINK}>Where It Stands</Link> for the full timeline.
      </Closing>
    </FastMultiplicationPageLayout>
  );
}
