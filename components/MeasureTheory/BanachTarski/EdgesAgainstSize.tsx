'use client';

import React, { useMemo, useState } from 'react';
import { ball, cellKey, gridBoundary, treeBoundary, treePoint, wordKey, type Letter } from '@/lib/measure-theory/freegroup';
import { Board, box, type Pen } from '../shared/Board';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoStat, INK, LabeledSlider, OptionGroup, count, disc, fmt, line } from '../shared/kit';

const HALF = 10;
const DEPTH = 5;
const TREE = ball(DEPTH).words.map((w) => ({ w, key: wordKey(w), at: treePoint(w), up: treePoint(w.slice(0, -1)) }));
const square = (n: number) => {
  const from = -Math.floor(n / 2);
  return new Set(Array.from({ length: n * n }, (_, i) => cellKey(from + (i % n), from + Math.floor(i / n))));
};
/** Points of the tree within so many steps, one step short of the edge of the picture. */
const near = (d: number) => new Set(TREE.filter(({ w }) => w.length <= d).map(({ key }) => key));

export function EdgesAgainstSize() {
  const [where, setWhere] = useState<'grid' | 'tree'>('tree');
  const [cells, setCells] = useState(() => square(5));
  const [words, setWords] = useState(() => near(2));
  const [size, setSize] = useState(2);
  const flip = (s: ReadonlySet<string>, k: string) => {
    const next = new Set(s);
    if (!next.delete(k)) next.add(k);
    return next;
  };
  const chosen = useMemo(() => TREE.filter(({ key }) => words.has(key)).map(({ w }) => w as Letter[]), [words]);
  const grid = where === 'grid';
  const n = grid ? cells.size : words.size;
  const edges = useMemo(() => (grid ? gridBoundary(cells) : treeBoundary(chosen)), [grid, cells, chosen]);
  const drawGrid = (pen: Pen) => {
    for (let i = -HALF; i <= HALF + 1; i++) {
      line(pen.ctx, pen.x(i), pen.y(-HALF), pen.x(i), pen.y(HALF + 1), INK.grid, 1);
      line(pen.ctx, pen.x(-HALF), pen.y(i), pen.x(HALF + 1), pen.y(i), INK.grid, 1);
    }
    for (const c of cells) {
      const [x, y] = c.split(',').map(Number);
      box(pen, x + 0.06, y + 0.06, x + 0.94, y + 0.94, INK.setSoft, INK.set);
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (!cells.has(cellKey(x + dx, y + dy))) line(pen.ctx, pen.x(x + 0.5 + 0.3 * dx), pen.y(y + 0.5 + 0.3 * dy), pen.x(x + 0.5 + 0.75 * dx), pen.y(y + 0.5 + 0.75 * dy), INK.inner, 2);
    }
  };
  const drawTree = ({ ctx, x, y }: Pen) => {
    for (const { w, key, at, up } of TREE) {
      if (!w.length) continue;
      const [a, b] = [words.has(key), words.has(wordKey(w.slice(0, -1)))];
      line(ctx, x(up[0]), y(up[1]), x(at[0]), y(at[1]), a && b ? INK.set : a !== b ? INK.inner : 'rgba(148,163,184,0.28)', a !== b ? 2 : a ? 2.5 : 1);
    }
    for (const { w, key, at } of TREE) disc(ctx, x(at[0]), y(at[1]), words.has(key) ? Math.max(2.2, 6 - w.length) : 1.4, words.has(key) ? INK.set : INK.muted);
  };
  const tapTree = (px: number, py: number) => {
    let best = TREE[0];
    for (const t of TREE) if (Math.hypot(t.at[0] - px, t.at[1] - py) < Math.hypot(best.at[0] - px, best.at[1] - py)) best = t;
    setWords((s) => flip(s, best.key));
  };
  const most = grid ? 20 : DEPTH - 1;
  const at = Math.min(size, most);
  const resize = (v: number, g = grid) => (setSize(v), g ? setCells(square(v)) : setWords(near(v)));
  return (
    <DemoFrame>
      {grid ? (
        <Board key="grid" view={[-HALF - 0.5, HALF + 1.5, -HALF - 0.5, HALF + 1.5]} height={400} even draw={drawGrid} label="Cells of a grid; links that leave the chosen set are amber" onTap={(x, y) => Math.max(Math.abs(x - 0.5), Math.abs(y - 0.5)) <= HALF + 0.5 && setCells((s) => flip(s, cellKey(Math.floor(x), Math.floor(y))))} cursorStep={1 / 22} />
      ) : (
        <Board key="tree" view={[-2.05, 2.05, -2.05, 2.05]} height={400} even draw={drawTree} label="The tree of words; links that leave the chosen set are amber" onTap={tapTree} cursorStep={1 / 64} />
      )}
      <DemoControls>
        <OptionGroup aria-label="Moves" value={where} onValueChange={(v) => (setWhere(v), resize(v === 'grid' ? 5 : 2, v === 'grid'))} options={[{ value: 'tree', label: 'Two free turns: a tree' }, { value: 'grid', label: 'Two slides: a grid' }]} />
        <LabeledSlider label={grid ? 'Side of a square' : 'Steps from the middle'} value={at} min={grid ? 1 : 0} max={most} onValueChange={(v) => resize(v)} />
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => (grid ? setCells(new Set()) : setWords(new Set()))}>Empty it and tap your own</ActionButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={count(n)} label="points in the set" />
          <DemoStat value={count(edges)} label="links that leave it" />
          <DemoStat value={n ? fmt(edges / n, 3) : '—'} label="links out per point" />
        </div>
        <DemoCallout>
          {n === 0
            ? 'Tap points to choose a set. How few links out per point can you get?'
            : grid
              ? `A square of side s has 4s links out for s^2 points, so its edge counts for less and less. ${edges / n < 0.5 ? 'With large squares, moving the set by one step hardly changes it, and sizes can be averaged fairly.' : 'Make the square larger.'}`
              : `In a tree there is no way to hide the edge. Each separate clump of k points has exactly 2k + 2 links out, so there are always more than 2 for each point. Here there are ${fmt(edges / n, 2)}. Every step outward leads to more new points than there were before, and that is the room a paradox needs.`}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
