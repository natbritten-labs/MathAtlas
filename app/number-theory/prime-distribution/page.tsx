import React from 'react';
import type { Metadata } from 'next';
import { NumberTheoryPageLayout } from '@/components/NumberTheory/NumberTheoryPageLayout';
import { Closing, Drawer, Fact, LessonLink, Opening, Part, Prose } from '@/components/NumberTheory/shared/Part';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { PrimeCountingFunctionPlot } from '@/components/NumberTheory/Distribution/PrimeCountingFunctionPlot';
import { PrimeGapsExplorer } from '@/components/NumberTheory/Distribution/PrimeGapsExplorer';
import { BertrandsPostulateDemo } from '@/components/NumberTheory/Distribution/BertrandsPostulateDemo';

export const metadata: Metadata = {
  title: 'Prime Number Theorem, Prime Gaps and Bertrand’s Postulate | Number Theory | MathAtlas',
  description: 'Count primes to ten million against three formulas, look at the primes near a 60-digit number and weigh the proof that a prime lies between n and 2n.',
};

export default function PrimeDistributionPage() {
  return (
    <NumberTheoryPageLayout slug="prime-distribution">
      <Opening title="The Distribution of Primes">
        One by one, primes seem to turn up as they please. Counted in bulk, they are remarkably regular. At about fifteen Gauss filled spare quarters of an hour by counting them in blocks of a thousand, and he noticed that near a large number <em>n</em> about one in ln <em>n</em> is prime. It took a century to prove.
      </Opening>

      <Part
        title="Counting Primes"
        intro={<>The amber staircase goes up one step at every prime. Slide <em>x</em> from ten to ten million and see how closely three formulas follow it.</>}
        demo={<PrimeCountingFunctionPlot />}
        minHeight={940}
      >
        <Fact kind="Theorem" name="The prime number theorem, 1896">
          Write π(<em>x</em>) for the number of primes up to <em>x</em>. Then π(<em>x</em>) divided by <em>x</em> / ln <em>x</em> tends to 1 as <em>x</em> grows.
        </Fact>
        <Drawer title="Two better guesses">
          <p>The chance 1 / ln <em>t</em> changes slowly as <em>t</em> grows, so it is better to add it up along the way than to use its value at the end. That gives the logarithmic integral li(<em>x</em>), which Gauss preferred. Riemann noticed that li(<em>x</em>) really counts squares, cubes and higher powers of primes as well, with smaller weights. Taking those off gives his R(<em>x</em>).</p>
          <p>Jacques Hadamard and Charles-Jean de la Vallée Poussin proved the theorem independently in 1896, using complex numbers. Atle Selberg and Paul Erdős found proofs without them in 1948.</p>
        </Drawer>
      </Part>

      <Part
        title="Neighbourhoods and Deserts"
        intro={<>Go anywhere on the number line, up to sixty digits out, and look at the next 1,500 numbers. Then build a desert as long as you like, on purpose.</>}
        demo={<PrimeGapsExplorer />}
        minHeight={960}
      >
        <Prose>
          On average the gap near <em>n</em> is ln <em>n</em>. Gaps of any length occur, because <em>k</em>! + 2, <em>k</em>! + 3, …, <em>k</em>! + <em>k</em> are all composite. Small gaps never die out either: Yitang Zhang proved in 2013 that some fixed gap occurs infinitely often.
        </Prose>
      </Part>

      <Part
        title="Always a Prime Between n and 2n"
        intro={<>This proof works by weighing. The middle number in a row of Pascal’s triangle is huge, and its small primes are not heavy enough to account for it. Touch a prime to see how much of it is left, then slide <em>n</em> up until the scales tip.</>}
        demo={<BertrandsPostulateDemo />}
        minHeight={900}
      >
        <Fact kind="Theorem" name="Chebyshev, 1852">
          For every whole number <em>n</em> ≥ 1 there is a prime <em>p</em> with <em>n</em> &lt; <em>p</em> ≤ 2<em>n</em>.
        </Fact>
      </Part>

      <Closing
        points={[
          'Near a large number n, about one number in ln n is prime.',
          'li(x) and Riemann’s R(x) are far better guesses than x / ln x.',
          'There are runs of composite numbers as long as you like.',
          'There is always a prime between n and 2n.',
        ]}
      >
        <LessonLink slug="primes-in-progressions">Primes in Progressions</LessonLink> for primes sorted by remainder, <LessonLink slug="zeta-function">The Zeta Function</LessonLink> for where the wobbles come from, <ModuleLink href="/riemann-hypothesis/the-prime-staircase">The Prime Staircase</ModuleLink> for the size of the error, <ModuleLink href="/twin-primes">Twin Primes</ModuleLink> for the smallest gaps, and <ModuleLink href="/goldbach-conjecture">Goldbach’s Conjecture</ModuleLink> for sums of two primes.
      </Closing>
    </NumberTheoryPageLayout>
  );
}
