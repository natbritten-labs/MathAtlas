import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { FourierPageLayout } from '@/components/Fourier/FourierPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { Formula, Proof, Theorem } from '@/components/ProofTechniques/shared/Proof';
import { SqueezePulse } from '@/components/Fourier/Uncertainty/SqueezePulse';
import { BeatTheBound } from '@/components/Fourier/Uncertainty/BeatTheBound';
import { SpectrogramTradeoff } from '@/components/Fourier/Uncertainty/SpectrogramTradeoff';

export const metadata: Metadata = {
  title: 'The Uncertainty Principle | Fourier | MathAtlas',
  description:
    'Squeeze a pulse and hear its pitch dissolve as its spectrum spreads, try to draw a pulse that beats the bound of one half on the product of its widths, and trade time against frequency in a live spectrogram.',
};

const LINK = 'text-module hover:underline';

export default function UncertaintyPrinciplePage() {
  return (
    <FourierPageLayout slug="uncertainty-principle">
      <PageHeader title="The Uncertainty Principle" theme="purple">
        <p>
          A signal cannot be both brief and pure. A long note has a precise pitch; a click has none. This is not a limit of instruments but a theorem about the
          Fourier transform: the spread of a signal in time and the spread of its spectrum in frequency multiply to at least one half. Only one shape, the
          Gaussian bell, reaches the bound. The same inequality, applied to a particle’s wave function, is Heisenberg’s uncertainty principle.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="Squeeze a Pulse"
          theme="purple"
          description={
            <p>
              Narrow the pulse and watch its spectrum widen; the shaded bands are the standard deviations σ<sub>t</sub> and σ<sub>f</sub>. Then play it as the
              envelope of a tone: long pulses sound like a note, short ones like a click.
            </p>
          }
        />
        <ClientOnly minHeight={640}>
          <SqueezePulse />
        </ClientOnly>
        <Theorem kind="Theorem" name="Heisenberg, Kennard, Weyl">
          For any signal f with ∫|f|² dt finite and nonzero, with σ<sub>t</sub> the spread of |f(t)|² and σ<sub>ω</sub> the spread of |F(ω)|²,
          σ<sub>t</sub>·σ<sub>ω</sub> ≥ 1/2, with equality exactly when f is a Gaussian, possibly shifted in time and frequency. Here F(ω) = ∫f(t)e
          <sup>−iωt</sup> dt with ω in radians per second; measured instead in ordinary frequency ω/2π, in hertz, the same bound reads σ<sub>t</sub>·σ<sub>f</sub> ≥
          1/(4π) ≈ 0.08.
        </Theorem>
        <Proof>
          <p>
            Shift f so that both centres are 0, and scale it so ∫|f|² dt = 1. Integrating by parts (f decays at infinity),
          </p>
          <Formula>
            1 = ∫|f|² dt = −∫ t·(|f|²)′ dt = −2 Re ∫ t f̄(t) f′(t) dt.
          </Formula>
          <p>
            By the Cauchy–Schwarz inequality the right side is at most 2(∫t²|f|² dt)<sup>1/2</sup>(∫|f′|² dt)<sup>1/2</sup>. The first factor is σ<sub>t</sub>.
            The transform of f′ is iωF, so by Plancherel ∫|f′|² dt = (1/2π)∫ω²|F|² dω = σ<sub>ω</sub>
            <sup>2</sup>. Hence 1 ≤ 2σ<sub>t</sub>σ<sub>ω</sub>. Equality in Cauchy–Schwarz needs f′(t) to be a real multiple of t·f(t), so f′ = −ctf and f =
            A·e<sup>−ct²/2</sup>: a Gaussian.
          </p>
        </Proof>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Try to Beat It"
          theme="purple"
          description={
            <p>
              Draw any pulse. Its spreads are computed exactly and plotted as a point. Everything under the green hyperbola σ<sub>t</sub>·σ<sub>ω</sub> = 1/2 is
              forbidden. Smooth single bells get close; corners, edges and gaps push the point up and away.
            </p>
          }
        />
        <ClientOnly minHeight={680}>
          <BeatTheBound />
        </ClientOnly>
        <DeepDive title="Heisenberg, Kennard, Weyl and Gabor" accentColor="purple">
          <p>
            Werner Heisenberg argued in 1927 that position and momentum cannot both be sharp, from thought experiments with a microscope (“Über den anschaulichen
            Inhalt der quantentheoretischen Kinematik und Mechanik”, Zeitschrift für Physik 43). The exact inequality σ<sub>x</sub>σ<sub>p</sub> ≥ ħ/2 was proved
            the same year by Earle Kennard, and Hermann Weyl gave the Fourier-analytic proof above in his 1928 book on group theory and quantum mechanics,
            crediting Wolfgang Pauli. In quantum mechanics the momentum wave function is the Fourier transform of the position one, with p = ħk, so the theorem
            here is exactly Heisenberg’s, with ħ setting the units.
          </p>
          <p>
            Dennis Gabor brought it back to signals in 1946 (“Theory of communication”, Journal of the IEE). He pictured the time–frequency plane as tiled by
            cells of a smallest possible area, each carrying one piece of information, which he called logons, and proposed Gaussian-windowed tones as the most compact
            building blocks. These Gabor atoms are the ancestors of the windowed Fourier transform used in the spectrogram below and of wavelets.
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Windows and the Spectrogram"
          theme="purple"
          description={
            <p>
              A spectrogram slides a window along a sound and takes the FFT of each piece. The window’s own spreads in time and frequency obey the same bound,
              so every spectrogram chooses between sharp timing and sharp pitch. Find a window that separates the two close tones, then one that separates the
              two clicks.
            </p>
          }
        />
        <ClientOnly minHeight={640}>
          <SpectrogramTradeoff />
        </ClientOnly>
        <DeepDive title="Why no window escapes" accentColor="purple">
          <p>
            Each column of a spectrogram is the transform of the sound times a window w(t − τ). By the convolution theorem, that is the true spectrum blurred by
            the window’s transform, while in time the column describes the sound blurred over the window’s length. So the spectrogram sees the signal through a
            cell σ<sub>t</sub> long and σ<sub>ω</sub> high, and σ<sub>t</sub>·σ<sub>ω</sub> ≥ 1/2 limits its area. Shapes change the trade at the edges: the
            rectangular window has the narrowest central peak in frequency but strong sidelobes; Hann and Gaussian windows give up a little width for much
            cleaner sidelobes. The same compromise, made adaptively for each frequency, is the idea behind wavelets.
          </p>
          <p>
            Music notation is a time–frequency picture too, and the bound explains why very fast passages in the lowest register sound muddy: at 40 Hz, a note
            needs a good fraction of a second before its pitch is clear. See{' '}
            <Link href="/fourier/audio-visualization" className={LINK}>
              Seeing Sound
            </Link>{' '}
            for spectrograms of real sounds and your own voice.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="purple">
        <ul className="space-y-2 text-sm">
          <li>The spreads of a signal in time and in angular frequency satisfy σ<sub>t</sub>·σ<sub>ω</sub> ≥ 1/2, whatever its shape.</li>
          <li>Gaussians, and only Gaussians, reach the bound; corners, jumps, gaps and chirps all cost extra spread.</li>
          <li>Short sounds have no definite pitch: a 1 ms click spreads over hundreds of hertz.</li>
          <li>Every spectrogram trades time resolution against frequency resolution through its window length.</li>
          <li>Applied to wave functions, the same inequality is Heisenberg’s σ<sub>x</sub>σ<sub>p</sub> ≥ ħ/2.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/fourier/fourier-transform" className={LINK}>
            The Fourier Transform
          </Link>{' '}
          for the scaling rule behind the trade-off,{' '}
          <Link href="/fourier/sampling-and-aliasing" className={LINK}>
            Sampling and Aliasing
          </Link>{' '}
          for resolution and recording length, and <ModuleLink href="/quantum-mechanics/position-and-momentum">Position and Momentum</ModuleLink> for the
          physics.
        </p>
      </SummaryCard>
    </FourierPageLayout>
  );
}
