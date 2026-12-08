import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { AbcConjecturePageLayout } from '@/components/AbcConjecture/AbcConjecturePageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { PowerGaps } from '@/components/AbcConjecture/Powers/PowerGaps';
import { HallSearch } from '@/components/AbcConjecture/Powers/HallSearch';
import { PowerfulNeighbours } from '@/components/AbcConjecture/Powers/PowerfulNeighbours';

export const metadata: Metadata = {
  title: 'Powers Side by Side | abc Conjecture | MathAtlas',
  description:
    'Perfect powers and powerful numbers that sit close together: 8 and 9 and Mihăilescu’s proof of Catalan’s conjecture, Pillai’s gaps, cubes near squares and Hall’s conjecture with Elkies’s record, and consecutive powerful numbers from Pell equations.',
};

export default function PowersSideBySidePage() {
  return (
    <AbcConjecturePageLayout slug="powers-side-by-side">
      <PageHeader title="Powers Side by Side" theme="violet">
        <p>
          8 = 2³ and 9 = 3² sit next to each other. Two numbers built from high powers of few primes have small radicals, so when they are
          close together their difference makes an abc triple of high quality. The conjecture therefore predicts that perfect powers keep
          their distance, and a whole family of old problems, from Catalan in 1844 to Hall in 1971, are special cases.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="Gaps Between Perfect Powers"
          theme="violet"
          description={
            <p>
              Every perfect power up to N on a logarithmic line. Choose a gap k and see every pair of perfect powers that differ by exactly
              k.
            </p>
          }
        />
        <PowerGaps />
        <DeepDive title="Catalan, Mihăilescu and Pillai" accentColor="violet">
          <p>
            Eugène Catalan conjectured in 1844 that 8 and 9 are the only consecutive perfect powers. Robert Tijdeman showed in 1976, using
            Baker’s bounds on linear forms in logarithms, that any other pair is below an explicit, astronomically large bound, and Preda
            Mihăilescu finished the problem in 2002 with an algebraic argument about cyclotomic fields (published 2004).
          </p>
          <p>
            S. S. Pillai conjectured in 1931 that for each k, the equation x<sup>p</sup> − y<sup>q</sup> = k has only finitely many solutions
            with p, q ≥ 2. Not a single case k ≥ 2 is proved. The abc conjecture gives all of them: in the triple y<sup>q</sup> + k =
            x<sup>p</sup> the radical is at most k·x·y, roughly k·(x<sup>p</sup>)<sup>1/p + 1/q</sup>, and 1/p + 1/q ≤ 5/6 unless p = q = 2,
            where x² − y² = k factors and has finitely many solutions anyway. The conjecture also predicts that the gaps between consecutive
            perfect powers tend to infinity.
          </p>
        </DeepDive>
      </section>

      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Cubes Near Squares"
          theme="violet"
          description={
            <p>
              For every x up to X, find the square nearest x³ and score how close it is against √x. Press Play: the search runs in slices,
              and Elkies’s record is plotted for scale.
            </p>
          }
        />
        <HallSearch />
        <DeepDive title="Hall’s conjecture and Elkies’s record" accentColor="violet">
          <p>
            Marshall Hall Jr. conjectured in 1971 that x³ − y², when not zero, has absolute value at least C·√x. Most experts now believe
            that is false and that the right statement is |x³ − y²| ≫ x<sup>1/2 − ε</sup> for every ε &gt; 0, the weak Hall conjecture.
            The abc conjecture implies it, through the triple y² + k = x³ (Nitaj, 1996, among others): the radical is at most |k|·x·y, about
            |k|·x<sup>5/2</sup>, while c is about x³.
          </p>
          <p>
            Noam Elkies found x = 5853886516781223 with x³ − y² = 1641843, about 46.6 times smaller than √x, by lattice reduction (published
            in the proceedings of ANTS IV, 2000). The demo recomputes it with BigInt arithmetic. The polynomial version is a theorem:
            Davenport proved in 1965 that deg(f³ − g²) ≥ ½ deg f + 1 for polynomials with f³ ≠ g², a consequence of Mason–Stothers in{' '}
            <Link href="/abc-conjecture/polynomials-mason-stothers" className="text-module hover:underline">
              The Theorem for Polynomials
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Powerful Neighbours"
          theme="violet"
          description={
            <p>
              A number is powerful when every prime in it appears at least squared. Consecutive pairs never run out, thanks to Pell’s
              equation, but nobody has found three in a row.
            </p>
          }
        />
        <PowerfulNeighbours />
        <DeepDive title="Pairs forever, triples never?" accentColor="violet">
          <p>
            x² − 8y² = 1 has infinitely many solutions (3, 1), (17, 6), (99, 35), …, and each gives consecutive powerful numbers 8y² and x²,
            since 8y² = 2³·y². Solomon Golomb noted this in 1970; other pairs, such as 675 = 3³·5² and 676 = 26², come from other Pell equations. Each pair n, n + 1 is an
            abc hit 1 + n = n + 1, because the radical of a powerful number is at most its square root; but their quality tends to 1, so they
            do not trouble the conjecture.
          </p>
          <p>
            Three consecutive powerful numbers n − 1, n, n + 1 would be another matter. Then 1 + (n² − 1) = n² is a triple whose radical is at
            most √(n² − 1)·√n, less than n<sup>3/2</sup>, so its quality is above 4/3. Erdős conjectured that no three consecutive powerful
            numbers exist; abc implies there are at most finitely many. The same reasoning makes abc predict that runs of consecutive numbers
            divisible by high powers are short, a theme continued in{' '}
            <Link href="/abc-conjecture/wieferich-and-other-consequences" className="text-module hover:underline">
              Wieferich and Other Consequences
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="violet">
        <ul className="space-y-2 text-sm">
          <li>Close perfect powers make abc triples of high quality, so abc predicts powers keep their distance.</li>
          <li>Catalan: 8 and 9 are the only consecutive perfect powers (Mihăilescu, 2002). Pillai’s finitely-many-per-gap is open, and follows from abc.</li>
          <li>Hall’s conjecture, |x³ − y²| ≫ x<sup>1/2 − ε</sup>, follows from abc; Elkies’s record has √x / |x³ − y²| ≈ 46.6.</li>
          <li>Consecutive powerful pairs are infinite and are hits of quality near 1; three in a row would have quality above 4/3.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/abc-conjecture/the-radical" className="text-module hover:underline">
            The Radical
          </Link>{' '}
          for powerful numbers and their count,{' '}
          <Link href="/abc-conjecture/fermat-from-abc" className="text-module hover:underline">
            Fermat from abc
          </Link>{' '}
          for sums of powers, and the{' '}
          <Link href="/number-theory" className="text-module hover:underline">
            Number Theory
          </Link>{' '}
          module for Pell’s equation.
        </p>
      </SummaryCard>
    </AbcConjecturePageLayout>
  );
}
