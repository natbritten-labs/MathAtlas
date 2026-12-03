import Link from 'next/link';
import type { Metadata } from 'next';
import {
  HOPF_FIBRATION_PAGES,
  getTotalHopfFibrationDemos,
} from '@/lib/hopf-fibration-config';
import { ModuleOverviewLayout } from '@/components/shared/ModuleOverviewLayout';
import { HopfFibrationIcon } from '@/components/shared/ModuleIcons';

export const metadata: Metadata = {
  title: 'Hopf Fibration Explorer | MathAtlas',
  description:
    'Interactive exploration of the Hopf fibration — one of the most beautiful objects in mathematics. See how S³ fibers over S² through stunning 3D visualizations.',
  keywords: [
    'hopf fibration',
    'fiber bundle',
    'stereographic projection',
    'S3',
    'S2',
    'topology',
    'linked circles',
    'mathematics education',
  ],
  openGraph: {
    title: 'Hopf Fibration Explorer - Interactive Learning',
    description: 'Explore the Hopf fibration through interactive 3D demonstrations.',
    type: 'website',
    siteName: 'MathAtlas',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Hopf Fibration Explorer - Interactive Learning',
    description: 'Visualize how every point on a sphere maps to a linked circle in 3-space.',
  },
};

export default function HopfFibrationOverview() {
  const totalDemos = getTotalHopfFibrationDemos();

  return (
    <ModuleOverviewLayout
      name="Hopf Fibration Explorer"
      route="/hopf-fibration"
      accentColor="purple"
      icon={<HopfFibrationIcon size={64} />}
      pages={HOPF_FIBRATION_PAGES}
    >
      <p className="text-lg text-foreground/80">
        Discover one of the most beautiful objects in mathematics through{' '}
        <strong>{totalDemos} interactive demonstrations</strong>. See how every
        point on a sphere corresponds to a circle in 3-space, and why every pair
        of these circles is linked.
      </p>
      <p className="text-sm text-muted-foreground mt-3">
        See also:{' '}
        <Link href="/topology" className="text-module hover:underline">
          Topology
        </Link>
        {' '}for fibrations and homotopy groups,{' '}
        <Link href="/lie-groups" className="text-rose-600 dark:text-rose-400 hover:underline">
          Lie Groups
        </Link>
        {' '}for the underlying SU(2) to S² quotient structure, and{' '}
        <Link href="/differential-geometry" className="text-teal-600 dark:text-teal-400 hover:underline">
          Differential Geometry
        </Link>
        {' '}for the smooth fiber bundle structure on S³.
      </p>
    </ModuleOverviewLayout>
  );
}
