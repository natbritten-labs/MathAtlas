import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { GoldbachConjecturePageLayout } from '@/components/Goldbach/GoldbachConjecturePageLayout';
import { Closing, Drawer, Fact, LINK, Opening, Part, Prose } from '@/components/Goldbach/shared/Part';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { PairArches } from '@/components/Goldbach/Question/PairArches';
import { WhatTheyWrote } from '@/components/Goldbach/Question/WhatTheyWrote';
import { TwoOrThree } from '@/components/Goldbach/Question/TwoOrThree';

export const metadata: Metadata = {
  title: 'Goldbach and Euler: The Letters of 1742 | Goldbach’s Conjecture | MathAtlas',
  description: 'Split any even number into two primes, test what Goldbach and Euler wrote in 1742, and see why the two-prime and three-prime versions agree.',
};

export default function ANoteInTheMarginPage() {
  return (
    <GoldbachConjecturePageLayout slug="a-note-in-the-margin">
      <Opening title="A Note in the Margin">
        Pick an even number bigger than 2. Can you write it as a sum of two primes? 10 = 3 + 7. 28 = 5 + 23. 100 = 47 + 53. A child can play this game, and nobody has ever lost it. Nobody can prove that you never will.
      </Opening>

      <Part
        title="Split a Number"
        intro={<>Each arch joins two primes that add to your number. Move the slider and see how many arches there are.</>}
        demo={<PairArches />}
        minHeight={820}
      >
        <Fact kind="Goldbach’s conjecture">
          Every even number greater than 2 is a sum of two primes.
        </Fact>
      </Part>

      <Part
        title="What the Letters Say"
        intro={<>Christian Goldbach wrote to Leonhard Euler on 7 June 1742. His main text has a more tangled claim. The famous sentence is squeezed into the margin. Euler answered on 30 June. Test each version on real numbers.</>}
        demo={<WhatTheyWrote />}
        minHeight={620}
      >
        <Prose>
          In the margin Goldbach wrote: “Es scheinet wenigstens, dass eine jede Zahl, die grösser ist als 2, ein aggregatum trium numerorum primorum sey.” It seems at least that every number greater than 2 is a sum of three primes. He counted 1 as a prime, as many people then did. Euler reminded him of an earlier remark of Goldbach’s own, that every even number is a sum of two primes, and added that he took this to be “ein ganz gewisses theorema”, a completely certain theorem, “ungeachtet ich dasselbe nicht demonstriren kann”, although he could not prove it.
        </Prose>
        <Drawer title="Descartes got there first, more or less">
          <p>René Descartes, who died in 1650, left a note saying that every even number is made of one, two or three primes. It was printed only centuries later, so Goldbach could not have read it. For large numbers his version is weaker than Goldbach’s, because it allows three.</p>
          <p>Goldbach’s main text says something else again. If a number is a sum of two primes, he claims, then it is a sum of as many primes as you like, up to all ones. That follows from the marginal note, which he seems to have added after rereading his own letter.</p>
        </Drawer>
      </Part>

      <Part
        title="Two Primes or Three"
        intro={<>Euler’s version has two primes and only even numbers. Goldbach’s has three primes and every number. Turn each into the other.</>}
        demo={<TwoOrThree />}
        minHeight={560}
      >
        <Fact kind="Fact">
          These two statements are equivalent: every even number above 2 is a sum of two primes, and every number above 5 is a sum of three primes.
        </Fact>
        <Prose>
          If you ask for three primes for odd numbers only, you get something weaker. That version is called the weak or ternary conjecture, and <Link href="/goldbach-conjecture/three-primes" className={LINK}>it has been proved</Link>.
        </Prose>
      </Part>

      <Closing
        points={[
          'Goldbach’s conjecture says that every even number above 2 is a sum of two primes.',
          'Goldbach wrote down a version with three primes in 1742. The two-prime form is in Euler’s reply.',
          'The two forms say the same thing, once you stop counting 1 as a prime and adjust where they start.',
          'Splitting one number is easy. The conjecture is about all of them.',
        ]}
      >
        <Link href="/goldbach-conjecture/goldbachs-comet" className={LINK}>Goldbach’s Comet</Link> for the number of ways, <Link href="/goldbach-conjecture/where-it-stands" className={LINK}>Where It Stands</Link> for what is known today, and <ModuleLink href="/proof-techniques/statements-and-quantifiers">Statements and Quantifiers</ModuleLink> for what “every” demands of a proof.
      </Closing>
    </GoldbachConjecturePageLayout>
  );
}
