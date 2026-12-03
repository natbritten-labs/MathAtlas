import Link from 'next/link';
import type { Metadata } from 'next';
import {
  LIE_GROUPS_PAGES,
  getTotalLieGroupsDemos,
} from '@/lib/lie-groups-config';
import { ModuleOverviewLayout } from '@/components/shared/ModuleOverviewLayout';
import { LieGroupsIcon } from '@/components/shared/ModuleIcons';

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
  openGraph: {
    title: 'Lie Groups & Lie Algebras - Interactive Learning',
    description:
      'Explore continuous symmetry through interactive 3D visualizations, the belt trick, root systems, and Dynkin diagrams.',
    type: 'website',
    siteName: 'MathAtlas',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Lie Groups & Lie Algebras - Interactive Learning',
    description:
      'Fly through SO(3), twist quaternion belts, and classify Lie algebras — all in your browser.',
  },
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
        <Link href="/representation-theory" className="text-module hover:underline">
          Representation Theory
        </Link>
        {' '}for the linear representations central to physics applications.
      </p>
    </ModuleOverviewLayout>
  );
}
