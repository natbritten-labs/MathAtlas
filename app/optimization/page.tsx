import Link from 'next/link';
import { ModuleLink } from '@/components/shared/ModuleLink';
import type { Metadata } from 'next';
import {
  OPTIMIZATION_PAGES,
  getTotalOptimizationDemos,
} from '@/lib/optimization-config';
import { ModuleOverviewLayout } from '@/components/shared/ModuleOverviewLayout';
import { OptimizationIcon } from '@/components/shared/ModuleIcons';
import { OptimizationRoom } from '@/components/Optimization/Room/OptimizationRoom';
import { moduleSearchTitle, moduleShareMetadata } from '@/lib/share/metadata';

export const metadata: Metadata = {
  title: moduleSearchTitle('optimization'),
  description:
    'Follow gradient descent across a surface and change the constraints on a linear program. See why convexity matters when searching for a minimum.',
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
  ...moduleShareMetadata('optimization'),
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
      room={<OptimizationRoom />}
    >
      <p className="text-lg text-foreground/80">
        {metadata.description}
        <strong className="mt-2 block text-base text-module">{totalDemos} interactive demos</strong>
      </p>
      <p className="text-sm text-muted-foreground mt-3">
        See also:{' '}
        <ModuleLink href="/convexity-and-polytopes">Convexity and Polytopes</ModuleLink>
        {' '}for the shapes that linear programs climb,{' '}
        <ModuleLink href="/linear-algebra">
          Linear Algebra
        </ModuleLink>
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
