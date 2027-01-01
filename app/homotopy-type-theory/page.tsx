import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import {
  HOMOTOPY_TYPE_THEORY_PAGES,
  getTotalHomotopyTypeTheoryDemos,
} from '@/lib/homotopy-type-theory-config';
import { ModuleOverviewLayout } from '@/components/shared/ModuleOverviewLayout';
import { HomotopyTypeTheoryRoom } from '@/components/HomotopyTypeTheory/Room/HomotopyTypeTheoryRoom';
import { HomotopyTypeTheoryIcon } from '@/components/shared/ModuleIcons';
import { moduleSearchTitle, moduleShareMetadata } from '@/lib/share/metadata';

export const metadata: Metadata = {
  title: moduleSearchTitle('homotopy-type-theory'),
  description:
    'Treat a proof of equality as a path and compare different paths between the same points. Explore type theory through circles, loops and spaces.',
  keywords: [
    'homotopy type theory',
    'univalent foundations',
    'univalence axiom',
    'type theory',
    'path induction',
    'higher inductive types',
    'fundamental group',
    'winding number',
    'homotopy groups of spheres',
    'voevodsky',
    'surreal numbers',
    'foundations of mathematics',
    'mathematics education',
  ],
  ...moduleShareMetadata('homotopy-type-theory'),
};

export default function HomotopyTypeTheoryOverview() {
  const totalDemos = getTotalHomotopyTypeTheoryDemos();

  return (
    <ModuleOverviewLayout
      name="Homotopy Type Theory"
      route="/homotopy-type-theory"
      accentColor="violet"
      icon={<HomotopyTypeTheoryIcon size={64} />}
      pages={HOMOTOPY_TYPE_THEORY_PAGES}
      room={<HomotopyTypeTheoryRoom />}
    >
      <p className="text-lg text-foreground/80">
        The foundations of mathematics, rebuilt out of paths —{' '}
        <strong>{totalDemos} interactive demonstrations</strong> of the young
        field where logic and topology turn out to be the same subject. A
        proof of equality becomes a path, a type family becomes a fibration,
        Voevodsky&rsquo;s univalence axiom makes isomorphic structures
        literally equal, and a circle is defined by one point and one loop.
        Every idea is shown geometry-first, with the formal type theory one
        toggle away.
      </p>
      <p className="text-sm text-muted-foreground mt-3">
        See also:{' '}
        <Link href="/topology" className="text-purple-600 dark:text-purple-400 hover:underline">
          Topology
        </Link>
        {' '}for the classical theory of spaces and deformations,{' '}
        <Link href="/algebraic-topology" className="text-rose-600 dark:text-rose-400 hover:underline">
          Algebraic Topology
        </Link>
        {' '}for fundamental groups and homology the traditional way,{' '}
        <Link href="/hopf-fibration" className="text-purple-600 dark:text-purple-400 hover:underline">
          Hopf Fibration
        </Link>
        {' '}for a deep dive into the fibration that appears in our sphere
        table,{' '}
        <Link href="/category-theory" className="text-indigo-600 dark:text-indigo-400 hover:underline">
          Category Theory
        </Link>
        {' '}for the language of universal properties, and{' '}
        <Link href="/logic" className="text-blue-600 dark:text-blue-400 hover:underline">
          Mathematical Logic
        </Link>
        {' '}for the proof theory this field grew out of.
      </p>
    </ModuleOverviewLayout>
  );
}
