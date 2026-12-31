import Link from 'next/link';
import { ModuleLink } from '@/components/shared/ModuleLink';
import type { Metadata } from 'next';
import {
  LIE_GROUPS_PAGES,
  getTotalLieGroupsDemos,
} from '@/lib/lie-groups-config';
import { ModuleOverviewLayout } from '@/components/shared/ModuleOverviewLayout';
import { LieGroupsRoom } from '@/components/LieGroups/Room/LieGroupsRoom';
import { LieGroupsIcon } from '@/components/shared/ModuleIcons';
import { moduleSearchTitle, moduleShareMetadata } from '@/lib/share/metadata';

export const metadata: Metadata = {
  title: moduleSearchTitle('lie-groups'),
  description:
    'Rotate a 3D object and compose rotations in different orders. Connect continuous symmetries to matrices, Lie algebras and the exponential map.',
  keywords: [
    'Lie groups',
    'Lie algebras',
    'SO(3)',
    'SU(2)',
    'quaternions',
    'root systems',
    'Dynkin diagrams',
    'exponential map',
    'rotations',
    'mathematics education',
  ],
  ...moduleShareMetadata('lie-groups'),
};

export default function LieGroupsOverview() {
  const totalDemos = getTotalLieGroupsDemos();

  return (
    <ModuleOverviewLayout
      name="Lie Groups & Lie Algebras"
      route="/lie-groups"
      accentColor="rose"
      icon={<LieGroupsIcon size={64} />}
      pages={LIE_GROUPS_PAGES}
      room={<LieGroupsRoom />}
    >
      <p className="text-lg text-foreground/80">
        {metadata.description}
        <strong className="mt-2 block text-base text-module">{totalDemos} interactive demos</strong>
      </p>
      <p className="text-sm text-muted-foreground mt-3">
        See also:{' '}
        <Link href="/group-theory" className="text-teal-600 dark:text-teal-400 hover:underline">
          Group Theory
        </Link>
        {' '}for the abstract group axioms that Lie groups satisfy,{' '}
        <Link href="/differential-geometry" className="text-teal-600 dark:text-teal-400 hover:underline">
          Differential Geometry
        </Link>
        {' '}for the manifold structure that makes them smooth,{' '}
        <ModuleLink href="/number-systems">Number Systems</ModuleLink> for quaternions and the rotations they describe, and{' '}
        <ModuleLink href="/representation-theory">
          Representation Theory
        </ModuleLink>
        {' '}for the linear representations central to physics applications.
      </p>
    </ModuleOverviewLayout>
  );
}
