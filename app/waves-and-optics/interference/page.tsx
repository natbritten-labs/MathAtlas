import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { WavesAndOpticsPageLayout } from '@/components/WavesAndOptics/WavesAndOpticsPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { Formula, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { TwoSourcesDemo } from '@/components/WavesAndOptics/Interference/TwoSourcesDemo';
import { PhasorsDemo } from '@/components/WavesAndOptics/Interference/PhasorsDemo';
import { SoapFilmDemo } from '@/components/WavesAndOptics/Interference/SoapFilmDemo';

export const metadata: Metadata = {
  title: 'Interference | Waves and Optics | MathAtlas',
  description:
    'Two sources make fringes with spacing λL/d. Measure them, add the waves as arrows to see why they appear, then drain a soap film and watch its colours come from two reflections interfering.',
};

const LINK = 'text-module hover:underline';
const PROSE = 'text-sm leading-relaxed text-muted-foreground';

export default function InterferencePage() {
  return (
    <WavesAndOpticsPageLayout slug="interference">
      <PageHeader title="Interference" theme="fuchsia">
        <p>
          Add light to light and you can get darkness. Where two waves arrive in step they build each other up, and where they arrive out of step they cancel. The result is a pattern of bright and dark
          fringes, and its spacing is a ruler for measuring wavelengths far too small to see.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="Two Sources"
          theme="fuchsia"
          description={<p>Two sources send out waves in step. Change their separation and wavelength, and compare the fringes measured on the screen with the prediction.</p>}
        />
        <ClientOnly minHeight={760}>
          <TwoSourcesDemo />
        </ClientOnly>
        <TheoremProof
          kind="Theorem"
          name="fringe spacing"
          accent="fuchsia"
          statement={<>Two sources in step, a distance d apart, make bright fringes on a screen at distance L spaced λL/d apart, when L is much larger than d and the fringes are near the middle.</>}
        >
          <p>
            A point on the screen at height x is at distances r<sub>1</sub> and r<sub>2</sub> from the sources, with r<sub>1</sub>² − r<sub>2</sub>² = (x + d/2)² − (x − d/2)² = 2xd. The left side is (r<sub>1</sub> − r<sub>2</sub>)(r<sub>1</sub> + r<sub>2</sub>), and r<sub>1</sub> + r<sub>2</sub> ≈ 2L, so the path
            difference is r<sub>1</sub> − r<sub>2</sub> ≈ xd/L.
          </p>
          <p>
            The waves arrive in step when that difference is a whole number of wavelengths, mλ. So bright fringes lie at x<sub>m</sub> = mλL/d, and neighbours are λL/d apart.
          </p>
        </TheoremProof>
        <p className={PROSE}>
          Thomas Young used this to argue that light is a wave. He announced the principle of interference in a lecture of 1801, and in November 1803 he showed the Royal Society fringes made by splitting a thin
          sunbeam with the edge of a card about a thirtieth of an inch wide. The familiar picture with two openings appears in his published lectures of 1807; historians are not certain how carefully he carried out that
          version. From his fringes he worked out wavelengths for red and violet light close to the modern ones.
        </p>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Adding Waves as Arrows"
          theme="fuchsia"
          description={<p>Drag along the brightness curve. Each source is an arrow, turned by how far its wave has travelled, and the brightness is the square of the total length.</p>}
        />
        <ClientOnly minHeight={680}>
          <PhasorsDemo />
        </ClientOnly>
        <p className={PROSE}>
          A wave cos(ωt − φ) is the shadow of an arrow turning at rate ω, set back by the angle φ. Waves of equal frequency turn together, so to add them it is enough to add their arrows once. Two arrows
          of length 1 at angle φ have a sum of length 2 |cos(φ/2)|, so the brightness goes as cos²(φ/2). These arrows are complex numbers e<sup>iφ</sup>, and the same bookkeeping runs through{' '}
          <ModuleLink href="/quantum-mechanics">Quantum Mechanics</ModuleLink>, where the arrows stand for amplitudes and their squares for probabilities.
        </p>
      </section>

      <section className="space-y-4">
        <SectionHeader title="Colours of a Soap Film" theme="fuchsia" description={<p>Let the film drain and watch the bands slide down. Move the yellow line to see which wavelengths each band reflects.</p>} />
        <ClientOnly minHeight={760}>
          <SoapFilmDemo />
        </ClientOnly>
        <p className={PROSE}>
          Soap is colourless. The colours come from interference between light reflected at the front surface and light reflected at the back. A thickness that puts red in step leaves blue out of step. As the film drains
          it passes through the colours in order, and just before it bursts the top turns black. Butterfly wings, peacock feathers and the inside of oyster shells also make colours from layers about as thin as a
          wavelength, with no pigment of that colour.
        </p>
        <DeepDive title="The half-cycle flip, and the exact formula" accentColor="fuchsia">
          <p>
            Light reflecting from a denser material comes back upside down, as a pulse does at a heavier string; from a lighter material it comes back upright. For a soap film in air the front reflection flips and the
            back one does not. The extra path through a film of index n and thickness t is 2nt, so the two reflections are in step when
          </p>
          <Formula>2nt = (m + ½)λ, m = 0, 1, 2, …</Formula>
          <p>
            and cancel when 2nt = mλ. With t near zero they cancel for every colour. A lens coating has the light meeting a denser material both times, so both reflections flip and the conditions swap.
          </p>
          <p>The demo adds all the internal bounces, not only the first two. With r<sub>01</sub> and r<sub>12</sub> the reflected fractions of height at the two surfaces and δ = 4πnt/λ, the geometric series sums to</p>
          <Formula>
            r = (r<sub>01</sub> + r<sub>12</sub> e<sup>iδ</sup>) / (1 + r<sub>01</sub> r<sub>12</sub> e<sup>iδ</sup>),
          </Formula>
          <p>and the reflected share of the energy is |r|². For water the surfaces reflect only 2% each, so two beams are already a good approximation.</p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="fuchsia">
        <ul className="space-y-2 text-sm">
          <li>Two waves add or cancel depending on their path difference: whole wavelengths add, half wavelengths cancel.</li>
          <li>Fringes from two sources are λL/d apart, so a ruler and a screen can measure the wavelength of light.</li>
          <li>Waves of one frequency add as arrows, and brightness is the square of the total.</li>
          <li>Thin films are coloured because the reflections from their two surfaces interfere differently for each wavelength.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/waves-and-optics/diffraction" className={LINK}>
            Diffraction
          </Link>{' '}
          for many sources at once, and{' '}
          <Link href="/waves-and-optics/waves-and-quanta" className={LINK}>
            Waves and Quanta
          </Link>{' '}
          for the same fringes built one particle at a time.
        </p>
      </SummaryCard>
    </WavesAndOpticsPageLayout>
  );
}
