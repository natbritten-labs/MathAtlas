'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { TextField } from '@/components/Algorithms/shared/TextField';
import { StepControls } from '@/components/Algorithms/shared/StepControls';
import { useStepper } from '@/components/Algorithms/shared/useStepper';
import { seededRng } from '@/lib/algorithms/core/random';
import { blackHeightOf, build, height, insert, isAvl, layout, llrbViolations, remove, search, size, type Frame, type TreeKind, type TreeNode } from '@/lib/data-structures/trees';
import { TreeView } from '../shared/TreeView';
import { INK } from '../shared/palette';
import { parseWhole } from '../shared/parse';

const MAX_NODES = 40;
const KIND_LABEL: Record<TreeKind, string> = { bst: 'Plain BST', avl: 'AVL', llrb: 'Red–black' };

/**
 * Insert, search and delete in a binary search tree of the chosen kind, stepping through every
 * comparison, rotation and recolouring. Tap a node to put its key in the box.
 */
export function TreeOpsDemo({ kinds, initial, note }: { kinds: readonly TreeKind[]; initial: readonly number[]; note: React.ReactNode }) {
  const [kind, setKind] = useState<TreeKind>(kinds[0]);
  const [root, setRoot] = useState<TreeNode | null>(() => build(kinds[0], initial));
  const [frames, setFrames] = useState<Frame[] | null>(null);
  const [before, setBefore] = useState<TreeNode | null>(null);
  const [opInfo, setOpInfo] = useState<{ op: string; comparisons: number; rotations: number } | null>(null);
  const [keyText, setKeyText] = useState('42');
  const [seed, setSeed] = useState(1);
  const key = parseWhole(keyText, 0, 999);
  const ref = useRef<HTMLDivElement>(null);
  const stepper = useStepper(ref, frames ? frames.length : 0, frames, 2);
  const k = stepper.step;
  const frame = frames && k > 0 ? frames[k - 1] : null;
  const shown = frame ? frame.root : frames ? before : root;
  const nodes = useMemo(() => layout(shown), [shown]);
  const focus = new Set(frame?.focus ?? []);
  const n = size(root);
  const switchKind = (next: TreeKind) => {
    setKind(next);
    const keys = layout(root).map((x) => x.key);
    setRoot(build(next, keys));
    setFrames(null);
    setOpInfo(null);
  };
  const apply = (op: 'insert' | 'search' | 'delete') => {
    if (key === null) return;
    if (op === 'insert' && n >= MAX_NODES && !search(root, key, false).found) return;
    const r = op === 'insert' ? insert(kind, root, key) : op === 'delete' ? remove(kind, root, key) : { ...search(root, key), root, comparisons: search(root, key, false).path.length, rotations: 0, changed: false };
    setBefore(root);
    setFrames(r.frames.length ? r.frames : null);
    setOpInfo({ op, comparisons: r.comparisons, rotations: r.rotations });
    setRoot(r.root);
    stepper.setStep(0);
  };
  const randomTree = () => {
    const rng = seededRng(seed * 7 + 1);
    const keys = new Set<number>();
    while (keys.size < 12) keys.add(Math.floor(rng() * 99) + 1);
    setSeed((s) => s + 1);
    setRoot(build(kind, [...keys]));
    setFrames(null);
    setOpInfo(null);
  };
  const fill = (x: { key: number; red: boolean }) => {
    if (focus.has(x.key)) return frame?.kind === 'rotate' || frame?.kind === 'flip' ? INK.moving : frame?.kind === 'found' || frame?.kind === 'insert' ? INK.done : INK.current;
    if (kind === 'llrb') return x.red ? INK.red : INK.item;
    return INK.item;
  };
  const edge = (child: { red: boolean }) => (kind === 'llrb' && child.red ? INK.red : INK.axis);
  const caption = kind === 'avl' ? (x: { balance: number }) => (x.balance === 0 ? null : x.balance > 0 ? `+${x.balance}` : String(x.balance)) : undefined;
  const violations = kind === 'llrb' ? llrbViolations(shown) : [];
  let callout: React.ReactNode;
  if (frame) callout = frame.note;
  else if (frames && opInfo) callout = `Press Step to watch the ${opInfo.op} of ${key} one move at a time, or Finish to jump to the result.`;
  else callout = note;
  if (stepper.finished && opInfo && frames) {
    const h = height(root);
    callout = `${frames[frames.length - 1].note} ${opInfo.comparisons} comparison${opInfo.comparisons === 1 ? '' : 's'}; the tree now has ${size(root)} keys and height ${h}.`;
  }
  return (
    <DemoFrame>
      <div ref={ref} style={{ background: INK.background }}>
        <TreeView
          nodes={nodes}
          fill={fill}
          edge={edge}
          caption={caption}
          onNodeClick={(x) => setKeyText(String(x))}
          label={`${kind === 'avl' ? 'An' : 'A'} ${KIND_LABEL[kind]} tree holding ${n} keys`}
          rowHeight={42}
          minHeight={200}
        />
      </div>
      <DemoControls>
        {kinds.length > 1 && <OptionGroup aria-label="Kind of tree" value={kind} onValueChange={switchKind} options={kinds.map((x) => ({ value: x, label: KIND_LABEL[x] }))} />}
        <TextField label="Key (0 to 999; tap a node to pick it)" value={keyText} onChange={setKeyText} error={key === null ? 'enter a whole number from 0 to 999' : null} numeric />
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => apply('insert')} disabled={key === null || n >= MAX_NODES}>
            Insert
          </ActionButton>
          <ActionButton onClick={() => apply('search')} disabled={key === null}>
            Search
          </ActionButton>
          <ActionButton onClick={() => apply('delete')} disabled={key === null}>
            Delete
          </ActionButton>
          <ActionButton onClick={randomTree}>Random tree</ActionButton>
          <ActionButton
            onClick={() => {
              setRoot(null);
              setFrames(null);
              setOpInfo(null);
            }}
          >
            Clear
          </ActionButton>
        </div>
        {frames && <StepControls stepper={stepper} label="moves" showSpeed={false} />}
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={n} label="keys" />
          <DemoStat value={height(root)} label={`height (best possible ${Math.ceil(Math.log2(n + 1))})`} />
          {kind === 'llrb' ? (
            <DemoStat value={violations.length ? 'broken' : blackHeightOf(root)} label={violations.length ? 'mid-repair' : 'black nodes on every path down'} />
          ) : kind === 'avl' ? (
            <DemoStat value={isAvl(shown) ? 'balanced' : 'repairing'} label="every |balance| ≤ 1" />
          ) : (
            <DemoStat value={opInfo ? opInfo.comparisons : '–'} label="comparisons, last operation" />
          )}
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>
          {kind === 'llrb'
            ? 'Red nodes hang from red links. Yellow: compared. Orange: rotated or recoloured. A red link glues a node to its parent: the two together are one node of a 2–3 tree.'
            : kind === 'avl'
              ? 'Numbers under nodes are balance factors (right height − left height), shown when not zero. Yellow: compared. Orange: rotated. Green: inserted or found.'
              : 'Yellow: compared. Green: inserted or found. Keys read left to right in sorted order.'}{' '}
          Up to {MAX_NODES} keys.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

