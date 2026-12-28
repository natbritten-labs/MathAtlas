import Link from 'next/link';
import { ModuleLink } from '@/components/shared/ModuleLink';
import type { Metadata } from 'next';
import {
  HOPF_FIBRATION_PAGES,
  getTotalHopfFibrationDemos,
} from '@/lib/hopf-fibration-config';
import { ModuleOverviewLayout } from '@/components/shared/ModuleOverviewLayout';
import { HopfRoom } from '@/components/HopfFibration/HopfRoom/HopfRoom';
import { HopfFibrationIcon } from '@/components/shared/ModuleIcons';
import { moduleSearchTitle, moduleShareMetadata } from '@/lib/share/metadata';

export const metadata: Metadata = {
  title: moduleSearchTitle('hopf-fibration'),
  description:
    'Choose points on a sphere and see their corresponding circles link in 3D. Explore the Hopf fibration through stereographic projection.',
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
  ...moduleShareMetadata('hopf-fibration'),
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
      room={<HopfRoom />}
    >
      <p className="text-lg text-foreground/80">
        {metadata.description}
        <strong className="mt-2 block text-base text-module">{totalDemos} interactive demos</strong>
      </p>
      <p className="text-sm text-muted-foreground mt-3">
        See also:{' '}
        <ModuleLink href="/topology">
          Topology
        </ModuleLink>
        {' '}for homotopy and the fundamental group,{' '}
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
