import Link from 'next/link';
import type { Metadata } from 'next';
import {
  OPTIMIZATION_PAGES,
  getTotalOptimizationDemos,
} from '@/lib/optimization-config';
import { ModuleOverviewLayout } from '@/components/shared/ModuleOverviewLayout';
import { OptimizationIcon } from '@/components/shared/ModuleIcons';

export const metadata: Metadata = {
  title: 'Optimization & Convexity | MathAtlas',
  description:
    'Interactive exploration of Optimization - convexity, linear programming, gradient descent, constrained optimization, and applications in ML and finance.',
  keywords: [
    'optimization',
    'convexity',
    'linear programming',
    'gradient descent',
    'Lagrange multipliers',
    'simplex method',
    'traveling salesman',
    'mathematics education',
  ],
  openGraph: {
    title: 'Optimization & Convexity - Interactive Learning',
    description: 'Explore optimization through interactive demos: simplex method, gradient descent, and portfolio optimization.',
    type: 'website',
    siteName: 'MathAtlas',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Optimization & Convexity - Interactive Learning',
    description: 'Master optimization: gradient descent landscapes, LP feasible regions, and simulated annealing.',
  },
};

export default function OptimizationOverview() {
  const totalDemos = getTotalOptimizationDemos();

  return (
    <ModuleOverviewLayout
      name="Optimization &amp; Convexity"
      route="/optimization"
      accentColor="indigo"
      icon={<OptimizationIcon size={64} />}
      pages={OPTIMIZATION_PAGES}
    >
      <p className="text-lg text-foreground/80">
        Master the mathematics of finding the best through{' '}
        <strong>{totalDemos} interactive demonstrations</strong>. From convex sets
        and gradient descent to LP duality, simulated annealing, and portfolio optimization.
      </p>
      <p className="text-sm text-muted-foreground mt-3">
        See also:{' '}
        <Link href="/linear-algebra" className="text-module hover:underline">
          Linear Algebra
        </Link>
        {' '}for convex geometry and rank-based constraints,{' '}
        <Link href="/machine-learning" className="text-emerald-600 dark:text-emerald-400 hover:underline">
          Machine Learning
        </Link>
        {' '}for gradient-based methods that train every model, and{' '}
        <Link href="/game-theory" className="text-emerald-600 dark:text-emerald-400 hover:underline">
          Game Theory
        </Link>
        {' '}for finding equilibria via constraint satisfaction.
      </p>
    </ModuleOverviewLayout>
  );
}
