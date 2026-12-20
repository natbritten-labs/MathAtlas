import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { BlackHolesPageLayout } from '@/components/BlackHoles/BlackHolesPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { Formula, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { SpinRadiiDemo } from '@/components/BlackHoles/Spin/SpinRadiiDemo';
import { PenroseProcessDemo } from '@/components/BlackHoles/Spin/PenroseProcessDemo';
import { KerrShadowDemo } from '@/components/BlackHoles/Spin/KerrShadowDemo';

export const metadata: Metadata = {
  title: 'Spinning Black Holes | Black Holes | MathAtlas',
  description:
    'Kerr black holes computed: frame dragging and the ergosphere, the innermost stable orbit moving in with spin, energy extracted by the Penrose process, and the D-shaped shadow from Bardeen’s formula.',
};

const LINK = 'text-module hover:underline';
const PROSE = 'text-sm leading-relaxed text-muted-foreground';

export default function SpinningBlackHolesPage() {
  return (
    <BlackHolesPageLayout slug="spinning-black-holes">
      <PageHeader title="Spinning Black Holes" theme="teal">
        <p>
          Stars spin, and a star that collapses keeps its angular momentum, so real black holes spin too. In 1963 Roy Kerr found the exact geometry of a spinning black hole. It is described by just
          two numbers, the mass M and the spin a = J/Mc, which can be anything from 0 up to GM/c². This lesson computes what the spin does.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="Dragged Round"
          theme="teal"
          description={<p>Spin the hole up. Watch the horizon shrink, the ergosphere open, and the innermost stable orbit move in for orbits that turn with the hole.</p>}
        />
        <ClientOnly minHeight={760}>
          <SpinRadiiDemo />
        </ClientOnly>
        <TheoremProof
          kind="Theorem"
          name="The Kerr horizon and ergosphere"
          accent="teal"
          statement={
            <>
              In Boyer–Lindquist coordinates the horizon of a Kerr black hole is at r<sub>+</sub> = M + √(M² − a²). Outside it, the ergosphere reaches out to r = M + √(M² − a² cos²θ): 2M on the equator,
              touching the horizon at the poles. Inside the ergosphere no observer can stay at rest as seen from far away.
            </>
          }
        >
          <p>
            The Kerr metric has g<sub>rr</sub> = Σ/Δ with Δ = r² − 2Mr + a². The horizon is where Δ = 0, which has largest root r<sub>+</sub>. A static observer has four-velocity along ∂<sub>t</sub>, which is timelike only where
            g<sub>tt</sub> = −(1 − 2Mr/Σ) &lt; 0, with Σ = r² + a² cos²θ. That fails once r² − 2Mr + a² cos²θ &lt; 0, that is inside r = M + √(M² − a² cos²θ). There every observer must move round with the
            hole.
          </p>
        </TheoremProof>
        <p className={PROSE}>
          The innermost stable orbit sets where a disk ends, and so how much energy it releases, as in{' '}
          <Link href="/black-holes/accretion-disks" className={LINK}>
            Accretion Disks
          </Link>
          : from 5.7% of the rest energy without spin to 42% at the maximum. Kip Thorne showed in 1974 that a disk spins a hole up only to about a = 0.998M, because the hole swallows more radiation
          that opposes its spin than radiation that adds to it.
        </p>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Stealing Energy from the Spin"
          theme="teal"
          description={<p>Split a falling particle in two inside the ergosphere, send one piece into the hole, and see the other leave with more energy than came in.</p>}
        />
        <ClientOnly minHeight={640}>
          <PenroseProcessDemo />
        </ClientOnly>
        <p className={PROSE}>
          Roger Penrose noticed in 1969 that inside the ergosphere a particle can have negative energy as measured from far away. If one fragment of a split falls in with negative energy, the other
          must leave with more than the whole brought in. The hole pays by losing mass and spin, but not just any amount: its horizon area cannot decrease.
        </p>
        <Formula>
          δA ∝ δM − Ω<sub>H</sub> δJ ≥ 0, &nbsp; Ω<sub>H</sub> = a/(2Mr<sub>+</sub>)
        </Formula>
        <DeepDive title="The irreducible mass" accentColor="teal">
          <p>
            Stephen Hawking proved in 1971 that the area of a horizon never decreases. Writing the area as A = 16πM<sub>irr</sub>², the irreducible mass M<sub>irr</sub> is the part of a black hole’s
            mass that no process can extract. For a maximally spinning hole M<sub>irr</sub> = M/√2, so up to 1 − 1/√2 ≈ 29% of its mass is spin energy that could in principle be mined, by the
            Penrose process or by magnetic fields threading the horizon. The area theorem was tested with gravitational waves from the merger GW250114, as in{' '}
            <Link href="/black-holes/colliding-black-holes" className={LINK}>
              Colliding Black Holes
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="The D-Shaped Shadow"
          theme="teal"
          description={<p>Change the spin and the angle you look from, and compare the outline of the shadow with the circle for a hole without spin.</p>}
        />
        <ClientOnly minHeight={680}>
          <KerrShadowDemo />
        </ClientOnly>
        <p className={PROSE}>
          James Bardeen worked out the outline of a spinning hole’s shadow in 1973. Light passing on the side that turns towards us is carried round with the spin and can come closer before it is
          caught, so that side of the shadow is flattened and the whole outline shifts. The size barely changes with spin, which is why the shadow is a good scale for weighing a black hole, as in{' '}
          <Link href="/black-holes/photographing-a-black-hole" className={LINK}>
            Photographing a Black Hole
          </Link>
          .
        </p>
      </section>

      <SummaryCard title="Key Takeaways" theme="teal">
        <ul className="space-y-2 text-sm">
          <li>A spinning black hole is fixed by its mass and spin; its horizon is at r<sub>+</sub> = M + √(M² − a²).</li>
          <li>Spin drags spacetime round. Inside the ergosphere nothing can stay still as seen from far away.</li>
          <li>The innermost stable orbit for orbits with the spin moves from 6M in towards M, so disks around spinning holes release far more energy.</li>
          <li>The Penrose process extracts spin energy using negative-energy orbits, but never makes the horizon area shrink.</li>
          <li>Seen from the side, a spinning hole’s shadow is flattened on one side and shifted, with about the same size.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also: <ModuleLink href="/relativity">Relativity</ModuleLink> for the metric and geodesics, <ModuleLink href="/classical-mechanics">Classical Mechanics</ModuleLink> for angular momentum, and{' '}
          <Link href="/black-holes/the-view-up-close" className={LINK}>
            The View Up Close
          </Link>{' '}
          for the shadow of a hole without spin.
        </p>
      </SummaryCard>
    </BlackHolesPageLayout>
  );
}
