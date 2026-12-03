import Link from 'next/link';
import type { Metadata } from 'next';
import {
  GEOMETRIC_FLOWS_PAGES,
  getTotalGeometricFlowsDemos,
} from '@/lib/geometric-flows-config';
import { ModuleOverviewLayout } from '@/components/shared/ModuleOverviewLayout';
import { GeometricFlowsIcon } from '@/components/shared/ModuleIcons';

export const metadata: Metadata = {
  title: 'Geometric Flows | MathAtlas',
  description:
    'Interactive exploration of Geometric Flows - curve shortening flow, mean curvature flow, Ricci flow, and the Poincare conjecture. Learn through stunning visualizations.',
  keywords: [
    'geometric flows',
    'heat equation',
    'curve shortening flow',
    'mean curvature flow',
    'ricci flow',
    'poincare conjecture',
    'differential geometry',
    'mathematics education',
  ],
  openGraph: {
    title: 'Geometric Flows - Interactive Learning',
    description:
      'Explore Geometric Flows through interactive demonstrations featuring curve shortening flow, mean curvature flow, and Ricci flow.',
    type: 'website',
    siteName: 'MathAtlas',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Geometric Flows - Interactive Learning',
    description:
      'Master Geometric Flows through visualization: curve shortening, mean curvature flow, Ricci flow, and the Poincare conjecture.',
  },
};

export default function GeometricFlowsOverview() {
  const totalDemos = getTotalGeometricFlowsDemos();

  return (
    <ModuleOverviewLayout
      name="Geometric Flows"
      route="/geometric-flows"
      accentColor="orange"
      icon={<GeometricFlowsIcon size={64} />}
      pages={GEOMETRIC_FLOWS_PAGES}
    >
      <p className="text-lg text-foreground/80">
        Explore how curves and surfaces evolve through{' '}
        <strong>{totalDemos} interactive demonstrations</strong> featuring
        curve shortening flow, mean curvature flow, Ricci flow, and the
        story of the Poincare conjecture.
      </p>
      <p className="text-sm text-muted-foreground mt-3">
        See also:{' '}
        <Link href="/differential-geometry" className="text-teal-600 dark:text-teal-400 hover:underline">
          Differential Geometry
        </Link>
        {' '}for the curvatures these flows evolve,{' '}
        <Link href="/diff-equations" className="text-cyan-600 dark:text-cyan-400 hover:underline">
          Differential Equations
        </Link>
        {' '}for the parabolic PDEs governing geometric evolution, and{' '}
        <Link href="/topology" className="text-purple-600 dark:text-purple-400 hover:underline">
          Topology
        </Link>
        {' '}for the topological changes Ricci flow can produce.
      </p>
    </ModuleOverviewLayout>
  );
}
