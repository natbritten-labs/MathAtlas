import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { FourierPageLayout } from '@/components/Fourier/FourierPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { Formula, Proof, Theorem } from '@/components/ProofTechniques/shared/Proof';
import { DftMatrix } from '@/components/Fourier/DftAndFft/DftMatrix';
import { ButterflySteps } from '@/components/Fourier/DftAndFft/ButterflySteps';
import { TimingRace } from '@/components/Fourier/DftAndFft/TimingRace';

export const metadata: Metadata = {
  title: 'The DFT and the FFT | Fourier | MathAtlas',
  description:
    'The discrete Fourier transform as a matrix of rotating arrows, the Cooley–Tukey fast Fourier transform run butterfly by butterfly, and a timing race between the two on your own device.',
};

const LINK = 'text-module hover:underline';

export default function TheDftAndFftPage() {
  return (
    <FourierPageLayout slug="the-dft-and-fft">
      <PageHeader title="The DFT and the FFT" theme="purple">
        <p>
          A computer never sees a whole wave, only N numbers sampled from it. The <strong>discrete Fourier transform</strong> (DFT) turns those N numbers into N
          more: how much of each of N equally spaced frequencies they contain. Written out, it is a matrix times a vector, and doing that the obvious way takes N
          <sup>2</sup> multiplications. The <strong>fast Fourier transform</strong> (FFT) gets the same answer in about N log<sub>2</sub>N by splitting the problem
          in half again and again. For a million samples that is the difference between a trillion operations and twenty million, and it is why Fourier analysis
          runs inside every phone, scanner and radio.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="A Matrix of Rotating Arrows"
          theme="purple"
          description={
            <p>
              Entry (k, n) of the DFT matrix is the arrow e<sup>−2πikn/N</sup>. Row k spins k times as it runs across. Multiplying x by row k adds up the
              arrows weighted by x, shown as a chain on the right: when the signal turns in step with the row, the arrows line up; otherwise they go round and
              cancel.
            </p>
          }
        />
        <ClientOnly minHeight={720}>
          <DftMatrix />
        </ClientOnly>
        <Formula>
          X[k] = Σ<sub>n=0</sub>
          <sup>N−1</sup> x[n] e<sup>−2πikn/N</sup>, &nbsp; x[n] = (1/N) Σ<sub>k=0</sub>
          <sup>N−1</sup> X[k] e<sup>2πikn/N</sup>
        </Formula>
        <DeepDive title="Why the inverse is the conjugate, divided by N" accentColor="purple">
          <p>
            Take two rows j and k of the matrix and form Σ<sub>n</sub> e<sup>−2πijn/N</sup>·e<sup>2πikn/N</sup> = Σ<sub>n</sub> ω<sup>n</sup>, where ω = e
            <sup>2πi(k−j)/N</sup>. If j = k every term is 1 and the sum is N. Otherwise ω ≠ 1 but ω<sup>N</sup> = 1, so the geometric series sums to (1 − ω
            <sup>N</sup>)/(1 − ω) = 0: the N arrows are the vertices of a regular polygon (or several laps of one) and their sum is its centre. So the rows are
            orthogonal, each of length √N, and W·W<sup>H</sup> = N·I. The inverse transform is the same matrix with the arrows turning the other way, divided by
            N; the demo checks W·W<sup>H</sup> = N·I to rounding error for the N you choose.
          </p>
          <p>
            The DFT is exact for any N numbers, but it describes them as one period of a periodic signal. Frequency k means k cycles per N samples, and
            frequencies k and N − k are the same pair of counter-rotating arrows for a real signal: that is why a real cosine lights up two rows. The DFT of
            sampled data is related to the Fourier transform of the original wave through sampling, which{' '}
            <Link href="/fourier/sampling-and-aliasing" className={LINK}>
              Sampling and Aliasing
            </Link>{' '}
            takes up.
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="The Butterfly, Step by Step"
          theme="purple"
          description={
            <p>
              Split x into its even- and odd-numbered samples. Each half has a DFT of length N/2, and the full DFT is X[k] = E[k] + ω<sup>k</sup>O[k] and X[k + N/2]
              = E[k] − ω<sup>k</sup>O[k], with ω = e<sup>−2πi/N</sup>. That pair of formulas is a <strong>butterfly</strong>. Apply the split again inside each
              half, and after log<sub>2</sub>N rounds every piece has length 1. Step through the rounds below.
            </p>
          }
        />
        <ClientOnly minHeight={760}>
          <ButterflySteps />
        </ClientOnly>
        <Theorem kind="Theorem" name="Cooley–Tukey, radix 2">
          If N is a power of 2, the DFT of length N can be computed with (N/2)·log<sub>2</sub>N butterflies, each one complex multiplication and two
          additions, so in O(N log N) operations.
        </Theorem>
        <Proof>
          <p>
            Write T(N) for the work. The DFTs of the even and odd samples cost 2T(N/2), and combining them costs N/2 butterflies, one for each k &lt; N/2,
            because ω<sup>k+N/2</sup> = −ω<sup>k</sup> lets the same product ω<sup>k</sup>O[k] serve both X[k] and X[k + N/2]. So T(N) = 2T(N/2) + N/2 with T(1)
            = 0, and unrolling log<sub>2</sub>N levels of halving gives T(N) = (N/2)·log<sub>2</sub>N.
          </p>
        </Proof>
        <DeepDive title="Gauss, Cooley and Tukey" accentColor="purple">
          <p>
            Carl Friedrich Gauss used the idea around 1805, to interpolate the orbits of the asteroids Pallas and Juno from a handful of observations. He split
            the sums the same way, but the work stayed in his notebooks: it appeared in Latin in volume 3 of his collected works in 1866, after his death, and
            went unnoticed. Herman Goldstine pointed it out in his 1977 history of numerical analysis, and Michael Heideman, Don Johnson and Sidney Burrus traced the story in detail in 1984. Others rediscovered parts of the method in
            between, among them Danielson and Lanczos in 1942.
          </p>
          <p>
            James Cooley and John Tukey published the algorithm in 1965 (“An algorithm for the machine calculation of complex Fourier series”, Mathematics of
            Computation 19, 297–301). Richard Garwin of IBM had pressed for it: he wanted to analyse seismometer data, including to detect underground nuclear
            tests, and Tukey had sketched the idea at a meeting. The paper arrived just as computers and analogue-to-digital converters made sampled data
            common, and within a few years the FFT was everywhere. It is regularly listed among the most important algorithms of the twentieth century.
          </p>
          <p>
            Radix 2 needs N to be a power of 2. Mixed-radix versions split by any factor of N, Bluestein’s algorithm handles prime N by turning the DFT into a
            convolution, and libraries such as FFTW choose among these at run time. The demos in this module use a radix-2 FFT and pad lengths up to a power of
            2.
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="A Race on Your Own Machine"
          theme="purple"
          description={
            <p>
              Operation counts are a prediction; this is a measurement. Both transforms run on the same random signal, the size doubling each round, and the time
              per transform is plotted on logarithmic scales, where N<sup>2</sup> is a line of slope 2 and N log N a line of slope just over 1.
            </p>
          }
        />
        <ClientOnly minHeight={560}>
          <TimingRace />
        </ClientOnly>
      </section>

      <SummaryCard title="Key Takeaways" theme="purple">
        <ul className="space-y-2 text-sm">
          <li>The DFT is multiplication by an N × N matrix of rotating arrows e<sup>−2πikn/N</sup>; its rows are orthogonal, so it is undone by the conjugate matrix divided by N.</li>
          <li>Row k measures how much of the signal turns k times in N samples: matching arrows add up, others cancel.</li>
          <li>The FFT splits even from odd samples, recursively, and joins the halves with butterflies: (N/2)·log<sub>2</sub>N of them instead of N<sup>2</sup> multiplications.</li>
          <li>Gauss had the idea around 1805; Cooley and Tukey’s 1965 paper made it the workhorse of signal processing.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also: <ModuleLink href="/algorithms/fft">Fast Fourier Transform</ModuleLink> in Algorithms for roots of unity and polynomial multiplication,{' '}
          <Link href="/fourier/epicycles" className={LINK}>
            Epicycles
          </Link>{' '}
          for the DFT of a drawing,{' '}
          <Link href="/fourier/convolution" className={LINK}>
            Convolution
          </Link>{' '}
          for multiplying huge numbers with the FFT, and <ModuleLink href="/quantum/qft">the Quantum Fourier Transform</ModuleLink>, the same butterfly run on
          qubits.
        </p>
      </SummaryCard>
    </FourierPageLayout>
  );
}
