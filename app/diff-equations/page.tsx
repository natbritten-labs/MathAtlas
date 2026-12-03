import Link from 'next/link';
import type { Metadata } from 'next';
import {
  DIFF_EQUATIONS_PAGES,
  getTotalDiffEquationsDemos,
} from '@/lib/diff-equations-config';
import { ModuleOverviewLayout } from '@/components/shared/ModuleOverviewLayout';
import { DiffEquationsIcon } from '@/components/shared/ModuleIcons';

export const metadata: Metadata = {
  title: 'Differential Equations | MathAtlas',
  description:
    'Interactive exploration of Differential Equations - direction fields, phase portraits, bifurcations, chaos, and the Lorenz attractor. Learn through stunning visualizations.',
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
  openGraph: {
    title: 'Differential Equations - Interactive Learning',
    description:
      'Explore Differential Equations through interactive demonstrations featuring phase portraits, bifurcation diagrams, and chaotic attractors.',
    type: 'website',
    siteName: 'MathAtlas',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Differential Equations - Interactive Learning',
    description:
      'Master Differential Equations through stunning visualizations: direction fields, phase portraits, and chaos.',
  },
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
        Master the mathematics of change through{' '}
        <strong>{totalDemos} interactive demonstrations</strong>. Watch direction
        fields guide solution curves, explore phase portraits, and discover chaos
        in the Lorenz attractor.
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
        {' '}for matrix exponentials and eigenvalue methods, and{' '}
        <Link href="/fourier" className="text-purple-600 dark:text-purple-400 hover:underline">
          Fourier Analysis
        </Link>
        {' '}for the spectral approach to linear PDEs.
      </p>
    </ModuleOverviewLayout>
  );
}
