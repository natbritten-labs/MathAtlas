import React from 'react';
import Link from 'next/link';
import { ModuleLink } from '@/components/shared/ModuleLink';
import type { Metadata } from 'next';
import { SET_THEORY_PAGES, getTotalSetTheoryDemos } from '@/lib/set-theory-config';
import { ModuleOverviewLayout } from '@/components/shared/ModuleOverviewLayout';
import { SetTheoryIcon } from '@/components/shared/ModuleIcons';
import { SetTheoryRoom } from '@/components/SetTheory/Room/SetTheoryRoom';
import { moduleSearchTitle, moduleShareMetadata } from '@/lib/share/metadata';

export const metadata: Metadata = {
  title: moduleSearchTitle('set-theory'),
  description:
    'Match elements of two sets, compare different sizes of infinity and explore partial orders with Hasse diagrams. Follow Cantor’s diagonal argument.',
  keywords: [
    'set theory',
    'sets',
    'Venn diagrams',
    'relations',
    'functions',
    'injective',
    'surjective',
    'bijective',
    'injection',
    'surjection',
    'bijection',
    'inverse functions',
    'equivalence relations',
    'partial orders',
    'Hasse diagrams',
    'cardinality',
    'countable sets',
    'Cantor’s diagonal argument',
    'Schröder–Bernstein theorem',
    'ZFC axioms',
    'ordinals',
    'Goodstein sequences',
    'continuum hypothesis',
    'axiom of choice',
  ],
  ...moduleShareMetadata('set-theory'),
};

export default function SetTheoryOverview() {
  const totalDemos = getTotalSetTheoryDemos();

  return (
    <ModuleOverviewLayout
      name="Set Theory"
      route="/set-theory"
      accentColor="blue"
      icon={<SetTheoryIcon size={64} />}
      pages={SET_THEORY_PAGES}
      room={<SetTheoryRoom />}
    >
      <p className="text-lg text-foreground/80">
        A set is a collection of things, and a function is a rule pairing the things in one set with the
        things in another. From those two ideas comes almost the whole language of mathematics: what it
        means for two collections to be the same size, how to glue things together and split them apart,
        how to put things in order. Followed far enough, the same ideas show that some infinities are
        bigger than others, that you can keep counting after infinity, and that a few innocent-looking
        axioms decide what mathematics can prove. This module builds it up through{' '}
        <strong>{totalDemos} interactive demonstrations</strong>, each one computing on your own examples:
        shade Venn regions, draw arrows between sets and watch them classified as injective, surjective or
        bijective, build partitions and Hasse diagrams, pair the rationals with the counting numbers, run
        Cantor’s diagonal argument, follow Schröder–Bernstein chains, build numbers out of the empty set,
        and watch a Goodstein sequence climb to astronomical heights before falling to zero.
      </p>
      <p className="text-sm text-muted-foreground mt-3">
        See also:{' '}
        <Link href="/logic" className="text-blue-600 dark:text-blue-400 hover:underline">
          Logic
        </Link>
        {' '}for the formal language the axioms are written in,{' '}
        <ModuleLink href="/proof-techniques">Proof Techniques</ModuleLink>
        {' '}for proving a function injective or a set countable,{' '}
        <Link href="/combinatorics" className="text-orange-600 dark:text-orange-400 hover:underline">
          Combinatorics
        </Link>
        {' '}for counting finite sets,{' '}
        <Link href="/group-theory" className="text-teal-600 dark:text-teal-400 hover:underline">
          Group Theory
        </Link>
        {' '}for bijections that compose into symmetries,{' '}
        <Link href="/model-theory" className="text-emerald-600 dark:text-emerald-400 hover:underline">
          Model Theory
        </Link>
        {' '}for infinite structures and their sizes,{' '}
        <ModuleLink href="/number-systems">Number Systems</ModuleLink> for building every number out of sets, and{' '}
        <Link href="/category-theory" className="text-indigo-600 dark:text-indigo-400 hover:underline">
          Category Theory
        </Link>
        {' '}for sets and functions as one example of a category.
      </p>
    </ModuleOverviewLayout>
  );
}
