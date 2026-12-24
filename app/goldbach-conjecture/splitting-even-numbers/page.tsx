import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { GoldbachConjecturePageLayout } from '@/components/Goldbach/GoldbachConjecturePageLayout';
import { Closing, Drawer, Fact, LINK, Opening, Part, Prose } from '@/components/Goldbach/shared/Part';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { AdditionTable } from '@/components/Goldbach/Splitting/AdditionTable';
import { SlideTheRow } from '@/components/Goldbach/Splitting/SlideTheRow';
import { CountTwice } from '@/components/Goldbach/Splitting/CountTwice';

export const metadata: Metadata = {
  title: 'Counting Goldbach Partitions Two Ways | Goldbach’s Conjecture | MathAtlas',
  description: 'Add primes in a table, slide one row of primes past another, and count every Goldbach pair by addition and by Fourier transform.',
};

export default function SplittingEvenNumbersPage() {
  return (
    <GoldbachConjecturePageLayout slug="splitting-even-numbers">
      <Opening title="Splitting Even Numbers">
        Turn the question round. Instead of asking whether a number splits, start with the primes, add them in pairs, and see which numbers you hit. Then count how often you hit each one.
      </Opening>

      <Part
        title="An Addition Table for Primes"
        intro={<>Put odd primes along both edges and add. Every even number in the table is a sum of two primes. Which ones are missing?</>}
        demo={<AdditionTable />}
        minHeight={860}
      />

      <Part
        title="Slide One Row Past the Other"
        intro={<>Here is a neater way to find all the pairs for one number. Write the primes in a row, write them again backwards underneath, and slide. Where a prime sits over a prime, the two add up to your shift.</>}
        demo={<SlideTheRow />}
        minHeight={620}
      >
        <Prose>
          This operation is a convolution, the same one that blurs a photograph or adds an echo to a sound. <ModuleLink href="/fourier/convolution">Convolution</ModuleLink> shows it at work there.
        </Prose>
      </Part>

      <Part
        title="Count Everything, Twice"
        intro={<>You can count the pairs for every number at once by adding all the primes two at a time. Or you can take the Fourier transform of the row of primes, square it, and transform back. The two methods share almost nothing, so if they agree, both are probably right.</>}
        demo={<CountTwice />}
        minHeight={800}
      >
        <Fact kind="Fact" name={<>the count as a square</>}>
          Let <em>P</em>(<em>x</em>) be the sum of <em>x</em><sup><em>p</em></sup> over all primes <em>p</em>. The coefficient of <em>x</em><sup><em>n</em></sup> in <em>P</em>(<em>x</em>)<sup>2</sup> is the number of ordered pairs of primes that add to <em>n</em>.
        </Fact>
        <Drawer title="Ordered or not: which count is it?">
          <p>For 10 you can write 3 + 7 and 5 + 5. That makes two ways if the order does not matter. The square of P counts 3 + 7 and 7 + 3 separately, which makes three.</p>
          <p>This module says “ways” for the first count and “ordered” for the second. The formulas from analysis produce ordered counts, often with each prime weighted by its logarithm, because primes near p have density about 1/log p and the weight evens that out.</p>
        </Drawer>
      </Part>

      <Closing
        points={[
          'The sums of two odd primes seem to cover every even number from 6 on. The table can show it only as far as you extend it.',
          'Counting pairs is a convolution: slide a reversed copy and count the matches.',
          'Squaring a Fourier transform counts all numbers at once. That idea grows into the circle method.',
        ]}
      >
        <Link href="/goldbach-conjecture/the-circle-method" className={LINK}>The Circle Method</Link> for the same transform used in a proof, <ModuleLink href="/fourier/the-dft-and-fft">The DFT and FFT</ModuleLink> for why it is fast, and <ModuleLink href="/proof-techniques/counting-two-ways">Counting Two Ways</ModuleLink> for the habit of checking one count against another.
      </Closing>
    </GoldbachConjecturePageLayout>
  );
}
