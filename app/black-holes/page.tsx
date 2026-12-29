import type { Metadata } from 'next';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { BlackHoleRoom } from '@/components/BlackHoles/Room/BlackHoleRoom';
import { ModuleOverviewLayout } from '@/components/shared/ModuleOverviewLayout';
import { BlackHolesIcon } from '@/components/shared/ModuleIcons';
import { BLACK_HOLES_PAGES } from '@/lib/black-holes-config';
import { demoCount, getModule } from '@/lib/modules';
import { moduleSearchTitle, moduleShareMetadata } from '@/lib/share/metadata';

export const metadata: Metadata = {
  title: moduleSearchTitle('black-holes'),
  description:
    'Follow a probe toward an event horizon, trace light around a black hole and see how gravity changes the appearance of an accretion disk.',
  keywords: [
    'black holes',
    'event horizon',
    'Schwarzschild radius',
    'John Michell',
    'dark stars',
    'escape velocity',
    'proper time',
    'gravitational redshift',
    'effective potential',
    'perihelion precession',
    'innermost stable circular orbit',
    'ISCO',
    'photon sphere',
    'critical impact parameter',
    'gravitational lensing',
    'Einstein ring',
    'black hole shadow',
    'ray tracing',
    'geodesics',
    'Binet equation',
    'accretion disk',
    'Doppler beaming',
    'Novikov–Thorne disk',
    'quasars',
    'spaghettification',
    'tidal disruption event',
    'time dilation',
    'Interstellar',
    'Kruskal diagram',
    'Penrose diagram',
    'Eddington–Finkelstein coordinates',
    'Kerr black hole',
    'frame dragging',
    'ergosphere',
    'Penrose process',
    'Chandrasekhar limit',
    'Tolman–Oppenheimer–Volkoff limit',
    'Oppenheimer–Snyder collapse',
    'pair-instability mass gap',
    'Sagittarius A*',
    'S2 star',
    'Gaia BH3',
    'Cygnus X-1',
    'Event Horizon Telescope',
    'M87*',
    'very-long-baseline interferometry',
    'gravitational waves',
    'GW150914',
    'chirp mass',
    'GW250114',
    'area theorem',
    'Hawking radiation',
    'Bekenstein–Hawking entropy',
    'primordial black holes',
    'information paradox',
    'Page curve',
    'islands',
    'replica wormholes',
  ],
  ...moduleShareMetadata('black-holes'),
};

export default function BlackHolesOverview() {
  return (
    <ModuleOverviewLayout
      name="Black Holes"
      route="/black-holes"
      accentColor="teal"
      icon={<BlackHolesIcon size={64} />}
      pages={BLACK_HOLES_PAGES}
      room={<BlackHoleRoom />}
    >
      <p className="text-lg text-foreground/80">
        A black hole is a region of spacetime that nothing, not even light, can leave. John Michell imagined one in 1783 with nothing but Newton’s gravity; Karl
        Schwarzschild found the exact solution in Einstein’s theory in 1916; for decades almost nobody believed nature would make one. Now we weigh them from the
        stars that orbit them, hear them collide, and have photographed two. Here every effect is computed from the geometry itself, across{' '}
        <strong>{demoCount(getModule('black-holes'))} interactive demonstrations</strong>: falling probes and their clocks, orbits integrated step by step, light
        bent round the photon sphere, a ray tracer that follows the light for every pixel of the view, a glowing disk with its redshift and beaming, spinning holes
        and their shadows, collapsing stars, the real orbit of the star S2, the Event Horizon Telescope’s Fourier imaging, the chirp of GW150914, Hawking radiation,
        and Page curves measured on random quantum states.
      </p>
      <p className="text-sm text-muted-foreground mt-3">
        See also: <ModuleLink href="/relativity">Relativity</ModuleLink> for curved spacetime and Einstein’s equations,{' '}
        <ModuleLink href="/cosmology">Cosmology</ModuleLink> for the universe they grew up in,{' '}
        <ModuleLink href="/classical-mechanics">Classical Mechanics</ModuleLink> for Kepler’s laws and Newtonian orbits,{' '}
        <ModuleLink href="/diff-equations">Differential Equations</ModuleLink> for the Runge–Kutta integrators behind every orbit and ray,{' '}
        <ModuleLink href="/fourier">Fourier</ModuleLink> for the transform the Event Horizon Telescope samples,{' '}
        <ModuleLink href="/thermodynamics">Thermodynamics</ModuleLink> for entropy and blackbody radiation,{' '}
        <ModuleLink href="/quantum-field-theory">Quantum Field Theory</ModuleLink> for the vacuum that makes Hawking radiation,{' '}
        <ModuleLink href="/string-theory">String Theory</ModuleLink> for holography and counting a black hole’s states, and{' '}
        <ModuleLink href="/loop-quantum-gravity">Loop Quantum Gravity</ModuleLink> for another account of black-hole entropy.
      </p>
    </ModuleOverviewLayout>
  );
}
