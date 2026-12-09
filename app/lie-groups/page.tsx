import Link from 'next/link';
import { ModuleLink } from '@/components/shared/ModuleLink';
import type { Metadata } from 'next';
import {
  LIE_GROUPS_PAGES,
  getTotalLieGroupsDemos,
} from '@/lib/lie-groups-config';
import { ModuleOverviewLayout } from '@/components/shared/ModuleOverviewLayout';
import { LieGroupsIcon } from '@/components/shared/ModuleIcons';
import { moduleShareMetadata } from '@/lib/share/metadata';

export const metadata: Metadata = {
  title: 'Lie Groups & Lie Algebras | MathAtlas',
  description:
    'Interactive exploration of Lie Groups and Lie Algebras — continuous symmetry, rotations, the exponential map, root systems, and Dynkin diagrams.',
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
    >
      <p className="text-lg text-foreground/80">
        From rotation matrices to the classification of simple Lie algebras through{' '}
        <strong>{totalDemos} interactive demonstrations</strong>. Fly through SO(3),
        twist quaternion belts, build Dynkin diagrams, and see how continuous symmetry
        underpins all of modern physics.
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
        {' '}for the manifold structure that makes them smooth, and{' '}
        <ModuleLink href="/representation-theory">
          Representation Theory
        </ModuleLink>
        {' '}for the linear representations central to physics applications.
      </p>
    </ModuleOverviewLayout>
  );
}
