import React from 'react';
import { beforeAll, describe, it } from 'vitest';
import { render } from '@testing-library/react';
import { AddressDemo } from '@/components/DataStructures/Arrays/AddressDemo';
import { LayoutDemo } from '@/components/DataStructures/Arrays/LayoutDemo';
import { StrideDemo } from '@/components/DataStructures/Arrays/StrideDemo';
import { ContractDemo } from '@/components/DataStructures/Choosing/ContractDemo';
import { SegmentTreeDemo } from '@/components/DataStructures/Choosing/SegmentTreeDemo';
import { WorkloadDemo } from '@/components/DataStructures/Choosing/WorkloadDemo';
import { HeightDemo } from '@/components/DataStructures/CountingTrees/HeightDemo';
import { OrdersDemo } from '@/components/DataStructures/CountingTrees/OrdersDemo';
import { ShapesDemo } from '@/components/DataStructures/CountingTrees/ShapesDemo';
import { AccountingDemo } from '@/components/DataStructures/DynamicArrays/AccountingDemo';
import { PushDemo } from '@/components/DataStructures/DynamicArrays/PushDemo';
import { ShrinkDemo } from '@/components/DataStructures/DynamicArrays/ShrinkDemo';
import { EditGraphDemo } from '@/components/DataStructures/Graphs/EditGraphDemo';
import { MemoryDemo } from '@/components/DataStructures/Graphs/MemoryDemo';
import { WordGraphDemo } from '@/components/DataStructures/Graphs/WordGraphDemo';
import { BirthdayDemo } from '@/components/DataStructures/HashTables/BirthdayDemo';
import { HashTableDemo } from '@/components/DataStructures/HashTables/HashTableDemo';
import { LoadFactorDemo } from '@/components/DataStructures/HashTables/LoadFactorDemo';
import { BuildDemo } from '@/components/DataStructures/Heaps/BuildDemo';
import { HeapDemo } from '@/components/DataStructures/Heaps/HeapDemo';
import { HeapsortDemo } from '@/components/DataStructures/Heaps/HeapsortDemo';
import { FloydDemo } from '@/components/DataStructures/LinkedLists/FloydDemo';
import { InsertRaceDemo } from '@/components/DataStructures/LinkedLists/InsertRaceDemo';
import { ListDemo } from '@/components/DataStructures/LinkedLists/ListDemo';
import { BloomDemo } from '@/components/DataStructures/Sketches/BloomDemo';
import { BloomRateDemo } from '@/components/DataStructures/Sketches/BloomRateDemo';
import { CountMinDemo } from '@/components/DataStructures/Sketches/CountMinDemo';
import { HyperLogLogDemo } from '@/components/DataStructures/Sketches/HyperLogLogDemo';
import { BracketDemo } from '@/components/DataStructures/StacksQueues/BracketDemo';
import { RingBufferDemo } from '@/components/DataStructures/StacksQueues/RingBufferDemo';
import { UndoDemo } from '@/components/DataStructures/StacksQueues/UndoDemo';
import { BTreeDemo } from '@/components/DataStructures/Trees/BTreeDemo';
import { OrderDemo } from '@/components/DataStructures/Trees/OrderDemo';
import { SkipListDemo } from '@/components/DataStructures/Trees/SkipListDemo';
import { TraversalDemo } from '@/components/DataStructures/Trees/TraversalDemo';
import { TreeOpsDemo } from '@/components/DataStructures/Trees/TreeOpsDemo';
import { AutocompleteDemo } from '@/components/DataStructures/Tries/AutocompleteDemo';
import { SuffixDemo } from '@/components/DataStructures/Tries/SuffixDemo';
import { TrieDemo } from '@/components/DataStructures/Tries/TrieDemo';
import { ForestDemo } from '@/components/DataStructures/UnionFind/ForestDemo';
import { MazeDemo } from '@/components/DataStructures/UnionFind/MazeDemo';
import { RaceDemo } from '@/components/DataStructures/UnionFind/RaceDemo';
import { exerciseDemo, installResizeObserver } from '../computers/demoHelpers';

beforeAll(installResizeObserver);

const DEMOS: [string, React.ReactElement][] = [
  ['AddressDemo', <AddressDemo key="d" />],
  ['LayoutDemo', <LayoutDemo key="d" />],
  ['StrideDemo', <StrideDemo key="d" />],
  ['ContractDemo', <ContractDemo key="d" />],
  ['SegmentTreeDemo', <SegmentTreeDemo key="d" />],
  ['WorkloadDemo', <WorkloadDemo key="d" />],
  ['HeightDemo', <HeightDemo key="d" />],
  ['OrdersDemo', <OrdersDemo key="d" />],
  ['ShapesDemo', <ShapesDemo key="d" />],
  ['AccountingDemo', <AccountingDemo key="d" />],
  ['PushDemo', <PushDemo key="d" />],
  ['ShrinkDemo', <ShrinkDemo key="d" />],
  ['EditGraphDemo', <EditGraphDemo key="d" />],
  ['MemoryDemo', <MemoryDemo key="d" />],
  ['WordGraphDemo', <WordGraphDemo key="d" />],
  ['BirthdayDemo', <BirthdayDemo key="d" />],
  ['HashTableDemo', <HashTableDemo key="d" />],
  ['LoadFactorDemo', <LoadFactorDemo key="d" />],
  ['BuildDemo', <BuildDemo key="d" />],
  ['HeapDemo', <HeapDemo key="d" />],
  ['HeapsortDemo', <HeapsortDemo key="d" />],
  ['FloydDemo', <FloydDemo key="d" />],
  ['InsertRaceDemo', <InsertRaceDemo key="d" />],
  ['ListDemo', <ListDemo key="d" />],
  ['BloomDemo', <BloomDemo key="d" />],
  ['BloomRateDemo', <BloomRateDemo key="d" />],
  ['CountMinDemo', <CountMinDemo key="d" />],
  ['HyperLogLogDemo', <HyperLogLogDemo key="d" />],
  ['BracketDemo', <BracketDemo key="d" />],
  ['RingBufferDemo', <RingBufferDemo key="d" />],
  ['UndoDemo', <UndoDemo key="d" />],
  ['BTreeDemo', <BTreeDemo key="d" />],
  ['OrderDemo', <OrderDemo key="d" />],
  ['SkipListDemo', <SkipListDemo key="d" />],
  ['TraversalDemo', <TraversalDemo key="d" />],
  ['AutocompleteDemo', <AutocompleteDemo key="d" />],
  ['SuffixDemo', <SuffixDemo key="d" />],
  ['TrieDemo', <TrieDemo key="d" />],
  ['ForestDemo', <ForestDemo key="d" />],
  ['MazeDemo', <MazeDemo key="d" />],
  ['RaceDemo', <RaceDemo key="d" />],
  ['TreeOpsDemo as a plain tree', <TreeOpsDemo key="d" kinds={['bst']} initial={[50, 30, 70, 20]} note="note" />],
  ['TreeOpsDemo with balanced trees', <TreeOpsDemo key="d" kinds={['avl', 'llrb']} initial={[10, 20, 30, 40]} note="note" />],
];

describe('Every Data Structures demo survives its whole range of inputs', () => {
  it.each(DEMOS)('%s', (_name, demo) => {
    const { container, unmount } = render(demo);
    exerciseDemo(container);
    unmount();
  });
});
