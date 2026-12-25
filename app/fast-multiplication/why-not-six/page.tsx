import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { FastMultiplicationPageLayout } from '@/components/FastMultiplication/FastMultiplicationPageLayout';
import { Closing, Drawer, Fact, LINK, Opening, Part, Prose } from '@/components/FastMultiplication/shared/Part';
import { SixFails } from '@/components/FastMultiplication/NotSix/SixFails';
import { CommutativeTrick } from '@/components/FastMultiplication/NotSix/CommutativeTrick';
import { BoundsLadder } from '@/components/FastMultiplication/NotSix/BoundsLadder';

export const metadata: Metadata = {
  title: 'Why Not Six? Lower Bounds for Small Products | Fast Multiplication | MathAtlas',
  description: 'Try every way to build a 2 × 2 matrix product from six products and watch each fail, see what commuting entries allow, and compare the best known schemes with the lower bounds for small sizes.',
};

export default function NotSixPage() {
  return (
    <FastMultiplicationPageLayout slug="why-not-six">
      <Opening title="Why Not Six?">
        If seven products are enough for 2 × 2 matrices, why not six, which would give an exponent of log<sub>2</sub> 6 ≈ 2.585? Because six is impossible, and that can be checked by trying everything. For larger sizes, though, nobody knows the
        fewest, and the gaps are wide.
      </Opening>

      <Part
        title="Six Products, Every Way"
        intro="If six products worked, two of them would complete the four entries of the answer to a space spanned by products. Pick two, then try all 25,200 pairs."
        demo={<SixFails />}
        minHeight={760}
      >
        <Fact kind="Theorem" name="Winograd; Hopcroft and Kerr, 1971">
          Every bilinear scheme for 2 × 2 matrices needs at least seven products, whatever numbers its coefficients are. In 1978 Hans de Groote showed that every seven-product scheme is Strassen’s, seen in different coordinates.
        </Fact>
      </Part>

      <Part
        title="What Commuting Would Buy"
        intro="If the entries can be swapped in a product, as numbers can, a row times a column needs only half the products. Blocks cannot be swapped."
        demo={<CommutativeTrick />}
        minHeight={680}
      >
        <Prose>
          This is why the schemes in this module are bilinear: each product is a sum of entries of A times a sum of entries of B, never two entries of A together. A scheme of that kind works on blocks, so its saving can be used inside
          itself. Tricks that rely on commuting save a constant factor and no more.
        </Prose>
      </Part>

      <Part
        title="How Far Apart the Bounds Are"
        intro="For 2 × 2 the answer is known. For 3 × 3 and beyond, the fewest products known and the best proved lower bound are far apart."
        demo={<BoundsLadder />}
        minHeight={560}
      >
        <Prose>
          Lower bounds are hard because they are statements about every possible scheme. For 3 × 3 matrices, Markus Bläser’s 19 from 2003 is still the best refereed bound over general fields, against Laderman’s 23. Arithmetic modulo 2 is easier to search
          exhaustively, and in 2026 preprints with Lean proofs claimed 22 and then 23, which would settle that case. A scheme with whole-number coefficients also works modulo 2, so those bounds cover such schemes too, though not ones that use
          fractions.
        </Prose>
        <Drawer title="Lower bounds in general">
          <p>
            For n × n matrices every scheme needs at least n<sup>2</sup> products, because each of them gives at most one new independent combination and the answer has n<sup>2</sup> independent entries. Proving more than about 3n<sup>2</sup> for
            schemes has resisted every attempt. For the exponent, the only bound known before 2026 was the obvious ω ≥ 2. <Link href="/fast-multiplication/the-floor" className={LINK}>The Floor</Link> is about the 2026 claim that ω is in fact 9/4.
          </p>
        </Drawer>
      </Part>

      <Closing
        points={[
          'Seven products are needed for 2 × 2 matrices, and Strassen’s scheme is the only way to do it, up to coordinates.',
          'Six can be ruled out modulo 2 by trying all 25,200 ways to complete the answers.',
          'Tricks that need entries to commute halve the work but cannot be used on blocks.',
          'For 3 × 3 the refereed bounds leave everything from 19 to 23 open; preprints from 2026 claim 23 is exact for whole-number coefficients.',
        ]}
      >
        <Link href="/fast-multiplication/the-multiplication-tensor" className={LINK}>The Multiplication Tensor</Link> for the geometry behind these bounds, and <Link href="/fast-multiplication/the-floor" className={LINK}>The Floor</Link> for the
        lower bound on ω.
      </Closing>
    </FastMultiplicationPageLayout>
  );
}
