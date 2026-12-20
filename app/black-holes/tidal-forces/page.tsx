import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { BlackHolesPageLayout } from '@/components/BlackHoles/BlackHolesPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { Formula, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { HorizonTideDemo } from '@/components/BlackHoles/Tides/HorizonTideDemo';
import { CloudFallDemo } from '@/components/BlackHoles/Tides/CloudFallDemo';
import { DisruptionDemo } from '@/components/BlackHoles/Tides/DisruptionDemo';

export const metadata: Metadata = {
  title: 'Tidal Forces | Black Holes | MathAtlas',
  description:
    'Spaghettification computed: the stretch across a falling body against the hole’s mass, a cloud of particles stretched and squeezed on its way in, and stars torn apart in tidal disruption events.',
};

const LINK = 'text-module hover:underline';
const PROSE = 'text-sm leading-relaxed text-muted-foreground';

export default function TidalForcesPage() {
  return (
    <BlackHolesPageLayout slug="tidal-forces">
      <PageHeader title="Tidal Forces" theme="teal">
        <p>
          A falling body feels no weight: every part of it falls together. What it does feel is the difference between the pull on its near and far sides, the same difference that raises the
          tides on Earth. Near a black hole that difference can be enormous, or barely noticeable, depending on the mass.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="Stretch at the Horizon"
          theme="teal"
          description={<p>Slide the mass of the hole and read off the stretch across a 2-metre body as it crosses the horizon.</p>}
        />
        <ClientOnly minHeight={620}>
          <HorizonTideDemo />
        </ClientOnly>
        <TheoremProof
          kind="Theorem"
          name="The tide at the horizon"
          accent="teal"
          statement={
            <>
              Across a length L pointing at the hole, a body falling in feels a stretching acceleration 2GML/r³. At the horizon r = 2GM/c² this is c⁶L/(4G²M²): it falls as the square of the mass.
            </>
          }
        >
          <p>
            In Newton’s gravity the acceleration GM/r² changes by d/dr(GM/r²) · L = −2GML/r³ across a length L. In general relativity the tidal acceleration in the frame of a freely falling body is
            set by the Riemann curvature, and for radial fall in the Schwarzschild geometry its radial component is exactly 2GM/r³, the same expression. Substitute r = 2GM/c².
          </p>
        </TheoremProof>
        <p className={PROSE}>
          For a black hole of ten solar masses the stretch across a person at the horizon is tens of millions of times the pull of the Earth, and it passes 10 g thousands of kilometres
          further out. For the black hole at the centre of the Milky Way it is about a ten-thousandth of a g. A traveller could cross that horizon without noticing, which is the point made in{' '}
          <Link href="/black-holes/falling-in" className={LINK}>
            Falling In
          </Link>
          : the horizon is not a place where anything local happens.
        </p>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Spaghettification"
          theme="teal"
          description={<p>Drop a round cloud of particles from 10M and watch its shape in its own frame. Press Play or drag the time.</p>}
        />
        <ClientOnly minHeight={620}>
          <CloudFallDemo />
        </ClientOnly>
        <p className={PROSE}>
          The tidal field pulls along the radius and squeezes across it, by half as much, so that it changes the shape of a small cloud but, to first order, not its volume. Stephen Hawking’s{' '}
          <em>A Brief History of Time</em> (1988) popularised a name for the result: spaghettification.
        </p>
        <Formula>d²ξ<sub>r</sub>/dτ² = +(2M/r³) ξ<sub>r</sub>, d²ξ<sub>⊥</sub>/dτ² = −(M/r³) ξ<sub>⊥</sub></Formula>
        <DeepDive title="Why the volume holds steady at first" accentColor="teal">
          <p>
            The three tidal accelerations per unit length, +2M/r³ along the radius and −M/r³ in each of the two directions across, add up to zero. That trace is the Ricci curvature, which Einstein’s
            equations set to zero in empty space. Only the trace-free part, the Weyl curvature, survives outside matter, and it distorts shapes without, to first order, changing volumes. Over a long
            fall the stretching compounds, so the volume of the cloud does drift; the demo’s readout shows by how much.
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Stars Torn Apart"
          theme="teal"
          description={<p>Pick a star and slide the mass of the hole. Is the star torn apart outside the horizon, or swallowed whole?</p>}
        />
        <ClientOnly minHeight={600}>
          <DisruptionDemo />
        </ClientOnly>
        <p className={PROSE}>
          A star is torn apart where the hole’s tide across it beats the star’s own gravity, roughly at r<sub>t</sub> = R<sub>*</sub>(M/m<sub>*</sub>)<sup>1/3</sup>. Because that grows only as the cube root of
          the mass while the horizon grows in proportion to it, big enough black holes swallow stars whole. Jack Hills pointed this out in 1975; the limit, about 10⁸ solar masses for a star like
          the Sun, is called the Hills mass. Martin Rees worked out in 1988 what follows a disruption: some of the debris falls back and flares for months. Sky surveys now find such tidal
          disruption events regularly, lighting up black holes that would otherwise be dark.
        </p>
      </section>

      <SummaryCard title="Key Takeaways" theme="teal">
        <ul className="space-y-2 text-sm">
          <li>The stretch across a length L at radius r is 2GML/r³; across it there is a squeeze half as large.</li>
          <li>At the horizon the stretch is c⁶L/(4G²M²): lethal for stellar black holes, gentle for supermassive ones.</li>
          <li>A falling cloud is stretched into a thread and narrowed, keeping its volume at first: spaghettification.</li>
          <li>Stars are torn apart at r<sub>t</sub> ≈ R<sub>*</sub>(M/m<sub>*</sub>)<sup>1/3</sup>; above the Hills mass, about 10⁸ M☉ for the Sun, they are swallowed whole.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also: <ModuleLink href="/classical-mechanics">Classical Mechanics</ModuleLink> for tides in Newton’s gravity, <ModuleLink href="/relativity">Relativity</ModuleLink> for curvature and the
          Riemann tensor, and{' '}
          <Link href="/black-holes/inside-the-horizon" className={LINK}>
            Inside the Horizon
          </Link>{' '}
          for where the stretching ends.
        </p>
      </SummaryCard>
    </BlackHolesPageLayout>
  );
}
