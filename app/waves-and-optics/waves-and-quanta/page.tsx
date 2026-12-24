import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { WavesAndOpticsPageLayout } from '@/components/WavesAndOptics/WavesAndOpticsPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { Formula, Theorem } from '@/components/ProofTechniques/shared/Proof';
import { PhotoelectricDemo } from '@/components/WavesAndOptics/Quanta/PhotoelectricDemo';
import { OneAtATimeDemo } from '@/components/WavesAndOptics/Quanta/OneAtATimeDemo';
import { MatterWaveDemo } from '@/components/WavesAndOptics/Quanta/MatterWaveDemo';

export const metadata: Metadata = {
  title: 'Waves and Quanta | Waves and Optics | MathAtlas',
  description:
    'Light also arrives in lumps. Shine colours on metals and see why only the colour matters, build a double-slit pattern one particle at a time, and find the wavelength of electrons, molecules and a baseball.',
};

const LINK = 'text-module hover:underline';
const PROSE = 'text-sm leading-relaxed text-muted-foreground';

export default function QuantaPage() {
  return (
    <WavesAndOpticsPageLayout slug="waves-and-quanta">
      <PageHeader title="Waves and Quanta" theme="fuchsia">
        <p>
          Light spreads, bends and interferes as only a wave can. Yet when it gives up its energy, it does so in lumps. And electrons, which arrive in lumps, interfere. This lesson shows the experiments that forced
          both facts on physics, and the rule that holds them together: waves give the odds, and particles arrive whole.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader title="Light in Lumps" theme="fuchsia" description={<p>Shine light on a metal. Find what decides whether electrons come out, then measure Planck’s constant.</p>} />
        <ClientOnly minHeight={860}>
          <PhotoelectricDemo />
        </ClientOnly>
        <Theorem kind="Law" name="Einstein, 1905" accent="fuchsia">
          Light of frequency f gives up its energy in quanta of size hf. The fastest electrons it frees from a metal with work function φ leave with kinetic energy hf − φ, whatever the brightness of the light.
        </Theorem>
        <p className={PROSE}>
          If light gave up its energy smoothly, dim light would need time to shake an electron loose, and bright light would throw electrons out harder. Neither happens. Philipp Lenard found in 1902 that the electrons’ speed does not depend on
          the brightness. Einstein’s equation explained it, and predicted that stopping voltage against frequency would be a straight line with the same slope, h/e, for every metal. Robert Millikan doubted the idea and spent
          years testing it. In 1916 he published the straight lines and a value of h within one per cent of today’s.
        </p>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="One Particle at a Time"
          theme="fuchsia"
          description={<p>Send particles through two slits singly, and let the spots add up. Then have something record which slit each one takes.</p>}
        />
        <ClientOnly minHeight={780}>
          <OneAtATimeDemo />
        </ClientOnly>
        <p className={PROSE}>
          Geoffrey Taylor photographed interference fringes in 1909, in light so faint that, by today’s reckoning, there was rarely more than one photon in the box. With electrons, Merli, Missiroli and Pozzi published pictures of a pattern building up in 1976, and Tonomura’s group at Hitachi made
          a celebrated version in 1989, using a charged wire in place of slits. In 2025 a group at MIT scattered light from single atoms, used as the two slits, and confirmed that the more an atom’s state records the photon’s
          path, the weaker the fringes, by just the amount quantum mechanics predicts.
        </p>
        <DeepDive title="What the pattern does and does not say" accentColor="fuchsia">
          <p>
            The rule is short. Each way a particle could reach a spot has an amplitude, a complex number, as in the sum of arrows for waves. If nothing anywhere distinguishes the ways, add the amplitudes and then square. If something does, square each and then
            add:
          </p>
          <Formula>
            |ψ<sub>1</sub> + ψ<sub>2</sub>|² without a record, |ψ<sub>1</sub>|² + |ψ<sub>2</sub>|² with one.
          </Formula>
          <p>
            The fringes are the cross term, 2 Re(ψ<sub>1</sub>* ψ<sub>2</sub>). No one needs to look at the record. It is enough that the particle has left a mark on something, so that the two ways end in different states of the world.
          </p>
          <p>
            The experiment does not settle what the particle “really did” between source and screen. Physicists agree on the rule and its predictions, which have never failed a test. They still argue about the picture behind it, and
            interpretations that differ on this point give the same odds.
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader title="The Wavelength of Anything" theme="fuchsia" description={<p>Choose an object and its speed, and see where its wavelength falls on a ruler that runs from a ball to far below a proton.</p>} />
        <ClientOnly minHeight={700}>
          <MatterWaveDemo />
        </ClientOnly>
        <Theorem kind="Law" name="Louis de Broglie, 1924" accent="fuchsia">
          A particle with momentum p has a wavelength λ = h/p.
        </Theorem>
        <p className={PROSE}>
          For light, E = hf and E = pc give λ = h/p at once. De Broglie proposed that the same holds for matter. In 1927 Clinton Davisson and Lester Germer, studying electrons bounced off nickel, and independently George Thomson, sending them through thin
          films, found diffraction at the predicted angles. An electron microscope puts this to use. Its electrons have wavelengths a hundred thousand times shorter than light, so it can make out single atoms.
        </p>
        <p className={PROSE}>
          The wave of a confined particle must fit its box, as a string’s wave must fit between its ends. So only certain wavelengths, and only certain energies, are allowed. The harmonics of a guitar string and the energy levels of an atom come from the same
          mathematics.
        </p>
      </section>

      <SummaryCard title="Key Takeaways" theme="fuchsia">
        <ul className="space-y-2 text-sm">
          <li>Light gives up energy in quanta hf: colour decides how much each electron gets, brightness only how many are freed.</li>
          <li>Particles land one by one, at random, with odds given by the square of a wave.</li>
          <li>Fringes appear only when nothing records the path.</li>
          <li>Everything has a wavelength h/p; for large objects it is far too small to notice.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also: <ModuleLink href="/quantum-mechanics/the-schrodinger-equation">The Schrödinger Equation</ModuleLink> these waves obey,{' '}
          <Link href="/waves-and-optics/interference" className={LINK}>
            Interference
          </Link>{' '}
          for adding amplitudes as arrows, and{' '}
          <Link href="/waves-and-optics/superposition-and-standing-waves" className={LINK}>
            Superposition and Standing Waves
          </Link>{' '}
          for waves that must fit.
        </p>
      </SummaryCard>
    </WavesAndOpticsPageLayout>
  );
}
