import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { FastMultiplicationPageLayout } from '@/components/FastMultiplication/FastMultiplicationPageLayout';
import { Closing, Drawer, Fact, LINK, Opening, Part, Prose } from '@/components/FastMultiplication/shared/Part';
import { EasyConstruction } from '@/components/FastMultiplication/Laser/EasyConstruction';
import { LaserTuner } from '@/components/FastMultiplication/Laser/LaserTuner';
import { ProgressionFree } from '@/components/FastMultiplication/Laser/ProgressionFree';

export const metadata: Metadata = {
  title: 'The Laser Method | Fast Multiplication | MathAtlas',
  description: 'Coppersmith and Winograd’s tensor made from q + 2 approximate products, the share of each piece that gives ω ≤ 2.388, and the progression-free sets that keep the copies apart.',
};

export default function LaserPage() {
  return (
    <FastMultiplicationPageLayout slug="the-laser-method">
      <Opening title="The Laser Method">
        In 1986 Volker Strassen found a way to get bounds from tensors that are not sums of independent products at all. Coppersmith and Winograd sharpened it in 1987 with a tensor of their own, and from 1990 until 2026 every record on ω came
        from their tensor and higher and higher powers of it.
      </Opening>

      <Part
        title="Three Products That Overlap"
        intro="Coppersmith and Winograd’s easy tensor: three products of size q that share one index, made approximately with only q + 2 products."
        demo={<EasyConstruction />}
        minHeight={940}
      >
        <Prose>
          If the three pieces were independent, the τ-theorem would give a bound right away. They are not: each uses the index 0 of one of the three sides. The laser method takes a huge power of the tensor, where the pieces become long words, and
          sets variables to zero until the words that survive no longer overlap. What is left is a sum of independent products, and the τ-theorem applies.
        </Prose>
        <Fact kind="Theorem" name="Coppersmith and Winograd, 1990">
          For every q, ω ≤ log<sub>q</sub>(4(q + 2)<sup>3</sup>/27). At q = 8 this is 2.404.
        </Fact>
      </Part>

      <Part
        title="Tuning the Mix"
        intro="The complete tensor adds three corner terms at no extra cost. How much of each kind of piece should the surviving words use?"
        demo={<LaserTuner />}
        minHeight={780}
      >
        <Prose>
          Every refereed record from 1990 to 2025 came from running this optimisation on a higher power of the same tensor, with more and more kinds of pieces and shares to choose. The improvements shrank: from 2.3755 in 1990 to 2.3729 in 2012 and
          2.371339 in 2025.
        </Prose>
      </Part>

      <Part
        title="Keeping the Copies Apart"
        intro="To separate the surviving words, the method labels them with numbers and keeps only labels free of three-term progressions. How many numbers can avoid them?"
        demo={<ProgressionFree />}
        minHeight={720}
      >
        <Drawer title="Why progressions">
          <p>
            Each word is given three labels, one for each side, by a random hash, so that the three labels of a surviving piece form an arithmetic progression. Keeping only labels from a set with no other progressions means two different
            pieces can never share a variable without being the same piece. The bigger the set, the fewer words are thrown away.
          </p>
          <p>
            Sets of size N<sup>1 − o(1)</sup> lose only a factor that vanishes in the exponent, so the method’s bound is limited by the tensor, not by the hashing.
          </p>
        </Drawer>
      </Part>

      <Closing
        points={[
          'The laser method gets bounds from sums of products that overlap, by taking large powers and zeroing out until the pieces are independent.',
          <>Coppersmith and Winograd’s tensor needs only q + 2 approximate products for 3q terms; its easy form gives ω ≤ log<sub>q</sub>(4(q + 2)<sup>3</sup>/27).</>,
          'Choosing the share of each kind of piece gives 2.388 at the first level, and higher powers crept down to 2.371339 by 2025.',
          'Progression-free sets keep the surviving copies apart, at no cost in the exponent.',
        ]}
      >
        <Link href="/fast-multiplication/nine-quarters" className={LINK}>Nine Quarters</Link> for the 2026 work that went past this method, and <Link href="/fast-multiplication/machines-that-search" className={LINK}>Machines That Search</Link> for
        the small schemes found by computer.
      </Closing>
    </FastMultiplicationPageLayout>
  );
}
