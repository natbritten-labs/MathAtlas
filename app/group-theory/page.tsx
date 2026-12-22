import Link from 'next/link';
import { moduleCountsText } from '@/lib/modules';
import type { Metadata } from 'next';
import {
  GROUP_THEORY_PAGES,
} from '@/lib/group-theory-config';
import { ModuleOverviewLayout } from '@/components/shared/ModuleOverviewLayout';
import { GroupTheoryIcon } from '@/components/shared/ModuleIcons';
import { moduleSearchTitle, moduleShareMetadata } from '@/lib/share/metadata';

export const metadata: Metadata = {
  title: moduleSearchTitle('group-theory'),
  description:
    'Rotate and reflect a polygon, then follow those moves on a Cayley diagram. See how a multiplication table records the same symmetries.',
  keywords: [
    'group theory',
    'visual group theory',
    'symmetry',
    'cayley diagram',
    'dihedral group',
    'abstract algebra',
    'mathematics education',
  ],
  ...moduleShareMetadata('group-theory'),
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
      <p className="text-lg text-foreground/80">
        {metadata.description}
        <strong className="mt-2 block text-base text-module">{moduleCountsText('group-theory')}</strong>
      </p>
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
