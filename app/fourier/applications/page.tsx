import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { FourierPageLayout } from '@/components/Fourier/FourierPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { ImagingLab } from '@/components/Fourier/Applications/ImagingLab';
import { TidePredictor } from '@/components/Fourier/Applications/TidePredictor';
import { WifiLink } from '@/components/Fourier/Applications/WifiLink';

export const metadata: Metadata = {
  title: 'Fourier at Work | Fourier | MathAtlas',
  description:
    'Where Fourier analysis earns its keep: MRI and CT scanners that build pictures from transforms, diffraction patterns that reveal crystals, a tide-predicting machine checked against NOAA’s real predictions, and the OFDM scheme inside Wi-Fi.',
};

const LINK = 'text-module hover:underline';

export default function ApplicationsPage() {
  return (
    <FourierPageLayout slug="applications">
      <PageHeader title="Fourier at Work" theme="purple">
        <p>
          The Fourier transform is not only a way of thinking about signals; it is built into machines. Hospital scanners record transforms and invert them to
          make pictures. Crystals and lenses perform transforms with light. Tide tables were computed for a century by machines that added cosines with pulleys,
          and a Wi-Fi radio runs a fast Fourier transform for every few microseconds of signal, hundreds of thousands of times a second. This lesson takes a few of these apart and runs them.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="Seeing Inside: MRI, CT and Diffraction"
          theme="purple"
          description={
            <p>
              Three ways of imaging that all go through a 2D Fourier transform. In <strong>MRI</strong>, magnetic field gradients make the scanner record the
              body’s 2D transform directly, one line of k-space at a time; try skipping lines to save time and watch the ghosts appear. In <strong>CT</strong>,
              X-ray shadows from many angles are combined; fewer angles leave streaks. In <strong>Diffraction</strong>, light passing through a small opening
              spreads into the opening’s transform, which is how the structure of crystals is read.
            </p>
          }
        />
        <ClientOnly minHeight={720}>
          <ImagingLab />
        </ClientOnly>
        <DeepDive title="From shadows to slices: CT and MRI" accentColor="purple">
          <p>
            A CT scanner sends X-rays through the body from one direction and measures how much gets through. Each reading is the total attenuation along
            one line, so one direction gives a projection: the body’s density summed along parallel lines. Johann Radon showed in 1917 that a function on
            the plane is determined by all of its line integrals and gave an inversion formula. Allan Cormack worked out a practical reconstruction in the
            early 1960s, and Godfrey Hounsfield built the first clinical scanner at EMI, which imaged a patient in 1971. They shared the 1979 Nobel Prize in
            Physiology or Medicine.
          </p>
          <p>
            The link to Fourier is the projection-slice theorem below: the 1D transform of the projection at angle θ is the line through the centre of the
            image’s 2D transform at angle θ. Projections from all angles fill the 2D transform with spokes, and inverting it gives the slice. Because the spokes
            crowd together at the centre, each projection is first multiplied in frequency by |ω|, the ramp filter, and then smeared back across the image:
            filtered back-projection, still the standard method.
          </p>
          <p>
            MRI skips the projections. Paul Lauterbur showed in 1973 that a magnetic field gradient makes the radio frequency of hydrogen nuclei depend on
            their position, so the signal is a Fourier transform of where they are. Peter Mansfield developed the mathematics and fast acquisition methods,
            including echo-planar imaging, which records a whole slice in a fraction of a second. They shared the 2003 Nobel Prize in Physiology or Medicine.
            Each echo traces one line of k-space; because scan time is set by the number of lines, modern scanners record fewer lines than the picture has
            rows and fill in the rest using several receiver coils (parallel imaging) or the assumption that the picture is simple (compressed sensing).
          </p>
          <p>
            X-ray crystallography is the same idea with nature doing the transform. Max von Laue showed in 1912 that X-rays passing through a crystal make a
            pattern of spots, and William Henry and Lawrence Bragg used such patterns to work out the first crystal structures. The spots record only the
            squared magnitude of the transform, so the phase has to be recovered by other means, the crystallographer’s phase problem. The X-shaped pattern
            in Photo 51, taken in Rosalind Franklin’s laboratory in 1952, is the transform of a helix.
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="A Tide-Predicting Machine"
          theme="purple"
          description={
            <p>
              The tide at a port is very nearly a sum of cosines whose speeds are set by the Moon and Sun. Each crank is one constituent, turning at its own
              speed, with a size and starting angle measured at San Francisco. The violet curve is their sum; the orange curve is NOAA’s official prediction for
              January 2026. Start with M2, the Moon’s twice-daily pull, and add constituents until the curves agree.
            </p>
          }
        />
        <ClientOnly minHeight={640}>
          <TidePredictor />
        </ClientOnly>
        <DeepDive title="Kelvin’s machine and the harmonic method" accentColor="purple">
          <p>
            The speeds of the constituents are not fitted; they come from astronomy. The Moon’s pull repeats every half lunar day, 12.42 hours, which is
            M2. The Sun gives S2 at exactly 12 hours, and because the Moon’s orbit is tilted and elliptical, further constituents appear at combinations of
            the rates of the Moon’s longitude, its perigee and its node. What has to be measured at each port is only the amplitude and phase of each
            constituent, which depend on the shape of the coast and the sea floor. NOAA fits them to years of tide-gauge readings.
          </p>
          <p>
            William Thomson, later Lord Kelvin, set up this harmonic analysis of tides and designed a machine to do the summing. The first, built in
            1872–73, combined ten constituents: each was a pulley on a crank turning at its constituent’s speed, and a single wire passing over all of the
            pulleys added up their movements and drew the tide on a paper roll. Later machines summed more: the US Coast and Geodetic Survey’s second
            machine handled 37 constituents and was used for official tide tables until the 1960s, when electronic computers took over.
          </p>
          <p>
            The machine here also applies the nodal corrections: the Moon’s orbit wobbles with an 18.6-year period, which changes the size of the lunar
            constituents by a few per cent. Without them the prediction is noticeably worse. The same idea, a sum of waves whose frequencies are known in
            advance, appears in number theory, where waves with frequencies taken from the zeros of the zeta function add up to the primes: see{' '}
            <ModuleLink href="/riemann-hypothesis/primes-from-zeros">Primes from Zeros</ModuleLink>.
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Many Waves at Once: Wi-Fi"
          theme="purple"
          description={
            <p>
              Wi-Fi, 4G, 5G and digital radio all use OFDM: the data is split across dozens of closely spaced subcarriers, each carrying a few bits as one point
              of a constellation. An inverse FFT turns the whole set into one burst of signal, and the receiver’s FFT splits it apart again. Add an echo, as
              walls produce, and see what the cyclic prefix and the equaliser are for.
            </p>
          }
        />
        <ClientOnly minHeight={680}>
          <WifiLink />
        </ClientOnly>
        <DeepDive title="Why the echo becomes one multiplication, and how songs are recognised" accentColor="purple">
          <p>
            An echo is a convolution: the received signal is the sent one plus a delayed, weaker copy. By the convolution theorem a convolution becomes a
            multiplication after a Fourier transform, but that holds exactly only for circular convolution, where the signal wraps around. The cyclic
            prefix makes the linear echo look circular: each burst starts with a copy of its own end, so as long as the echo is shorter than the prefix,
            the receiver sees a wrapped copy and each subcarrier is simply multiplied by one complex number. Dividing by it is the whole equaliser. Robert
            Chang at Bell Labs described orthogonal multicarrier transmission in 1966; Stephen Weinstein and Paul Ebert proposed generating it with the
            discrete Fourier transform in 1971. The Wi-Fi standard 802.11a (1999) uses a 64-point FFT with 48 data subcarriers, 4 pilots, subcarriers
            312.5 kHz apart and a 0.8 μs prefix.
          </p>
          <p>
            A different trick lets a phone name a song from a few seconds of noisy recording. Avery Wang’s method, described in 2003 for Shazam, takes a
            spectrogram of the recording, keeps only its strongest peaks (a “constellation” of points in time and frequency), and turns pairs of nearby
            peaks into hashes made of their two frequencies and the time between them. Each hash is looked up in a database built from the same peaks of
            millions of songs. Matches from the right song all agree on one time offset between the clip and the original, so a sharp spike in a histogram
            of offsets identifies the song even when most peaks were lost to noise. Spectrograms are explained in{' '}
            <Link href="/fourier/audio-visualization" className={LINK}>
              Seeing Sound
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader title="The Projection-Slice Theorem" theme="purple" />
        <TheoremProof
          name="Projection-slice"
          statement={
            <>
              Let f(x, y) be an integrable function on the plane, and let p<sub>θ</sub>(s) be its projection at angle θ, the integral of f along the line
              x cos θ + y sin θ = s. Then the 1D Fourier transform of the projection is a slice of the 2D Fourier transform of f through the origin at the same angle: p̂<sub>θ</sub>(ω) = f̂(ω cos θ, ω sin θ).
            </>
          }
        >
          <p>
            Rotate coordinates so that s = x cos θ + y sin θ and t = −x sin θ + y cos θ; the rotation keeps areas. Then p<sub>θ</sub>(s) = ∫ f dt, and
          </p>
          <Formula>
            <span className="whitespace-nowrap">p̂<sub>θ</sub>(ω) = ∫ p<sub>θ</sub>(s) e<sup>−iωs</sup> ds</span> <span className="whitespace-nowrap">= ∬ f e<sup>−iωs</sup> dt ds</span>{' '}
            <span className="whitespace-nowrap">= ∬ f(x, y) e<sup>−iω(x cos θ + y sin θ)</sup> dx dy,</span>
          </Formula>
          <p>
            which is f̂ evaluated at frequency (ω cos θ, ω sin θ). Inverting the 2D transform in polar coordinates brings in the Jacobian |ω|, which is
            exactly the ramp filter of filtered back-projection.
          </p>
        </TheoremProof>
      </section>

      <SummaryCard title="Key Takeaways" theme="purple">
        <ul className="space-y-2 text-sm">
          <li>An MRI scanner records the 2D Fourier transform of the body line by line; skipping lines saves time and folds ghosts into the picture.</li>
          <li>Each CT projection is one slice through the image’s 2D transform; filtered back-projection puts the slices together, using the ramp filter |ω|.</li>
          <li>A diffraction pattern is the squared magnitude of an aperture’s transform; a crystal lattice gives a lattice of spots.</li>
          <li>Tides are predicted as sums of cosines with astronomically known speeds; a few dozen constituents match NOAA’s predictions to about two centimetres.</li>
          <li>OFDM sends data on many subcarriers at once with an inverse FFT; a cyclic prefix turns an echo into one multiplication per subcarrier.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/fourier/2d-fourier" className={LINK}>
            Fourier in Two Dimensions
          </Link>{' '}
          for the 2D transform itself,{' '}
          <Link href="/fourier/convolution" className={LINK}>
            Convolution
          </Link>{' '}
          for the theorem behind the equaliser,{' '}
          <Link href="/fourier/the-dft-and-fft" className={LINK}>
            The DFT and the FFT
          </Link>{' '}
          for the algorithm every one of these machines runs, <ModuleLink href="/information-theory">Information Theory</ModuleLink> for how many bits a
          channel can carry, and <ModuleLink href="/riemann-hypothesis/primes-from-zeros">Primes from Zeros</ModuleLink> for a tide machine for primes.
        </p>
      </SummaryCard>
    </FourierPageLayout>
  );
}
