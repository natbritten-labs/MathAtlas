import Link from 'next/link';
import { ModuleLink } from '@/components/shared/ModuleLink';
import type { Metadata } from 'next';
import {
  QUANTUM_PAGES,
  getTotalQuantumDemos,
} from '@/lib/quantum-config';
import { ModuleOverviewLayout } from '@/components/shared/ModuleOverviewLayout';
import { QuantumIcon } from '@/components/shared/ModuleIcons';
import { moduleShareMetadata } from '@/lib/share/metadata';

export const metadata: Metadata = {
  title: 'Quantum Mechanics & Computing | MathAtlas',
  description:
    'Interactive exploration of Quantum Mechanics and Computing - Bloch sphere, circuit builder, entanglement, Grover\'s search, Shor\'s algorithm, and more.',
  keywords: [
    'quantum mechanics',
    'quantum computing',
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
      name="Quantum Mechanics & Computing"
      route="/quantum"
      accentColor="cyan"
      icon={<QuantumIcon size={64} />}
      pages={QUANTUM_PAGES}
    >
      <p className="text-lg text-foreground/80">
        From wave-particle duality to Shor&apos;s algorithm through{' '}
        <strong>{totalDemos} interactive demonstrations</strong>. Build quantum
        circuits, explore entanglement, and run real quantum algorithms — all
        in your browser.
      </p>
      <p className="text-sm text-muted-foreground mt-3">
        See also:{' '}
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
