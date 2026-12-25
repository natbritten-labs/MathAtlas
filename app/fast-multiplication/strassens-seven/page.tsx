import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { FastMultiplicationPageLayout } from '@/components/FastMultiplication/FastMultiplicationPageLayout';
import { Closing, Drawer, Fact, LINK, Opening, Part, Prose } from '@/components/FastMultiplication/shared/Part';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { SevenProducts } from '@/components/FastMultiplication/Strassen/SevenProducts';
import { AlgorithmRace } from '@/components/FastMultiplication/Strassen/AlgorithmRace';
import { AdditionsCount } from '@/components/FastMultiplication/Strassen/AdditionsCount';

export const metadata: Metadata = {
  title: 'Strassen’s Seven Products | Fast Multiplication | MathAtlas',
  description: 'Check Strassen’s seven products on numbers you choose, race his algorithm against the ordinary method on your own device, and count the additions it costs.',
};

export default function StrassenPage() {
  return (
    <FastMultiplicationPageLayout slug="strassens-seven">
      <Opening title="Strassen’s Seven">
        In 1969 Volker Strassen published a paper of barely three pages called “Gaussian Elimination is not Optimal”. It showed that two 2 × 2 matrices can be multiplied with seven products instead of eight, and so that the n<sup>3</sup>{' '}
        methods for multiplying matrices, inverting them and solving equations can all be beaten. It started a question that was still being answered in 2026.
      </Opening>

      <Part
        title="Seven Products on Your Own Numbers"
        intro="Each product multiplies a sum of entries of A by a sum of entries of B. The four entries of C are sums and differences of the seven."
        demo={<SevenProducts />}
        minHeight={820}
      >
        <Prose>
          Expand the seven products and most of what they contain is rubbish: terms such as a<sub>11</sub>b<sub>22</sub> that belong nowhere in C. The signs are chosen so that the rubbish cancels exactly. It is not obvious how anyone found
          them; Strassen never said, and there are several ways to rediscover them, by hand or by machine, in <Link href="/fast-multiplication/hunting-for-shortcuts" className={LINK}>Hunting for Shortcuts</Link>.
        </Prose>
      </Part>

      <Part
        title="The Race"
        intro="Use the seven products on blocks, inside blocks, and race the result against the ordinary method on your own device."
        demo={<AlgorithmRace />}
        minHeight={940}
      >
        <Fact kind="Theorem" name="Strassen, 1969">
          Using the seven products on blocks recursively multiplies n × n matrices with O(n<sup>log<sub>2</sub> 7</sup>) arithmetic operations, and log<sub>2</sub> 7 ≈ 2.807.
        </Fact>
        <Prose>
          The pattern drawn at the top is the recursion itself. After k levels there are 7<sup>k</sup> products, and the entries of A each one uses follow the same pattern at every scale: a fractal, because the rule is applied inside itself.
        </Prose>
      </Part>

      <Part
        title="What the Additions Cost"
        intro="Seven products need eighteen additions where eight need four. Count everything, and see where the saving begins."
        demo={<AdditionsCount />}
        minHeight={720}
      >
        <Prose>
          Additions are why nobody uses the seven products on single numbers. Real programs recurse only while the blocks are large and then switch to the ordinary method, which is fast on modern processors for reasons{' '}
          <Link href="/fast-multiplication/fast-in-practice" className={LINK}>Fast in Practice</Link> explains.
        </Prose>
        <Drawer title="The exponent from the recursion">
          <p>
            Let T(n) be the operations for n × n matrices. One level makes seven products of half size and a fixed number of additions of n/2 × n/2 blocks, so T(n) = 7T(n/2) + c·n<sup>2</sup>. Each level down multiplies the products by 7 and divides
            the block area by 4, so the additions grow by 7/4 per level and are dominated by the bottom: T(n) is about a constant times 7<sup>log<sub>2</sub> n</sup> = n<sup>log<sub>2</sub> 7</sup>. The additions change the constant, not the exponent.
          </p>
        </Drawer>
      </Part>

      <Closing
        points={[
          'Strassen multiplied 2 × 2 matrices with seven products in 1969, using sums of entries and letting the extras cancel.',
          <>Used on blocks recursively, the seven products give n<sup>2.807</sup> operations instead of n<sup>3</sup>.</>,
          'Additions make it slower on small blocks; in practice it pays only above a crossover size.',
          'Winograd’s variant needs 15 additions, the fewest possible for seven products.',
        ]}
      >
        <ModuleLink href="/algorithms/recurrences">Recurrences and the Master Theorem</ModuleLink> for T(n) = 7T(n/2) + n<sup>2</sup>, and{' '}
        <Link href="/fast-multiplication/hunting-for-shortcuts" className={LINK}>Hunting for Shortcuts</Link> for how schemes like this are found and checked.
      </Closing>
    </FastMultiplicationPageLayout>
  );
}
