import Link from 'next/link';
import type { Metadata } from 'next';
import { moduleCountsText } from '@/lib/modules';
import {
  TOPOLOGY_PAGES,
  getTotalTopologyDemos,
} from '@/lib/topology-config';
import { ModuleOverviewLayout } from '@/components/shared/ModuleOverviewLayout';
import { TopologyIcon } from '@/components/shared/ModuleIcons';

export const metadata: Metadata = {
  title: 'Topology & Knot Theory | MathAtlas',
  description:
    'Interactive exploration of Topology and Knot Theory - from surfaces to polynomial invariants. Learn through stunning 3D visualizations and hands-on knot manipulation.',
  keywords: [
    'topology',
    'knot theory',
    'Jones polynomial',
    'Reidemeister moves',
    'fundamental group',
    'surfaces',
    'homeomorphism',
    'mathematics education',
  ],
  openGraph: {
    title: 'Topology & Knot Theory - Interactive Learning',
    description:
      `Explore Topology and Knot Theory through ${moduleCountsText('topology')}. From surfaces to knot invariants.`,
    type: 'website',
    siteName: 'MathAtlas',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Topology & Knot Theory - Interactive Learning',
    description:
      'Master Topology and Knot Theory through 3D visualization: surfaces, knots, and the Jones polynomial.',
  },
};

export default function TopologyOverview() {
  const totalDemos = getTotalTopologyDemos();

  return (
    <ModuleOverviewLayout
      name="Topology & Knot Theory"
      route="/topology"
      accentColor="purple"
      icon={<TopologyIcon size={64} />}
      pages={TOPOLOGY_PAGES}
    >
      <p className="text-lg text-foreground/80">
        Explore rubber sheet geometry and knots through{' '}
        <strong>{totalDemos} interactive demonstrations</strong>.
      </p>
      <p className="text-sm text-muted-foreground mt-3">
        See also:{' '}
        <Link href="/real-analysis" className="text-emerald-600 dark:text-emerald-400 hover:underline">
          Real Analysis
        </Link>
        {' '}for continuity and metric-space foundations,{' '}
        <Link href="/algebraic-topology" className="text-rose-600 dark:text-rose-400 hover:underline">
          Algebraic Topology
        </Link>
        {' '}for homology, cohomology, and the algebraic invariants, and{' '}
        <Link href="/differential-geometry" className="text-teal-600 dark:text-teal-400 hover:underline">
          Differential Geometry
        </Link>
        {' '}for manifolds as smooth topological spaces.
      </p>
    </ModuleOverviewLayout>
  );
}
