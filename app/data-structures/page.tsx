import type { Metadata } from 'next';
import Link from 'next/link';
import { DataStructuresRoom } from '@/components/DataStructures/Room/DataStructuresRoom';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ModuleOverviewLayout } from '@/components/shared/ModuleOverviewLayout';
import { DataStructuresIcon } from '@/components/shared/ModuleIcons';
import { DATA_STRUCTURES_PAGES } from '@/lib/data-structures-config';
import { demoCount, getModule } from '@/lib/modules';
import { moduleSearchTitle, moduleShareMetadata } from '@/lib/share/metadata';

export const metadata: Metadata = {
  title: moduleSearchTitle('data-structures'),
  description:
    'Insert keys into a tree, follow a hash table lookup and watch an array resize. Compare the costs of searching, storing and updating data.',
  keywords: [
    'data structures',
    'arrays',
    'cache locality',
    'dynamic array',
    'amortised analysis',
    'potential method',
    'linked list',
    'Floyd cycle detection',
    'stack',
    'queue',
    'ring buffer',
    'hash table',
    'linear probing',
    'load factor',
    'birthday paradox',
    'binary search tree',
    'AVL tree',
    'red–black tree',
    'B-tree',
    'skip list',
    'binary heap',
    'priority queue',
    'heapsort',
    'trie',
    'suffix array',
    'Catalan numbers',
    'union–find',
    'inverse Ackermann function',
    'Bloom filter',
    'count–min sketch',
    'HyperLogLog',
    'adjacency list',
    'segment tree',
  ],
  ...moduleShareMetadata('data-structures'),
};

export default function DataStructuresOverview() {
  return (
    <ModuleOverviewLayout name="Data Structures" route="/data-structures" accentColor="cyan" icon={<DataStructuresIcon size={64} />} pages={DATA_STRUCTURES_PAGES} room={<DataStructuresRoom />}>
      <p className="text-lg text-foreground/80">
        A data structure is a way of arranging data in memory so that the operations you need are fast. This module builds the standard ones and runs them: across{' '}
        <strong>{demoCount(getModule('data-structures'))} interactive demonstrations</strong>, every structure is drawn live as you insert, delete and search, and every probe,
        comparison, copy and pointer hop is counted. You will see why a hash table lookup takes constant time on average and how an adversary can make it slow, why a heap is the
        right shape for a priority queue, how rotations keep a tree balanced, why a growing array that copies everything is still fast, and how a few kilobytes can count a
        million distinct things. <Link href="/data-structures/choosing-a-structure" className="text-module hover:underline">Choosing a Structure</Link> runs them side by side on the same work.
      </p>
      <p className="mt-3 text-sm text-muted-foreground">
        See also: <ModuleLink href="/algorithms">Algorithms</ModuleLink> for the searching, sorting and graph algorithms these structures serve,{' '}
        <ModuleLink href="/how-computers-work">How Computers Work</ModuleLink> for the memory and caches they live in,{' '}
        <ModuleLink href="/theory-of-computation">Theory of Computation</ModuleLink> for stacks as the memory of a machine,{' '}
        <ModuleLink href="/combinatorics">Combinatorics</ModuleLink> for the Catalan numbers that count tree shapes,{' '}
        <ModuleLink href="/graph-theory">Graph Theory</ModuleLink> for the graphs stored in adjacency lists,{' '}
        <ModuleLink href="/probability">Probability</ModuleLink> for the birthday problem behind hashing and sketches, and{' '}
        <ModuleLink href="/cryptography">Cryptography</ModuleLink> for hash functions built to resist attackers.
      </p>
    </ModuleOverviewLayout>
  );
}
