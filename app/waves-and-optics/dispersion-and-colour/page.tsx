import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { WavesAndOpticsPageLayout } from '@/components/WavesAndOptics/WavesAndOpticsPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { Formula, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { PrismDemo } from '@/components/WavesAndOptics/Colour/PrismDemo';
import { RainbowDemo } from '@/components/WavesAndOptics/Colour/RainbowDemo';
import { SkyDemo } from '@/components/WavesAndOptics/Colour/SkyDemo';

export const metadata: Metadata = {
  title: 'Dispersion and Colour | Waves and Optics | MathAtlas',
  description:
    'Spread sunlight with a prism, find the rainbow’s 42° from the refractive index of water, and compute the colour of the sky and of the setting Sun from Rayleigh scattering.',
};

const LINK = 'text-module hover:underline';
const PROSE = 'text-sm leading-relaxed text-muted-foreground';

export default function DispersionPage() {
  return (
    <WavesAndOpticsPageLayout slug="dispersion-and-colour">
      <PageHeader title="Dispersion and Colour" theme="fuchsia">
        <p>
          White light is a mixture, and the world is full of things that sort it. Glass and water bend violet a little more than red. Air scatters blue far more than red. Those two facts, with numbers measured in the laboratory, are
          enough to compute a rainbow, a blue sky and a red sunset.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader title="Newton’s Prism" theme="fuchsia" description={<p>Turn the prism by changing the angle of incidence. Watch the colours fan out, and look for the angle at which the light is turned least.</p>} />
        <ClientOnly minHeight={760}>
          <PrismDemo />
        </ClientOnly>
        <p className={PROSE}>
          Prisms were known long before Isaac Newton, but many thought that the glass stained the light. In 1666 Newton darkened his room, let in a beam, and spread it into a spectrum. Then he let one colour alone through a second prism. It bent
          again, and stayed the same colour. The colours were in the light. In glass, light of shorter wavelength travels slightly slower, because its faster vibration is nearer to the natural frequencies of the
          electrons in the glass, which lie in the ultraviolet.
        </p>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Forty-Two Degrees"
          theme="fuchsia"
          description={<p>Slide a ray across the face of a raindrop and follow it round. The chart shows where the light of nine colours comes out.</p>}
        />
        <ClientOnly minHeight={820}>
          <RainbowDemo />
        </ClientOnly>
        <TheoremProof
          kind="Theorem"
          name="Descartes’ ray (1637)"
          accent="fuchsia"
          statement={<>Light of refractive index n reflected once inside a round drop is turned least when it strikes at an angle i with cos² i = (n² − 1)/3. For n = 1.333 the light then returns at 42° from the point opposite the Sun.</>}
        >
          <p>
            Each refraction turns the ray by i − r and the reflection turns it by 180° − 2r, so in total D = 2(i − r) + 180° − 2r = 180° + 2i − 4r, with sin i = n sin r. Setting dD/di = 0 gives dr/di = ½.
          </p>
          <p>
            Differentiating Snell’s law, cos i = n cos r · dr/di, so 2 cos i = n cos r. Square this: 4 cos² i = n² − n² sin² r = n² − sin² i = n² − 1 + cos² i. Hence 3 cos² i = n² − 1.
          </p>
          <p>For n = 1.333, i = 59.4° and r = 40.2°, so D = 138.0° and the light comes back at 180° − 138° = 42°.</p>
        </TheoremProof>
        <p className={PROSE}>
          At the turning point, a change in where the ray strikes hardly changes the way it leaves, so light collects there. That is why there is a bright bow and not a smear. Every drop on a circle 42° from the shadow of
          your head sends you red light, and drops a little inside it send the other colours. Each person sees a different bow, made by different drops. From level ground you see a bow only when the Sun is low: once it is higher than 42°, the whole of the first bow is below the horizon.
        </p>
      </section>

      <section className="space-y-4">
        <SectionHeader title="Blue Sky, Red Sunset" theme="fuchsia" description={<p>Lower the Sun. The sky, and the Sun’s own colour, are computed from how strongly air scatters each wavelength.</p>} />
        <ClientOnly minHeight={800}>
          <SkyDemo />
        </ClientOnly>
        <p className={PROSE}>
          An air molecule is more than a thousand times smaller than a wavelength of light. The wave shakes its electrons all together, and the shaken charge sends out light in all directions. Lord Rayleigh showed in 1871 that the share
          scattered grows as 1/λ⁴. The sky is blue because we see scattered light; the sunset is red because we see what is left. Water droplets in a cloud are larger than the wavelength and scatter all colours alike, so clouds are white.
        </p>
        <DeepDive title="Where the fourth power comes from" accentColor="fuchsia">
          <p>Rayleigh’s first argument needed only units. Let light of height E<sub>0</sub> strike a small particle of volume V. At distance r the scattered wave has height E, and the ratio E/E<sub>0</sub> has no units.</p>
          <p>
            The scattered wave should be proportional to the number of molecules in the particle, and so to V. Its energy spreads over a sphere, so its height falls as 1/r. That gives V/r, with the units of an area. The only length left to
            divide by is the wavelength, and it must appear as 1/λ². So
          </p>
          <Formula>E/E<sub>0</sub> ∝ V / (rλ²), and the brightness ∝ 1/λ⁴.</Formula>
          <p>
            Physically, a charge shaken at frequency f radiates a field proportional to its acceleration, and so to f². Squaring gives f⁴. If violet is scattered even more than blue, why is the sky not violet? Sunlight contains
            less violet than blue, and our eyes respond to it weakly. The demo includes both effects, and the colour comes out blue.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="fuchsia">
        <ul className="space-y-2 text-sm">
          <li>The index of glass and water depends on wavelength, so refraction sorts white light into colours.</li>
          <li>A rainbow sits at 42° because the light turned by a raindrop collects at its angle of least deviation.</li>
          <li>Two reflections inside the drop give a second bow at about 51°, with its colours reversed and a dark band between.</li>
          <li>Air scatters light as 1/λ⁴: scattered light makes the sky blue, and what remains makes the setting Sun red.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/waves-and-optics/polarisation" className={LINK}>
            Polarisation
          </Link>{' '}
          for another property of skylight,{' '}
          <Link href="/waves-and-optics/damping-and-resonance" className={LINK}>
            Damping and Resonance
          </Link>{' '}
          for how a driven charge responds, and <ModuleLink href="/differential-calculus">Differential Calculus</ModuleLink> for turning points.
        </p>
      </SummaryCard>
    </WavesAndOpticsPageLayout>
  );
}
