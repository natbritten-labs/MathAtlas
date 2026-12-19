import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { WavesAndOpticsPageLayout } from '@/components/WavesAndOptics/WavesAndOpticsPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { Formula, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { SingleSlitDemo } from '@/components/WavesAndOptics/Diffraction/SingleSlitDemo';
import { DiscGratingDemo } from '@/components/WavesAndOptics/Diffraction/DiscGratingDemo';
import { TelescopeDemo } from '@/components/WavesAndOptics/Diffraction/TelescopeDemo';

export const metadata: Metadata = {
  title: 'Diffraction | Waves and Optics | MathAtlas',
  description:
    'Light spreads through a slit by exactly the amount Huygens’ wavelets predict. Gratings split colours, which is why a CD shines in rainbows, and a telescope’s round mirror turns each star into an Airy disc that limits what it can resolve.',
};

const LINK = 'text-module hover:underline';
const PROSE = 'text-sm leading-relaxed text-muted-foreground';

export default function DiffractionPage() {
  return (
    <WavesAndOpticsPageLayout slug="diffraction">
      <PageHeader title="Diffraction" theme="fuchsia">
        <p>
          Squeeze a beam of light through a narrow opening and it does not stay narrow. It spreads, and the narrower the opening, the more it spreads. The same spreading draws rainbows on a CD, and it sets a limit on how
          much detail any telescope can see, however well it is made.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader title="One Slit" theme="fuchsia" description={<p>Change the width of the slit. The picture and the solid curve add up wavelets from every point of the opening; the dashed curve is the formula.</p>} />
        <ClientOnly minHeight={700}>
          <SingleSlitDemo />
        </ClientOnly>
        <TheoremProof
          kind="Theorem"
          name="dark directions of a slit"
          accent="fuchsia"
          statement={<>Light of wavelength λ passing straight through a slit of width a is dark, far away, in every direction with sin θ = mλ/a, for m = ±1, ±2, …</>}
        >
          <p>
            Take m = 1. Compare a point in the top half of the slit with the point a/2 below it. In the direction θ their paths differ by (a/2) sin θ = λ/2, so their wavelets arrive exactly out of step and cancel. Every
            point in the top half has such a partner in the bottom half, so the total is zero.
          </p>
          <p>For general m, cut the slit into 2m equal strips. Neighbouring strips differ by λ/2 in the same way, and cancel in pairs.</p>
        </TheoremProof>
        <p className={PROSE}>
          This is the opposite of what a stream of particles would do: closing the slit makes the bright patch wider. The main beam fills the angles between sin θ = −λ/a and λ/a. For a doorway and sound, λ/a is near one, and the
          sound fills the next room. For the same doorway and light, λ/a is below a millionth, and the edge of the shadow looks sharp.
        </p>
      </section>

      <section className="space-y-4">
        <SectionHeader title="Many Slits: the Rainbows on a CD" theme="fuchsia" description={<p>Shine white light on the tracks of a disc. Change the disc, and slant the light.</p>} />
        <ClientOnly minHeight={640}>
          <DiscGratingDemo />
        </ClientOnly>
        <p className={PROSE}>
          A row of evenly spaced slits or grooves is called a grating. At most angles the waves from its thousands of lines point every way and cancel. Only where neighbours differ by a whole number of wavelengths do they all
          agree, so each colour comes out in its own narrow direction. Gratings have replaced prisms in most spectrographs. Through them astronomers read what stars are made of, and how fast they move.
        </p>
        <DeepDive title="How finely a grating can split colours" accentColor="fuchsia">
          <p>With N slits of width a and spacing d, the brightness far away is the single-slit pattern multiplied by the sum of N equally turned arrows:</p>
          <Formula>I(θ) = (sin β / β)² · (sin Nγ / (N sin γ))²,</Formula>
          <p>
            with β = πa sin θ/λ and γ = πd sin θ/λ. A bright order sits where γ = mπ, and the nearest zero beside it where Nγ has moved on by π. So the peaks are narrower by a factor N than for two slits, and two
            wavelengths can be told apart in order m when they differ by
          </p>
          <Formula>Δλ = λ / (mN).</Formula>
          <p>
            A grating 5 cm wide with 600 lines to the millimetre has N = 30,000, so in first order it separates yellow lines 0.02 nm apart. The two yellow lines of sodium are 0.6 nm apart, so it splits them easily.
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="What Limits a Telescope"
          theme="fuchsia"
          description={<p>Two equal stars, seen through a round opening. Try different telescopes, then bring the stars together until you can no longer tell there are two.</p>}
        />
        <ClientOnly minHeight={820}>
          <TelescopeDemo />
        </ClientOnly>
        <p className={PROSE}>
          A telescope’s opening is a hole like any other, so a star’s light spreads as it passes. George Airy worked out the pattern in 1835: a bright disc with faint rings, whose first dark ring lies at sin θ = 1.22 λ/D. The
          1.22 is the first zero of a Bessel function divided by π; for a slit the same number is 1. In 1879 Lord Rayleigh suggested a rule of thumb: two stars are just resolved when the centre of one falls on
          the first dark ring of the other. This is why telescopes are built large. A bigger mirror collects more light, and it also draws smaller discs.
        </p>
        <p className={PROSE}>
          Radio astronomers face a harder version, since their wavelengths are thousands to hundreds of thousands of times longer. They combine dishes far apart so that D becomes the distance between dishes. The Event Horizon Telescope, which made
          the first picture of a black hole’s shadow in 2019, links dishes across the Earth: at a wavelength of 1.3 mm, with D about the size of the planet, λ/D is some twenty-five millionths of an arcsecond.
        </p>
        <DeepDive title="The bright spot that settled an argument" accentColor="fuchsia">
          <p>
            In 1818 Augustin Fresnel sent the French Academy a wave theory of diffraction, as an entry for its prize on the subject. One of the judges, Siméon Poisson, believed light was made of particles, and looked for a flaw. He
            found that Fresnel’s theory predicted something that seemed absurd: in the middle of the shadow of a small round disc there should be a bright spot, as bright as if the disc were not there.
          </p>
          <p>
            The reason is symmetry. The centre of the shadow is equally far from every point on the disc’s rim, so all the light bending round the edge arrives in step. François Arago, another judge, did the experiment and saw the
            spot. Fresnel won the prize in 1819.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="fuchsia">
        <ul className="space-y-2 text-sm">
          <li>A slit of width a sends light into a beam bounded by sin θ = λ/a: narrower openings spread light more.</li>
          <li>A grating sends each colour to the angles with d sin θ = mλ, and more lines make sharper peaks.</li>
          <li>A round opening of diameter D blurs each star into a disc of angular radius 1.22 λ/D.</li>
          <li>Resolution improves only with a bigger opening or a shorter wavelength, never with magnification alone.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/waves-and-optics/lenses-and-mirrors" className={LINK}>
            Lenses and Mirrors
          </Link>{' '}
          for how a telescope forms an image, <ModuleLink href="/fourier">Fourier</ModuleLink>, because the far pattern of an opening is its Fourier transform, and{' '}
          <Link href="/waves-and-optics/interference" className={LINK}>
            Interference
          </Link>{' '}
          for adding waves as arrows.
        </p>
      </SummaryCard>
    </WavesAndOpticsPageLayout>
  );
}
