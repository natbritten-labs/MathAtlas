import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { FourierPageLayout } from '@/components/Fourier/FourierPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula, Theorem } from '@/components/ProofTechniques/shared/Proof';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { WavesOfAnImage } from '@/components/Fourier/TwoDimensions/WavesOfAnImage';
import { MagnitudeAndPhase } from '@/components/Fourier/TwoDimensions/MagnitudeAndPhase';
import { FrequencyMasks } from '@/components/Fourier/TwoDimensions/FrequencyMasks';
import { JpegBlocks } from '@/components/Fourier/TwoDimensions/JpegBlocks';

export const metadata: Metadata = {
  title: 'Fourier in Two Dimensions | Fourier | MathAtlas',
  description:
    'Images as sums of plane waves: rebuild a picture from its largest waves, swap magnitude and phase between two images, paint filters on a spectrum to remove stripes, and see how JPEG’s 8 × 8 cosine transform saves bytes.',
};

const LINK = 'text-module hover:underline';

export default function TwoDFourierPage() {
  return (
    <FourierPageLayout slug="2d-fourier">
      <PageHeader title="Fourier in Two Dimensions" theme="purple">
        <p>
          A picture is a function of two variables, brightness at each point, and Fourier analysis works on it just as it does on a sound. The building blocks are
          plane waves: stripes of light and dark at some spacing and some angle. Every image is a sum of them, and its two-dimensional spectrum says how much of each
          stripe pattern it contains and where the crests fall. Blurring, sharpening, removing interference and compressing photographs are all done to that
          spectrum.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="An Image Is a Sum of Stripes"
          theme="purple"
          description={
            <p>
              Each point of the spectrum is one stripe pattern: its distance from the centre is how fine the stripes are, its direction is the direction they vary
              in. Rebuild the picture from the largest waves first, and click anywhere on the spectrum to see one wave on its own.
            </p>
          }
        />
        <ClientOnly minHeight={620}>
          <WavesOfAnImage />
        </ClientOnly>
        <DeepDive title="The two-dimensional DFT" accentColor="purple">
          <p>
            For an N × N image f(x, y), the transform is F(u, v) = Σ<sub>x,y</sub> f(x, y) e<sup>−2πi(ux + vy)/N</sup>, and the image is recovered as f(x, y) =
            (1/N²) Σ<sub>u,v</sub> F(u, v) e<sup>2πi(ux + vy)/N</sup>. The exponent factors as e<sup>−2πiux/N</sup> e<sup>−2πivy/N</sup>, so the 2D transform
            is a 1D transform of every row followed by a 1D transform of every column: N² log N operations with the FFT.
          </p>
          <p>
            For a real image F(−u, −v) is the complex conjugate of F(u, v), so the spectrum is symmetric through its centre and each pair of opposite points makes one
            real wave, A cos(2π(ux + vy)/N + φ). Its crests are lines perpendicular to the vector (u, v), spaced N/√(u² + v²) pixels apart. Natural images have most
            of their energy near the centre, at low frequencies, with streaks through it perpendicular to strong edges in the picture.
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Phase Carries the Picture"
          theme="purple"
          description={
            <p>
              Each wave has a strength (the magnitude) and a position (the phase). Which matters more for what we see? Swap them between two images and look at the
              results: each hybrid looks like the image its phase came from.
            </p>
          }
        />
        <ClientOnly minHeight={560}>
          <MagnitudeAndPhase />
        </ClientOnly>
        <DeepDive title="Why phase wins" accentColor="purple">
          <p>
            An edge is a place where many waves of different frequencies crest together. The magnitudes of most photographs fall off with frequency in roughly the
            same way, so they say little about any particular picture. The phases say where the waves line up, which is where the edges are. Alan Oppenheim and Jae
            Lim drew attention to this in a 1981 paper, “The importance of phase in signals”, with the same swap you see here.
          </p>
          <p>
            The same fact explains why a lens works and why X-ray crystallography is hard. A lens adds a phase to each spatial frequency to bring the waves back into
            step, forming an image. A detector of X-rays scattered by a crystal records only the intensity, the squared magnitude, so the phase has to be recovered
            by other means; see{' '}
            <Link href="/fourier/applications" className={LINK}>
              Fourier at Work
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Filters Painted on the Spectrum"
          theme="purple"
          description={
            <p>
              Filtering an image means multiplying its spectrum by a mask. The landscape has been spoiled by regular stripes, as from electrical interference in a
              camera. In the spectrum they are two bright dots. Paint them out, or try a low-pass filter (blur) and a high-pass filter (edges).
            </p>
          }
        />
        <ClientOnly minHeight={700}>
          <FrequencyMasks />
        </ClientOnly>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="How JPEG Saves Space"
          theme="purple"
          description={
            <p>
              JPEG cuts a photograph into 8 × 8 blocks and writes each as a weighted sum of 64 cosine patterns. Fine patterns get coarse weights, most of which round
              to zero, and zeros cost almost nothing to store. Slide the quality down and click a block to see which patterns it still uses.
            </p>
          }
        />
        <ClientOnly minHeight={760}>
          <JpegBlocks />
        </ClientOnly>
        <DeepDive title="The discrete cosine transform" accentColor="purple">
          <p>
            The DCT of a block of 8 values is X<sub>k</sub> = c<sub>k</sub> Σ<sub>n</sub> x<sub>n</sub> cos((2n + 1)kπ/16), a Fourier transform of the block
            reflected into a symmetric block of 16. Reflection removes the jump that a plain DFT would see where the block wraps around, so the coefficients of a
            smooth block decay quickly instead of slowly. Nasir Ahmed, T. Natarajan and K. R. Rao introduced it in 1974.
          </p>
          <p>
            The JPEG standard, published in 1992, divides each 2D DCT coefficient by an entry of a quantisation table, larger for finer patterns because the eye
            notices fine errors less, and rounds. Coefficients are then read in a zig-zag from slow to fine, so the zeros come in long runs, and Huffman-coded. Colour
            images are first split into brightness and two colour channels, and the colour channels are usually stored at half resolution.
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader title="The Key Identity" theme="purple" />
        <Theorem kind="Theorem" name="convolution theorem in two dimensions">
          Filtering an image f with a kernel h, by sliding h over f and summing products, is multiplication of their spectra: F{'{'}f ∗ h{'}'} = F{'{'}f{'}'} ·
          F{'{'}h{'}'}.
        </Theorem>
        <Formula>
          <span className="whitespace-nowrap">(f ∗ h)(x, y) = Σ<sub>s,t</sub> f(s, t) h(x − s, y − t)</span> <span className="whitespace-nowrap">&nbsp;⟷&nbsp; F(u, v) H(u, v)</span>
        </Formula>
        <p className="text-sm text-muted-foreground">
          A mask in frequency space is a filter. A disc around the centre is a blur, a ring is a band-pass, and two holes remove one stripe pattern. The one-dimensional
          version is in{' '}
          <Link href="/fourier/convolution" className={LINK}>
            Convolution
          </Link>
          .
        </p>
      </section>

      <SummaryCard title="Key Takeaways" theme="purple">
        <ul className="space-y-2 text-sm">
          <li>Every image is a sum of plane waves. The 2D spectrum gives each wave’s strength and phase; slow waves near the centre carry most of the energy.</li>
          <li>Phase decides where the edges go. Swap phases between two images and each hybrid looks like its phase donor.</li>
          <li>Filters are masks on the spectrum: keep the centre to blur, remove it to find edges, punch out two dots to delete periodic interference.</li>
          <li>JPEG writes each 8 × 8 block as 64 cosine patterns and rounds most weights to zero, shrinking photographs tenfold with little visible change.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/fourier/filtering" className={LINK}>
            Filtering
          </Link>{' '}
          for the same ideas on sound,{' '}
          <Link href="/fourier/the-dft-and-fft" className={LINK}>
            The DFT and the FFT
          </Link>{' '}
          for the algorithm under every panel here,{' '}
          <Link href="/fourier/applications" className={LINK}>
            Fourier at Work
          </Link>{' '}
          for MRI and diffraction, and <ModuleLink href="/linear-algebra/singular-value-decomposition">The Singular Value Decomposition</ModuleLink> for another way
          to compress an image.
        </p>
      </SummaryCard>
    </FourierPageLayout>
  );
}
