import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { WavesAndOpticsPageLayout } from '@/components/WavesAndOptics/WavesAndOpticsPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { Formula, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { MalusDemo } from '@/components/WavesAndOptics/Polarisation/MalusDemo';
import { ThreePolarisersDemo } from '@/components/WavesAndOptics/Polarisation/ThreePolarisersDemo';
import { BrewsterDemo } from '@/components/WavesAndOptics/Polarisation/BrewsterDemo';

export const metadata: Metadata = {
  title: 'Polarisation | Waves and Optics | MathAtlas',
  description:
    'Light’s vibration has a direction. Turn a polariser and check Malus’s law, let light through two crossed polarisers by adding a third, and reflect light off water at Brewster’s angle.',
};

const LINK = 'text-module hover:underline';
const PROSE = 'text-sm leading-relaxed text-muted-foreground';

export default function PolarisationPage() {
  return (
    <WavesAndOpticsPageLayout slug="polarisation">
      <PageHeader title="Polarisation" theme="fuchsia">
        <p>
          A wave on a rope can shake up and down or side to side. Sound cannot, because air moves only along the direction of travel. Light is like the rope: its electric field vibrates across the beam, in some
          direction. Our eyes hardly notice that direction, but sunglasses, screens and bees all make use of it.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader title="Turning a Polariser" theme="fuchsia" description={<p>Light that vibrates vertically meets a polariser. Turn it by its red handle and watch how much gets through.</p>} />
        <ClientOnly minHeight={720}>
          <MalusDemo />
        </ClientOnly>
        <TheoremProof
          kind="Theorem"
          name="Malus’s law (1809)"
          accent="fuchsia"
          statement={<>Polarised light of brightness I<sub>0</sub> passing an ideal polariser whose axis is at angle θ to its vibration comes out with brightness I<sub>0</sub> cos² θ. Unpolarised light comes out with half its brightness.</>}
        >
          <p>
            Split the field E<sub>0</sub> into E<sub>0</sub> cos θ along the axis and E<sub>0</sub> sin θ across it. The polariser passes the first and absorbs the second. Brightness is proportional to the square of the field, so what passes is I<sub>0</sub> cos² θ.
          </p>
          <p>Unpolarised light has every direction equally, with no fixed relation between them, so its brightness is multiplied by the average of cos² θ over a full turn, which is ½.</p>
        </TheoremProof>
        <p className={PROSE}>
          A sheet polariser is a film of long molecules stretched to lie side by side. Electrons can run along them, so a field along the molecules is absorbed, and a field across them passes. Every phone and laptop with a
          liquid-crystal screen has two such films, crossed. Between them, the liquid crystal turns the light’s direction, pixel by pixel, and so decides how much gets out.
        </p>
      </section>

      <section className="space-y-4">
        <SectionHeader title="The Three-Polariser Surprise" theme="fuchsia" description={<p>Two crossed polarisers are dark. Slip a third one in between, and turn it.</p>} />
        <ClientOnly minHeight={720}>
          <ThreePolarisersDemo />
        </ClientOnly>
        <p className={PROSE}>
          The surprise comes from thinking of a polariser as a sieve that only removes. It does more: it replaces the light’s direction with its own. That is why the order of the filters matters. With a single photon the question
          becomes sharper. Each filter then either passes it or does not, with probability cos² θ, and the photon leaves with a new direction. This is a quantum measurement, and the same rule appears in{' '}
          <ModuleLink href="/quantum-mechanics/spin">Spin</ModuleLink> for every two-state system.
        </p>
        <DeepDive title="Light that turns: circular polarisation" accentColor="fuchsia">
          <p>
            Describe the light by two complex numbers, the heights of its horizontal and vertical vibrations with their phases. A polariser at angle θ multiplies that pair by the matrix that projects onto the direction (cos θ, sin θ):
          </p>
          <Formula>P(θ) = ( cos² θ, cos θ sin θ ; cos θ sin θ, sin² θ ).</Formula>
          <p>
            If the vertical part lags a quarter of a cycle behind the horizontal one and they are equally tall, the field does not swing along a line at all. Its tip goes round in a circle, and a polariser at any angle passes
            exactly half. Thin sheets of crystal called quarter-wave plates make such a lag. Many 3D cinemas send circular polarisation of one sense to the left eye and the other sense to the right, so the picture survives a tilt of the
            head.
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader title="Glare and Brewster’s Angle" theme="fuchsia" description={<p>Sunlight reflects off water. Change the angle, watch how polarised the glare becomes, then tilt a pair of polarising sunglasses.</p>} />
        <ClientOnly minHeight={840}>
          <BrewsterDemo />
        </ClientOnly>
        <p className={PROSE}>
          In 1808 Étienne-Louis Malus looked through a crystal of Iceland spar at the setting Sun reflected in the windows of the Luxembourg Palace, and saw that the reflection changed as he turned the crystal. David Brewster found the rule for the angle
          in 1815: tan θ = n<sub>2</sub>/n<sub>1</sub>. There is a simple picture behind it. The reflected ray is made by electrons shaking inside the surface, and a shaking charge sends nothing along the line of its own motion. When the reflected ray would leave along that
          line, at right angles to the bent ray, the in-plane part has nothing to send.
        </p>
        <p className={PROSE}>
          The blue sky is polarised for the same reason, most strongly at right angles to the Sun. Honeybees see the pattern and use it to steer when the Sun itself is hidden, as Karl von Frisch showed in the 1940s.
        </p>
      </section>

      <SummaryCard title="Key Takeaways" theme="fuchsia">
        <ul className="space-y-2 text-sm">
          <li>Light vibrates across its direction of travel, and a polariser passes the part of the vibration along its axis.</li>
          <li>The brightness that passes is I<sub>0</sub> cos² θ, and half for unpolarised light.</li>
          <li>A polariser also resets the direction, so a third one can let light through a crossed pair.</li>
          <li>Reflected light is partly polarised, and completely so at Brewster’s angle, tan θ = n<sub>2</sub>/n<sub>1</sub>.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/waves-and-optics/reflection-and-refraction" className={LINK}>
            Reflection and Refraction
          </Link>{' '}
          for Fresnel’s equations,{' '}
          <Link href="/waves-and-optics/light-is-a-wave" className={LINK}>
            Light Is a Wave
          </Link>{' '}
          for what is vibrating, and <ModuleLink href="/linear-algebra">Linear Algebra</ModuleLink> for projections.
        </p>
      </SummaryCard>
    </WavesAndOpticsPageLayout>
  );
}
