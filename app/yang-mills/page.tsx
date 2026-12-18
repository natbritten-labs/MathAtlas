import type { Metadata } from 'next';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ModuleOverviewLayout } from '@/components/shared/ModuleOverviewLayout';
import { YangMillsIcon } from '@/components/shared/ModuleIcons';
import { YANG_MILLS_PAGES } from '@/lib/yang-mills-config';
import { demoCount, getModule } from '@/lib/modules';
import { moduleShareMetadata } from '@/lib/share/metadata';

export const metadata: Metadata = {
  title: 'Yang–Mills and the Mass Gap | MathAtlas',
  description:
    'The Millennium problem about the quantum fields behind the nuclear forces. Explore gauge symmetry, curvature, the Aharonov–Bohm effect, instantons, mass gaps, confinement and asymptotic freedom, run a live SU(2) lattice gauge theory in the browser, measure a glueball mass, and read a dated status board.',
  keywords: [
    'Yang–Mills',
    'mass gap',
    'Millennium Prize problems',
    'gauge theory',
    'gauge symmetry',
    'connection and curvature',
    'holonomy',
    'Aharonov–Bohm effect',
    'non-abelian gauge theory',
    'SU(2)',
    'SU(3)',
    'instantons',
    'Donaldson',
    'Wightman axioms',
    'Osterwalder–Schrader axioms',
    'reflection positivity',
    'lattice gauge theory',
    'Wilson loop',
    'plaquette',
    'confinement',
    'area law',
    'asymptotic freedom',
    'dimensional transmutation',
    'glueballs',
    'constructive quantum field theory',
    'Jaffe and Witten',
  ],
  ...moduleShareMetadata('yang-mills'),
};

export default function YangMillsOverview() {
  return (
    <ModuleOverviewLayout name="Yang–Mills and the Mass Gap" route="/yang-mills" accentColor="orange" icon={<YangMillsIcon size={64} />} pages={YANG_MILLS_PAGES}>
      <p className="text-lg text-foreground/80">
        In 1954 Chen Ning Yang and Robert Mills wrote down a version of electromagnetism in which the field itself carries charge. Its descendants describe the strong and weak
        nuclear forces, and physicists have tested them to great precision. Two things are still missing from the mathematics. One of the seven Millennium Prize problems asks for
        a proof that the quantum theory exists in four dimensions, and that it has a mass gap: a least energy above the vacuum. Here you can take the ideas apart and run them,
        across <strong>{demoCount(getModule('yang-mills'))} interactive demonstrations</strong>: turn phases one site at a time, measure curvature round a loop, send a wave
        past a magnetic field it never touches, cool a random field until instantons appear, and run a lattice gauge theory simulation in the browser. The simulation is checked
        against exact formulas and published tables, and it shows you a mass gap without proving one. The last lesson sets out what has been proved, what has been claimed and
        what is open as of December 2026.
      </p>
      <p className="text-sm text-muted-foreground mt-3">
        See also:{' '}
        <ModuleLink href="/quantum-field-theory">Quantum Field Theory</ModuleLink> for path integrals, renormalisation and the quark potential,{' '}
        <ModuleLink href="/particle-physics">Particle Physics</ModuleLink> for quarks, gluons and the forces,{' '}
        <ModuleLink href="/electromagnetism">Electromagnetism</ModuleLink> for Maxwell’s equations,{' '}
        <ModuleLink href="/lie-groups">Lie Groups</ModuleLink> for SU(2), rotations and root systems,{' '}
        <ModuleLink href="/differential-geometry">Differential Geometry</ModuleLink> for parallel transport and curvature,{' '}
        <ModuleLink href="/quantum">Quantum</ModuleLink> for states and phases, and{' '}
        <ModuleLink href="/poincare-conjecture">Poincaré Conjecture</ModuleLink> for the one Millennium problem the Clay Institute lists as solved.
      </p>
    </ModuleOverviewLayout>
  );
}
