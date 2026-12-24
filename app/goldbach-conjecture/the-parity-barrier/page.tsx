import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { GoldbachConjecturePageLayout } from '@/components/Goldbach/GoldbachConjecturePageLayout';
import { Closing, Drawer, Fact, LINK, Opening, Part, Prose } from '@/components/Goldbach/shared/Part';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { SieveThePairs } from '@/components/Goldbach/Parity/SieveThePairs';
import { TwoWorlds } from '@/components/Goldbach/Parity/TwoWorlds';
import { GuessTheParity } from '@/components/Goldbach/Parity/GuessTheParity';

export const metadata: Metadata = {
  title: 'The Parity Barrier in Goldbach’s Problem | Goldbach’s Conjecture | MathAtlas',
  description: 'Sieve for pairs of primes, compare two worlds that no sieve can tell apart, and try to guess whether a number has an odd or even number of prime factors.',
};

export default function TheParityBarrierPage() {
  return (
    <GoldbachConjecturePageLayout slug="the-parity-barrier">
      <Opening title="The Parity Barrier">
        A sieve finds primes by crossing out multiples. It is a good way to count, and it has a blind spot: it cannot tell an odd number of prime factors from an even number. A prime has one. A product of two primes has two.
      </Opening>

      <Part
        title="Sieve for Pairs"
        intro={<>Write n as a sum of two whole numbers in every possible way. Strike out each pair in which either number is a multiple of 2, then of 3, and so on.</>}
        demo={<SieveThePairs />}
        minHeight={760}
      >
        <Prose>
          The violet staircase assumes that different primes strike independently. It starts out nearly exact. For numbers of this size it stays close to the end, but for very large n it finishes about 26 percent too high, so the assumption is false. If you could follow the orange staircase all the way with a proof, you would have Goldbach’s conjecture.
        </Prose>
      </Part>

      <Part
        title="Two Worlds"
        intro={<>Here are all the numbers n − p, sorted into two piles by a hidden rule. You get to see how many multiples of 3, 5, 7 and so on each pile holds. That is all a sieve ever sees.</>}
        demo={<TwoWorlds />}
        minHeight={820}
      >
        <Fact kind="The parity barrier" name="Atle Selberg">
          A sieve that knows only how many numbers in a set are divisible by each <em>d</em> cannot prove that the set contains a prime. It can’t even rule out that every number in the set has an even number of prime factors.
        </Fact>
      </Part>

      <Part
        title="Guess the Parity"
        intro={<>Try to be the sieve. You see every small prime factor of a number, and must guess whether the total number of factors is odd or even.</>}
        demo={<GuessTheParity />}
        minHeight={660}
      >
        <Drawer title="Has anyone got past the barrier?">
          <p>Yes, for other problems, by feeding in information that a sieve does not have. In 1998 John Friedlander and Henryk Iwaniec proved that infinitely many primes have the form a² + b⁴. Their extra information concerned products of two unknown numbers.</p>
          <p>For polynomials over some finite fields, Will Sawin and Mark Shusterman got past it with geometry, and <Link href="/goldbach-conjecture/cousins-of-the-conjecture" className={LINK}>their method</Link> settles a form of Goldbach’s question there. For whole numbers nobody has found the extra ingredient.</p>
        </Drawer>
        <Prose>
          <ModuleLink href="/twin-primes/the-parity-problem">The Parity Problem</ModuleLink> shows the same barrier for twin primes, with the exact limits a sieve can reach.
        </Prose>
      </Part>

      <Closing
        points={[
          'A sieve counts well while the primes it uses are small. Its errors take over before it reaches the square root of n.',
          'Two sets can look alike to a sieve although one has thousands of primes and the other has none.',
          'That is why sieve methods alone stop at Chen’s 1 + 2. Getting to 1 + 1 needs information of another kind.',
        ]}
      >
        <Link href="/goldbach-conjecture/chens-theorem" className={LINK}>Chen’s Theorem</Link> for the best that sieves have done, <Link href="/goldbach-conjecture/why-two-is-harder-than-three" className={LINK}>Why Two Is Harder Than Three</Link> for the wall in the circle method, and <Link href="/goldbach-conjecture/why-it-should-be-true" className={LINK}>Why It Should Be True</Link> for another count of odd and even kinds.
      </Closing>
    </GoldbachConjecturePageLayout>
  );
}
