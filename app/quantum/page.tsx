import Link from 'next/link';
import { ModuleLink } from '@/components/shared/ModuleLink';
import type { Metadata } from 'next';
import {
  QUANTUM_PAGES,
  getTotalQuantumDemos,
} from '@/lib/quantum-config';
import { QuantumRoom } from '@/components/Quantum/Room/QuantumRoom';
import { ModuleOverviewLayout } from '@/components/shared/ModuleOverviewLayout';
import { QuantumIcon } from '@/components/shared/ModuleIcons';
import { moduleSearchTitle, moduleShareMetadata } from '@/lib/share/metadata';

export const metadata: Metadata = {
  title: moduleSearchTitle('quantum'),
  description:
    'Rotate a qubit on the Bloch sphere, build a quantum circuit and compare measurement outcomes. Explore superposition, gates and entanglement.',
  keywords: [
    'quantum computing',
    'quantum computer',
    'Bloch sphere',
    'quantum gates',
    'quantum entanglement',
    'Grover algorithm',
    'Shor algorithm',
    'qubit',
    'mathematics education',
  ],
  ...moduleShareMetadata('quantum'),
};

export default function QuantumOverview() {
  const totalDemos = getTotalQuantumDemos();

  return (
    <ModuleOverviewLayout
      name="Quantum Computing"
      route="/quantum"
      accentColor="cyan"
      icon={<QuantumIcon size={64} />}
      pages={QUANTUM_PAGES}
      room={<QuantumRoom />}
    >
      <p className="text-lg text-foreground/80">
        {metadata.description}
        <strong className="mt-2 block text-base text-module">{totalDemos} interactive demos</strong>
      </p>
      <p className="text-sm text-muted-foreground mt-3">
        See also:{' '}
        <ModuleLink href="/quantum-mechanics">Quantum Mechanics</ModuleLink> for atoms, tunnelling and the equation behind it all,{' '}
        <Link href="/linear-algebra" className="text-indigo-600 dark:text-indigo-400 hover:underline">
          Linear Algebra
        </Link>
        {' '}for Hilbert spaces and operator eigenvalues,{' '}
        <Link href="/fourier" className="text-purple-600 dark:text-purple-400 hover:underline">
          Fourier Analysis
        </Link>
        {' '}for the quantum Fourier transform behind Shor&apos;s algorithm,{' '}
        <ModuleLink href="/waves-and-optics">Waves and Optics</ModuleLink> for interference and the double slit, and{' '}
        <Link href="/representation-theory" className="text-rose-600 dark:text-rose-400 hover:underline">
          Representation Theory
        </Link>
        {' '}for symmetry groups acting on quantum states.
      </p>
    </ModuleOverviewLayout>
  );
}
