import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { FourierPageLayout } from '@/components/Fourier/FourierPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { Formula } from '@/components/ProofTechniques/shared/Proof';
import { DrawEpicycles } from '@/components/Fourier/Epicycles/DrawEpicycles';
import { CircleSpectrum } from '@/components/Fourier/Epicycles/CircleSpectrum';
import { ErrorCurve } from '@/components/Fourier/Epicycles/ErrorCurve';

export const metadata: Metadata = {
  title: 'Epicycles | Fourier | MathAtlas',
  description:
    'Draw any closed curve and watch a chain of rotating circles redraw it from its discrete Fourier transform, see which circles matter, and measure how the error falls as circles are added.',
};

const LINK = 'text-module hover:underline';

export default function EpicyclesPage() {
  return (
    <FourierPageLayout slug="epicycles">
      <PageHeader title="Epicycles" theme="purple">
        <p>
          Put a circle on the rim of a circle, and another on the rim of that, each turning at its own steady rate, and follow the last point. With enough
          circles it can draw anything: a heart, a star, your signature. The circles are the terms of a Fourier series with complex coefficients, and finding
          them takes one discrete Fourier transform of points along the curve. Each circle is an arrow c<sub>k</sub>e<sup>2πikt</sup>, turning k times while
          the pen goes once round.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="Draw with Circles"
          theme="purple"
          description={
            <p>
              Drag in the square to draw a closed curve, or pick one. The curve is sampled at equally spaced points, transformed, and redrawn by a chain of sky
              blue circles, the largest first. Slide the number of circles and watch the amber path sharpen. Self-crossing curves, single dots and scribbles all
              work.
            </p>
          }
        />
        <ClientOnly minHeight={760}>
          <DrawEpicycles />
        </ClientOnly>
        <Formula>
          c<sub>k</sub> = (1/N) Σ<sub>j=0</sub>
          <sup>N−1</sup> z<sub>j</sub> e<sup>−2πijk/N</sup>,    z(t) = Σ<sub>k</sub> c<sub>k</sub> e<sup>2πikt</sup>
        </Formula>
        <p className="text-sm text-muted-foreground">
          The points of the curve are complex numbers z<sub>j</sub> = x<sub>j</sub> + iy<sub>j</sub>. The coefficient c<sub>k</sub> is the curve wound k
          times round the origin and averaged, the same centre-of-mass idea as in{' '}
          <Link href="/fourier/complex-exponentials" className={LINK}>Complex Exponentials</Link>. Its size is the circle’s radius and its angle the circle’s
          starting position. Because the DFT is invertible, all N circles together pass through every sample exactly; see{' '}
          <Link href="/fourier/the-dft-and-fft" className={LINK}>The DFT and the FFT</Link>.
        </p>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Which Circles Matter"
          theme="purple"
          description={
            <p>
              The bars are the curve’s spectrum: the radius of the circle for each frequency, positive for anticlockwise and negative for clockwise. Keep the
              largest circles (amber, left) or the slowest ones (rose, right) and compare. Symmetric curves leave gaps, frequencies they never use.
            </p>
          }
        />
        <ClientOnly minHeight={860}>
          <CircleSpectrum />
        </ClientOnly>
        <DeepDive title="Why largest-first is best, and what symmetry does" accentColor="purple">
          <p>
            The DFT keeps lengths: (1/N)Σ|z<sub>j</sub>|² = Σ|c<sub>k</sub>|², Parseval’s identity for the discrete transform. Apply it to the difference
            between the curve and a reconstruction that keeps some circles and drops others: the difference has exactly the dropped coefficients, so its mean
            square size is the sum of their squared radii. To make that as small as possible with m circles, drop the smallest. No other choice of m circles
            can do better, which is why every demo here sorts by size (after the fixed centre term, the curve’s centre of mass, which the demos always keep).
          </p>
          <p>
            A curve that looks the same after turning by 1/k of a full turn, traced once anticlockwise, satisfies z(t + 1/k) = e<sup>2πi/k</sup>z(t).
            Comparing coefficients, c<sub>n</sub>e<sup>2πin/k</sup> = e<sup>2πi/k</sup>c<sub>n</sub>, so c<sub>n</sub> can only be nonzero when n − 1 is a
            multiple of k. The square uses frequencies 1, −3, 5, −7, …; the five-pointed star 1, −4, 6, −9, …. The demo resamples at 256 points, which is not a
            multiple of 5, so the star’s other coefficients are tiny rather than exactly zero.
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="How Fast the Error Falls"
          theme="purple"
          description={
            <p>
              Plot the error against the number of circles on logarithmic axes. A curve with corners, like the square or the star, falls along a straight line,
              a power law. A smooth curve, like the figure-eight, falls ever more steeply. This is the same rule as for waves: smoothness buys fast decay.
            </p>
          }
        />
        <ClientOnly minHeight={680}>
          <ErrorCurve />
        </ClientOnly>
        <DeepDive title="Ptolemy’s epicycles" accentColor="purple">
          <p>
            Circles on circles are older than Fourier by about two thousand years. To explain why the planets sometimes seem to move backwards across the sky, Greek
            astronomers put each planet on a small circle, the epicycle, whose centre rides round a large one, the deferent. Apollonius of Perga and Hipparchus
            used the idea in the 3rd and 2nd centuries BCE, and Ptolemy’s <em>Almagest</em>, written around 150 CE, built a whole planetary system from it, with refinements such as the
            equant that are not pure circles. Copernicus, putting the Sun at the centre in 1543, still needed epicycles; Kepler’s ellipses (1609) replaced them.
          </p>
          <p>
            Seen through Fourier analysis, a deferent and an epicycle are the first two terms of a series, and enough epicycles can fit any periodic path. The
            historian of science Norwood Russell Hanson made this point in 1960. It cuts both ways: a model that can fit anything given enough circles explains
            little, which is part of why Kepler’s three laws, with no adjustable circles, were such an advance.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="purple">
        <ul className="space-y-2 text-sm">
          <li>
            A closed curve, read as complex numbers, is a sum of rotating circles: its Fourier series z(t) = Σ c<sub>k</sub>e<sup>2πikt</sup>.
          </li>
          <li>The circles come from one discrete Fourier transform of points spaced evenly along the curve; all N of them pass exactly through the N points.</li>
          <li>Keeping the largest circles is the best possible choice for any number of circles, by Parseval’s identity.</li>
          <li>Smooth curves need few circles and their error falls faster than any power; corners make the error fall like a power law.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also: <Link href="/fourier/fourier-series" className={LINK}>Fourier Series</Link> for the real version with sines and cosines,{' '}
          <Link href="/fourier/the-dft-and-fft" className={LINK}>The DFT and the FFT</Link> for computing the circles quickly,{' '}
          <ModuleLink href="/geometry/the-unit-circle">The Unit Circle</ModuleLink> and <ModuleLink href="/complex-analysis/basics">Complex Analysis: Numbers That Turn</ModuleLink>.
        </p>
      </SummaryCard>
    </FourierPageLayout>
  );
}
