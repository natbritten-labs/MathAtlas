import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { GoldbachConjecturePageLayout } from '@/components/Goldbach/GoldbachConjecturePageLayout';
import { Closing, Drawer, Fact, LINK, Opening, Part, Prose } from '@/components/Goldbach/shared/Part';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { DensityGrows } from '@/components/Goldbach/Few/DensityGrows';
import { HowManyDoYouNeed } from '@/components/Goldbach/Few/HowManyDoYouNeed';
import { DownToFour } from '@/components/Goldbach/Few/DownToFour';

export const metadata: Metadata = {
  title: 'Schnirelmann Density and Sums of a Few Primes | Goldbach’s Conjecture | MathAtlas',
  description: 'How many primes are always enough? Add sets and watch their density grow, and follow the answer from under 800,000 in 1930 to four today.',
};

export default function SumsOfFewPrimesPage() {
  return (
    <GoldbachConjecturePageLayout slug="sums-of-few-primes">
      <Opening title="Sums of a Few Primes">
        In 1930 nobody could prove that twenty primes were always enough, or a million, or any fixed number. Then Lev Schnirelmann, aged 25, found a way to do it that hardly uses the primes at all.
      </Opening>

      <Part
        title="Add a Set to Itself"
        intro={<>Take a set of numbers and mark everything you can reach by adding two of its members, then three. Even a thin set fills up fast. The measure of thickness is Schnirelmann’s.</>}
        demo={<DensityGrows />}
        minHeight={860}
      >
        <Fact kind="Theorem" name="Schnirelmann, 1930">
          Let <em>σ</em>(<em>A</em>) be the smallest share of the numbers 1 to <em>n</em> that <em>A</em> contains, over all <em>n</em>. If 0 is in both sets, then <em>σ</em>(<em>A</em> + <em>B</em>) ≥ <em>σ</em>(<em>A</em>) + <em>σ</em>(<em>B</em>) − <em>σ</em>(<em>A</em>)<em>σ</em>(<em>B</em>).
        </Fact>
        <Drawer title="How this gives a number of primes">
          <p>The primes themselves have density 0, so adding them does nothing at first sight. But a sieve gives an upper bound on how many ways a number can be a sum of two primes. There are plenty of pairs of primes to share out, and no number can take too many. So many different numbers must get at least one.</p>
          <p>That makes the density of p + q positive. From then on the inequality takes over. Every copy you add closes part of what is missing, and after finitely many copies nothing is missing.</p>
        </Drawer>
      </Part>

      <Part
        title="How Many Do You Need?"
        intro={<>For small numbers we can just look. Type any number and see the shortest sum of primes that makes it.</>}
        demo={<HowManyDoYouNeed />}
        minHeight={720}
      >
        <Prose>
          One, two or three primes have been enough every time. Proving that three always suffice is the same as proving Goldbach’s conjecture.
        </Prose>
      </Part>

      <Part
        title="From 800,000 to 4"
        intro={<>Schnirelmann’s argument gives a number, and it was enormous. Watch it come down.</>}
        demo={<DownToFour />}
        minHeight={660}
      >
        <Prose>
          In 2012 Terence Tao brought odd numbers down to five primes. A year later Helfgott’s three-primes theorem made that three, and so four for every number: take 3 away from an even number, and split the odd rest into three.
        </Prose>
        <Drawer title="Primes and powers of two">
          <p>Yuri Linnik proved in 1953 that every large even number is a sum of two primes and at most a fixed number of powers of 2. (In 1951 he had needed GRH.) It sounds close to Goldbach’s conjecture, and there are few powers of 2 to help. János Pintz and Imre Ruzsa showed in 2020 that eight powers are enough. In 2002 Roger Heath-Brown and Jan-Christoph Puchta had shown that seven are enough under GRH. Preprints of late 2026 claim smaller numbers.</p>
        </Drawer>
      </Part>

      <Closing
        points={[
          'Schnirelmann proved in 1930 that some fixed number of primes is always enough.',
          'His idea was density: sets with a positive share of all numbers fill everything after enough additions.',
          'Four primes are enough for every number above 1. Goldbach’s conjecture would make it three, and three is the least possible.',
        ]}
      >
        <Link href="/goldbach-conjecture/three-primes" className={LINK}>Three Primes</Link> for the theorem that gives four, <Link href="/goldbach-conjecture/the-parity-barrier" className={LINK}>The Parity Barrier</Link> for more on sieves, and <ModuleLink href="/number-theory/prime-distribution">The Distribution of Primes</ModuleLink> for why the density of the primes is zero.
      </Closing>
    </GoldbachConjecturePageLayout>
  );
}
