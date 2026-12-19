import React from 'react';
import { beforeAll, describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { HeapDemo } from '@/components/DataStructures/Heaps/HeapDemo';
import { HeapsortDemo } from '@/components/DataStructures/Heaps/HeapsortDemo';
import { TrieDemo } from '@/components/DataStructures/Tries/TrieDemo';
import { SuffixDemo } from '@/components/DataStructures/Tries/SuffixDemo';
import { OrdersDemo } from '@/components/DataStructures/CountingTrees/OrdersDemo';
import { ForestDemo } from '@/components/DataStructures/UnionFind/ForestDemo';
import { MazeDemo } from '@/components/DataStructures/UnionFind/MazeDemo';
import { BloomDemo } from '@/components/DataStructures/Sketches/BloomDemo';
import { EditGraphDemo } from '@/components/DataStructures/Graphs/EditGraphDemo';
import { WorkloadDemo } from '@/components/DataStructures/Choosing/WorkloadDemo';
import { ContractDemo } from '@/components/DataStructures/Choosing/ContractDemo';
import { SegmentTreeDemo } from '@/components/DataStructures/Choosing/SegmentTreeDemo';
import { BTreeDemo } from '@/components/DataStructures/Trees/BTreeDemo';
import { MemoryDemo } from '@/components/DataStructures/Graphs/MemoryDemo';
import { RingBufferDemo } from '@/components/DataStructures/StacksQueues/RingBufferDemo';
import { SkipListDemo } from '@/components/DataStructures/Trees/SkipListDemo';
import { installResizeObserver } from '../computers/demoHelpers';

beforeAll(installResizeObserver);

const click = (text: string) => fireEvent.click(screen.getByText(text));
const type = (label: RegExp, value: string) => fireEvent.change(screen.getByRole('textbox', { name: label }), { target: { value } });

describe('What the Data Structures demos say', () => {
  it('HeapDemo steps a push to the root and a pop', () => {
    const { container } = render(<HeapDemo />);
    click('Push');
    click('Finish');
    expect(container.textContent).toMatch(/Done: 3 comparisons, 3 swaps/);
    click('Pop minimum');
    click('Step');
    expect(container.textContent).toMatch(/Take the minimum 5 from the root/);
  });

  it('HeapsortDemo finishes sorted', () => {
    const { container } = render(<HeapsortDemo />);
    click('Finish');
    expect(container.textContent).toMatch(/Sorted in \d+ comparisons/);
  });

  it('BTreeDemo inserts a key, refuses it twice, and deletes it', () => {
    const { container } = render(<BTreeDemo />);
    click('Insert');
    click('Finish');
    expect(container.textContent).toMatch(/Inserted with \d+ split/);
    click('Insert');
    click('Finish');
    expect(container.textContent).toMatch(/already in the tree/);
    click('Delete');
    click('Finish');
    expect(container.textContent).toMatch(/Deleted/);
    click('Delete');
    click('Finish');
    expect(container.textContent).toMatch(/35 is not in the tree/);
  });

  it('RingBufferDemo counts each end as it wraps', () => {
    const { container } = render(<RingBufferDemo />);
    for (let i = 0; i < 8; i++) click('Add to back');
    expect(container.textContent).toMatch(/0times an end wrapped/);
    for (let i = 0; i < 8; i++) click('Remove from front');
    expect(container.textContent).toMatch(/1times an end wrapped/);
    click('Add to back');
    expect(container.textContent).toMatch(/2times an end wrapped/);
  });

  it('MemoryDemo never prints an exponent', () => {
    const { container } = render(<MemoryDemo />);
    for (const b of screen.getAllByRole('button')) {
      fireEvent.click(b);
      expect(container.textContent).not.toMatch(/\de[+-]\d/);
    }
  });

  it('SkipListDemo inserts, finds and deletes', () => {
    const { container } = render(<SkipListDemo />);
    expect(container.textContent).toMatch(/50 is absent/);
    click('Insert');
    expect(container.textContent).toMatch(/Inserted 50/);
    type(/Key to search/, '50 ');
    expect(container.textContent).toMatch(/Found in/);
    click('Delete');
    expect(container.textContent).toMatch(/50 is absent/);
  });

  it('TrieDemo tells words, prefixes and strangers apart', () => {
    const { container } = render(<TrieDemo />);
    expect(container.textContent).toMatch(/“car” is a stored word, found in 3 steps.*3 longer words begin with it/);
    type(/Look up/, 'ca');
    expect(container.textContent).toMatch(/not a stored word/);
    type(/Look up/, 'dig');
    expect(container.textContent).toMatch(/stops after “d”: no branch for “i”/);
  });

  it('SuffixDemo finds overlapping occurrences', () => {
    const { container } = render(<SuffixDemo />);
    expect(container.textContent).toMatch(/“ana” begins 3 suffixes/);
    type(/Find/, 'zebra');
    expect(container.textContent).toMatch(/does not occur/);
  });

  it('OrdersDemo counts the orders that build a shape', () => {
    const { container } = render(<OrdersDemo />);
    expect(container.textContent).toMatch(/builds this shape, and so do 2 others/);
    type(/insertion order/, '1 2 3 4');
    expect(container.textContent).toMatch(/Only one of the 24 orders/);
  });

  it('ForestDemo compresses the path of a find', () => {
    const { container } = render(<ForestDemo />);
    click('Chain of unions');
    click('Find first');
    expect(container.textContent).toMatch(/Find 0 followed 13 pointers to the root 13/);
    fireEvent.click(screen.getByText('Path compression'));
    expect(container.textContent).toMatch(/to the root 13, which names its set/);
  });

  it('MazeDemo ends with a tree', () => {
    const { container } = render(<MazeDemo />);
    click('Finish');
    expect(container.textContent).toMatch(/191 opened, exactly one fewer than the number of cells/);
  });

  it('BloomDemo finds a false positive', () => {
    const { container } = render(<BloomDemo />);
    click('Find a false positive');
    expect(container.textContent).toMatch(/A false positive\. “\w+” was never stored/);
  });

  it('EditGraphDemo counts list reads and toggles an edge', () => {
    const { container } = render(<EditGraphDemo />);
    expect(container.textContent).toMatch(/Is C joined to D\? The matrix answers from one cell: yes\. The lists read 3 entries of C’s list/);
    fireEvent.click(screen.getByText(/Remove edge/));
    expect(container.textContent).toMatch(/Is C joined to D\? The matrix answers from one cell: no/);
  });

  it('WorkloadDemo picks the structure each preset is known for', () => {
    const { container } = render(<WorkloadDemo />);
    expect(container.textContent).toMatch(/Balanced tree \(AVL\) wins/);
    click('Spell checker');
    expect(container.textContent).toMatch(/Hash table wins/);
    click('Event queue');
    expect(container.textContent).toMatch(/Binary heap wins/);
    click('Log file');
    expect(container.textContent).toMatch(/Unsorted array and Linked list tie/);
  });

  it('ContractDemo catches the buggy queue and passes the others', () => {
    const { container } = render(<ContractDemo />);
    fireEvent.click(screen.getByText(/Test on/));
    expect(container.textContent).toMatch(/every answer matched/);
    click('Queue: a buggy one');
    fireEvent.click(screen.getByText(/Test on/));
    expect(container.textContent).toMatch(/The test found a sequence that breaks the contract/);
  });

  it('SegmentTreeDemo is right for sums and wrong for subtraction', () => {
    const { container } = render(<SegmentTreeDemo />);
    expect(container.textContent).toMatch(/splits into 4 stored blocks/);
    click('Subtract');
    expect(container.textContent).toMatch(/Wrong\. Subtraction is not associative/);
  });
});
