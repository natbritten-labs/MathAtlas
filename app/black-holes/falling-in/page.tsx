import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { BlackHolesPageLayout } from '@/components/BlackHoles/BlackHolesPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { Formula, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { TwoClocksDemo } from '@/components/BlackHoles/Falling/TwoClocksDemo';
import { FrozenStarDemo } from '@/components/BlackHoles/Falling/FrozenStarDemo';
import { SignalsDemo } from '@/components/BlackHoles/Falling/SignalsDemo';

export const metadata: Metadata = {
  title: 'Falling In | Black Holes | MathAtlas',
  description:
    'Drop a probe into a black hole and compare its own clock with a clock far away. It crosses the horizon in finite time, yet the light it sends reddens, fades and never shows it crossing.',
};

const LINK = 'text-module hover:underline';
const PROSE = 'text-sm leading-relaxed text-muted-foreground';

export default function FallingInPage() {
  return (
    <BlackHolesPageLayout slug="falling-in">
      <PageHeader title="Falling In" theme="teal">
        <p>
          Drop a probe towards a black hole and two stories come out. The probe’s own clock says it reaches the horizon, and the centre, in a short finite time. Someone watching from far away
          never sees it cross. Both are right, and the demos below compute each one exactly.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="Two Clocks"
          theme="teal"
          description={<p>Press Play to drop the probe, or drag its clock. Change where it starts, and the hole’s mass to turn the times into seconds.</p>}
        />
        <ClientOnly minHeight={720}>
          <TwoClocksDemo />
        </ClientOnly>
        <p className={PROSE}>
          The probe’s own time is its proper time τ, the time a clock it carries would show. The far clock measures Schwarzschild time t, the time coordinate in which the hole looks static.
          Lengths and times here are in units of M, meaning GM/c² and GM/c³ as in{' '}
          <Link href="/black-holes/what-is-a-black-hole" className={LINK}>
            What Is a Black Hole?
          </Link>
          . A radial fall from rest has an exact solution, the same cycloid as a Newtonian fall.
        </p>
        <TheoremProof
          kind="Theorem"
          name="The fall takes finite proper time"
          accent="teal"
          statement={
            <>
              A body falling from rest at r = R reaches r = 0 after proper time τ = π√(R³/8) (in units of M), crossing the horizon r = 2 on the way. Along the same fall, Schwarzschild time t
              tends to infinity as r → 2.
            </>
          }
        >
          <p>
            For radial motion the conserved energy is E = (1 − 2/r) dt/dτ, and the normalisation of the four-velocity gives (dr/dτ)² = E² − (1 − 2/r). Starting at rest at R fixes
            E² = 1 − 2/R, so (dr/dτ)² = 2/r − 2/R, which is Newton’s equation for a fall from R. Its solution is r = (R/2)(1 + cos η), τ = √(R³/8)(η + sin η), and r = 0 at η = π gives
            τ = π√(R³/8). Nothing happens to dr/dτ at r = 2.
          </p>
          <p>
            For the far clock, dt/dr = (dt/dτ)/(dr/dτ) = −E / ((1 − 2/r)√(2/r − 2/R)). Near r = 2 the factor 1/(1 − 2/r) behaves like 2/(r − 2), whose integral diverges logarithmically.
          </p>
        </TheoremProof>
        <p className={PROSE}>
          So the horizon is not a wall. Schwarzschild’s t is simply a bad label for events there, as longitude is a bad label at the North Pole. In 1958 David Finkelstein found coordinates that
          stay finite across the horizon and showed it is a one-way surface: things cross inwards, and nothing crosses back.{' '}
          <Link href="/black-holes/inside-the-horizon" className={LINK}>
            Inside the Horizon
          </Link>{' '}
          draws those coordinates.
        </p>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="The Frozen Star"
          theme="teal"
          description={<p>The probe carries a lamp. Slide the time far away and watch what arrives: the colour, the brightness and how far down the light set out.</p>}
        />
        <ClientOnly minHeight={640}>
          <FrozenStarDemo />
        </ClientOnly>
        <p className={PROSE}>
          Light that arrives late left from just above the horizon and climbs out with almost all its energy gone. The redshift factor falls exponentially, at a rate fixed by the hole alone:
        </p>
        <Formula>g ≈ C e<sup>−u/4M</sup>, where u is the arrival time far away.</Formula>
        <p className={PROSE}>
          The 4M is 1/κ, where κ = 1/4M is the hole’s surface gravity. The same κ sets the temperature of the Hawking radiation in{' '}
          <Link href="/black-holes/hawking-radiation" className={LINK}>
            Hawking Radiation
          </Link>
          . For a ten-solar-mass hole 4M is 0.2 milliseconds, so a star collapsing to a black hole goes dark almost at once. The old picture of a star hovering forever at its horizon is why such objects were once called
          “frozen stars”.
        </p>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Signals From the Way Down"
          theme="teal"
          description={<p>The probe sends a pulse at regular ticks of its own clock. Follow each pulse to the moment it arrives far away.</p>}
        />
        <ClientOnly minHeight={560}>
          <SignalsDemo />
        </ClientOnly>
        <p className={PROSE}>
          Pulses that leave at equal intervals arrive further and further apart, the same stretching as the redshift, applied to a slow signal instead of a light wave. Only finitely many pulses
          ever get out. The ones sent after the probe crossed the horizon, in red, are lost to the outside for good, even though the probe sent them on time.
        </p>
        <DeepDive title="Oppenheimer and Snyder’s collapsing star" accentColor="teal">
          <p>
            In 1939 J. Robert Oppenheimer and Hartland Snyder solved Einstein’s equations for a ball of pressureless dust collapsing under its own weight. The surface of the ball falls exactly like
            the probe here. They found that the star collapses through its horizon in finite time for an observer riding on it, while a distant observer sees its light redshifted and dimmed until
            it is cut off. Their model is computed in{' '}
            <Link href="/black-holes/how-black-holes-form" className={LINK}>
              How Black Holes Form
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="teal">
        <ul className="space-y-2 text-sm">
          <li>A probe falling from rest at R reaches the centre after proper time π√(R³/8) M; the horizon is crossed without any local drama.</li>
          <li>The far observer’s Schwarzschild time t runs to infinity at the horizon, so the crossing is never seen from outside.</li>
          <li>Light from the probe is redshifted by a factor that falls as e<sup>−u/4M</sup>, and only finitely many signals ever get out.</li>
          <li>Signals sent from inside the horizon never reach the outside.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also: <ModuleLink href="/relativity">Relativity</ModuleLink> for proper time and gravitational time dilation,{' '}
          <Link href="/black-holes/tidal-forces" className={LINK}>
            Tidal Forces
          </Link>{' '}
          for what the fall does to the probe, and{' '}
          <Link href="/black-holes/time-near-a-black-hole" className={LINK}>
            Time Near a Black Hole
          </Link>{' '}
          for clocks that hover and orbit instead of falling.
        </p>
      </SummaryCard>
    </BlackHolesPageLayout>
  );
}
