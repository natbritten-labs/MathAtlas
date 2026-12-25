import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { FastMultiplicationPageLayout } from '@/components/FastMultiplication/FastMultiplicationPageLayout';
import { Closing, Drawer, Fact, LINK, Opening, Part, Prose } from '@/components/FastMultiplication/shared/Part';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ValuesOnAClock } from '@/components/FastMultiplication/Transforms/ValuesOnAClock';
import { NumberRace } from '@/components/FastMultiplication/Transforms/NumberRace';
import { TapeBounds } from '@/components/FastMultiplication/Transforms/TapeBounds';

export const metadata: Metadata = {
  title: 'Multiplying Through Values: Transforms | Fast Multiplication | MathAtlas',
  description: 'Multiply numbers by multiplying the values of polynomials at roots of unity, race four methods on your own device, and see the bounds for multiplying numbers from 1962 to the 2026 claims.',
};

export default function ThroughValuesPage() {
  return (
    <FastMultiplicationPageLayout slug="multiplying-through-values">
      <Opening title="Multiplying Through Values">
        Toom’s trick works with any points. Choose them cleverly enough, as the roots of unity, and finding all the values at once becomes cheap. Then multiplying two long numbers costs little more than reading them, and the
        question becomes how little more.
      </Opening>

      <Part
        title="Sixteen Points on a Clock"
        intro="Digits are coefficients. Work out sixteen values of each polynomial, multiply them in pairs, and turn the products back into digits."
        demo={<ValuesOnAClock />}
        minHeight={980}
      >
        <Prose>
          On a clock with a prime number of hours, some numbers behave like the roots of unity on a circle: their powers go round and come back to 1. Computer algebra uses such clocks because the arithmetic is exact. Floating-point
          programs use complex roots instead and round carefully at the end.
        </Prose>
        <Fact kind="Fact">
          A polynomial of degree less than N is fixed by its values at N points. With N roots of unity, the fast Fourier transform finds all N values in about N log N steps instead of N<sup>2</sup>, and the inverse transform goes back just as quickly.
        </Fact>
      </Part>

      <Part
        title="A Race on Your Own Device"
        intro="Four ways to multiply long numbers, timed now on whatever you are reading this on."
        demo={<NumberRace />}
        minHeight={620}
      >
        <Prose>
          The slope of each line is its exponent. The school method climbs with slope 2, Karatsuba with about 1.6, and the transform barely more than 1. Where the lines cross depends on the machine and on how carefully each method is written,
          which is why real libraries switch from one to the next as numbers grow.
        </Prose>
      </Part>

      <Part
        title="How Far Down It Goes"
        intro={<>Since 1962 the bound for multiplying n-digit numbers has fallen from n<sup>2</sup> towards n. Move along the length and compare the overheads.</>}
        demo={<TapeBounds />}
        minHeight={700}
      >
        <Prose>
          Harvey and van der Hoeven’s n log n method of 2019, published in 2021, was widely believed to be the end, because it matches a conjecture of Schönhage and Strassen. In September 2026 a manuscript from OpenAI claimed to go below it on
          multitape Turing machines, by a factor far too small to matter in practice, and in October Cui, Liu and Woodruff gave a simpler algorithm of that kind with a Lean proof of their own. In November a second OpenAI manuscript claimed n times
          about the square root of log n, again with a Lean proof, and a matching lower bound that assumes a weak form of the Exponential Time Hypothesis.
        </Prose>
        <Drawer title="What “steps” means here">
          <p>
            A bound like n log n counts steps of a particular machine. For whole numbers the usual choice is the multitape Turing machine: a few tapes of symbols, read and written one cell at a time. It is slow, but it makes the cost of moving data
            honest, which matters when the numbers are much bigger than any cache.
          </p>
          <p>
            Other models give other answers. On a machine that can do arithmetic on whole words in one step, numbers fit in fewer words and everything shrinks by the word length. The 2026 lower bound depends on the tape model and on a hypothesis
            about how hard it is to solve certain logic problems, so it does not say anything about real processors.
          </p>
        </Drawer>
      </Part>

      <Closing
        points={[
          'Multiplying polynomials is easy at a single point: take values, multiply them, and rebuild the coefficients.',
          'With the roots of unity as points, all values come from a fast Fourier transform in about n log n steps.',
          'Harvey and van der Hoeven reached n log n for whole numbers, refereed in 2021.',
          '2026 manuscripts with Lean proofs claim to go lower on multitape Turing machines, down to about n times the square root of log n. None was refereed by December 2026.',
        ]}
      >
        <ModuleLink href="/algorithms/fft">Fast Multiplication and the FFT</ModuleLink> for the butterfly diagram, <ModuleLink href="/fourier/the-dft-and-fft">The DFT and the FFT</ModuleLink> and{' '}
        <ModuleLink href="/fourier/convolution">Convolution</ModuleLink> for why products of values are convolutions of coefficients, and{' '}
        <Link href="/fast-multiplication/what-a-matrix-product-does" className={LINK}>What a Matrix Product Does</Link> for matrices instead of numbers.
      </Closing>
    </FastMultiplicationPageLayout>
  );
}
