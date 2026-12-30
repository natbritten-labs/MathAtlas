import type { Metadata } from 'next';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ModuleOverviewLayout } from '@/components/shared/ModuleOverviewLayout';
import { CosmologyIcon } from '@/components/shared/ModuleIcons';
import { CosmologyRoom } from '@/components/Cosmology/Room/CosmologyRoom';
import { demoCount, getModule } from '@/lib/modules';
import { COSMOLOGY_PAGES } from '@/lib/cosmology-config';
import { moduleSearchTitle, moduleShareMetadata } from '@/lib/share/metadata';

export const metadata: Metadata = {
  title: moduleSearchTitle('cosmology'),
  description:
    'Fly to the oldest light, grow the cosmic web, cook the first nuclei and weigh galaxies. Cosmology to try for yourself, with real supernovae, real galaxies and Planck’s data.',
  keywords: [
    'cosmology',
    'Big Bang',
    'expansion of the universe',
    'redshift',
    'Hubble’s law',
    'Hubble tension',
    'cosmic distance ladder',
    'Cepheids',
    'type Ia supernovae',
    'Friedmann equation',
    'age of the universe',
    'observable universe',
    'dark matter',
    'galaxy rotation curves',
    'gravitational lensing',
    'Big Bang nucleosynthesis',
    'cosmic microwave background',
    'Planck satellite',
    'baryon acoustic oscillations',
    'DESI',
    'cosmic web',
    'N-body simulation',
    'dark energy',
    'cosmological constant',
    'evolving dark energy',
    'inflation',
    'horizon problem',
    'Big Rip',
    'heat death',
    'neutrino mass',
    'cosmic variance',
  ],
  ...moduleShareMetadata('cosmology'),
};

export default function CosmologyOverview() {
  return (
    <ModuleOverviewLayout name="Cosmology" route="/cosmology" accentColor="cyan" icon={<CosmologyIcon size={64} />} pages={COSMOLOGY_PAGES} room={<CosmologyRoom />}>
      <p className="text-lg text-foreground/80">
        We have only ever seen the universe from one place, and only for an instant. Still, we know how old it is, what
        happened in its first three minutes, and that most of what it is made of has never been identified. How can anyone
        know such things? Here you can follow the evidence yourself: old light, real supernovae, real galaxies, and
        simulations that run while you watch. Where the answer is still open, the lessons say so.
        <strong className="mt-2 block text-base text-module">{demoCount(getModule('cosmology'))} interactive demos</strong>
      </p>
      <p className="text-sm text-muted-foreground mt-3">
        See also: <ModuleLink href="/relativity">Relativity</ModuleLink> for the theory of gravity behind the expansion,{' '}
        <ModuleLink href="/black-holes">Black Holes</ModuleLink> for horizons of another kind,{' '}
        <ModuleLink href="/particle-physics">Particle Physics</ModuleLink> for what filled the young universe,{' '}
        <ModuleLink href="/thermodynamics">Thermodynamics</ModuleLink> for heat and the arrow of time,{' '}
        <ModuleLink href="/quantum-field-theory">Quantum Field Theory</ModuleLink> for the energy of empty space,{' '}
        <ModuleLink href="/waves-and-optics">Waves and Optics</ModuleLink> for spectra and sound,{' '}
        <ModuleLink href="/fourier">Fourier Analysis</ModuleLink> for taking the sky apart into waves,{' '}
        <ModuleLink href="/statistics">Statistics</ModuleLink> for weighing evidence, and{' '}
        <ModuleLink href="/loop-quantum-gravity">Loop Quantum Gravity</ModuleLink> for a universe that bounced.
      </p>
    </ModuleOverviewLayout>
  );
}
