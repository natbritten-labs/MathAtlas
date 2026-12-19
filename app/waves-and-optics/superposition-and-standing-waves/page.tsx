import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { WavesAndOpticsPageLayout } from '@/components/WavesAndOptics/WavesAndOpticsPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { Formula, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { TwoWavesDemo } from '@/components/WavesAndOptics/Standing/TwoWavesDemo';
import { PluckedStringDemo } from '@/components/WavesAndOptics/Standing/PluckedStringDemo';
import { DrivenPlateDemo } from '@/components/WavesAndOptics/Standing/DrivenPlateDemo';

export const metadata: Metadata = {
  title: 'Superposition and Standing Waves | Waves and Optics | MathAtlas',
  description:
    'Waves pass through each other and simply add. Two opposite waves make a standing wave, a plucked string is a sum of harmonics, and a sheet driven at one of its own frequencies sorts sand into Chladni figures.',
};

const LINK = 'text-module hover:underline';
const PROSE = 'text-sm leading-relaxed text-muted-foreground';

export default function SuperpositionPage() {
  return (
    <WavesAndOpticsPageLayout slug="superposition-and-standing-waves">
      <PageHeader title="Superposition and Standing Waves" theme="fuchsia">
        <p>
          Two waves that meet pass straight through each other, and where they overlap their heights add. Nothing else happens, and that one rule is enough to explain why a guitar
          string has a note. A wave and its own reflection add up to a pattern that stays in place, and only certain patterns fit between two fixed ends.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="Two Waves, Added"
          theme="fuchsia"
          description={<p>Set the heights and wavelengths of two waves, and whether they run towards each other or the same way. The thick curve is their sum.</p>}
        />
        <ClientOnly minHeight={560}>
          <TwoWavesDemo />
        </ClientOnly>
        <TheoremProof
          kind="Theorem"
          name="Standing waves on a string"
          accent="fuchsia"
          statement={
            <>
              Two equal waves running in opposite directions add to a wave that does not travel: sin(kx − ωt) + sin(kx + ωt) = 2 sin kx cos ωt. On a string of length L held at both ends, only the
              wavelengths λ<sub>n</sub> = 2L/n fit, with frequencies f<sub>n</sub> = nc/2L, for n = 1, 2, 3, …
            </>
          }
        >
          <p>
            The sum is the identity sin(a − b) + sin(a + b) = 2 sin a cos b. The result is a fixed shape, sin kx, whose height swings as cos ωt. At a node sin kx = 0 and the
            string never moves; nodes are half a wavelength apart.
          </p>
          <p>
            The left end, x = 0, is already a node. The right end must be one too, so sin kL = 0 and kL = nπ. Since k = 2π/λ, this gives λ = 2L/n, and f = c/λ gives f = nc/2L.
          </p>
        </TheoremProof>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="A Plucked String Is a Sum of Harmonics"
          theme="fuchsia"
          description={<p>Drag the red dot to choose where to pluck. The solver releases the string, and the bars show how much of each harmonic is in it.</p>}
        />
        <ClientOnly minHeight={700}>
          <PluckedStringDemo />
        </ClientOnly>
        <p className={PROSE}>
          Because waves add, a string can vibrate in many harmonics at once, each at its own frequency, without any of them disturbing the others. The pluck decides the mixture. Our
          ears hear the lowest frequency as the pitch and the mixture as the tone, which is why the same note on the same string sounds bright when plucked near the bridge and mellow
          when plucked near the middle.
        </p>
        <DeepDive title="Finding the mixture: the Fourier coefficients of a triangle" accentColor="fuchsia">
          <p>
            Write the released shape as a sum, u(x, 0) = Σ b<sub>n</sub> sin(nπx), on a string of length 1. The sines are orthogonal: the integral of sin(nπx) sin(mπx) from 0 to 1 is zero
            unless n = m, when it is ½. Multiplying by one sine and integrating picks out its coefficient. For a triangle of height 1 with its corner at p, integrating by parts on each side
            gives
          </p>
          <Formula>
            b<sub>n</sub> = 2 sin(nπp) / (n²π² p(1 − p)).
          </Formula>
          <p>
            The sizes fall off as 1/n², and b<sub>n</sub> vanishes whenever np is a whole number: the pluck point is then a node of harmonic n. Each harmonic evolves as cos(nπct), so the string at
            any later time is Σ b<sub>n</sub> sin(nπx) cos(nπct). That sum is the dashed curve in the demo, and the finite-difference solver, which knows nothing about harmonics, lands on it.
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Sand on a Shaking Sheet"
          theme="fuchsia"
          description={<p>The same idea in two dimensions. Shake the sheet at its centre, tune the frequency, and watch where the sand collects.</p>}
        />
        <ClientOnly minHeight={640}>
          <DrivenPlateDemo />
        </ClientOnly>
        <p className={PROSE}>
          In 1787 Ernst Chladni published drawings of the figures he made by sprinkling sand on a metal plate and drawing a violin bow down its edge. A two-dimensional sheet has standing
          waves too, and instead of nodal points it has nodal lines. Sand is thrown off the parts that move and comes to rest on the lines that do not, so it draws the mode. Each frequency
          has its own figure. Instrument makers still use the method to check how the plates of violins and guitars vibrate.
        </p>
      </section>

      <SummaryCard title="Key Takeaways" theme="fuchsia">
        <ul className="space-y-2 text-sm">
          <li>Waves that obey the wave equation add: where they meet, the height is the sum of their heights.</li>
          <li>Equal waves in opposite directions make a standing wave, 2 sin kx cos ωt, with nodes half a wavelength apart.</li>
          <li>
            A string fixed at both ends vibrates at f<sub>n</sub> = nc/2L, and any motion of it is a sum of these harmonics.
          </li>
          <li>In two dimensions the still places are lines, and sand on a shaken plate makes them visible.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/waves-and-optics/sound" className={LINK}>
            Sound
          </Link>{' '}
          for two close tones beating, <ModuleLink href="/fourier">Fourier</ModuleLink> for breaking any shape into sines, and{' '}
          <ModuleLink href="/linear-algebra">Linear Algebra</ModuleLink> for why the modes of a system are eigenvectors.
        </p>
      </SummaryCard>
    </WavesAndOpticsPageLayout>
  );
}
