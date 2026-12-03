import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { MECHANICS_PAGES, getTotalMechanicsDemos } from '@/lib/classical-mechanics-config';
import { ModuleOverviewLayout } from '@/components/shared/ModuleOverviewLayout';
import { MechanicsIcon } from '@/components/shared/ModuleIcons';

export const metadata: Metadata = {
  title: 'Classical Mechanics | MathAtlas',
  description:
    'Classical mechanics from the ground up, as simulations you run. Position, velocity and acceleration, Newton’s laws, work and energy, momentum and collisions, rotation, oscillations and resonance, gravity and orbits, rotating frames, rigid bodies, the principle of least action, Noether’s theorem, phase space and chaos.',
  keywords: [
    'classical mechanics',
    'Newton’s laws',
    'kinematics',
    'projectile motion',
    'work and energy',
    'conservation of energy',
    'momentum',
    'collisions',
    'angular momentum',
    'moment of inertia',
    'simple harmonic motion',
    'resonance',
    'Kepler’s laws',
    'orbits',
    'Coriolis force',
    'rigid body rotation',
    'gyroscope',
    'Lagrangian mechanics',
    'principle of least action',
    'Noether’s theorem',
    'Hamiltonian mechanics',
    'phase space',
    'double pendulum',
    'chaos',
  ],
  openGraph: {
    title: 'Classical Mechanics - How Things Move and Why',
    description:
      'Launch projectiles, crash carts, throw moons into orbit and bend a path to find the one nature takes. Mechanics as simulations you run.',
    type: 'website',
    siteName: 'MathAtlas',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Classical Mechanics - How Things Move and Why',
    description: 'From a thrown ball to a double pendulum: the foundation under the rest of physics, simulated in front of you.',
  },
};

export default function ClassicalMechanicsOverview() {
  const totalDemos = getTotalMechanicsDemos();

  return (
    <ModuleOverviewLayout
      name="Classical Mechanics"
      route="/classical-mechanics"
      accentColor="orange"
      icon={<MechanicsIcon size={64} />}
      pages={MECHANICS_PAGES}
    >
      <p className="text-lg text-foreground/80">
        Classical mechanics is the science of how things move and why: a thrown ball, a swinging
        pendulum, a planet round the Sun. It is where physics begins, and almost every later theory
        is built on its ideas. This module covers it through{' '}
        <strong>{totalDemos} interactive demonstrations</strong>, every one a simulation you run
        with the quantities that matter drawn on screen. Launch projectiles and read their graphs.
        Push blocks, tilt ramps and crash carts together, and watch energy and momentum being kept.
        Spin faster by pulling in your arms, drive a pendulum at its own frequency, and throw a
        moon into orbit to check Kepler’s laws yourself. Then bend a path by hand to find the one
        nature takes, follow motion through phase space, and see how a double pendulum obeys
        simple laws and still cannot be predicted.
      </p>
      <p className="text-sm text-muted-foreground mt-3">
        See also:{' '}
        <Link href="/diff-equations" className="text-teal-600 dark:text-teal-400 hover:underline">
          Differential Equations
        </Link>
        {' '}for solving the equations of motion,{' '}
        <Link href="/vector-calculus" className="text-emerald-600 dark:text-emerald-400 hover:underline">
          Vector Calculus
        </Link>
        {' '}for vectors, curves and fields,{' '}
        <Link href="/relativity" className="text-amber-600 dark:text-amber-400 hover:underline">
          Relativity
        </Link>
        {' '}for what happens near the speed of light,{' '}
        <Link href="/quantum" className="text-cyan-600 dark:text-cyan-400 hover:underline">
          Quantum
        </Link>
        {' '}for what happens at the scale of atoms,{' '}
        <Link href="/electromagnetism" className="text-blue-600 dark:text-blue-400 hover:underline">
          Electromagnetism
        </Link>
        {' '}for the forces between charges, and{' '}
        <Link href="/billiards" className="text-indigo-600 dark:text-indigo-400 hover:underline">
          Mathematical Billiards
        </Link>
        {' '}for chaos on a table.
      </p>
    </ModuleOverviewLayout>
  );
}
