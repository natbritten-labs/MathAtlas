'use client';

import { FourierPageLayout } from '@/components/Fourier/FourierPageLayout';
import { ImageSpectrumLab } from '@/components/Fourier/TwoD/ImageSpectrumLab';
import { WaveBuilderDemo } from '@/components/Fourier/TwoD/WaveBuilderDemo';
import { DeepDive } from '@/components/shared/DeepDive';

export default function TwoDFourierPage() {
  return (
    <FourierPageLayout slug="2d-fourier">
      {/* Introduction */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          Fourier Analysis for Images
        </h2>
        <p className="text-foreground/80">
          A photo is a signal too, just spread across two directions. Break it into
          striped wave patterns and you get the tool behind JPEG files and MRI scans.
        </p>
      </section>

      {/* Image Spectrum Lab */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">Image Spectrum Lab</h2>
        <p className="text-foreground/80 mb-6">
          The middle panel is the image&apos;s 2D spectrum. Start with the stripes and turn the
          angle slider: the two bright dots swing round the centre with them. Then paint on
          the spectrum to erase frequencies and watch the rebuilt image change. Try
          erasing one dot of the stripes, the low-pass and high-pass buttons on the scene, or
          draw your own picture or upload a photo.
        </p>
        <ImageSpectrumLab />

        <DeepDive title="How the 2D FFT Works" accentColor="purple">
          <p>
            The Fourier transform extends naturally to images. Every image is a sum of 2D
            sinusoidal stripe patterns at different frequencies and orientations, and the
            2D FFT finds how much of each one is present. It is computed by running a 1D FFT
            along every row, then along every column of the result:
          </p>
          <div className="bg-gray-100 dark:bg-gray-900 rounded p-4 font-mono text-sm text-center">
            FFT<sub>2D</sub>(image) = FFT<sub>cols</sub>(FFT<sub>rows</sub>(image))
          </div>
          <p>
            For the lab&apos;s 256×256 image that is 512 FFTs of length 256, done again in
            reverse every time you paint.
          </p>
        </DeepDive>

        <DeepDive title="Reading the Spectrum" accentColor="purple">
          <ul className="list-disc list-inside space-y-2">
            <li>
              <strong>Centre:</strong> the zero frequency, the average brightness. Erase it
              and the picture loses its overall level.
            </li>
            <li>
              <strong>Distance from centre:</strong> frequency. Near the middle are smooth
              regions and gradual shading; far out are sharp edges and fine texture.
            </li>
            <li>
              <strong>Direction from centre:</strong> orientation. A point at angle θ is a
              stripe pattern whose crests run perpendicular to θ, which is why the dots
              rotate with the stripes. Strong horizontal edges in a picture make a bright
              vertical streak in its spectrum.
            </li>
            <li>
              <strong>Brightness:</strong> strength, on a logarithmic scale. Without the log
              only the centre would be visible.
            </li>
          </ul>
          <p>
            Every spectrum is symmetric through the centre, because a real image needs each
            frequency paired with its mirror image. That is why your brush paints two blobs.
          </p>
        </DeepDive>

        <DeepDive title="Filtering an Image" accentColor="purple">
          <p>
            Keeping only the centre is a <strong>low-pass</strong> filter: the image blurs,
            and around sharp edges you can see ripples, the 2D Gibbs effect of a hard-edged
            mask. Keeping only the outside is a <strong>high-pass</strong> filter: flat areas
            go grey and only the edges survive, which is the idea behind edge detection.
          </p>
          <p>
            Multiplying the spectrum by a mask is the same as convolving the image with a
            kernel, so this is also how large blurs are done quickly:
          </p>
          <ol className="list-decimal list-inside space-y-1 text-sm">
            <li>FFT the image</li>
            <li>FFT the filter kernel (padded to the same size)</li>
            <li>Multiply pointwise</li>
            <li>Inverse FFT</li>
          </ol>
          <p>
            A regular pattern, like a screen-door texture or the halftone dots of a scanned
            magazine, shows up as isolated bright spots. Erase the spots and the pattern
            disappears while the picture stays. Hidden watermarks work in the opposite
            direction, tucking a faint signal into chosen frequencies.
          </p>
        </DeepDive>
      </section>

      {/* Build an image from waves */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">Build an Image from Waves</h2>
        <p className="text-foreground/80 mb-6">
          Press build. The image is rebuilt from its own spectrum, adding the strongest wave
          first, then the next strongest, and so on. The first panel shows each new wave as it
          arrives. A few dozen waves already give the layout; the remaining thousands only add
          detail.
        </p>
        <WaveBuilderDemo />

        <DeepDive title="Why the Biggest Waves Come First" accentColor="purple">
          <p>
            Natural images put most of their energy in a small number of low frequencies.
            Parseval&apos;s theorem says the energy of the image equals the energy of its
            spectrum, so the &quot;energy captured&quot; readout measures how close the sum
            is to the original. It typically passes 95% within the first hundred or so
            waves, out of more than eight thousand.
          </p>
          <p>
            That imbalance is what compression exploits. Keep the large coefficients, drop
            or coarsely round the small ones, and the picture barely changes. Progressive
            JPEGs load in a similar order, coarse structure first, although JPEG works on
            small 8×8 blocks with the cosine transform rather than on the whole image: see
            the compressor in the Applications lesson.
          </p>
          <p>
            The checkerboard is the exception. Its hard edges spread energy across many
            frequencies, so it needs far more waves before its corners turn sharp.
          </p>
        </DeepDive>
      </section>
    </FourierPageLayout>
  );
}
