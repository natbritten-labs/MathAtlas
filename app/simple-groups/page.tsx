import Link from 'next/link';
import type { Metadata } from 'next';
import { moduleCountsText } from '@/lib/modules';
import { SIMPLE_GROUPS_PAGES, getTotalSimpleGroupsDemos } from '@/lib/simple-groups-config';
import { ModuleOverviewLayout } from '@/components/shared/ModuleOverviewLayout';
import { SimpleGroupsIcon } from '@/components/shared/ModuleIcons';
import { moduleShareMetadata } from '@/lib/share/metadata';

export const metadata: Metadata = {
  title: 'Classification of Finite Simple Groups | MathAtlas',
  description:
    `Interactive exploration of the Classification of Finite Simple Groups — the enormous theorem. Cyclic groups, alternating groups, groups of Lie type, sporadic groups, and Monstrous Moonshine in ${moduleCountsText('simple-groups')}.`,
  keywords: [
    'finite simple groups',
    'classification theorem',
    'enormous theorem',
    'sporadic groups',
    'monster group',
    'moonshine',
    'alternating groups',
    'groups of lie type',
    'mathematics education',
  ],
  ...moduleShareMetadata('simple-groups'),
};

export default function SimpleGroupsOverview() {
  const totalDemos = getTotalSimpleGroupsDemos();

  return (
    <ModuleOverviewLayout
      name="Classification of Finite Simple Groups"
      route="/simple-groups"
      accentColor="amber"
      icon={<SimpleGroupsIcon size={64} />}
      pages={SIMPLE_GROUPS_PAGES}
    >
      <p className="text-lg text-foreground/80">
        The &quot;enormous theorem&quot; — one of the greatest achievements in the history of
        mathematics. Over 50 years, more than 100 mathematicians produced a proof spanning
        tens of thousands of pages to answer a single question: what are all the finite
        simple groups? Explore the answer through{' '}
        <strong>{totalDemos} interactive demonstrations</strong>, from the prime-order
        cyclic groups to the Monster and its mysterious moonshine connections.
      </p>
      <p className="text-sm text-muted-foreground mt-3">
        See also:{' '}
        <Link href="/group-theory" className="text-teal-600 dark:text-teal-400 hover:underline">
          Group Theory
        </Link>
        {' '}for the foundational axioms and structure these groups inherit,{' '}
        <Link href="/representation-theory" className="text-rose-600 dark:text-rose-400 hover:underline">
          Representation Theory
        </Link>
        {' '}for the irreducible representations of simple groups, and{' '}
        <Link href="/lie-groups" className="text-rose-600 dark:text-rose-400 hover:underline">
          Lie Groups
        </Link>
        {' '}for the infinite families of groups of Lie type.
      </p>
    </ModuleOverviewLayout>
  );
}
