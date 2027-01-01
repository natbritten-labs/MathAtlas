import Link from 'next/link';
import type { Metadata } from 'next';
import { SIMPLE_GROUPS_PAGES, getTotalSimpleGroupsDemos } from '@/lib/simple-groups-config';
import { SimpleGroupsRoom } from '@/components/SimpleGroups/Room/SimpleGroupsRoom';
import { ModuleOverviewLayout } from '@/components/shared/ModuleOverviewLayout';
import { SimpleGroupsIcon } from '@/components/shared/ModuleIcons';
import { moduleSearchTitle, moduleShareMetadata } from '@/lib/share/metadata';

export const metadata: Metadata = {
  title: moduleSearchTitle('simple-groups'),
  description:
    'Explore the building blocks of finite groups, from cyclic groups of prime order to the Monster. See how the families fit into the classification.',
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
      room={<SimpleGroupsRoom />}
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
