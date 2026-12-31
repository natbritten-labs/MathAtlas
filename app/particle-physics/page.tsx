import Link from 'next/link';
import { ModuleLink } from '@/components/shared/ModuleLink';
import type { Metadata } from 'next';
import { PARTICLE_PHYSICS_PAGES } from '@/lib/particle-physics-config';
import { ParticlePhysicsRoom } from '@/components/ParticlePhysics/Room/ParticlePhysicsRoom';
import { ModuleOverviewLayout } from '@/components/shared/ModuleOverviewLayout';
import { ParticlePhysicsIcon } from '@/components/shared/ModuleIcons';
import { moduleSearchTitle, moduleShareMetadata } from '@/lib/share/metadata';

export const metadata: Metadata = {
  title: moduleSearchTitle('particle-physics'),
  description:
    'Trace particle interactions in Feynman diagrams and check which quantities are conserved. Explore the particles and forces of the Standard Model.',
  keywords: [
    'particle physics',
    'standard model',
    'quarks',
    'leptons',
    'Feynman diagrams',
    'Higgs boson',
    'QCD',
    'QED',
    'collider physics',
    'mathematics education',
  ],
  ...moduleShareMetadata('particle-physics'),
};

export default function ParticlePhysicsOverview() {
  const totalDemos = PARTICLE_PHYSICS_PAGES.reduce((sum, page) => sum + page.demoCount, 0);

  return (
    <ModuleOverviewLayout
      name="Particle Physics & Standard Model"
      route="/particle-physics"
      accentColor="rose"
      icon={<ParticlePhysicsIcon size={64} />}
      pages={PARTICLE_PHYSICS_PAGES}
      room={<ParticlePhysicsRoom />}
    >
      <p className="text-lg text-foreground/80">
        {metadata.description}
        <strong className="mt-2 block text-base text-module">{totalDemos} interactive demos</strong>
      </p>
      <p className="text-sm text-muted-foreground mt-3">
        See also:{' '}
        <ModuleLink href="/representation-theory">
          Representation Theory
        </ModuleLink>
        {' '}for the irreducible representations behind every Standard Model particle,{' '}
        <ModuleLink href="/lie-groups">
          Lie Groups
        </ModuleLink>
        {' '}for the SU(3) × SU(2) × U(1) gauge symmetries,{' '}
        <ModuleLink href="/cosmology">
          Cosmology
        </ModuleLink>
        {' '}for the first minutes, when the whole universe was a collider, and{' '}
        <Link href="/quantum-mechanics" className="text-emerald-600 dark:text-emerald-400 hover:underline">
          Quantum Mechanics
        </Link>
        {' '}for the quantum field theory foundations.
      </p>
    </ModuleOverviewLayout>
  );
}
