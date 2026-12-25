import React from 'react';
import type { Metadata } from 'next';
import { NumberTheoryPageLayout } from '@/components/NumberTheory/NumberTheoryPageLayout';
import { Closing, Drawer, Fact, LessonLink, Opening, Part, Prose } from '@/components/NumberTheory/shared/Part';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { AliquotJourneys } from '@/components/NumberTheory/Perfect/AliquotJourneys';
import { PerfectNumberBuilder } from '@/components/NumberTheory/Perfect/PerfectNumberBuilder';
import { AmicableMap } from '@/components/NumberTheory/Perfect/AmicableMap';

export const metadata: Metadata = {
  title: 'Perfect Numbers, Amicable Pairs and Aliquot Sequences | Number Theory | MathAtlas',
  description: 'Follow a number through the sums of its divisors, build perfect numbers from Mersenne primes and find amicable pairs as mirror images on a map.',
};

export default function PerfectNumbersPage() {
  return (
    <NumberTheoryPageLayout slug="perfect-and-friendly-numbers">
      <Opening title="Perfect and Friendly Numbers">
        The smaller divisors of 6 are 1, 2 and 3, and they add up to 6. The Greeks called such a number perfect. For 220 the sum is 284, and for 284 it is 220 again, so those two were called friends. These sound like curiosities. They lead to the largest primes anyone has found, and to questions that are still open after more than two thousand years.
      </Opening>

      <Part
        title="Where Does a Number Go?"
        intro={<>Replace a number by the sum of its smaller divisors and do it again. Some walks die out quickly. Others climb to astonishing heights. Watch 138, then choose your own.</>}
        demo={<AliquotJourneys />}
        minHeight={820}
      >
        <Prose>
          In 1888 Eugène Catalan suggested that every such walk ends or goes round in a loop, and Leonard Dickson later sharpened the claim. In 1975 Richard Guy and John Selfridge argued the opposite: that most walks from even numbers climb for ever. Nobody has proved either for a single walk that seems to keep growing.
        </Prose>
        <Drawer title="How far has 276 been followed?">
          <p>276 is the smallest start whose fate is unknown. The list in the On-Line Encyclopedia of Integer Sequences reached term 2,157, a number of 215 digits, when it was read on 25 December 2026. To take the next step you have to factor the last term, and at that length factoring is slow work. The walk mostly climbs because its terms keep small factors such as 2 and 3, which make the sum of divisors larger than the number itself.</p>
        </Drawer>
      </Part>

      <Part
        title="Building Perfect Numbers"
        intro={<>Each row of the picture is a number in binary, made by squaring the row above and taking away 2. If the last row comes out empty, you have a prime and with it a perfect number. Drag down the picture to see one row become the next.</>}
        demo={<PerfectNumberBuilder />}
        minHeight={960}
      >
        <Fact kind="Theorem" name="Euclid and Euler">
          An even number is perfect exactly when it has the form 2<sup><em>p</em>−1</sup>(2<sup><em>p</em></sup> − 1) with 2<sup><em>p</em></sup> − 1 prime.
        </Fact>
        <Prose>
          Euclid proved one half and Euler the other, about two thousand years later. No odd perfect number is known. Pascal Ochem and Michaël Rao proved in 2012 that one would need more than 1,500 digits. Ochem reports that their computation has since passed 2,200. Whether one exists, and whether there are infinitely many even ones, is unknown.
        </Prose>
      </Part>

      <Part
        title="A Map of Friends"
        intro={<>Plot each number against the sum of its smaller divisors. Perfect numbers sit on the diagonal. Amicable pairs are reflections of each other across it.</>}
        demo={<AmicableMap />}
        minHeight={900}
      >
        <Drawer title="The rays">
          <p>The dots gather along lines from the corner. If <em>n</em> is 6 times a large prime, then its smaller divisors add up to only a little more than <em>n</em>, whatever the prime. For 12 times a large prime the sum is close to 4 / 3 of <em>n</em>. Each family of numbers with the same small factors makes its own ray.</p>
          <p>Thābit ibn Qurra found a rule for amicable pairs in the ninth century. If <em>p</em> = 3 · 2<sup><em>k</em>−1</sup> − 1, <em>q</em> = 3 · 2<sup><em>k</em></sup> − 1 and <em>r</em> = 9 · 2<sup>2<em>k</em>−1</sup> − 1 are all prime, then 2<sup><em>k</em></sup><em>pq</em> and 2<sup><em>k</em></sup><em>r</em> are amicable. For <em>k</em> = 2 that gives 220 and 284. Euler added dozens of pairs that do not follow it. Whether there are infinitely many is not known.</p>
        </Drawer>
      </Part>

      <Closing
        points={[
          'A perfect number equals the sum of its smaller divisors.',
          'Even perfect numbers match Mersenne primes one for one.',
          'The Lucas–Lehmer test settles whether 2^p − 1 is prime with p − 2 squarings.',
          'Nobody knows whether an odd perfect number exists or how the walk from 276 ends.',
        ]}
      >
        <LessonLink slug="multiplicative">Multiplicative Functions</LessonLink> for the sum of divisors, <LessonLink slug="testing-and-factoring">Primality and Factoring</LessonLink> for testing other numbers, <ModuleLink href="/collatz-conjecture">The Collatz Conjecture</ModuleLink> for another rule whose walks nobody can predict, and <ModuleLink href="/abc-conjecture">The abc Conjecture</ModuleLink> for another meeting of adding and multiplying.
      </Closing>
    </NumberTheoryPageLayout>
  );
}
