'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { TextField } from '@/components/Algorithms/shared/TextField';
import { StepControls } from '@/components/Algorithms/shared/StepControls';
import { useStepper } from '@/components/Algorithms/shared/useStepper';
import { seededRng } from '@/lib/algorithms/core/random';
import { bDelete, bHeight, bHeightBounds, bInsert, bKeys, bNodeCount, bSearch, buildBTree, createBTree, type BFrame, type BNode, type BTree } from '@/lib/data-structures/b-tree';
import { INK } from '../shared/palette';
import { parseWhole } from '../shared/parse';

const MAX_KEYS = 36;
const CELL = 24;
const GAP = 10;
const ROW = 58;

interface Placed {
  node: BNode;
  path: string;
  x: number;
  y: number;
  w: number;
  children: Placed[];
}

/** Lay leaves out left to right; centre each internal node over its children. */
function place(root: BNode): { placed: Placed; width: number; height: number } {
  let cursor = GAP;
  let depthMax = 0;
  const go = (n: BNode, depth: number, path: string): Placed => {
    depthMax = Math.max(depthMax, depth);
    const w = Math.max(1, n.keys.length) * CELL;
    if (!n.children.length) {
      const p = { node: n, path, x: cursor, y: 10 + depth * ROW, w, children: [] };
      cursor += w + GAP;
      return p;
    }
    const kids = n.children.map((c, i) => go(c, depth + 1, `${path}/${i}`));
    const mid = (kids[0].x + kids[kids.length - 1].x + kids[kids.length - 1].w) / 2;
    return { node: n, path, x: mid - w / 2, y: 10 + depth * ROW, w, children: kids };
  };
  const placed = go(root, 0, '');
  return { placed, width: Math.max(cursor, placed.x + placed.w + GAP), height: 10 + (depthMax + 1) * ROW - 24 };
}

/**
 * A B-tree of minimum degree t: every node but the root holds t − 1 to 2t − 1 keys. Insert keys
 * and step through the splits, delete them and step through the merges, or search to count the
 * nodes (disk blocks) read.
 */
