'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { TextField } from '@/components/Algorithms/shared/TextField';
import { PixelSvg } from '@/components/CollatzConjecture/shared/chart';
import { seededRng } from '@/lib/algorithms/core/random';
import { UnionFind, type CompressRule, type LinkRule, type Op } from '@/lib/data-structures/union-find';
import { INK } from '../shared/palette';
import { parseWhole } from '../shared/parse';

const N = 14;
const START: Op[] = [
  { kind: 'union', a: 0, b: 1 },
  { kind: 'union', a: 2, b: 3 },
  { kind: 'union', a: 1, b: 3 },
  { kind: 'union', a: 4, b: 5 },
  { kind: 'union', a: 6, b: 7 },
  { kind: 'union', a: 5, b: 7 },
];

interface Place {
  x: number;
  depth: number;
}

/** Roots side by side, each parent over the middle of its children. */
function placeForest(parent: readonly number[]): { at: Place[]; columns: number; depth: number } {
  const kids: number[][] = parent.map(() => []);
  parent.forEach((p, x) => p !== x && kids[p].push(x));
  const at: Place[] = [];
  let columns = 0;
  let deepest = 0;
  const walk = (x: number, depth: number): number => {
    deepest = Math.max(deepest, depth);
    const xs = kids[x].map((k) => walk(k, depth + 1));
    const col = xs.length ? (xs[0] + xs[xs.length - 1]) / 2 : columns++;
    at[x] = { x: col, depth };
    return col;
  };
  parent.forEach((p, x) => p === x && walk(x, 0));
  return { at, columns, depth: deepest };
}

function replay(ops: readonly Op[], link: LinkRule, compress: CompressRule) {
  const uf = new UnionFind(N, link, compress);
  ops.slice(0, -1).forEach((op) => (op.kind === 'union' ? uf.union(op.a, op.b) : uf.find(op.a)));
  const before = uf.parent.slice();
  const last = ops.at(-1);
  let path: number[] = [];
  let merged: { root: number; child: number } | null = null;
  if (last) {
    // Read both paths before the operation compresses them.
    const up = (x: number) => {
      const p = [x];
      while (before[p[p.length - 1]] !== p[p.length - 1]) p.push(before[p[p.length - 1]]);
      return p;
    };
    path = last.kind === 'union' ? [...up(last.a), ...up(last.b)] : up(last.a);
    if (last.kind === 'union') merged = uf.union(last.a, last.b);
    else uf.find(last.a);
  }
  const moved = uf.parent.flatMap((p, x) => (p !== before[x] ? [x] : []));
  return { uf, root: path[path.length - 1], path: new Set(path), moved: new Set(moved), merged, last, steps: path.length - (last ? (last.kind === 'union' ? 2 : 1) : 0) };
}

