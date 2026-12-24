import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { GoldbachConjecturePageLayout } from '@/components/Goldbach/GoldbachConjecturePageLayout';
import { Closing, Drawer, Fact, LINK, Opening, Part, Prose } from '@/components/Goldbach/shared/Part';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { CoinFlipPrimes } from '@/components/Goldbach/Belief/CoinFlipPrimes';
import { StillHiding } from '@/components/Goldbach/Belief/StillHiding';
import { PatternThatBroke } from '@/components/Goldbach/Belief/PatternThatBroke';

export const metadata: Metadata = {
  title: 'Why Goldbach’s Conjecture Should Be True | Goldbach’s Conjecture | MathAtlas',
  description: 'Run worlds with random primes, compute the chance of an undiscovered exception, and see a pattern that held for 906 million cases and then failed.',
};

export default function WhyItShouldBeTruePage() {
  return (
    <GoldbachConjecturePageLayout slug="why-it-should-be-true">
      <Opening title="Why It Should Be True">
        Mathematicians are close to certain that Goldbach was right. Their reason is a calculation about chance. It convinces almost everyone and proves nothing, so it helps to see both how strong it is and where it could go wrong.
      </Opening>

      <Part
        title="Primes by Lottery"
        intro={<>Forget the real primes. Let every odd number buy a ticket, with a chance of winning that matches how common primes are at that size. Then ask Goldbach’s question of the winners.</>}
        demo={<CoinFlipPrimes />}
        minHeight={760}
      >
        <Prose>
          Large even numbers have so many possible pairs that all of them would have to fail together. In a lottery that becomes absurdly unlikely.
        </Prose>
      </Part>

      <Part
        title="Could One Still Be Hiding?"
        intro={<>Suppose every number up to some limit has been checked. How many exceptions should a random world still have further out?</>}
        demo={<StillHiding />}
        minHeight={700}
      >
        <Fact kind="Heuristic">
          A large even number <em>n</em> has about <em>n</em> ⁄ (log <em>n</em>)<sup>2</sup> chances to split. If they were independent, it would fail with probability about <em>e</em> to the power −<em>n</em> ⁄ (log <em>n</em>)<sup>2</sup>. Added up over all large <em>n</em>, these probabilities come to almost nothing.
        </Fact>
        <Drawer title="Where the model is wrong">
          <p>Primes are not random. They are all odd after 2, and one of p, p + 2 and p + 4 is always a multiple of 3, so the three cannot all be prime once p is above 3. A lottery that let even numbers win would predict many ways to write 99,999 as a sum of two primes. There can be at most one, using 2, and since 99,997 = 19 · 19 · 277 there is none.</p>
          <p>You can repair the model by building in remainders for every small prime, and <Link href="/goldbach-conjecture/the-singular-series" className={LINK}>that repair</Link> is remarkably accurate. But no repair turns it into a proof. A hidden conspiracy among the primes, one that no small prime can see, is just what nobody can exclude.</p>
        </Drawer>
      </Part>

      <Part
        title="A Pattern That Broke"
        intro={<>Take a warning from another question about primes. George Pólya asked in 1919 whether, up to any point, at least half of all numbers have an odd number of prime factors. Look at the evidence, view by view.</>}
        demo={<PatternThatBroke />}
        minHeight={680}
      >
        <Prose>
          Haselgrove proved in 1958 that the pattern must fail, without giving a number. Lehman found one in 1960, and Tanaka found the first in 1980. Goldbach’s conjecture has far better support, because its margin keeps growing while Pólya’s never did. Even so, 906 million cases were not enough.
        </Prose>
      </Part>

      <Closing
        points={[
          'If primes were lottery numbers, Goldbach’s conjecture would be all but certain, and exceptions beyond the checked range would be next to impossible.',
          'Primes follow rules, so a probability is an argument for belief and not a proof.',
          'Pólya’s pattern held for every number from 2 to 906,150,256 and then failed.',
        ]}
      >
        <ModuleLink href="/riemann-hypothesis/evidence-and-its-limits">Evidence and Its Limits</ModuleLink> for other numerical patterns that mislead, <ModuleLink href="/collatz-conjecture/why-it-should-be-true">Why Collatz Should Be True</ModuleLink> for a random model of another problem, and <ModuleLink href="/probability/independence">Independence</ModuleLink> for the assumption doing the work here.
      </Closing>
    </GoldbachConjecturePageLayout>
  );
}
