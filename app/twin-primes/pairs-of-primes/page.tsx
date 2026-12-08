import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { TwinPrimesPageLayout } from '@/components/TwinPrimes/TwinPrimesPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { TwinLights } from '@/components/TwinPrimes/Pairs/TwinLights';
import { SixColumns } from '@/components/TwinPrimes/Pairs/SixColumns';
import { GapStats } from '@/components/TwinPrimes/Pairs/GapStats';

export const metadata: Metadata = {
  title: 'Pairs of Primes | Twin Primes | MathAtlas',
  description:
    'Twin primes are primes two apart, like 11 and 13. Light them up on an Ulam spiral, see why every pair after (3, 5) is 6n − 1 and 6n + 1, and count the gaps between primes live to see why 2 is the smallest gap that can repeat.',
};

export default function PairsOfPrimesPage() {
  return (
    <TwinPrimesPageLayout slug="pairs-of-primes">
      <PageHeader title="Pairs of Primes" theme="purple">
        <p>
          Two primes are <strong>twins</strong> if they differ by 2: (3, 5), (5, 7), (11, 13), (17, 19), (29, 31), (41, 43) and on, to (1,000,037,
          1,000,039) and far beyond. Apart from 2 and 3 no two primes can be closer, since one of any two neighbours is even. The{' '}
          <strong>twin prime conjecture</strong> says there are infinitely many twin pairs. Nobody has proved it, and nobody has found a reason it
          could fail.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="Light Up the Twins"
          theme="purple"
          description={
            <p>
              Every prime up to N, in sky blue, with the twin primes in purple. Switch between the Ulam spiral and plain rows, and click a dot to read
              it.
            </p>
          }
        />
        <TwinLights />
        <DeepDive title="Who asked first" accentColor="purple">
          <p>
            The name, “Primzahlzwilling” in German, is usually credited to Paul Stäckel (1862–1919). The question is older. In 1849 Alphonse de Polignac
            conjectured that every even number is the difference of two consecutive primes in infinitely many ways, which for the number 2 is the twin
            prime conjecture. Euclid’s proof that there are infinitely many primes says nothing about pairs, and no variation of it is known that does.
          </p>
          <p>
            Stanisław Ulam drew the spiral in 1963 while doodling during a talk. Primes cluster along diagonals because the diagonals are values of
            quadratic polynomials of the form 4n² + bn + c, some of which take prime values unusually often. Twins show no such lines of their own: they
            follow wherever two neighbouring diagonals are both rich in primes.
          </p>
        </DeepDive>
      </section>

      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Six Columns"
          theme="purple"
          description={
            <p>
              Write the numbers in rows of m. Columns that share a factor with m hold at most one prime, so the primes crowd into the others. Pick 6
              columns, then 30.
            </p>
          }
        />
        <SixColumns />
        <DeepDive title="Why twins sit at 6n ± 1" accentColor="purple">
          <p>
            Every integer is 6n, 6n + 1, 6n + 2, 6n + 3, 6n + 4 or 6n + 5. The classes 6n, 6n + 2 and 6n + 4 are even, and 6n + 3 is a multiple of 3, so
            every prime above 3 is 6n + 1 or 6n + 5 = 6(n + 1) − 1. Two primes two apart must then be 6n − 1 and 6n + 1, with the multiple of 6 between
            them. So every twin pair after (3, 5) has a multiple of 6 as its centre: 6, 12, 18, 30, 42, 60, 72 and so on.
          </p>
          <p>
            The same argument with more primes says more. Modulo 30 = 2·3·5 a twin pair can only start at 11, 17 or 29, and modulo 210 at 15 classes.
            In general, modulo the product of the primes up to y, twin pairs can start in ∏(p − 2) classes over the odd primes p ≤ y, compared with
            ∏(p − 1) classes for single primes. That ratio, corrected for the fact that pairs are counted in pairs, is where the twin prime constant
            comes from: see{' '}
            <Link href="/twin-primes/the-twin-prime-constant" className="text-module hover:underline">
              The Twin Prime Constant
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Gaps Between Primes"
          theme="purple"
          description={
            <p>
              Count every gap between consecutive primes up to N. Gap 2, in purple, is the twin pairs. The second panel shows why two gaps of 2 in a row
              happen only once.
            </p>
          }
        />
        <GapStats />
        <DeepDive title="Why 2 is the smallest gap that can repeat" accentColor="purple">
          <p>
            After 2, every prime is odd, so the gap between two odd primes is even. A gap of 1 happens once, between 2 and 3. A gap of 2 is therefore the
            smallest gap that could occur infinitely often, and the twin prime conjecture says it does. The question whether some gap occurs infinitely
            often was open until 2013, when Yitang Zhang proved that some gap below 70 million does; the bound is now 246 (see{' '}
            <Link href="/twin-primes/gpy-and-zhang" className="text-module hover:underline">
              GPY and Zhang
            </Link>{' '}
            and{' '}
            <Link href="/twin-primes/maynard-tao-and-polymath" className="text-module hover:underline">
              Maynard, Tao and Polymath
            </Link>
            ).
          </p>
          <p>
            Patterns of several gaps need more care. Three numbers p, p + 2, p + 4 are in three different classes mod 3, so one of them is a multiple of 3,
            and (3, 5, 7) is the only prime triple of that shape. But p, p + 2, p + 6 can avoid 3, and there seem to be infinitely many such triples
            (5, 7, 11; 11, 13, 17; 17, 19, 23; …). Which patterns can repeat is the question of{' '}
            <Link href="/twin-primes/admissible-tuples" className="text-module hover:underline">
              Admissible Tuples
            </Link>
            .
          </p>
          <p>
            The histogram also shows that gaps of 6 are more common than gaps of 2 or 4. A gap of 2 or 4 needs p and p + 2 (or p + 4) both to avoid
            the multiples of 3, which leaves one class mod 3 out of two; a gap of 6 leaves both, so it is about twice as likely. Hardy and Littlewood’s
            conjecture makes this exact, and the jumping champions are taken up in{' '}
            <Link href="/twin-primes/gaps-large-and-small" className="text-module hover:underline">
              Gaps Large and Small
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="purple">
        <ul className="space-y-2 text-sm">
          <li>Twin primes are primes two apart. The twin prime conjecture, a special case of de Polignac’s conjecture of 1849, says there are infinitely many.</li>
          <li>Every prime above 3 is 6n ± 1, so every twin pair after (3, 5) is 6n − 1 and 6n + 1, with a multiple of 6 in the middle.</li>
          <li>Gaps between odd primes are even, so 2 is the smallest gap that can repeat; one of p, p + 2, p + 4 is always a multiple of 3.</li>
          <li>Twins thin out faster than primes, but up to every limit anyone has checked they keep coming.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/number-theory/prime-distribution" className="text-module hover:underline">
            Prime Distribution
          </Link>{' '}
          in Number Theory for how the primes themselves thin out,{' '}
          <Link href="/twin-primes/counting-twins" className="text-module hover:underline">
            Counting Twins
          </Link>{' '}
          for how many twins there are, and{' '}
          <Link href="/twin-primes/sieving-for-twins" className="text-module hover:underline">
            Sieving for Twins
          </Link>{' '}
          for striking out multiples to find them.
        </p>
      </SummaryCard>
    </TwinPrimesPageLayout>
  );
}
