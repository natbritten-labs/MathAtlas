import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { GoldbachConjecturePageLayout } from '@/components/Goldbach/GoldbachConjecturePageLayout';
import { Closing, Drawer, Fact, LINK, Opening, Part, Prose } from '@/components/Goldbach/shared/Part';
import { BoundTheRest } from '@/components/Goldbach/Harder/BoundTheRest';
import { HowManyPrimes } from '@/components/Goldbach/Harder/HowManyPrimes';
import { WhatErrorsDo } from '@/components/Goldbach/Harder/WhatErrorsDo';

export const metadata: Metadata = {
  title: 'Why Two Primes Are Harder Than Three | Goldbach’s Conjecture | MathAtlas',
  description: 'Compare the major arcs with the worst the minor arcs could do, for sums of two and three primes, and see exactly where the circle method stops.',
};

export default function WhyTwoIsHarderPage() {
  return (
    <GoldbachConjecturePageLayout slug="why-two-is-harder-than-three">
      <Opening title="Why Two Is Harder Than Three">
        The circle method proves that odd numbers are sums of three primes. Use it on two primes and it falls short by a logarithm, for every number, no matter how you tune it. You can see exactly where.
      </Opening>

      <Part
        title="Assume the Worst"
        intro={<>We know what the major arcs give. For the rest, use only the size of S(α) and assume that everything conspires against us. Is there still something left?</>}
        demo={<BoundTheRest />}
        minHeight={760}
      >
        <Fact kind="The budget">
          For two primes the minor arcs are bounded by the average of |<em>S</em>|<sup>2</sup>, which is about <em>n</em> log <em>n</em>. The main term is only about <em>n</em>. For three primes the bound is the largest |<em>S</em>| times the same average, against a main term of about <em>n</em><sup>2</sup>. If the largest |<em>S</em>| is smaller than <em>n</em> by more than a logarithm, three primes win.
        </Fact>
      </Part>

      <Part
        title="Add More Primes"
        intro={<>Suppose you could prove far better bounds on the minor arcs than anyone has. Slide the saving up and see which sums it helps.</>}
        demo={<HowManyPrimes />}
        minHeight={600}
      >
        <Prose>
          This is why the generalised Riemann hypothesis is not known to give Goldbach’s conjecture. It makes S(α) far smaller on the minor arcs than anything proved without it. For two primes, small is not enough.
        </Prose>
      </Part>

      <Part
        title="What the Errors Really Do"
        intro={<>The worst case never seems to happen. Here is the true effect of the minor arcs on thousands of even numbers.</>}
        demo={<WhatErrorsDo />}
        minHeight={760}
      >
        <Drawer title="So what is missing?">
          <p>The size of S(α) says how long each arrow is. The effect on n also depends on where the arrows point. For a real even number they point in all directions and cancel. To prove Goldbach’s conjecture this way, you would have to show that they cancel for every single n.</p>
          <p>Nobody knows how. What people can show is that the arrows cannot conspire for many different n at once, since the total of all the squared effects is limited. That gives a theorem about <Link href="/goldbach-conjecture/almost-all-even-numbers" className={LINK}>almost all even numbers</Link>.</p>
        </Drawer>
      </Part>

      <Closing
        points={[
          'With three primes there is a spare factor S(α), and its smallness on the minor arcs pays for everything.',
          'With two primes there is no spare factor. The bound by size is larger than the main term by about log n, whatever you know about S(α).',
          'The real errors are small. The missing step is a proof that they cancel for every n.',
        ]}
      >
        <Link href="/goldbach-conjecture/the-circle-method" className={LINK}>The Circle Method</Link> for the arcs themselves, <Link href="/goldbach-conjecture/three-primes" className={LINK}>Three Primes</Link> for the theorem that came out of this, and <Link href="/goldbach-conjecture/the-parity-barrier" className={LINK}>The Parity Barrier</Link> for a different wall that sieves run into.
      </Closing>
    </GoldbachConjecturePageLayout>
  );
}
