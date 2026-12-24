import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { GoldbachConjecturePageLayout } from '@/components/Goldbach/GoldbachConjecturePageLayout';
import { Closing, Drawer, Fact, LINK, Opening, Part, Prose } from '@/components/Goldbach/shared/Part';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { RemainderGrid } from '@/components/Goldbach/Series/RemainderGrid';
import { MultiplyTheFactors } from '@/components/Goldbach/Series/MultiplyTheFactors';
import { HowGoodIsIt } from '@/components/Goldbach/Series/HowGoodIsIt';

export const metadata: Metadata = {
  title: 'The Singular Series and Hardy–Littlewood | Goldbach’s Conjecture | MathAtlas',
  description: 'Count remainders mod each prime, multiply the local factors, and test the Hardy–Littlewood prediction against exact counts of Goldbach pairs.',
};

export default function TheSingularSeriesPage() {
  return (
    <GoldbachConjecturePageLayout slug="the-singular-series">
      <Opening title="The Singular Series">
        30,030 can be split in 905 ways. Its neighbour 30,032 manages far fewer. The difference comes from remainders. Work with one small prime at a time and you can predict the count for any number.
      </Opening>

      <Part
        title="One Prime at a Time"
        intro={<>Two large primes add to n. Neither is a multiple of 3, or of 5, and so on. Count how many ways that leaves to share out the remainder of n.</>}
        demo={<RemainderGrid />}
        minHeight={760}
      >
        <Prose>
          If a prime p divides n, then a and n − a are multiples of p together or not at all. One bad row instead of two. That is the whole reason that multiples of 3 do so well.
        </Prose>
      </Part>

      <Part
        title="Multiply the Factors"
        intro={<>Now combine the primes. Each one multiplies the forecast by its factor. The product is called the singular series.</>}
        demo={<MultiplyTheFactors />}
        minHeight={840}
      >
        <Fact kind="Definition" name="the singular series">
          For even <em>n</em>, 𝔖(<em>n</em>) = 2 · <em>C</em> · ∏ (<em>p</em> − 1) ⁄ (<em>p</em> − 2), where the product runs over the odd primes <em>p</em> that divide <em>n</em>, and <em>C</em> = 0.66016… is the twin prime constant. For odd <em>n</em> it is 0.
        </Fact>
        <Prose>
          The constant is the same one that governs pairs of primes two apart. <ModuleLink href="/twin-primes/the-twin-prime-constant">The Twin Prime Constant</ModuleLink> builds it from its own factors.
        </Prose>
      </Part>

      <Part
        title="How Good Is the Forecast?"
        intro={<>Divide the true count by the forecast. If the formula is right, the answers should crowd around 1.</>}
        demo={<HowGoodIsIt />}
        minHeight={720}
      >
        <Fact kind="Conjecture" name="Hardy and Littlewood, 1923">
          The number of ordered pairs of primes adding to an even number <em>n</em> is close to 𝔖(<em>n</em>) · <em>n</em> ⁄ (log <em>n</em>)<sup>2</sup>, and the ratio tends to 1 as <em>n</em> grows.
        </Fact>
        <Drawer title="The integral behind the better forecast">
          <p>A number near t is prime with chance about 1 ⁄ log t. If p is near t, its partner is near n − t, with chance about 1 ⁄ log(n − t). Adding the product of these chances over all t from 2 to n − 2 gives the integral used here.</p>
          <p>The simple form replaces both logarithms by log n. That treats small primes as rarer than they are, so it comes out too low. The two forms agree in the limit and differ by a factor of about 1 + 2 ⁄ log n on the way.</p>
        </Drawer>
      </Part>

      <Closing
        points={[
          'For each prime p, count the remainders that two primes can share. The count depends only on whether p divides n.',
          'Multiplying the factors gives the singular series, and multiplying that by an average density gives a forecast.',
          'On average the forecast is about 5 percent too high near 3,000, and within 1 percent near 100,000.',
          'It is a conjecture. If you could prove it, Goldbach’s conjecture for large numbers would follow at once.',
        ]}
      >
        <Link href="/goldbach-conjecture/goldbachs-comet" className={LINK}>Goldbach’s Comet</Link> for the picture this formula explains, <Link href="/goldbach-conjecture/the-circle-method" className={LINK}>The Circle Method</Link> for where Hardy and Littlewood found it, and <ModuleLink href="/number-theory/modular-arithmetic">Modular Arithmetic</ModuleLink> for working with remainders.
      </Closing>
    </GoldbachConjecturePageLayout>
  );
}
