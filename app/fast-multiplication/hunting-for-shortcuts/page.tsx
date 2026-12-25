import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { FastMultiplicationPageLayout } from '@/components/FastMultiplication/FastMultiplicationPageLayout';
import { Closing, Drawer, Fact, LINK, Opening, Part, Prose } from '@/components/FastMultiplication/shared/Part';
import { SchemeBench } from '@/components/FastMultiplication/Hunting/SchemeBench';
import { FlipByHand } from '@/components/FastMultiplication/Hunting/FlipByHand';
import { FlipSearch } from '@/components/FastMultiplication/Hunting/FlipSearch';

export const metadata: Metadata = {
  title: 'Hunting for Shortcuts: Checking and Finding Schemes | Fast Multiplication | MathAtlas',
  description: 'Check any matrix multiplication scheme exactly and break it on purpose, walk from eight products to seven by flips, and watch a random search find Strassen’s seven and Laderman’s 23.',
};

export default function HuntingPage() {
  return (
    <FastMultiplicationPageLayout slug="hunting-for-shortcuts">
      <Opening title="Hunting for Shortcuts">
        A recipe like Strassen’s is called a bilinear scheme: some products of sums, then sums of products. Checking one is mechanical and exact. Finding one used to need insight. Since 2022 it has also been done by computers walking
        through the space of correct schemes, and this lesson lets you do both.
      </Opening>

      <Part
        title="The Scheme Bench"
        intro="Choose a scheme, from Strassen’s to ones found by computer for 5 × 5 matrices, and check every pair of entries exactly. Then break it."
        demo={<SchemeBench />}
        minHeight={820}
      >
        <Fact kind="Fact">
          A scheme multiplies all matrices correctly exactly when, for every entry a of A, every entry b of B and every entry c of C, the coefficient of a·b in the formula for c is 1 when the ordinary product uses a·b there and 0 otherwise.
          These numbers form the multiplication tensor, the subject of a later lesson.
        </Fact>
      </Part>

      <Part
        title="From Eight to Seven by Hand"
        intro="Two products that share a factor can trade parts without changing what the scheme computes. Trade cleverly and a product disappears."
        demo={<FlipByHand />}
        minHeight={760}
      >
        <Prose>
          Working modulo 2, where 1 + 1 = 0, keeps the arithmetic tiny: each product is just three sets of entries. A flip changes two products and keeps the whole scheme correct, so every scheme you reach is a correct one. Most flips change
          nothing important; the hint follows one of the shortest routes to seven.
        </Prose>
      </Part>

      <Part
        title="Let a Search Do It"
        intro="Take flips at random, keep any that make a product vanish, and see how fast Strassen’s seven, and Laderman’s 23 for 3 × 3, come back."
        demo={<FlipSearch />}
        minHeight={760}
      >
        <Prose>
          For 3 × 3 matrices the best known count is still Laderman’s 23 from 1976, and the best refereed lower bound over general fields is 19. In 2026 several preprints, each with a Lean proof, claimed that modulo 2 no scheme with 22
          products exists, which would also rule out 22 for schemes with whole-number coefficients; none had been refereed by December 2026.
        </Prose>
        <Drawer title="Why modulo 2 first">
          <p>
            Over ordinary numbers a scheme’s coefficients can be any integers, fractions or even complex numbers, and the space is endless. Modulo 2 each coefficient is 0 or 1, so a 3 × 3 scheme is a list of sets of entries, and a computer can
            make millions of flips a second. Kauers and Moosbauer found schemes this way that beat the records for several rectangular sizes, then lifted them to ordinary numbers by solving for signs.
          </p>
          <p>
            Lifting can fail. A scheme can be right modulo 2 and wrong for ordinary numbers, because 1 + 1 = 0 hides terms that ordinary arithmetic keeps. The most famous example, 47 products for 4 × 4 found by AlphaTensor in 2022, is in the
            lesson on machines that search.
          </p>
        </Drawer>
      </Part>

      <Closing
        points={[
          'A bilinear scheme is a list of products of sums; it is correct exactly when its tensor matches the multiplication tensor.',
          'Checking a scheme is exact and quick: one check for every triple of entries.',
          'Flips change two products while keeping the scheme correct; a flip that empties a set removes a product.',
          'A random walk of flips finds Strassen’s seven and Laderman’s 23 in well under a second.',
        ]}
      >
        <Link href="/fast-multiplication/why-not-six" className={LINK}>Why Not Six?</Link> for the proof that seven is the floor for 2 × 2, and{' '}
        <Link href="/fast-multiplication/machines-that-search" className={LINK}>Machines That Search</Link> for larger searches and their records.
      </Closing>
    </FastMultiplicationPageLayout>
  );
}
