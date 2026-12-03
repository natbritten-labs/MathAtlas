import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { QFT_PAGES, getTotalQftDemos } from '@/lib/quantum-field-theory-config';
import { ModuleOverviewLayout } from '@/components/shared/ModuleOverviewLayout';
import { QFTIcon } from '@/components/shared/ModuleIcons';

export const metadata: Metadata = {
  title: 'Quantum Field Theory | MathAtlas',
  description:
    'Quantum field theory built from things you can run. Fields as lattices of oscillators, the vacuum and the Casimir effect, antiparticles, the path integral by Monte Carlo, Feynman diagrams and divergent series, renormalisation and the renormalisation group, gauge symmetry, lattice gauge theory and confinement, anomalies, the Unruh effect and Hawking radiation.',
  keywords: [
    'quantum field theory',
    'path integral',
    'Feynman diagrams',
    'renormalisation',
    'renormalisation group',
    'lattice field theory',
    'Monte Carlo',
    'Casimir effect',
    'Klein-Gordon equation',
    'Dirac equation',
    'spontaneous symmetry breaking',
    'Goldstone boson',
    'Higgs mechanism',
    'gauge symmetry',
    'quantum electrodynamics',
    'lattice gauge theory',
    'confinement',
    'Wilson loop',
    'Yang-Mills mass gap',
    'chiral anomaly',
    'Unruh effect',
    'Hawking radiation',
    'effective field theory',
  ],
  openGraph: {
    title: 'Quantum Field Theory - The Machinery Behind the Standard Model',
    description:
      'Sample the vacuum, sum over paths, generate Feynman diagrams, renormalise an infinity and simulate a gauge theory until it confines.',
    type: 'website',
    siteName: 'MathAtlas',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Quantum Field Theory - The Machinery Behind the Standard Model',
    description: 'The most precise theory in science, rebuilt from oscillators, random paths and a lattice.',
  },
};

export default function QuantumFieldTheoryOverview() {
  const totalDemos = getTotalQftDemos();

  return (
    <ModuleOverviewLayout
      name="Quantum Field Theory"
      route="/quantum-field-theory"
      accentColor="violet"
      icon={<QFTIcon size={64} />}
      pages={QFT_PAGES}
    >
      <p className="text-lg text-foreground/80">
        Quantum field theory is the language of the Standard Model, and its predictions agree with
        experiment to twelve decimal places. It is usually taught as a wall of integrals. This
        module builds it out of things you can run, across{' '}
        <strong>{totalDemos} interactive demonstrations</strong>. Join oscillators into a field and
        watch particles appear as its quanta. Sample the vacuum and measure a force that comes from
        nothing. Recover energy levels from random paths, generate Feynman diagrams and check their
        sum against the exact answer, and watch a prediction diverge until you renormalise it.
        Simulate a gauge theory on a lattice until its charges confine, count the particles an
        accelerating observer finds in empty space, and see which parts of the theory nobody has
        yet made rigorous.
      </p>
      <p className="text-sm text-muted-foreground mt-3">
        See also:{' '}
        <Link href="/particle-physics" className="text-rose-600 dark:text-rose-400 hover:underline">
          Particle Physics
        </Link>
        {' '}for the particles and forces themselves,{' '}
        <Link href="/quantum" className="text-cyan-600 dark:text-cyan-400 hover:underline">
          Quantum
        </Link>
        {' '}for amplitudes and measurement,{' '}
        <Link href="/relativity" className="text-amber-600 dark:text-amber-400 hover:underline">
          Relativity
        </Link>
        {' '}for light cones and spacetime,{' '}
        <Link href="/lie-groups" className="text-rose-600 dark:text-rose-400 hover:underline">
          Lie Groups
        </Link>
        {' '}for the symmetry groups behind gauge theories,{' '}
        <Link href="/string-theory" className="text-indigo-600 dark:text-indigo-400 hover:underline">
          String Theory
        </Link>
        {' '}for what may lie beyond fields, and{' '}
        <Link href="/probability" className="text-amber-600 dark:text-amber-400 hover:underline">
          Probability
        </Link>
        {' '}for random walks and Monte Carlo.
      </p>
    </ModuleOverviewLayout>
  );
}
