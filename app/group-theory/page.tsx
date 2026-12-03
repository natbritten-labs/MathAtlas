import Link from 'next/link';
import type { Metadata } from 'next';
import { moduleCountsText } from '@/lib/modules';
import {
  GROUP_THEORY_PAGES,
} from '@/lib/group-theory-config';
import { ModuleOverviewLayout } from '@/components/shared/ModuleOverviewLayout';
import { GroupTheoryIcon } from '@/components/shared/ModuleIcons';

export const metadata: Metadata = {
  title: 'Group Theory | MathAtlas',
  description:
    `Interactive exploration of group theory through symmetry, Cayley diagrams, color-coded multiplication tables, and animated quotient collapses. ${moduleCountsText('group-theory')}.`,
  keywords: [
    'group theory',
    'visual group theory',
    'symmetry',
    'cayley diagram',
    'dihedral group',
    'abstract algebra',
    'mathematics education',
  ],
  openGraph: {
    title: 'Group Theory - Interactive Learning',
    description:
      `Explore group theory visually through ${moduleCountsText('group-theory')}. Symmetry of shapes, Cayley diagrams, and animated quotient collapses.`,
    type: 'website',
    siteName: 'MathAtlas',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Group Theory - Interactive Learning',
    description:
      'Master group theory through visualization: symmetry, Cayley diagrams, multiplication tables, and the group zoo.',
  },
};

export default function GroupTheoryOverview() {
  return (
    <ModuleOverviewLayout
      name="Group Theory"
      route="/group-theory"
      accentColor="teal"
      icon={<GroupTheoryIcon size={64} />}
      pages={GROUP_THEORY_PAGES}
    >
      <p className="text-sm text-muted-foreground mt-3">
        See also:{' '}
        <Link href="/symmetry" className="text-cyan-600 dark:text-cyan-400 hover:underline">
          Symmetry
        </Link>
        {' '}for the visual geometric symmetries that motivated the abstraction,{' '}
        <Link href="/representation-theory" className="text-rose-600 dark:text-rose-400 hover:underline">
          Representation Theory
        </Link>
        {' '}for groups acting on vector spaces, and{' '}
        <Link href="/lie-groups" className="text-rose-600 dark:text-rose-400 hover:underline">
          Lie Groups
        </Link>
        {' '}for the continuous version where group elements form a manifold.
      </p>
    </ModuleOverviewLayout>
  );
}
