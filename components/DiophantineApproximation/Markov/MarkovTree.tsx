'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { Key, Legend } from '@/components/Mechanics/Rotation/shared';
import { isMarkovTriple, markovLagrange, markovNumbersUpTo, markovTree, periodicLagrange, wordMarkovNumber, type MarkovNode } from '@/lib/diophantine/markov';
import { MARKOV_NUMBERS } from '@/lib/diophantine/oeis-data';
import { INK, disc, label, pointerPos, useCanvas } from '../shared/canvas';
import { short } from '../shared/NumberPicker';

/**
 * The tree of Markov triples x² + y² + z² = 3xyz, grown from (1, 2, 5). Tap a node for its triple,
 * the exact check of the equation, its Cohn word and the Lagrange value computed from that word.
 */

interface Placed {
  node: MarkovNode;
  x: number;
  y: number;
  path: string;
  parent?: Placed;
}

function layout(root: MarkovNode, width: number, height: number, depth: number): Placed[] {
  const out: Placed[] = [];
  const rowH = (height - 40) / Math.max(1, depth);
  const walk = (n: MarkovNode, lo: number, hi: number, path: string, parent?: Placed) => {
    const p: Placed = { node: n, x: (lo + hi) / 2, y: 22 + n.depth * rowH, path, parent };
    out.push(p);
    if (n.children.length === 2) {
      walk(n.children[0], lo, (lo + hi) / 2, path + 'L', p);
      walk(n.children[1], (lo + hi) / 2, hi, path + 'R', p);
    }
  };
  walk(root, 12, width - 12, '');
  return out;
}

const OEIS_LIMIT = BigInt(10) ** BigInt(12);

