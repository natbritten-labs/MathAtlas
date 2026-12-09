import Link from 'next/link';
import { ModuleLink } from '@/components/shared/ModuleLink';
import type { Metadata } from 'next';
import { moduleCountsText } from '@/lib/modules';
import { PARTICLE_PHYSICS_PAGES } from '@/lib/particle-physics-config';
import { ModuleOverviewLayout } from '@/components/shared/ModuleOverviewLayout';
import { ParticlePhysicsIcon } from '@/components/shared/ModuleIcons';
import { moduleShareMetadata } from '@/lib/share/metadata';

export const metadata: Metadata = {
  title: 'Particle Physics & Standard Model | MathAtlas',
  description:
    'Interactive exploration of the Standard Model of particle physics — quarks, leptons, forces, Feynman diagrams, the Higgs mechanism, and collider physics.',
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
    >
      <p className="text-lg text-foreground/80">
        Journey into the subatomic world through{' '}
        <strong>{totalDemos} interactive demonstrations</strong>. Meet the 17 fundamental
        particles, build Feynman diagrams, watch symmetry break on a 3D Mexican hat
        potential, trace color charge flux tubes, and hunt for the Higgs boson in
        simulated collider events.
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
        {' '}for the SU(3) × SU(2) × U(1) gauge symmetries, and{' '}
        <Link href="/quantum" className="text-cyan-600 dark:text-cyan-400 hover:underline">
          Quantum Mechanics
        </Link>
        {' '}for the quantum field theory foundations.
      </p>
    </ModuleOverviewLayout>
  );
}
