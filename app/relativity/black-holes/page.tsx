'use client';

import dynamic from 'next/dynamic';
import { RelativityPageLayout } from '@/components/Relativity/RelativityPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { GravitationalLensingShader } from '@/components/Relativity/BlackHoles/GravitationalLensingShader';
const EventHorizonVisualizer = dynamic(() => import('@/components/Relativity/BlackHoles/EventHorizonVisualizer').then(m => m.EventHorizonVisualizer), { ssr: false });
import { PenroseDiagramBH } from '@/components/Relativity/BlackHoles/PenroseDiagramBH';
const KerrErgosphere = dynamic(() => import('@/components/Relativity/BlackHoles/KerrErgosphere').then(m => m.KerrErgosphere), { ssr: false });
import { HawkingRadiationDemo } from '@/components/Relativity/BlackHoles/HawkingRadiationDemo';

export default function BlackHolesPage() {
  return (
    <RelativityPageLayout slug="black-holes">
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          Where Spacetime Breaks
        </h2>
        <p className="text-foreground/80">
          Pack enough mass into a small enough space and not even light can escape. Here you can
          bend starlight, fire photons at a black hole, and set one spinning.
        </p>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Gravitational Lensing
        </h2>
        <p className="text-foreground/80 mb-4">
          Drag the black hole across the starfield and watch stars warp into arcs and an
          Einstein ring. Change the mass to see the dark shadow and the ring grow.
        </p>
        <GravitationalLensingShader />
        <DeepDive title="Where Spacetime Breaks" accentColor="amber">
          <p>
            When enough mass is concentrated in a small enough region, spacetime
            curves so severely that nothing — not even light — can escape. The
            boundary of no return is the <strong>event horizon</strong>. Beyond it,
            all paths lead inward toward the singularity. Black holes are not exotic
            curiosities; they are the inevitable endpoint of massive stellar evolution,
            and supermassive ones anchor the cores of most galaxies.
          </p>
        </DeepDive>
        <DeepDive title="Gravitational Lensing" accentColor="amber">
          <p>
            A black hole warps the fabric of spacetime so severely that light
            from background stars is bent, magnified, and distorted. Stars directly
            behind the black hole form a bright <strong>Einstein ring</strong>.
            Nearby stars appear doubled, stretched into arcs, or dramatically
            displaced from their true positions.
          </p>
          <p>
            <strong>Try it:</strong> Drag the black hole across the starfield and
            watch stars warp and dance around it. The dark shadow in the center is
            the photon capture radius — light that enters never escapes. Adjust the
            mass to see how the shadow and Einstein ring scale.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Event Horizon, Photon Sphere & ISCO
        </h2>
        <p className="text-foreground/80 mb-4">
          Set the impact parameter and launch photons, or fire a whole spread at once. Watch
          light get captured, circle at the photon sphere (r = 3M), or escape.
        </p>
        <EventHorizonVisualizer />
        <DeepDive title="Event Horizon, Photon Sphere & ISCO" accentColor="amber">
          <p>
            A Schwarzschild black hole has three critical radii: the <strong>event
            horizon</strong> at r = 2M (point of no return), the <strong>photon
            sphere</strong> at r = 3M (where light orbits in circles), and the
            <strong> ISCO</strong> at r = 6M (innermost stable circular orbit for
            massive particles). Launch photons at different impact parameters to see
            capture, orbiting, and deflection.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Penrose Diagram of a Black Hole
        </h2>
        <p className="text-foreground/80 mb-4">
          Click anywhere on the diagram to place an event and see its causal future. Inside the
          horizon, every future path ends at the singularity along the top.
        </p>
        <PenroseDiagramBH />
        <DeepDive title="Penrose Diagram of a Black Hole" accentColor="amber">
          <p>
            The Penrose diagram of Schwarzschild spacetime reveals the full causal
            structure. The singularity is a <strong>horizontal line at the top</strong> —
            it&apos;s not a place in space, but a moment in the future. Once inside
            the horizon, hitting the singularity is as inevitable as Tuesday following
            Monday.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Rotating Black Holes & Frame Dragging
        </h2>
        <p className="text-foreground/80 mb-4">
          Turn up the spin and watch the ergosphere bulge out beyond the event horizon as nearby
          particles are swept around.
        </p>
        <KerrErgosphere />
        <DeepDive title="Rotating Black Holes & Frame Dragging" accentColor="amber">
          <p>
            Real black holes rotate. A rotating (Kerr) black hole drags spacetime
            around with it — an effect called <strong>frame dragging</strong>.
            Outside the event horizon lies the <strong>ergosphere</strong>, a region
            where no object can remain stationary, as spacetime itself is swept
            along faster than light.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Hawking Radiation
        </h2>
        <p className="text-foreground/80 mb-4">
          Press Play and watch particle pairs split at the horizon as the black hole loses mass.
          Start from a smaller mass: smaller black holes are hotter and evaporate faster.
        </p>
        <HawkingRadiationDemo />
        <DeepDive title="Hawking Radiation" accentColor="amber">
          <p>
            Quantum mechanics adds a twist: black holes aren&apos;t perfectly black.
            Near the event horizon, virtual particle-antiparticle pairs are separated —
            one falls in, the other escapes as <strong>Hawking radiation</strong>.
            Over astronomical timescales, the black hole slowly evaporates, posing
            deep puzzles about information and the nature of spacetime.
          </p>
        </DeepDive>
      </section>

      <section className="bg-gradient-to-r from-amber-50 to-orange-50 dark:from-amber-900/20 dark:to-orange-900/20 rounded-lg p-6">
        <h2 className="text-xl font-semibold text-foreground mb-3">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li>
            <strong>Event horizon</strong> — The surface from which nothing
            can escape; at r = 2GM/c² for a non-rotating black hole
          </li>
          <li>
            <strong>Gravitational lensing</strong> — Light bends around black
            holes, creating Einstein rings and multiple images
          </li>
          <li>
            <strong>Frame dragging</strong> — Rotating black holes drag spacetime
            itself, creating the ergosphere
          </li>
          <li>
            <strong>Hawking radiation</strong> — Quantum effects cause black holes
            to slowly evaporate
          </li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also: <ModuleLink href="/black-holes">Black Holes</ModuleLink> for orbits, ray-traced images, the Event Horizon Telescope, merging black holes and Hawking radiation in depth.
        </p>
      </section>
    </RelativityPageLayout>
  );
}