export function MarkovTree() {
  const [depth, setDepth] = useState(4);
  const [path, setPath] = useState('');
  const tree = useMemo(() => markovTree(depth), [depth]);
  const recomputed = useMemo(() => {
    const ours = markovNumbersUpTo(OEIS_LIMIT - BigInt(1)).map(String);
    const theirs = MARKOV_NUMBERS.map(String);
    return { count: ours.length, matches: ours.length === theirs.length && ours.every((v, i) => v === theirs[i]) };
  }, []);

  // The selected node, clamped to the current depth.
  const sel = useMemo(() => {
    let n = tree;
    for (const c of path.slice(0, depth)) {
      if (n.children.length < 2) break;
      n = n.children[c === 'L' ? 0 : 1];
    }
    return n;
  }, [tree, path, depth]);
  const selPath = path.slice(0, sel.depth);

  const placedRef = React.useRef<Placed[]>([]);
  const ref = useCanvas(
    (ctx, width, height) => {
      const placed = layout(tree, width, height, depth);
      placedRef.current = placed;
      // edges
      for (const p of placed) {
        if (!p.parent) continue;
        const onPath = selPath.startsWith(p.path);
        ctx.strokeStyle = onPath ? INK.convergent : INK.grid;
        ctx.lineWidth = onPath ? 2 : 1;
        ctx.beginPath();
        ctx.moveTo(p.parent.x, p.parent.y);
        ctx.lineTo(p.x, p.y);
        ctx.stroke();
      }
      const leafGap = (width - 24) / 2 ** depth;
      for (const p of placed) {
        const onPath = selPath.startsWith(p.path);
        const isSel = p.path === selPath;
        const edge = /^L*$/.test(p.path) ? INK.semi : /^R*$/.test(p.path) ? INK.data : null;
        disc(ctx, p.x, p.y, isSel ? 6 : 4, isSel ? INK.target : onPath ? INK.convergent : edge ?? INK.muted);
        const gap = (width - 24) / 2 ** p.node.depth;
        const text = short(p.node.triple[2]);
        if (gap >= text.length * 7 + 6 || isSel) label(ctx, text, p.x, p.y - 12, isSel ? INK.target : INK.text, 'center');
      }
      if (leafGap < 8) label(ctx, 'tap a node to read it', width - 8, height - 10, INK.dim, 'right');
    },
    [tree, depth, selPath]
  );

  const onPointer = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const [x, y] = pointerPos(e);
    let best: Placed | null = null;
    let bd = Infinity;
    for (const p of placedRef.current) {
      const d = (p.x - x) ** 2 + (p.y - y) ** 2;
      if (d < bd) {
        bd = d;
        best = p;
      }
    }
    if (best && bd < 900) setPath(best.path);
  };

  const [x, y, z] = sel.triple;
  const lhs = x * x + y * y + z * z;
  const rhs = BigInt(3) * x * y * z;
  const fromWord = periodicLagrange(sel.word);
  const fromFormula = markovLagrange(Number(z));

  return (
    <DemoFrame>
      <canvas
        ref={ref}
        onPointerDown={onPointer}
        className="h-[300px] w-full cursor-pointer touch-none rounded"
        role="img"
        aria-label="The tree of Markov triples"
      />
      <div className="grid grid-cols-2 gap-3 px-4 pb-2 sm:grid-cols-4">
        <DemoStat value={`(${short(x)}, ${short(y)}, ${short(z)})`} label="the selected triple" />
        <DemoStat value={isMarkovTriple(x, y, z) ? 'equal' : 'differ'} label={`x² + y² + z² and 3xyz, both ${short(lhs === rhs ? lhs : rhs)}`} tone="emerald" />
        <DemoStat value={fromWord.toFixed(10)} label="Lagrange value from the Cohn word" />
        <DemoStat value={fromFormula.toFixed(10)} label="√(9m² − 4)/m" />
      </div>
      <DemoControls>
        <LabeledSlider label="depth of the tree" min={1} max={8} value={depth} onValueChange={setDepth} />
        <div className="break-all font-mono text-xs text-muted-foreground">
          Cohn word of {short(z)} (one period of the continued fraction): {sel.word.length > 64 ? `${sel.word.slice(0, 64).join(' ')} …` : sel.word.join(' ')}{' '}
          (length {sel.word.length}; trace/3 = {short(wordMarkovNumber(sel.word))})
        </div>
        <Legend>
          <Key colour={INK.semi}>left edge: odd-indexed Fibonacci numbers</Key>
          <Key colour={INK.data}>right edge: odd-indexed Pell numbers</Key>
          <Key colour={INK.convergent}>path to the selected triple</Key>
        </Legend>
        <TreeCallout path={selPath} z={z} value={fromWord} />
        <DemoNote>
          Each child replaces one entry of its parent by 3·(product of the other two) − itself, which keeps x² + y² + z² = 3xyz; the check above is
          exact BigInt arithmetic. Walking every branch up to 10¹² recomputes {recomputed.count} Markov numbers,{' '}
          {recomputed.matches ? 'exactly matching' : 'which does not match'} OEIS A002559 (OEIS Foundation, CC BY-SA 4.0).
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

function TreeCallout({ path, z, value }: { path: string; z: bigint; value: number }) {
  if (path === '') {
    return (
      <DemoCallout>
        The root (1, 2, 5): 1 + 4 + 25 = 30 = 3·1·2·5. Its Cohn word 1 1 2 2 is the period of a continued fraction whose Lagrange value is
        √221/5 = {value.toFixed(6)}. Tap a child to move down the tree.
      </DemoCallout>
    );
  }
  if (/^L+$/.test(path)) {
    return (
      <DemoCallout tone="amber">
        Straight down the left edge, the largest entries are the Fibonacci numbers 5, 13, 34, 89, … (every other one), and the Cohn words are mostly
        1s. The Lagrange values, here {value.toFixed(8)}, climb towards 3 from below as the numbers grow.
      </DemoCallout>
    );
  }
  if (/^R+$/.test(path)) {
    return (
      <DemoCallout tone="orange">
        Down the right edge come the Pell numbers 29, 169, 985, … (every other one), with words that are mostly 2s. Their Lagrange values are already
        very close to 3 and climb towards it: here {value.toFixed(8)}.
      </DemoCallout>
    );
  }
  return (
    <DemoCallout>
      {short(z)} is a Markov number {path.length} steps from the root, and its value √(9m² − 4)/m = {value.toFixed(10)} is below 3, as every Markov
      value is. As the numbers grow the values crowd towards 3, which is where the discrete part of the Lagrange spectrum ends.
    </DemoCallout>
  );
}
