import type { Metadata } from 'next';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { WavesRoom } from '@/components/WavesAndOptics/Room/WavesRoom';
import { ModuleOverviewLayout } from '@/components/shared/ModuleOverviewLayout';
import { WavesAndOpticsIcon } from '@/components/shared/ModuleIcons';
import { WAVES_AND_OPTICS_PAGES } from '@/lib/waves-and-optics-config';
import { demoCount, getModule } from '@/lib/modules';
import { moduleSearchTitle, moduleShareMetadata } from '@/lib/share/metadata';

export const metadata: Metadata = {
  title: moduleSearchTitle('waves-and-optics'),
  description:
    'Combine two waves to make a standing wave, explore diffraction patterns and trace light through lenses. See how wavelength affects what you observe.',
  keywords: [
    'waves',
    'optics',
    'simple harmonic motion',
    'pendulum',
    'resonance',
    'Q factor',
    'Tacoma Narrows Bridge',
    'flutter',
    'normal modes',
    'coupled oscillators',
    'wave equation',
    'finite differences',
    'Courant condition',
    'standing waves',
    'harmonics',
    'Chladni figures',
    'sound',
    'beats',
    'Doppler effect',
    'Mach cone',
    'sonic boom',
    'ripple tank',
    'Huygens’ principle',
    'interference',
    'double slit',
    'Thomas Young',
    'thin films',
    'diffraction',
    'diffraction grating',
    'Airy disc',
    'Rayleigh criterion',
    'Snell’s law',
    'Fermat’s principle',
    'total internal reflection',
    'optical fibre',
    'thin lens equation',
    'spherical aberration',
    'dispersion',
    'rainbow',
    'Rayleigh scattering',
    'why the sky is blue',
    'polarisation',
    'Malus’s law',
    'Brewster’s angle',
    'Maxwell’s equations',
    'speed of light',
    'Fizeau',
    'group velocity',
    'photoelectric effect',
    'de Broglie wavelength',
  ],
  ...moduleShareMetadata('waves-and-optics'),
};

export default function WavesAndOpticsOverview() {
  return (
    <ModuleOverviewLayout
      name="Waves and Optics"
      route="/waves-and-optics"
      accentColor="fuchsia"
      icon={<WavesAndOpticsIcon size={64} />}
      pages={WAVES_AND_OPTICS_PAGES}
      room={<WavesRoom />}
    >
      <p className="text-lg text-foreground/80">
        Sound, light, water ripples, guitar strings and quantum particles all obey the same mathematics. This module starts with a mass on a spring and ends with electrons
        landing one at a time in a double-slit pattern, and every wave on the way is computed live, across{' '}
        <strong>{demoCount(getModule('waves-and-optics'))} interactive demonstrations</strong>: oscillators integrated step by step, strings and ripple tanks solved on a
        grid, interference added up from Huygens’ wavelets, rays traced through lenses and raindrops, and Maxwell’s equations stepped in time. Along the way come resonance,
        harmonics, beats and sonic booms, why a telescope cannot see arbitrarily fine detail, why the rainbow sits at 42°, why the sky is blue and the setting Sun red, and how
        two constants of electricity and magnetism gave away the speed of light.
      </p>
      <p className="text-sm text-muted-foreground mt-3">
        See also: <ModuleLink href="/classical-mechanics">Classical Mechanics</ModuleLink> for the forces behind every oscillator,{' '}
        <ModuleLink href="/diff-equations">Differential Equations</ModuleLink> for the equations these simulations solve,{' '}
        <ModuleLink href="/partial-differential-equations">Partial Differential Equations</ModuleLink> for wave tanks, drums and solitons,{' '}
        <ModuleLink href="/linear-algebra">Linear Algebra</ModuleLink> for the eigenvectors that normal modes are,{' '}
        <ModuleLink href="/fourier">Fourier</ModuleLink> for breaking any wave into sines,{' '}
        <ModuleLink href="/electromagnetism">Electromagnetism</ModuleLink> for the fields that light is made of,{' '}
        <ModuleLink href="/relativity">Relativity</ModuleLink> for what the constant speed of light led to,{' '}
        <ModuleLink href="/fluids">Fluid Dynamics</ModuleLink> for the water that ripples travel on, and{' '}
        <ModuleLink href="/quantum-mechanics">Quantum Mechanics</ModuleLink> for waves of probability.
      </p>
    </ModuleOverviewLayout>
  );
}
