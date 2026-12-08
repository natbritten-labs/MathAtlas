import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { DiophantineApproximationPageLayout } from '@/components/DiophantineApproximation/DiophantineApproximationPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { HurwitzRatios } from '@/components/DiophantineApproximation/Markov/HurwitzRatios';
import { MarkovTree } from '@/components/DiophantineApproximation/Markov/MarkovTree';
import { LagrangeSpectrum } from '@/components/DiophantineApproximation/Markov/LagrangeSpectrum';

export const metadata: Metadata = {
  title: 'The Golden Ratio Is Hardest | Diophantine Approximation | MathAtlas',
  description:
    'Hurwitz’s theorem and why √5 cannot be improved: the golden ratio is the hardest number to approximate. The tree of Markov triples x² + y² + z² = 3xyz, Cohn words, the Lagrange spectrum below 3 and Hall’s ray, and badly approximable numbers, all computed live.',
};

export default function GoldenRatioPage() {
  return (
    <DiophantineApproximationPageLayout slug="the-golden-ratio-is-hardest">
      <PageHeader title="The Golden Ratio Is Hardest" theme="teal">
        <p>
          Dirichlet’s theorem gives every irrational α infinitely many fractions with |α − p/q| &lt; 1/q². How much can the 1 be shrunk? In 1891 Adolf
          Hurwitz proved that 1/√5 always works, and that nothing smaller does, because of one number: the golden ratio φ = (1 + √5)/2. Its continued
          fraction is [1; 1, 1, 1, …], the smallest partial quotients possible, and that makes it the irrational number fractions approach most
          slowly. Behind Hurwitz’s constant sits a whole ladder of them, found by Andrey Markov in 1879–80, indexed by the solutions of an
          equation in whole numbers.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="Hurwitz’s Constant"
          theme="teal"
          description={
            <p>
              For each convergent pₙ/qₙ, the bar is qₙ²·|α − pₙ/qₙ|. A bar under the line is a convergent that beats the constant. Try φ against
              1/√5, then √2 against 1/√8.
            </p>
          }
        />
        <ClientOnly minHeight={520}>
          <HurwitzRatios />
        </ClientOnly>
        <DeepDive title="Why √5, and why φ" accentColor="teal">
          <p>
            The exact formula under the bars is qₙ²·|α − pₙ/qₙ| = 1/(αₙ₊₁ + qₙ₋₁/qₙ), where αₙ₊₁ = [aₙ₊₁; aₙ₊₂, …] is the tail of the continued
            fraction. A large partial quotient makes the tail large and the bar short. Émile Borel (1903) gave the cleanest form of Hurwitz’s
            argument: of any three consecutive convergents, at least one has a bar below 1/√5, so every irrational has infinitely many.
          </p>
          <p>
            For φ every tail is φ itself and qₙ₋₁/qₙ is a ratio of consecutive Fibonacci numbers, which tends to 1/φ. So the bars tend to
            1/(φ + 1/φ) = 1/√5, and for any c &lt; 1/√5 only finitely many fractions satisfy |φ − p/q| &lt; c/q²; any fraction within 1/(2q²) of a number is one of
            its convergents (Legendre), so no other fraction can help. The same holds for every number whose continued fraction ends in an infinite run of 1s:
            the numbers (aφ + b)/(cφ + d) with ad − bc = ±1, called equivalent to φ.
          </p>
        </DeepDive>
      </section>

      <section className="mt-12 space-y-4">
        <SectionHeader
          title="The Tree of Markov Triples"
          theme="teal"
          description={
            <p>
              Markov numbers are the whole numbers that appear in solutions of x² + y² + z² = 3xyz. Every solution grows from (1, 1, 1) by one move:
              replace an entry with 3 times the product of the other two, minus itself. Tap a node.
            </p>
          }
        />
        <ClientOnly minHeight={560}>
          <MarkovTree />
        </ClientOnly>
        <DeepDive title="Markov’s theorem and Cohn words" accentColor="teal">
          <p>
            Markov studied the minima of indefinite binary quadratic forms (Mathematische Annalen 15, 1879, and 17, 1880). Translated into
            approximation, his theorem says: the Lagrange values below 3, the best constants L for which |α − p/q| &lt; 1/(L·q²) has infinitely many
            solutions, are exactly √(9m² − 4)/m for the Markov numbers m = 1, 2, 5, 13, 29, 34, … The first three are √5, √8 and √221/5.
          </p>
          <p>
            Each Markov number comes with a periodic continued fraction made of the blocks 1, 1 and 2, 2. Harvey Cohn (1955) read these off with
            2 × 2 matrices: the word for a node is the concatenation of the words of its two outer neighbours, and the Markov number is a third of the
            trace of the product of the matrices [[a, 1], [1, 0]] along the word. The demo computes the Lagrange value from the word directly, as the
            largest [aₖ; aₖ₊₁, …] + [0; aₖ₋₁, …] around the period, and it matches √(9m² − 4)/m to every digit shown.
          </p>
          <p>
            One question about the tree is still open. Frobenius asked in 1913 whether each Markov number is the largest entry of exactly one triple.
            The uniqueness conjecture has been proved when the Markov number is a prime power (Baragar 1996, Schmutz 1996, Button 1998) and checked by
            computer far beyond any number in this demo, but not in general.
          </p>
        </DeepDive>
      </section>

      <section className="mt-12 space-y-4">
        <SectionHeader
          title="The Lagrange Spectrum"
          theme="teal"
          description={
            <p>
              Sample periodic continued fractions with partial quotients at most B and place each Lagrange value on the line. Below 3 they can only
              land on Markov values.
            </p>
          }
        />
        <ClientOnly minHeight={500}>
          <LagrangeSpectrum />
        </ClientOnly>
        <DeepDive title="Hall’s ray and badly approximable numbers" accentColor="teal">
          <p>
            A number is badly approximable when its Lagrange value is finite: some c &gt; 0 has |α − p/q| &gt; c/q² for every p/q. By the formula in
            the first demo, that happens exactly when the partial quotients are bounded. Quadratic irrationals are badly approximable, since their
            continued fractions are periodic. Whether any algebraic number of degree 3 or more is badly approximable is unknown; the partial
            quotients of ∛2 look like those of a random number, with occasional large ones.
          </p>
          <p>
            Above 3 the spectrum gets complicated, and then simple again. Marshall Hall (1947) showed it contains a whole half-line, and Gregory
            Freiman (1975) found where the half-line starts: 4.5278… Every number beyond that is the Lagrange value of something.
          </p>
          <p>
            The badly approximable numbers have measure zero, so a random number is not one (see{' '}
            <Link href="/diophantine-approximation/metric-theory" className="text-module hover:underline">
              Almost Every Number
            </Link>
            ). Yet Vojtěch Jarník proved in 1928 that they have Hausdorff dimension 1: a set of length zero as large as a set can be by that measure.
            The numbers with every partial quotient at most B form a Cantor-like fractal whose dimension tends to 1 as B grows; the{' '}
            <Link href="/fractals" className="text-module hover:underline">
              Fractals
            </Link>{' '}
            module has more on fractional dimension.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="teal">
        <ul className="space-y-2 text-sm">
          <li>Every irrational has infinitely many p/q with |α − p/q| &lt; 1/(√5·q²) (Hurwitz, 1891), and φ shows √5 cannot be enlarged.</li>
          <li>Excluding φ and its equivalents, the constant improves to √8; Markov’s ladder √5, √8, √221/5, … climbs to 3.</li>
          <li>The rungs are √(9m² − 4)/m for the Markov numbers m, which solve x² + y² + z² = 3xyz and grow on a binary tree.</li>
          <li>Badly approximable numbers are those with bounded partial quotients: measure zero, but full Hausdorff dimension.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/diophantine-approximation/continued-fractions" className="text-module hover:underline">
            Continued Fractions and Best Approximations
          </Link>{' '}
          for the convergents used here,{' '}
          <Link href="/diophantine-approximation/littlewoods-conjecture" className="text-module hover:underline">
            Littlewood’s Conjecture
          </Link>{' '}
          for pairs of badly approximable numbers, and{' '}
          <Link href="/diophantine-approximation/metric-theory" className="text-module hover:underline">
            Almost Every Number
          </Link>{' '}
          for what a typical continued fraction looks like.
        </p>
      </SummaryCard>
    </DiophantineApproximationPageLayout>
  );
}
