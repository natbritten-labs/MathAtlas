import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { BlackHolesPageLayout } from '@/components/BlackHoles/BlackHolesPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { Formula, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { ViewDemo } from '@/components/BlackHoles/View/ViewDemo';
import { RingAnglesDemo } from '@/components/BlackHoles/View/RingAnglesDemo';
import { GpuCpuDemo } from '@/components/BlackHoles/View/GpuCpuDemo';
import { knownBlackHole } from '@/lib/black-holes/data/catalogue';
import { B_CRIT } from '@/lib/black-holes/schwarzschild';
import { M_SUN, PARSEC, lengthUnit } from '@/lib/black-holes/units';

export const metadata: Metadata = {
  title: 'The View Up Close | Black Holes | MathAtlas',
  description:
    'A live ray tracer that follows light backwards from every pixel. Fly towards a black hole, watch the stars smear into an Einstein ring around the shadow, and check the GPU against the CPU.',
};

const LINK = 'text-module hover:underline';
const PROSE = 'text-sm leading-relaxed text-muted-foreground';
const MICROARCSEC = Math.PI / (180 * 3600 * 1e6);

/** Angular diameter of the shadow, 2√27 GM/(c²D), in microarcseconds. */
function shadowMicroarcsec(id: string): number {
  const b = knownBlackHole(id);
  return (2 * B_CRIT * lengthUnit(b.mass * M_SUN)) / (b.distancePc! * PARSEC) / MICROARCSEC;
}

export default function TheViewUpClosePage() {
  const sgr = shadowMicroarcsec('sgr-a');
  const m87 = shadowMicroarcsec('m87');
  return (
    <BlackHolesPageLayout slug="the-view-up-close">
      <PageHeader title="The View Up Close" theme="teal">
        <p>
          What would you see from a spaceship near a black hole? Every pixel of the picture below answers that by following one ray of light backwards from the camera, bending it with the
          equation from{' '}
          <Link href="/black-holes/bending-light" className={LINK}>
            Bending Light
          </Link>
          , and looking up which star or which patch of sky it came from. Nothing is painted on; the shadow, the rings and the distortions all come out of the calculation.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="Flying In"
          theme="teal"
          description={<p>Press Fly in, or set the distance yourself. Drag to look around, and switch the sky to a grid to see how it is distorted.</p>}
        />
        <ClientOnly minHeight={760}>
          <ViewDemo />
        </ClientOnly>
        <p className={PROSE}>
          From far away the hole is a small black disc, surrounded by a ring of stretched starlight. The ring is the Einstein ring: light from stars almost directly behind the hole, bent round on
          both sides. Inside it, every star in the sky shows up again in a thin band hugging the shadow, made by rays that went most of the way round the hole. Fly in and the shadow grows until,
          inside the photon sphere, it covers more than half the sky.
        </p>
        <DeepDive title="How the ray tracer works" accentColor="teal">
          <p>
            The camera is at rest at distance r. A ray leaving it at angle ψ from the direction of the hole has impact parameter b = r sin ψ / √(1 − 2M/r), because a static observer measures
            angles with the local metric. All of the ray stays in one plane, the plane through the hole, the camera and the ray’s direction, so the three-dimensional problem reduces to the
            Binet equation u″ = −u + 3u² in that plane, started at u = 1/r with slope u′ = −u √(1 − 2M/r) cot ψ.
          </p>
          <p>
            Each ray takes RK4 steps of 0.05 radians round the hole, up to 280 of them, until it falls inside the horizon, escapes, or crosses the plane of a disk when one is switched on. An
            escaped ray’s final direction picks out a point on a procedural star field. On the GPU the same steps run in a fragment shader, one ray per pixel, generated from the TypeScript
            constants; the resolution drops while you drag and sharpens once you stop. Without WebGL 2 the CPU traces the picture at low resolution, a few rows each frame.
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="The Size of the Shadow"
          theme="teal"
          description={<p>Change the distance and follow the edge of the shadow and the Einstein ring, from just outside the photon sphere to a thousand M away.</p>}
        />
        <ClientOnly minHeight={620}>
          <RingAnglesDemo />
        </ClientOnly>
        <TheoremProof
          kind="Theorem"
          name="The angular size of the shadow"
          accent="teal"
          statement={
            <>
              An observer at rest at radius r &gt; 3M sees the shadow of a Schwarzschild black hole as a disc of angular radius ψ with sin ψ = √27 (M/r) √(1 − 2M/r). Far away, ψ ≈ √27 M/r: the hole
              looks {(B_CRIT / 2).toFixed(2)} times as wide as its horizon.
            </>
          }
        >
          <p>
            The shadow’s edge is made by rays with the critical impact parameter b = √27 M, the ones that approach the photon sphere and spiral there forever. Put b = √27 M into the static
            observer’s relation b = r sin ψ/√(1 − 2M/r).
          </p>
        </TheoremProof>
        <p className={PROSE}>
          John Synge worked out this angle in 1966, for light trying to escape from a very compact star. Applied to the black holes we can image, it predicts a shadow about{' '}
          {sgr.toFixed(0)} microarcseconds across for Sagittarius A* and {m87.toFixed(0)} for M87*, computed from the masses and distances in the table in{' '}
          <Link href="/black-holes/what-is-a-black-hole" className={LINK}>
            What Is a Black Hole?
          </Link>
          . The bright rings the Event Horizon Telescope measured are of that size, as in{' '}
          <Link href="/black-holes/photographing-a-black-hole" className={LINK}>
            Photographing a Black Hole
          </Link>
          .
        </p>
        <Formula>
          ψ<sub>shadow</sub> ≈ √27 GM / (c² D) for a distant observer at distance D.
        </Formula>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Checking the Graphics Card"
          theme="teal"
          description={<p>The same view, traced by the shader and by the tested TypeScript code. Change the view and compare the pictures pixel by pixel.</p>}
        />
        <ClientOnly minHeight={600}>
          <GpuCpuDemo />
        </ClientOnly>
        <p className={PROSE}>
          A shader is hard to test directly, so this demo checks it against the CPU version, which has unit tests for its deflection angles, redshifts and disk hits. The two disagree only where
          a ray grazes an edge: near the shadow, rays that differ by one part in ten million in their starting direction end up in different places, and the GPU’s 32-bit numbers are that coarse.
        </p>
      </section>

      <SummaryCard title="Key Takeaways" theme="teal">
        <ul className="space-y-2 text-sm">
          <li>The picture near a black hole is made by tracing light backwards from each pixel through curved spacetime.</li>
          <li>The shadow is the set of directions whose rays end in the hole. Its edge is made by rays that skim the photon sphere, at b = √27 M.</li>
          <li>For an observer at rest at r, sin ψ = √27 (M/r)√(1 − 2M/r); from far away the shadow looks 2.6 times as wide as the horizon.</li>
          <li>Starlight from behind the hole forms an Einstein ring, and the whole sky is repeated in ever thinner bands next to the shadow.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/black-holes/accretion-disks" className={LINK}>
            Accretion Disks
          </Link>{' '}
          for the same ray tracer with glowing gas, <ModuleLink href="/relativity">Relativity</ModuleLink> for the metric behind it, and{' '}
          <Link href="/black-holes/spinning-black-holes" className={LINK}>
            Spinning Black Holes
          </Link>{' '}
          for the flattened shadow of a spinning hole.
        </p>
      </SummaryCard>
    </BlackHolesPageLayout>
  );
}
