import Link from 'next/link';
import { ModuleLink } from '@/components/shared/ModuleLink';
import type { Metadata } from 'next';
import {
  DIFF_EQUATIONS_PAGES,
  getTotalDiffEquationsDemos,
} from '@/lib/diff-equations-config';
import { ModuleOverviewLayout } from '@/components/shared/ModuleOverviewLayout';
import { DiffEquationsIcon } from '@/components/shared/ModuleIcons';
import { moduleSearchTitle, moduleShareMetadata } from '@/lib/share/metadata';

export const metadata: Metadata = {
  title: moduleSearchTitle('diff-equations'),
  description:
    'Follow solutions through a slope field and compare numerical approximations. Change parameters to see how equilibria shift and chaos emerges.',
  keywords: [
    'differential equations',
    'ODE',
    'phase portrait',
    'direction field',
    'bifurcation',
    'Lorenz attractor',
    'chaos theory',
    'stability',
    'mathematics education',
  ],
  ...moduleShareMetadata('diff-equations'),
};

export default function DiffEquationsOverview() {
  const totalDemos = getTotalDiffEquationsDemos();

  return (
    <ModuleOverviewLayout
      name="Differential Equations"
      route="/diff-equations"
      accentColor="cyan"
      icon={<DiffEquationsIcon size={64} />}
      pages={DIFF_EQUATIONS_PAGES}
    >
      <p className="text-lg text-foreground/80">
        {metadata.description}
        <strong className="mt-2 block text-base text-module">{totalDemos} interactive demos</strong>
      </p>
      <p className="text-sm text-muted-foreground mt-3">
        See also:{' '}
        <Link href="/real-analysis" className="text-emerald-600 dark:text-emerald-400 hover:underline">
          Real Analysis
        </Link>
        {' '}for existence and uniqueness via fixed-point arguments,{' '}
        <Link href="/linear-algebra" className="text-indigo-600 dark:text-indigo-400 hover:underline">
          Linear Algebra
        </Link>
        {' '}for matrix exponentials and eigenvalue methods,{' '}
        <ModuleLink href="/chaos">Chaos</ModuleLink> for equations whose solutions cannot be foretold for long,{' '}
        <ModuleLink href="/partial-differential-equations">Partial Differential Equations</ModuleLink> for laws in space as well as time, and{' '}
        <Link href="/fourier" className="text-purple-600 dark:text-purple-400 hover:underline">
          Fourier Analysis
        </Link>
        {' '}for the spectral approach to linear PDEs.
      </p>
    </ModuleOverviewLayout>
  );
}
