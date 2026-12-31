import type { Metadata } from 'next';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ModuleOverviewLayout } from '@/components/shared/ModuleOverviewLayout';
import { DiffEquationsIcon } from '@/components/shared/ModuleIcons';
import { DiffEquationsRoom } from '@/components/DiffEquations/Room/DiffEquationsRoom';
import { DIFF_EQUATIONS_PAGES } from '@/lib/diff-equations-config';
import { demoCount, getModule } from '@/lib/modules';
import { moduleSearchTitle, moduleShareMetadata } from '@/lib/share/metadata';

export const metadata: Metadata = {
  title: moduleSearchTitle('diff-equations'),
  description:
    'Type any law and watch it run, balance a broom, protect a tower, hold back an epidemic and borrow speed from Jupiter. Differential equations to try for yourself.',
  keywords: [
    'differential equations',
    'ordinary differential equations',
    'ODE',
    'direction field',
    'separable equations',
    'existence and uniqueness',
    'logistic growth',
    'harmonic oscillator',
    'resonance',
    'tuned mass damper',
    'linear systems',
    'matrix exponential',
    'phase portrait',
    'stability',
    'Lyapunov function',
    'delay differential equation',
    'predator-prey',
    'Lotka-Volterra',
    'limit cycle',
    'Van der Pol oscillator',
    'bifurcation',
    'Hopf bifurcation',
    'Laplace transform',
    'impulse response',
    'power series',
    'Airy function',
    'Bessel function',
    'boundary value problem',
    'Sturm-Liouville',
    'inverted pendulum',
    'feedback control',
    'Lorenz equations',
    'Runge-Kutta',
    'stiff equations',
    'symplectic integrator',
    'SIR model',
    'gravity assist',
  ],
  ...moduleShareMetadata('diff-equations'),
};

export default function DiffEquationsOverview() {
  return (
    <ModuleOverviewLayout name="Differential Equations" route="/diff-equations" accentColor="cyan" icon={<DiffEquationsIcon size={64} />} pages={DIFF_EQUATIONS_PAGES} room={<DiffEquationsRoom />}>
      <p className="text-lg text-foreground/80">
        If you know how something changes at this moment, do you know its whole future? A differential equation is one rule
        about change, and epidemics, rockets, bridges, hearts and foxes all follow rules of this kind. Here you can type a
        law, push it, steer it and break it. Very often the rule fixes everything that is to come. And sometimes it does not,
        and those cases are the strangest of all.
        <strong className="mt-2 block text-base text-module">{demoCount(getModule('diff-equations'))} interactive demos</strong>
      </p>
      <p className="text-sm text-muted-foreground mt-3">
        See also: <ModuleLink href="/partial-differential-equations">Partial Differential Equations</ModuleLink> for laws in space as well as time,{' '}
        <ModuleLink href="/chaos">Chaos</ModuleLink> for equations whose solutions cannot be foretold for long,{' '}
        <ModuleLink href="/linear-algebra">Linear Algebra</ModuleLink> for matrices and their eigenvectors,{' '}
        <ModuleLink href="/real-analysis">Real Analysis</ModuleLink> for the fixed points behind existence and uniqueness,{' '}
        <ModuleLink href="/fourier">Fourier Analysis</ModuleLink> for signals as sums of waves, and{' '}
        <ModuleLink href="/classical-mechanics">Classical Mechanics</ModuleLink> for the laws of motion themselves.
      </p>
    </ModuleOverviewLayout>
  );
}
