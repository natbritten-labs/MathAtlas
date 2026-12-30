import React from 'react';
import type { Metadata } from 'next';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { QuantumRoom } from '@/components/QuantumMechanics/Room/QuantumRoom';
import { ModuleOverviewLayout } from '@/components/shared/ModuleOverviewLayout';
import { QuantumMechanicsIcon } from '@/components/shared/ModuleIcons';
import { QUANTUM_MECHANICS_PAGES } from '@/lib/quantum-mechanics-config';
import { demoCount, getModule } from '@/lib/modules';
import { moduleSearchTitle, moduleShareMetadata } from '@/lib/share/metadata';

export const metadata: Metadata = {
  title: moduleSearchTitle('quantum-mechanics'),
  description:
    'Draw a wave function and watch it move, send particles through walls, turn the hydrogen atom in your hands, and build the periodic table from one equation.',
  keywords: [
    'quantum mechanics',
    'wave function',
    'Schrödinger equation',
    'uncertainty principle',
    'particle in a box',
    'quantum tunnelling',
    'quantum harmonic oscillator',
    'Born rule',
    'measurement in quantum mechanics',
    'quantum Zeno effect',
    'spin',
    'Stern–Gerlach experiment',
    'angular momentum',
    'spherical harmonics',
    'hydrogen atom',
    'atomic orbitals',
    'Pauli exclusion principle',
    'bosons and fermions',
    'periodic table',
    'chemical bond',
    'energy bands',
    'Bloch theorem',
    'decoherence',
    'Schrödinger’s cat',
    'Ehrenfest theorem',
  ],
  ...moduleShareMetadata('quantum-mechanics'),
};

export default function QuantumMechanicsOverview() {
  return (
    <ModuleOverviewLayout
      name="Quantum Mechanics"
      route="/quantum-mechanics"
      accentColor="emerald"
      icon={<QuantumMechanicsIcon size={64} />}
      pages={QUANTUM_MECHANICS_PAGES}
      room={<QuantumRoom />}
    >
      <p className="text-lg text-foreground/80">
        Everything around you is held up by electrons, and electrons are described by waves. One equation, written down by Erwin Schrödinger in 1926, says how those waves move. From it follow the sizes of atoms, the colours of neon and
        sodium, the shape of the periodic table, the strength of a chemical bond and the difference between copper and glass. This module works them out in front of you, through{' '}
        <strong>{demoCount(getModule('quantum-mechanics'))} interactive demonstrations</strong>.
      </p>
      <p className="mt-3 text-lg text-foreground/80">
        Paint a wave and let it go. Raise a wall and see how much gets through. Look at an atom so often that it cannot change. Turn an orbital in your hands and cut it open, then let the computer solve the atoms up to krypton and compare
        them with the laboratory. At the end is a question that calculation has not settled: what the wave is.
      </p>
      <p className="mt-3 text-sm text-muted-foreground">
        See also: <ModuleLink href="/linear-algebra">Linear Algebra</ModuleLink> for vectors, eigenvalues and symmetric matrices,{' '}
        <ModuleLink href="/fourier">Fourier Analysis</ModuleLink> for the step from position to momentum,{' '}
        <ModuleLink href="/functional-analysis">Functional Analysis</ModuleLink> for the operators behind it,{' '}
        <ModuleLink href="/waves-and-optics">Waves and Optics</ModuleLink> for interference you can see,{' '}
        <ModuleLink href="/classical-mechanics">Classical Mechanics</ModuleLink> for the laws this replaces,{' '}
        <ModuleLink href="/thermodynamics">Thermodynamics</ModuleLink> for what happens when there are very many particles,{' '}
        <ModuleLink href="/quantum">Quantum Computing</ModuleLink> for qubits, gates and entanglement,{' '}
        <ModuleLink href="/quantum-field-theory">Quantum Field Theory</ModuleLink> for particles that come and go, and{' '}
        <ModuleLink href="/particle-physics">Particle Physics</ModuleLink> for what matter is made of.
      </p>
    </ModuleOverviewLayout>
  );
}
