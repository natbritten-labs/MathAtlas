'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, OptionGroup } from '@/components/shared/DemoControls';
import { StepControls } from '@/components/Algorithms/shared/StepControls';
import { useStepper } from '@/components/Algorithms/shared/useStepper';
import { seededRng } from '@/lib/algorithms/core/random';
import { build, layout, traverse, type Traversal } from '@/lib/data-structures/trees';
import { Cells } from '../shared/Cells';
import { TreeView } from '../shared/TreeView';
import { INK } from '../shared/palette';

const ABOUT: Record<Traversal, string> = {
  in: 'In-order visits the left subtree, then the node, then the right subtree. In a search tree that is sorted order, always.',
  pre: 'Pre-order visits a node before its subtrees. Inserting keys in this order into an empty tree rebuilds exactly the same tree: it is how trees are saved and copied.',
  post: 'Post-order visits a node after both subtrees, so children come before parents: the order for freeing a tree’s memory, or adding up subtree sizes.',
  level: 'Level order visits the tree row by row, using a queue: breadth-first search on a tree.',
};

/** Walk a search tree four ways. In-order comes out sorted, which is the whole point of a search tree. */
export function TraversalDemo() {
  const [seed, setSeed] = useState(3);
  const [kind, setKind] = useState<Traversal>('in');
  const root = useMemo(() => {
    const rng = seededRng(seed);
    const keys = new Set<number>();
    while (keys.size < 11) keys.add(1 + Math.floor(rng() * 89));
    return build('bst', [...keys]);
  }, [seed]);
  const order = useMemo(() => traverse(root, kind), [root, kind]);
  const nodes = useMemo(() => layout(root), [root]);
  const ref = useRef<HTMLDivElement>(null);
  const run = useMemo(() => ({ order }), [order]);
  const stepper = useStepper(ref, order.length, run, 2);
  const k = stepper.step;
  const visited = new Set(order.slice(0, k));
  const sorted = order.every((x, i) => i === 0 || order[i - 1] < x);
  return (
    <DemoFrame>
      <div ref={ref} className="space-y-2 p-2" style={{ background: INK.background }}>
        <TreeView nodes={nodes} label="A binary search tree being traversed" fill={(x) => (x.key === order[k - 1] ? INK.current : visited.has(x.key) ? INK.done : INK.item)} minHeight={180} />
        <Cells cells={order.map((x, i) => ({ text: i < k ? String(x) : '', fill: i < k ? (i === k - 1 ? INK.current : INK.done) : INK.empty }))} label="Keys in the order visited" indexLabel={null} minCell={28} maxCell={38} />
      </div>
      <DemoControls>
        <OptionGroup
          aria-label="Traversal"
          value={kind}
          onValueChange={setKind}
          options={[
            { value: 'in', label: 'In-order' },
            { value: 'pre', label: 'Pre-order' },
            { value: 'post', label: 'Post-order' },
            { value: 'level', label: 'Level order' },
          ]}
        />
        <StepControls stepper={stepper} label="visits" />
        <ActionButton onClick={() => setSeed((s) => s + 1)}>New tree</ActionButton>
        <DemoCallout>
          {ABOUT[kind]} {stepper.finished ? (sorted ? 'The output is sorted.' : 'The output is not sorted.') : ''}
        </DemoCallout>
        <DemoNote>Yellow: the node visited now. Green: already visited. Each traversal touches every node once, so all four take time proportional to n.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
