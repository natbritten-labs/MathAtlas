import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { THERMO_PAGES, getTotalThermoDemos } from '@/lib/thermodynamics-config';
import { ModuleOverviewLayout } from '@/components/shared/ModuleOverviewLayout';
import { ThermoIcon } from '@/components/shared/ModuleIcons';

export const metadata: Metadata = {
  title: 'Thermodynamics | MathAtlas',
  description:
    'Thermodynamics and statistical mechanics from the particles up, as simulations you run. Gases, pressure and temperature, heat and work, Carnot engines, entropy and the second law, the arrow of time, Maxwell’s demon, the Boltzmann distribution, Brownian motion, free energy, phase changes, the Ising model, universality and quantum gases.',
  keywords: [
    'thermodynamics',
    'statistical mechanics',
    'ideal gas law',
    'kinetic theory',
    'Maxwell–Boltzmann distribution',
    'first law of thermodynamics',
    'heat engine',
    'Carnot cycle',
    'entropy',
    'second law of thermodynamics',
    'microstates',
    'arrow of time',
    'Maxwell’s demon',
    'Landauer’s principle',
    'Boltzmann distribution',
    'partition function',
    'Brownian motion',
    'diffusion',
    'free energy',
    'phase transition',
    'van der Waals',
    'Ising model',
    'critical exponents',
    'universality',
    'black-body radiation',
    'Bose–Einstein condensation',
  ],
  openGraph: {
    title: 'Thermodynamics - Heat, Entropy and the Motion of Many Particles',
    description:
      'Fill a box with a gas, drive a Carnot engine, count arrangements, run Maxwell’s demon and cool a grid of magnets. Thermodynamics as simulations you run.',
    type: 'website',
    siteName: 'MathAtlas',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Thermodynamics - Heat, Entropy and the Motion of Many Particles',
    description: 'From bouncing particles to the second law, phase changes and the colour of hot things.',
  },
};

export default function ThermodynamicsOverview() {
  const totalDemos = getTotalThermoDemos();

  return (
    <ModuleOverviewLayout
      name="Thermodynamics"
      route="/thermodynamics"
      accentColor="rose"
      icon={<ThermoIcon size={64} />}
      pages={THERMO_PAGES}
    >
      <p className="text-lg text-foreground/80">
        Thermodynamics is the science of heat, and statistical mechanics is the discovery that heat
        is the motion of particles too many to follow. Together they explain why gases push, why
        engines waste, why ice melts and why time seems to run one way. This module covers them
        through <strong>{totalDemos} interactive demonstrations</strong>, each of which simulates
        the particles, or counts their arrangements, and measures the law instead of stating it.
        Fill a box with a gas and weigh its pressure. Drive an engine by hand and try to beat the
        limit Carnot found. Share energy between two blocks and count until the second law becomes
        obvious. Reverse every velocity in a gas and watch it unmix, then run Maxwell’s demon and
        pay for its memory. Boil and freeze a fluid of sticky particles, cool a grid of magnets
        through its critical point, and find out why hot things glow the colour they do.
      </p>
      <p className="text-sm text-muted-foreground mt-3">
        See also:{' '}
        <Link href="/classical-mechanics" className="text-orange-600 dark:text-orange-400 hover:underline">
          Classical Mechanics
        </Link>
        {' '}for the motion of one particle at a time,{' '}
        <Link href="/probability" className="text-amber-600 dark:text-amber-400 hover:underline">
          Probability
        </Link>
        {' '}for random walks and the law of large numbers,{' '}
        <Link href="/information-theory" className="text-amber-600 dark:text-amber-400 hover:underline">
          Information Theory
        </Link>
        {' '}for entropy as a measure of surprise,{' '}
        <Link href="/quantum" className="text-cyan-600 dark:text-cyan-400 hover:underline">
          Quantum
        </Link>
        {' '}for the particles behind quantum gases,{' '}
        <Link href="/quantum-field-theory" className="text-violet-600 dark:text-violet-400 hover:underline">
          Quantum Field Theory
        </Link>
        {' '}for the renormalisation group, and{' '}
        <Link href="/fluids" className="text-blue-600 dark:text-blue-400 hover:underline">
          Fluid Dynamics
        </Link>
        {' '}for matter that flows.
      </p>
    </ModuleOverviewLayout>
  );
}
