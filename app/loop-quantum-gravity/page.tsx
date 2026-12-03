import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import {
  LOOP_QUANTUM_GRAVITY_PAGES,
  getTotalLoopQuantumGravityDemos,
} from '@/lib/loop-quantum-gravity-config';
import { ModuleOverviewLayout } from '@/components/shared/ModuleOverviewLayout';
import { LoopQuantumGravityIcon } from '@/components/shared/ModuleIcons';

export const metadata: Metadata = {
  title: 'Loop Quantum Gravity | MathAtlas',
  description:
    'Space as a quantum object — holonomies, spin networks, the discrete spectra of area and volume, spin foam dynamics, the big bounce, black hole entropy, and what the data already rules out.',
  keywords: [
    'loop quantum gravity',
    'spin networks',
    'spin foams',
    'quantum geometry',
    'area operator',
    'volume operator',
    'Ashtekar variables',
    'holonomy',
    'Barbero-Immirzi parameter',
    'loop quantum cosmology',
    'big bounce',
    'black hole entropy',
    'background independence',
    'Planck scale',
    'physics education',
  ],
  openGraph: {
    title: 'Loop Quantum Gravity - Space as a Quantum Object',
    description:
      'Spin networks, quanta of area and volume, spin foams, and the bounce that replaces the Big Bang — an interactive tour of quantum geometry.',
    type: 'website',
    siteName: 'MathAtlas',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Loop Quantum Gravity - Space as a Quantum Object',
    description:
      'From holonomies to the big bounce — the theory that quantises geometry itself, animated.',
  },
};

export default function LoopQuantumGravityOverview() {
  const totalDemos = getTotalLoopQuantumGravityDemos();

  return (
    <ModuleOverviewLayout
      name="Loop Quantum Gravity"
      route="/loop-quantum-gravity"
      accentColor="emerald"
      icon={<LoopQuantumGravityIcon size={64} />}
      pages={LOOP_QUANTUM_GRAVITY_PAGES}
    >
      <p className="text-lg text-foreground/80">
        What happens when you take general relativity&rsquo;s central lesson
        seriously and quantise geometry itself &mdash;{' '}
        <strong>{totalDemos} interactive demonstrations</strong> of a theory
        with no background stage. Rewrite gravity in terms of what a vector
        does when carried around a loop, and space turns out to have a basis
        of labelled graphs. Area and volume become operators with discrete
        spectra, there is a smallest nonzero patch of surface, the Big Bang
        singularity becomes a bounce, and counting the ways a graph can
        pierce a horizon gives back the Bekenstein-Hawking entropy. Every
        idea is shown geometry-first, with the operator formalism one toggle
        away &mdash; including an honest final lesson on what is still broken.
      </p>
      <p className="text-sm text-muted-foreground mt-3">
        See also:{' '}
        <Link href="/relativity" className="text-amber-600 dark:text-amber-400 hover:underline">
          Relativity
        </Link>
        {' '}for the classical theory whose background independence starts all
        of this,{' '}
        <Link href="/quantum" className="text-cyan-600 dark:text-cyan-400 hover:underline">
          Quantum Mechanics
        </Link>
        {' '}for the operators, spectra, and states being applied here,{' '}
        <Link href="/string-theory" className="text-indigo-600 dark:text-indigo-400 hover:underline">
          String Theory
        </Link>
        {' '}for the other main approach to quantum gravity and a very
        different set of bets,{' '}
        <Link href="/lie-groups" className="text-rose-600 dark:text-rose-400 hover:underline">
          Lie Groups
        </Link>
        {' '}for the SU(2) representation theory that labels every link, and{' '}
        <Link href="/differential-geometry" className="text-teal-600 dark:text-teal-400 hover:underline">
          Differential Geometry
        </Link>
        {' '}for the connections and parallel transport the whole theory is
        built from.
      </p>
    </ModuleOverviewLayout>
  );
}
