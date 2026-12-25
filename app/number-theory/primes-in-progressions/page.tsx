import React from 'react';
import type { Metadata } from 'next';
import { NumberTheoryPageLayout } from '@/components/NumberTheory/NumberTheoryPageLayout';
import { Closing, Drawer, Fact, LessonLink, Opening, Part } from '@/components/NumberTheory/shared/Part';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { PrimeSpokes } from '@/components/NumberTheory/Progressions/PrimeSpokes';
import { PrimeRace } from '@/components/NumberTheory/Progressions/PrimeRace';
import { PrimesInStep } from '@/components/NumberTheory/Progressions/PrimesInStep';

export const metadata: Metadata = {
  title: 'Dirichlet’s Theorem, Prime Races and the Green–Tao Theorem | Number Theory | MathAtlas',
  description: 'Wind the primes round a wheel, see why they form 44 spiral arms, race primes by remainder and test the record of 27 primes in even steps.',
};

export default function PrimesInProgressionsPage() {
  return (
    <NumberTheoryPageLayout slug="primes-in-progressions">
      <Opening title="Primes in Progressions">
        Apart from 2 and 5, every prime ends in 1, 3, 7 or 9. Do the four endings share the primes fairly? Yes, in the long run, and that was one of the first deep theorems about primes. Look more closely and you find a slight lean that took a century and a half to understand.
      </Opening>

      <Part
        title="A Wheel of Primes"
        intro={<>Count outwards along a turning wheel and light up the primes. With <em>m</em> steps to a turn they crowd onto a few spokes. Then turn by one radian a step, zoom out, and watch spiral arms appear.</>}
        demo={<PrimeSpokes />}
        minHeight={980}
      >
        <Fact kind="Theorem" name="Dirichlet, 1837">
          If <em>a</em> and <em>m</em> have no common factor, there are infinitely many primes that leave remainder <em>a</em> on division by <em>m</em>. In the long run each of the φ(<em>m</em>) possible remainders gets an equal share.
        </Fact>
        <Drawer title="What the proof had to invent">
          <p>Euclid’s trick works for some remainders. For 3 modulo 4, multiply all the known ones together, multiply by 4 and subtract 1: some prime factor must again leave 3. There is no such trick for every remainder.</p>
          <p>Peter Gustav Lejeune Dirichlet used functions that pick out one remainder, which are now called characters, and a series for each. The heart of the proof is that none of these series has the value 0 at <em>s</em> = 1. It was the start of analytic number theory. The equal shares were proved later, along with the prime number theorem.</p>
        </Drawer>
      </Part>

      <Part
        title="A Race That Leans"
        intro={<>Sort the primes by remainder on division by 4 and let the two teams race. The final result should be a draw. Watch who is in front along the way.</>}
        demo={<PrimeRace />}
        minHeight={940}
      />

      <Part
        title="Primes in Even Steps"
        intro={<>5, 11, 17, 23, 29 go up by 6 each time. Hunt for longer runs, touch any number to start your own, then check the record of twenty-seven here on the page.</>}
        demo={<PrimesInStep />}
        minHeight={820}
      >
        <Fact kind="Theorem" name="Green and Tao, 2004">
          For every <em>k</em> there are <em>k</em> primes in even steps: <em>a</em>, <em>a</em> + <em>d</em>, …, <em>a</em> + (<em>k</em> − 1)<em>d</em>.
        </Fact>
      </Part>

      <Closing
        points={[
          'Primes spread evenly over every remainder that shares no factor with the divisor.',
          'Along the way, remainders that are not squares tend to be ahead.',
          'Spiral arms in the radian picture come from fractions close to π.',
          'There are runs of primes in even steps of every length, though the longest known has 27.',
        ]}
      >
        <LessonLink slug="modular-arithmetic">Modular Arithmetic</LessonLink> for remainders, <LessonLink slug="continued-fractions">Continued Fractions</LessonLink> for 22 / 7 and 355 / 113, <ModuleLink href="/riemann-hypothesis/the-family">The Family</ModuleLink> for Dirichlet’s series and the race explained by zeros, <ModuleLink href="/ramsey-theory">Ramsey Theory</ModuleLink> for even steps that cannot be avoided, and <ModuleLink href="/twin-primes">Twin Primes</ModuleLink> for primes two apart.
      </Closing>
    </NumberTheoryPageLayout>
  );
}
