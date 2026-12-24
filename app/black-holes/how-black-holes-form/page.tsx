import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { BlackHolesPageLayout } from '@/components/BlackHoles/BlackHolesPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { Formula, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { WhiteDwarfDemo } from '@/components/BlackHoles/Form/WhiteDwarfDemo';
import { NeutronStarDemo } from '@/components/BlackHoles/Form/NeutronStarDemo';
import { CollapseDemo } from '@/components/BlackHoles/Form/CollapseDemo';

export const metadata: Metadata = {
  title: 'How Black Holes Form | Black Holes | MathAtlas',
  description:
    'White dwarfs computed up to the Chandrasekhar limit, neutron stars in Newton’s gravity and in relativity, Oppenheimer and Snyder’s collapsing star with its horizon growing from the centre, and the open questions of the mass gap and the first giant black holes.',
};

const LINK = 'text-module hover:underline';
const PROSE = 'text-sm leading-relaxed text-muted-foreground';

export default function HowBlackHolesFormPage() {
  return (
    <BlackHolesPageLayout slug="how-black-holes-form">
      <PageHeader title="How Black Holes Form" theme="teal">
        <p>
          A star holds itself up with pressure. While it burns, that pressure is heat. When the fuel runs out the core shrinks until something else can push back. Twice, quantum mechanics provides that
          push; twice, gravity wins above a certain mass. This lesson computes both limits and the collapse that follows.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="White Dwarfs and Chandrasekhar’s Limit"
          theme="teal"
          description={<p>Raise the central density of a white dwarf and follow its mass and radius, compared with two white dwarfs that have been weighed.</p>}
        />
        <ClientOnly minHeight={620}>
          <WhiteDwarfDemo />
        </ClientOnly>
        <p className={PROSE}>
          Electrons cannot share a quantum state, so squeezing them into a small space forces them to move fast, and that motion is a pressure even at zero temperature. In 1931 Subrahmanyan
          Chandrasekhar showed that once the electrons move near the speed of light this pressure can no longer keep up with gravity. He shared the 1983 Nobel Prize in Physics for his work on the
          structure and evolution of stars.
        </p>
        <TheoremProof
          kind="Theorem"
          name="The Chandrasekhar mass"
          accent="teal"
          statement={
            <>
              A star supported only by the pressure of fully relativistic degenerate electrons, with μ<sub>e</sub> nucleons per electron, has one possible mass, M<sub>Ch</sub> = (√(3π)/2) ω₃
              (ħc/G)<sup>3/2</sup>/(μ<sub>e</sub>m<sub>u</sub>)², about 1.4 M☉ for μ<sub>e</sub> = 2.
            </>
          }
        >
          <p>
            For relativistic electrons P = Kρ<sup>4/3</sup> with K = (ħc/4)(3π²)<sup>1/3</sup>/(μ<sub>e</sub>m<sub>u</sub>)<sup>4/3</sup>. Hydrostatic equilibrium with this pressure is the
            Lane–Emden equation of index n = 3, whose solution has mass M = 4π ω₃ (K/πG)<sup>3/2</sup>, independent of the central density. Substituting K gives the formula. Any extra mass therefore
            has no equilibrium: the star shrinks, the electrons get more relativistic, and nothing stops the collapse. With μ<sub>e</sub> = 2 the formula gives 1.46 M☉, the value the demo
            computes. Small corrections, chiefly the electrons’ electrostatic attraction to the nuclei, soften the pressure by a few per cent and bring the limit for real white dwarfs down to
            about 1.4 M☉, which is why slightly lower figures such as 1.44 M☉ are usually quoted.
          </p>
        </TheoremProof>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Neutron Stars and Their Limit"
          theme="teal"
          description={<p>Build the same neutron star twice, in Newton’s gravity and in relativity, and push the central density past the peak.</p>}
        />
        <ClientOnly minHeight={620}>
          <NeutronStarDemo />
        </ClientOnly>
        <p className={PROSE}>
          A collapsing core above the Chandrasekhar mass crushes its electrons into protons, making neutrons, which are degenerate too. In 1939 Richard Tolman, and Robert Oppenheimer with George
          Volkoff, wrote the equation of equilibrium in general relativity. Its extra terms make pressure a source of gravity, so pushing harder also pulls harder, and there is a maximum mass whatever
          the matter is made of.
        </p>
        <Formula>
          dP/dr = −(ε + P)(m + 4πr³P) / (r(r − 2m)) &nbsp; (G = c = 1)
        </Formula>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="The Collapse"
          theme="teal"
          description={<p>Release a star with no pressure at all and watch its surface fall while the horizon grows from its centre.</p>}
        />
        <ClientOnly minHeight={660}>
          <CollapseDemo />
        </ClientOnly>
        <p className={PROSE}>
          Oppenheimer and Hartland Snyder solved the simplest collapse exactly in 1939: a uniform ball of dust. Their paper appeared on 1 September 1939, the day the Second World War began, and was
          largely ignored for two decades. It already contained the frozen star of{' '}
          <Link href="/black-holes/falling-in" className={LINK}>
            Falling In
          </Link>{' '}
          and the finite fall of the star itself. In 1965 Roger Penrose proved that collapse to a singularity does not depend on the symmetry of this example, work recognised by the 2020 Nobel Prize in
          Physics.
        </p>
        <DeepDive title="The mass gap and the first giant black holes" accentColor="teal">
          <p>
            Theory predicts a gap in the masses of black holes made by single stars. In the cores of very massive stars, photons become energetic enough to make electron–positron pairs, the pressure
            drops, and the star blows itself apart, leaving nothing. Estimates of the gap vary, roughly from about 50 to about 130 solar masses. Yet the merger GW231123, announced in July 2025,
            involved black holes of about 137 and 103 solar masses, at least one of them likely in or near the gap. One explanation is that such holes are themselves the products of earlier mergers.
          </p>
          <p className="mt-2">
            At the other end, giant black holes existed surprisingly early. Bogdán and colleagues reported in 2023 X-rays from UHZ1, a galaxy seen about 470 million years after the Big Bang, and argued
            that its black hole of tens of millions of solar masses must have started heavy, perhaps by the direct collapse of a gas cloud. A 2026 reanalysis of the same Chandra data by Fan Zou and colleagues (arXiv:2603.24893), with new infrared limits from JWST, finds that the X-ray signal is not statistically robust, so this case for a heavy seed is now in doubt.
            The James Webb Space Telescope has found many other compact, early sources, and how the first giant black holes grew so fast remains open.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="teal">
        <ul className="space-y-2 text-sm">
          <li>Degenerate electrons hold up white dwarfs, but only up to the Chandrasekhar mass, about 1.4 M☉.</li>
          <li>Degenerate neutrons hold up neutron stars, but in relativity pressure gravitates and there is a maximum mass, at least 2.08 M☉ for real matter.</li>
          <li>Oppenheimer and Snyder’s collapsing dust ball forms a horizon at its centre, which grows to meet the surface at 2M.</li>
          <li>The mass gap and the origin of the first giant black holes are open questions.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also: <ModuleLink href="/thermodynamics">Thermodynamics</ModuleLink> for pressure and equilibrium, <ModuleLink href="/quantum-mechanics/identical-particles">Identical Particles</ModuleLink> for the exclusion
          principle, and{' '}
          <Link href="/black-holes/finding-black-holes" className={LINK}>
            Finding Black Holes
          </Link>{' '}
          for the holes that collapse leaves behind.
        </p>
      </SummaryCard>
    </BlackHolesPageLayout>
  );
}