export function BTreeDemo() {
  const [t, setT] = useState(2);
  const [tree, setTree] = useState<BTree>(() => buildBTree(2, [20, 40, 10, 30, 50, 60, 70, 15, 25]));
  const [frames, setFrames] = useState<BFrame[] | null>(null);
  const [before, setBefore] = useState<BTree | null>(null);
  const [info, setInfo] = useState<{ op: string; splits?: number; merges?: number; borrows?: number; reads?: number; found?: boolean } | null>(null);
  const [keyText, setKeyText] = useState('35');
  const [seed, setSeed] = useState(1);
  const key = parseWhole(keyText, 0, 999);
  const ref = useRef<HTMLDivElement>(null);
  const stepper = useStepper(ref, frames ? frames.length : 0, frames, 2);
  const k = stepper.step;
  const frame = frames && k > 0 ? frames[k - 1] : null;
  const showRoot = frame ? frame.root : frames && before ? before.root : tree.root;
  const { placed, width, height } = useMemo(() => place(showRoot), [showRoot]);
  const count = bKeys(tree.root).length;
  const activePath = frame ? '' + frame.path.map((i) => `/${i}`).join('') : null;
  const insertKey = (x: number) => {
    const r = bInsert(tree, x);
    setBefore(tree);
    setFrames(r.frames);
    setInfo({ op: 'insert', splits: r.splits, found: !r.inserted });
    setTree(r.tree);
  };
  const deleteKey = (x: number) => {
    const r = bDelete(tree, x);
    setBefore(tree);
    setFrames(r.frames);
    setInfo({ op: 'delete', merges: r.merges, borrows: r.borrows, found: r.deleted });
    setTree(r.tree);
  };
  const doSearch = () => {
    if (key === null) return;
    const r = bSearch(tree, key);
    setBefore(tree);
    setFrames(r.frames);
    setInfo({ op: 'search', reads: r.nodesRead, found: r.found });
  };
  const changeT = (v: number) => {
    setT(v);
    setTree(buildBTree(v, bKeys(tree.root)));
    setFrames(null);
    setInfo(null);
  };
  const addRandom = () => {
    const rng = seededRng(seed * 13 + 5);
    setSeed((s) => s + 1);
    let tr = tree;
    for (let i = 0; i < 6 && bKeys(tr.root).length < MAX_KEYS; i++) tr = bInsert(tr, 1 + Math.floor(rng() * 99)).tree;
    setTree(tr);
    setFrames(null);
    setInfo(null);
  };
  const draw = (p: Placed): React.ReactNode => {
    const active = activePath === p.path;
    return (
      <g key={p.path || 'root'}>
        {p.children.map((c, i) => (
          <line key={`e${i}`} x1={p.x + i * CELL} y1={p.y + 22} x2={c.x + c.w / 2} y2={c.y} stroke={INK.axis} strokeWidth={1.2} />
        ))}
        <rect x={p.x} y={p.y} width={p.w} height={22} rx={4} fill={active ? (frame && ['split', 'merge', 'borrow', 'replace'].includes(frame.kind) ? INK.moving : frame?.kind === 'found' || frame?.kind === 'insert' ? INK.done : INK.current) : INK.item} stroke={INK.background} />
        {p.node.keys.map((key, i) => (
          <g key={i}>
            {i > 0 && <line x1={p.x + i * CELL} y1={p.y} x2={p.x + i * CELL} y2={p.y + 22} stroke={INK.background} strokeOpacity={0.5} />}
            <text x={p.x + i * CELL + CELL / 2} y={p.y + 15} textAnchor="middle" fontSize={11} fontWeight={600} fill={INK.background}>
              {key}
            </text>
          </g>
        ))}
        {p.children.map((c) => draw(c))}
      </g>
    );
  };
  const bounds = bHeightBounds(1_000_000, 100);
  let callout: string;
  if (frame && !stepper.finished) callout = frame.note;
  else if (info?.op === 'insert' && stepper.finished && info.found) callout = 'That key is already in the tree, so it is not stored twice.';
  else if (info?.op === 'insert' && stepper.finished) callout = `Inserted with ${info.splits} split${info.splits === 1 ? '' : 's'}. ${info.splits ? 'A split moves one key up and makes room; only splitting the root makes the tree taller, so all leaves stay at the same depth.' : 'The leaf had room, so nothing else changed.'}`;
  else if (info?.op === 'delete' && stepper.finished)
    callout = !info.found
      ? `${frames?.[0]?.note ?? ''} Nothing changed.`
      : info.merges || info.borrows
        ? `Deleted with ${info.merges} merge${info.merges === 1 ? '' : 's'} and ${info.borrows} borrowed key${info.borrows === 1 ? '' : 's'}. A merge undoes a split; only emptying the root makes the tree shorter, so all leaves stay at the same depth.`
        : 'Deleted. Every node on the way had a key to spare, so nothing else changed.';
  else if (info?.op === 'search' && stepper.finished) callout = `${info.found ? 'Found' : 'Not found'} after reading ${info.reads} node${info.reads === 1 ? '' : 's'}. On disk each node is one block read, and a block read takes far longer than searching the keys inside it.`;
  else if (frames) callout = 'Press Step to go through the operation.';
  else callout = `Every node holds between ${t - 1} and ${2 * t - 1} keys${t > 2 ? ' (the root may hold as few as 1)' : ''}, and every leaf is at the same depth. Insert a key that lands in a full node to see a split, or delete keys until nodes merge.`;
  return (
    <DemoFrame>
      <div ref={ref} className="overflow-x-auto p-2" style={{ background: INK.background }}>
        <svg width={width} height={Math.max(90, height + 30)} role="img" aria-label={`A B-tree of minimum degree ${t} holding ${count} keys`} style={{ display: 'block', margin: '0 auto' }}>
          {draw(placed)}
        </svg>
      </div>
      <DemoControls>
        <LabeledSlider label="Minimum degree t (starts the same keys afresh)" value={t} min={2} max={4} displayValue={`${t}: ${t - 1} to ${2 * t - 1} keys per node`} onValueChange={changeT} />
        <TextField label="Key (0 to 999)" value={keyText} onChange={setKeyText} error={key === null ? 'enter a whole number from 0 to 999' : null} numeric />
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => key !== null && insertKey(key)} disabled={key === null || count >= MAX_KEYS}>
            Insert
          </ActionButton>
          <ActionButton onClick={doSearch} disabled={key === null}>
            Search
          </ActionButton>
          <ActionButton onClick={() => key !== null && deleteKey(key)} disabled={key === null}>
            Delete
          </ActionButton>
          <ActionButton onClick={addRandom} disabled={count >= MAX_KEYS}>
            Insert 6 random keys
          </ActionButton>
          <ActionButton
            onClick={() => {
              setTree(createBTree(t));
              setFrames(null);
              setInfo(null);
            }}
          >
            Clear
          </ActionButton>
        </div>
        {frames && <StepControls stepper={stepper} label="moves" showSpeed={false} />}
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={count} label={`keys (up to ${MAX_KEYS})`} />
          <DemoStat value={bNodeCount(tree.root)} label="nodes" />
          <DemoStat value={bHeight(tree)} label="levels" />
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>
          Yellow: the node being read. Orange: a split, a merge, or a key that moved to another node. Green: where the key went. Real B-trees use t in the hundreds: with t = 100, a million keys need at most {bounds.max} levels, so a
          lookup reads {bounds.max} blocks, against about 20 for a balanced binary tree.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
