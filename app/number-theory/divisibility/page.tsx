import React from 'react';
import type { Metadata } from 'next';
import { NumberTheoryPageLayout } from '@/components/NumberTheory/NumberTheoryPageLayout';
import { Closing, Drawer, Fact, LessonLink, Opening, Part, Prose } from '@/components/NumberTheory/shared/Part';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { UlamSpiralExplorer } from '@/components/NumberTheory/Divisibility/UlamSpiralExplorer';
import { SieveOfEratosthenes } from '@/components/NumberTheory/Divisibility/SieveOfEratosthenes';
import { FactorLatticeExplorer } from '@/components/NumberTheory/Divisibility/FactorLatticeExplorer';

export const metadata: Metadata = {
  title: 'Prime Numbers, the Ulam Spiral and the Sieve of Eratosthenes | Number Theory | MathAtlas',
  description: 'Zoom through forty million numbers on Ulam’s spiral, run the sieve of Eratosthenes and see the divisors of any number as a crystal.',
};

export default function DivisibilityPage() {
  return (
    <NumberTheoryPageLayout slug="divisibility">
      <Opening title="Divisibility and Primes">
        Some numbers can be shared out equally and some cannot. Twelve eggs split into rows of 2, 3, 4 or 6. Thirteen make one long row and nothing else. Numbers like 13 are the primes. They are easy to describe, there is no end to them, and their pattern has kept people busy for more than two thousand years.
      </Opening>

      <Part
        title="Forty Million Numbers on a Spiral"
        intro={<>Write the whole numbers in a spiral and light up the primes. They ought to look like noise. Zoom in and out, follow the diagonal streaks, and type a formula to see which numbers it picks out.</>}
        demo={<UlamSpiralExplorer />}
        minHeight={860}
      >
        <Prose>
          Each streak belongs to a quadratic formula. Some formulas avoid multiples of 3, 5 and 7, so more of their values are prime. Euler’s <em>n</em>² + <em>n</em> + 41 is prime for every <em>n</em> from 0 to 39. Nobody has proved, for any quadratic formula in one variable, that it gives infinitely many primes.
        </Prose>
        <Drawer title="A doodle in a dull lecture">
          <p>Stanisław Ulam drew the square spiral in 1963 while listening to what he called a long and very boring paper. He later plotted 65,000 numbers on a computer at Los Alamos, and the picture reached the cover of Scientific American in March 1964. Robert Sacks’s round version, from 1994, puts the perfect squares on one ray, so that quadratic formulas become smooth curves.</p>
          <p>Hardy and Littlewood had already guessed in 1923 how rich in primes each quadratic should be. Their formula multiplies one factor for each prime <em>p</em>, according to how often the quadratic is divisible by <em>p</em>. It agrees well with the counts in the demo, and it is still a conjecture.</p>
        </Drawer>
      </Part>

      <Part
        title="Sifting"
        intro={<>Every prime strikes out its own multiples, like a drummer who plays once every <em>p</em> beats. A number that nobody strikes is prime. Drop in the primes one at a time.</>}
        demo={<SieveOfEratosthenes />}
        minHeight={760}
      >
        <Fact kind="Theorem" name="Euclid, about 300 BC">
          There are infinitely many primes. Given any primes <em>p</em><sub>1</sub>, <em>p</em><sub>2</sub>, …, <em>p</em><sub><em>k</em></sub>, the number <em>p</em><sub>1</sub><em>p</em><sub>2</sub>⋯<em>p</em><sub><em>k</em></sub> + 1 leaves remainder 1 on division by each of them, so its prime factors are all new.
        </Fact>
        <Prose>
          A composite number always has a prime factor no bigger than its square root. That is why the sieve can stop early: once 2, 3, 5 and 7 have been struck out, everything left below 121 is prime.
        </Prose>
      </Part>

      <Part
        title="The Shape of a Number"
        intro={<>Draw a line between two divisors when one is a prime times the other. The number 30 gives a cube. Turn the shape and try numbers with many divisors.</>}
        demo={<FactorLatticeExplorer />}
        minHeight={820}
      >
        <Fact kind="Counting divisors">
          If <em>n</em> = <em>p</em><sub>1</sub><sup><em>a</em></sup> <em>p</em><sub>2</sub><sup><em>b</em></sup> <em>p</em><sub>3</sub><sup><em>c</em></sup>⋯, then <em>n</em> has (<em>a</em> + 1)(<em>b</em> + 1)(<em>c</em> + 1)⋯ divisors. A divisor is a choice of how far to go in each prime direction.
        </Fact>
      </Part>

      <Closing
        points={[
          'A prime has exactly two divisors, 1 and itself.',
          'There is no largest prime.',
          'Crossing out the multiples of each prime up to √n leaves the primes up to n.',
          'On Ulam’s spiral, quadratic formulas run along diagonals, and some are far richer in primes than others.',
          'The divisors of a number form a grid with one direction for each prime.',
        ]}
      >
        <LessonLink slug="unique-factorisation">Unique Factorisation</LessonLink> for why the primes in a number never vary, <LessonLink slug="prime-distribution">The Distribution of Primes</LessonLink> for how fast they thin out, <ModuleLink href="/algorithms">Algorithms</ModuleLink> for measuring how long a method takes, <ModuleLink href="/twin-primes">Twin Primes</ModuleLink> for primes that differ by two, and <ModuleLink href="/goldbach-conjecture">Goldbach’s Conjecture</ModuleLink> for writing even numbers as two primes.
      </Closing>
    </NumberTheoryPageLayout>
  );
}
