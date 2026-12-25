import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { FastMultiplicationPageLayout } from '@/components/FastMultiplication/FastMultiplicationPageLayout';
import { Closing, Drawer, Fact, LINK, Opening, Part, Prose } from '@/components/FastMultiplication/shared/Part';
import { TensorGame } from '@/components/FastMultiplication/Machines/TensorGame';
import { BigSearch } from '@/components/FastMultiplication/Machines/BigSearch';
import { ModTwoTrap } from '@/components/FastMultiplication/Machines/ModTwoTrap';

export const metadata: Metadata = {
  title: 'Machines That Search | Fast Multiplication | MathAtlas',
  description: 'Play the tensor game AlphaTensor learned, run a flip search on 4 × 4 matrices in the background, and multiply real matrices with a 47-product scheme that only works modulo 2.',
};

export default function MachinesPage() {
  return (
    <FastMultiplicationPageLayout slug="machines-that-search">
      <Opening title="Machines That Search">
        For fifty years, small schemes were found by hand or by modest computer searches. In 2022 DeepMind’s AlphaTensor turned the search into a game and found new records, and within weeks mathematicians with simpler searches had beaten
        some of them. By 2025 computers held many of the records for small sizes.
      </Opening>

      <Part
        title="The Tensor Game"
        intro="Start from the 2 × 2 multiplication tensor and take away one product at a time. Reach zero in seven moves and you have rebuilt Strassen’s scheme."
        demo={<TensorGame />}
        minHeight={900}
      >
        <Fact kind="Fact">
          A scheme with r products is the same thing as a way of writing the multiplication tensor as a sum of r rank-one pieces. Each move of the game subtracts one piece, so reaching zero in r moves finds a scheme with r products.
        </Fact>
      </Part>

      <Part
        title="A Bigger Search"
        intro="A random walk through correct schemes for 4 × 4 and 3 × 4 × 5 products, running in the background. How close does it get to the records?"
        demo={<BigSearch />}
        minHeight={760}
      >
        <Prose>
          The space of schemes grows explosively with the size. For 4 × 4 the walk gets quickly to about 50 products and then stalls: going further needs moves that temporarily make things worse, and a lot of patience. The records were found with
          far more computing time and cleverer moves.
        </Prose>
      </Part>

      <Part
        title="Right Modulo 2, Wrong Otherwise"
        intro="AlphaTensor’s most famous find, 47 products for 4 × 4, works only when 1 + 1 = 0. Multiply real matrices with it."
        demo={<ModTwoTrap />}
        minHeight={820}
      >
        <Drawer title="The records by December 2026">
          <p>
            For 3 × 3 matrices the record is still Laderman’s 23 from 1976. For 4 × 4 it is 47 modulo 2 (AlphaTensor, 2022), and 48 for ordinary numbers: AlphaEvolve found one with complex numbers in 2025, and Dumas,
            Pernet and Sedoglavic one with fractions the same year. For 5 × 5, Moosbauer and Poole reached 93 in 2025.
          </p>
          <p>
            Lower bounds lag behind: over every field no 3 × 3 scheme can use fewer than 19 products (Bläser, 2003). Modulo 2, a run of 2026 preprints raised the bound to 20, 21 and 22 (Rudich and Rousseau, with a Lean proof), and later
            preprints with Lean proofs claimed 23, which would settle the count for schemes with whole-number coefficients. None had been refereed by December 2026.
          </p>
        </Drawer>
      </Part>

      <Closing
        points={[
          'Finding a scheme is the same as writing the multiplication tensor as a sum of few rank-one pieces; AlphaTensor treated it as a one-player game.',
          'Local searches through correct schemes, the flip graphs of Kauers and Moosbauer, improved several records with simpler means.',
          'Schemes found modulo 2 can fail for ordinary numbers: the famous 47 for 4 × 4 is one.',
          'Small records improve the bound on ω only a little; the big drops came from approximate schemes and the laser method.',
        ]}
      >
        <Link href="/fast-multiplication/hunting-for-shortcuts" className={LINK}>Hunting for Shortcuts</Link> for flips by hand, and <Link href="/fast-multiplication/nine-quarters" className={LINK}>Nine Quarters</Link> for the 2026 bound.
      </Closing>
    </FastMultiplicationPageLayout>
  );
}
