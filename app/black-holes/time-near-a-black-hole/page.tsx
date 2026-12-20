import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { BlackHolesPageLayout } from '@/components/BlackHoles/BlackHolesPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { Formula, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { ClockRatesDemo } from '@/components/BlackHoles/Time/ClockRatesDemo';
import { TripDemo } from '@/components/BlackHoles/Time/TripDemo';
import { MillerDemo } from '@/components/BlackHoles/Time/MillerDemo';

export const metadata: Metadata = {
  title: 'Time Near a Black Hole | Black Holes | MathAtlas',
  description:
    'Clocks hovering and orbiting near a black hole, a trip close to the horizon and back, and the spin a hole would need for one hour on a planet to be seven years at home, as in Interstellar.',
};

const LINK = 'text-module hover:underline';
const PROSE = 'text-sm leading-relaxed text-muted-foreground';

export default function TimeNearABlackHolePage() {
  return (
    <BlackHolesPageLayout slug="time-near-a-black-hole">
      <PageHeader title="Time Near a Black Hole" theme="teal">
        <p>
          Clocks deep in a gravitational field run slow compared with clocks far away. On Earth the effect is less than one part in a billion, still enough that satellite navigation has to correct for it.
          Near a black hole it can be as large as you like. This lesson computes how large, for clocks that hover, clocks that orbit, and a planet circling a black hole spinning almost as fast as
          it can.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader title="Hovering and Orbiting Clocks" theme="teal" description={<p>Move a clock in and out and compare its rate with a clock far away.</p>} />
        <ClientOnly minHeight={600}>
          <ClockRatesDemo />
        </ClientOnly>
        <TheoremProof
          kind="Theorem"
          name="Clock rates near a Schwarzschild black hole"
          accent="teal"
          statement={
            <>
              A clock at rest at radius r ticks √(1 − 2M/r) times as fast as one far away. A clock on a circular orbit there ticks √(1 − 3M/r) times as fast.
            </>
          }
        >
          <p>
            Along any path, dτ² = (1 − 2M/r)dt² − dr²/(1 − 2M/r) − r²dφ² in the equatorial plane. At rest, dr = dφ = 0, so dτ/dt = √(1 − 2M/r). On a circular orbit dr = 0 and dφ/dt = Ω = √(M/r³), so
            (dτ/dt)² = 1 − 2M/r − r²Ω² = 1 − 3M/r.
          </p>
        </TheoremProof>
        <p className={PROSE}>
          The far-away clock is not special; it is simply the one whose time t appears in the Schwarzschild metric. The hovering and orbiting clocks are perfectly good clocks too. Signals passed
          between them are redshifted by exactly these ratios, which is the gravitational redshift of{' '}
          <Link href="/black-holes/falling-in" className={LINK}>
            Falling In
          </Link>
          .
        </p>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="A Trip Near the Horizon"
          theme="teal"
          description={<p>Choose how close to hover and for how long. Compare the ages of the traveller and the twin who stayed far away, and the thrust the trip takes.</p>}
        />
        <ClientOnly minHeight={560}>
          <TripDemo />
        </ClientOnly>
        <p className={PROSE}>
          Any slowdown is possible by hovering close enough. The catch is the thrust: to stay put at r a rocket must accelerate at GM/(r²√(1 − 2GM/(rc²))), which grows without limit at the horizon.
          For a fixed slowdown this acceleration scales as 1/M, so only around very massive black holes could a person stay near the horizon and survive.
        </p>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Miller’s Planet"
          theme="teal"
          description={<p>Put a planet on the innermost stable orbit and spin the hole up, by powers of ten, until one hour there is seven years far away.</p>}
        />
        <ClientOnly minHeight={600}>
          <MillerDemo />
        </ClientOnly>
        <p className={PROSE}>
          In the 2014 film <em>Interstellar</em>, an hour on Miller’s planet, which orbits the giant black hole Gargantua, is seven years on Earth: a slowdown of about 61,000. A planet must orbit, not
          hover, and around a non-spinning hole the slowest stable orbiting clock runs at √(1/2) of the far rate. Kip Thorne, the film’s science adviser, found that a fast enough spin makes the
          story possible, and explained the numbers in <em>The Science of Interstellar</em>. The demo finds the spin by solving for it: 1 − a must be about 10⁻¹⁴.
        </p>
        <Formula>
          dt/dτ = (r<sup>3/2</sup> + a) / (r<sup>3/4</sup> √(r<sup>3/2</sup> − 3r<sup>1/2</sup> + 2a)), in units of M
        </Formula>
        <DeepDive title="Can a black hole spin that fast?" accentColor="teal">
          <p>
            A Kerr black hole’s spin a = J/M² (in units with G = c = 1) cannot exceed 1. In 1974 Kip Thorne showed that a hole spun up by a thin disk stalls near a = 0.998, because it swallows more of the
            disk’s radiation with angular momentum against its spin than with it. A spin within 10⁻¹⁴ of the maximum is therefore not expected in nature. The film’s
            Gargantua is a hole spun up for a story, and the demo shows how extreme that requires it to be. Spin itself is explored in{' '}
            <Link href="/black-holes/spinning-black-holes" className={LINK}>
              Spinning Black Holes
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="teal">
        <ul className="space-y-2 text-sm">
          <li>A clock hovering at r runs √(1 − 2M/r) times as fast as a far-away clock; one orbiting there runs √(1 − 3M/r) times as fast.</li>
          <li>Hovering close to the horizon can slow a clock without limit, but the thrust needed also grows without limit, less so around heavier holes.</li>
          <li>Around a non-spinning hole, the slowest stable orbit runs at √(1/2) ≈ 0.71 of the far rate.</li>
          <li>One hour for seven years, as on Miller’s planet, needs a planet at the innermost orbit of a hole spinning within about 10⁻¹⁴ of the maximum.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also: <ModuleLink href="/relativity">Relativity</ModuleLink> for gravitational time dilation on Earth and the twin paradox, and{' '}
          <Link href="/black-holes/orbits" className={LINK}>
            Orbits
          </Link>{' '}
          for why the innermost stable orbit is where it is.
        </p>
      </SummaryCard>
    </BlackHolesPageLayout>
  );
}