/** Merge sets of fourteen elements and watch the parent pointers, under the rules you choose. */
export function ForestDemo() {
  const [ops, setOps] = useState<Op[]>(START);
  const [link, setLink] = useState<LinkRule>('naive');
  const [compress, setCompress] = useState<CompressRule>('none');
  const [a, setA] = useState('0');
  const [b, setB] = useState('6');
  const [taps, setTaps] = useState(0);
  const { uf, root, path, moved, merged, last, steps } = useMemo(() => replay(ops, link, compress), [ops, link, compress]);
  const { at, columns, depth } = useMemo(() => placeForest(uf.parent), [uf]);
  const x = parseWhole(a, 0, N - 1);
  const y = parseWhole(b, 0, N - 1);
  const push = (op: Op) => setOps((o) => [...o.slice(-199), op]);
  const tap = (i: number) => {
    if (taps % 2 === 0) setA(String(i));
    else setB(String(i));
    setTaps((t) => t + 1);
  };
  const rewired = [...moved].filter((m) => m !== merged?.child);
  let callout = 'Every element starts as the root of its own tree.';
  if (last?.kind === 'find') callout = `Find ${last.a} followed ${steps} pointer${steps === 1 ? '' : 's'} to the root ${root}, which names its set. ${rewired.length ? `On the way back it re-pointed ${rewired.join(', ')} (orange), so the next find is shorter.` : compress === 'none' && steps > 1 ? 'Nothing was changed, so the next find will be just as long. Turn on path compression.' : ''}`;
  else if (last) callout = merged ? `Union ${last.a}, ${last.b}: find both roots, then point root ${merged.child} (orange) at root ${merged.root}. ${link === 'rank' ? 'The lower-ranked tree goes underneath, so the depth grows only when the ranks were equal.' : 'With the naive rule the first root always goes under the second, even when its tree is the deeper one.'}` : `Union ${last.a}, ${last.b}: both have the same root, so they are already in one set and nothing is merged.`;
  return (
    <DemoFrame>
      <div style={{ background: INK.background }}>
        <PixelSvg height={Math.max(150, 46 + depth * 44)} label={`${uf.sets} sets drawn as trees of parent pointers`}>
          {(w) => {
            const col = (w - 12) / columns;
            const r = Math.max(9, Math.min(14, col * 0.46));
            const X = (i: number) => 6 + (at[i].x + 0.5) * col;
            const Y = (i: number) => 24 + at[i].depth * 44;
            return (
              <g>
                {uf.parent.map((p, i) => p !== i && <line key={i} x1={X(i)} y1={Y(i)} x2={X(p)} y2={Y(p)} stroke={moved.has(i) ? INK.moving : path.has(i) ? INK.pointer : INK.axis} strokeWidth={moved.has(i) || path.has(i) ? 2.5 : 1.4} />)}
                {uf.parent.map((p, i) => (
                  <g key={i} onClick={() => tap(i)} style={{ cursor: 'pointer' }}>
                    <circle cx={X(i)} cy={Y(i)} r={r} fill={moved.has(i) ? INK.moving : path.has(i) ? INK.pointer : p === i ? INK.special : INK.item} stroke={i === x || i === y ? INK.text : 'none'} strokeWidth={2} />
                    <text x={X(i)} y={Y(i) + 4} textAnchor="middle" fontSize={11} fontWeight={700} fill={INK.background} pointerEvents="none">
                      {i}
                    </text>
                  </g>
                ))}
              </g>
            );
          }}
        </PixelSvg>
      </div>
      <DemoControls>
        <OptionGroup
          aria-label="Which root goes underneath"
          value={link}
          onValueChange={setLink}
          options={[
            { value: 'naive', label: 'Naive union' },
            { value: 'rank', label: 'Union by rank' },
          ]}
        />
        <OptionGroup
          aria-label="Path compression"
          value={compress}
          onValueChange={setCompress}
          options={[
            { value: 'none', label: 'No compression' },
            { value: 'full', label: 'Path compression' },
          ]}
        />
        <div className="grid grid-cols-2 gap-3">
          <TextField label="First element" value={a} onChange={setA} error={x === null ? `0 to ${N - 1}` : null} numeric maxLength={3} />
          <TextField label="Second element" value={b} onChange={setB} error={y === null ? `0 to ${N - 1}` : null} numeric maxLength={3} />
        </div>
        <div className="flex flex-wrap gap-2">
          <ActionButton primary disabled={x === null || y === null} onClick={() => x !== null && y !== null && push({ kind: 'union', a: x, b: y })}>
            Union
          </ActionButton>
          <ActionButton disabled={x === null} onClick={() => x !== null && push({ kind: 'find', a: x, b: x })}>
            Find first
          </ActionButton>
          <ActionButton
            onClick={() => {
              const rng = seededRng(ops.length * 17 + 3);
              push({ kind: 'union', a: Math.floor(rng() * N), b: Math.floor(rng() * N) });
            }}
          >
            Random union
          </ActionButton>
          <ActionButton disabled={!ops.length} onClick={() => setOps((o) => o.slice(0, -1))}>
            Undo
          </ActionButton>
          <ActionButton
            onClick={() => setOps(Array.from({ length: N - 1 }, (_, i) => ({ kind: 'union', a: i, b: i + 1 })))}
          >
            Chain of unions
          </ActionButton>
          <ActionButton onClick={() => setOps([])}>Reset</ActionButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={uf.sets} label="sets" />
          <DemoStat value={depth} label="deepest element" alarming={depth > Math.log2(N)} />
          <DemoStat value={uf.hops} label="pointers followed in all" />
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>Violet: roots. Pink: the path just walked. Orange: a pointer just changed. Tap two elements to choose them. Changing a rule replays the same operations from the start.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
