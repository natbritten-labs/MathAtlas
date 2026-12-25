import React from 'react';
import type { Metadata } from 'next';
import { NumberTheoryPageLayout } from '@/components/NumberTheory/NumberTheoryPageLayout';
import { Closing, Drawer, Fact, LessonLink, Opening, Part } from '@/components/NumberTheory/shared/Part';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { WitnessMap } from '@/components/NumberTheory/Testing/WitnessMap';
import { PollardsRho } from '@/components/NumberTheory/Testing/PollardsRho';
import { SquaresFromPieces } from '@/components/NumberTheory/Testing/SquaresFromPieces';
import { ProofOfPrimality } from '@/components/NumberTheory/Testing/ProofOfPrimality';

export const metadata: Metadata = {
  title: 'Miller–Rabin Test, Pollard’s Rho and a Quadratic Sieve | Number Theory | MathAtlas',
  description: 'Test numbers of up to sixty digits for primality, watch Pollard’s rho find a hidden factor, build a square that splits a number and grow a tree that proves a prime is prime.',
};

export default function TestingPage() {
  return (
    <NumberTheoryPageLayout slug="testing-and-factoring">
      <Opening title="Primality and Factoring">
        Is 147,573,952,589,676,412,927 prime? A computer answers in less than a thousandth of a second: no. Ask it for the factors and it has to work much harder. Knowing that a number breaks and knowing how it breaks are different things, and there is a wide gap between them.
      </Opening>

      <Part
        title="Witnesses for the Prosecution"
        intro={<>Each square is a base that questions the number. If the number is composite, most bases catch it out and a few are fooled. Compare the two tests on 561, then type a number of your own.</>}
        demo={<WitnessMap />}
        minHeight={960}
      >
        <Fact kind="Theorem" name="Rabin, 1980">
          If <em>n</em> &gt; 9 is odd and composite, at most a quarter of the bases from 1 to <em>n</em> − 1 pass the Miller–Rabin test. If <em>n</em> is prime, all of them pass.
        </Fact>
        <Drawer title="What the test looks for">
          <p>Write <em>n</em> − 1 as 2<sup><em>s</em></sup><em>d</em> with <em>d</em> odd. Raise the base to the power <em>d</em>, then square <em>s</em> times. By Fermat’s little theorem a prime must end at 1. Working back from the end, each 1 is the square of the number before it, and for a prime only 1 and −1 square to 1. So the chain must start at 1 or pass through −1.</p>
          <p>A test that takes a polynomial number of steps, never errs and assumes nothing was found in 2002 by Manindra Agrawal, Neeraj Kayal and Nitin Saxena. In practice Miller and Rabin’s test is far faster and is what most software uses.</p>
        </Drawer>
      </Part>

      <Part
        title="A Path Shaped Like ρ"
        intro={<>Square, add a number, take the remainder, repeat. On the clock of a hidden prime factor the path must run into itself. Two dots, one twice as fast, find the loop and with it the factor.</>}
        demo={<PollardsRho />}
        minHeight={960}
      />

      <Part
        title="A Square Assembled from Pieces"
        intro={<>If two squares leave the same remainder on division by <em>n</em>, their difference is a multiple of <em>n</em>. Squares like that are rare. So build one: watch small primes break up a row of numbers, then multiply some of them together until every exponent is even.</>}
        demo={<SquaresFromPieces />}
        minHeight={1040}
      >
        <Fact kind="Fact">
          If <em>X</em><sup>2</sup> ≡ <em>Y</em><sup>2</sup> (mod <em>n</em>), and <em>X</em> is neither <em>Y</em> nor −<em>Y</em> (mod <em>n</em>), then the greatest common divisor of <em>X</em> − <em>Y</em> and <em>n</em> is a factor of <em>n</em> other than 1 and <em>n</em>.
        </Fact>
        <Drawer title="Why some choice of rows must work">
          <p>Only odd and even matter, so write each row as a list of 0s and 1s. Adding rows on a clock of two hours is then the same as multiplying the numbers. If there are more rows than primes, the rows cannot all be independent, and some of them add up to a row of 0s. That is a fact of linear algebra, and it also gives a quick way to find them.</p>
          <p>The primes have to be chosen well. With too few, hardly any value breaks up. With too many, you need a great many rows. At the best balance the work grows more slowly than any fixed power of <em>n</em>, though still faster than any fixed power of its number of digits.</p>
        </Drawer>
      </Part>

      <Part
        title="A Proof You Can Check"
        intro={<>Passing a test is evidence. This is proof: a tree in which every prime rests on smaller ones, down to 2. Touch a node to see the few powers that settle it.</>}
        demo={<ProofOfPrimality />}
        minHeight={900}
      >
        <Fact kind="Theorem" name="Lucas’s test">
          Let <em>n</em> &gt; 1. If some <em>g</em> has <em>g</em><sup><em>n</em>−1</sup> ≡ 1 (mod <em>n</em>), and <em>g</em><sup>(<em>n</em>−1)/<em>q</em></sup> is not 1 for any prime <em>q</em> dividing <em>n</em> − 1, then <em>n</em> is prime.
        </Fact>
      </Part>

      <Closing
        points={[
          'A number can be proved composite without finding a single factor.',
          'Every odd composite number above 9 is caught by at least three quarters of all bases in the Miller–Rabin test.',
          'Pollard’s rho finds a prime factor p in about √p steps, without knowing p.',
          'Two different squares with the same remainder on division by n usually split n, and small primes help to build them.',
          'Factoring p − 1 gives a short proof that p is prime, which anyone can check.',
        ]}
      >
        <LessonLink slug="powers-and-primitive-roots">Powers and Primitive Roots</LessonLink> for the theorem underneath, <ModuleLink href="/cryptography/factoring">Factoring</ModuleLink> for the same sieve on longer numbers, faster methods and the current records, <ModuleLink href="/p-versus-np/checkable-answers">Checkable Answers</ModuleLink> for short proofs in general, and <ModuleLink href="/p-versus-np/randomness">Randomness</ModuleLink> for what coin tosses add to a computer.
      </Closing>
    </NumberTheoryPageLayout>
  );
}
