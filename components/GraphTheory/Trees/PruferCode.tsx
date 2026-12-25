'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { degrees, indexOfEdge, makeGraph, neighbours, type Graph, type Pt } from '@/lib/graph-theory/graph';
import { pruferCode, treeFromCode, wayThrough } from '@/lib/graph-theory/trees';
import { makeRandom } from '@/lib/quantum-mechanics/random';
import { GraphBoard } from '../shared/GraphBoard';
import { DemoCallout, INK, big, count, list, piece, usePositions } from '../shared/kit';

/** A tree spread round its middle: every branch gets an angle in proportion to its leaves. */
export function roundTree(tree: Graph): Pt[] {
  const adj = neighbours(tree);
  if (tree.n === 1) return [[0, 0]];
  const depth = (from: number) => {
    const d = new Array(tree.n).fill(-1);
    d[from] = 0;
    const queue = [from];
    for (const v of queue) {
      for (const w of adj[v]) {
        if (d[w] >= 0) continue;
        d[w] = d[v] + 1;
        queue.push(w);
      }
    }
    return { d, last: queue[queue.length - 1] };
  };
  const a = depth(0).last;
  const longest = wayThrough(adj, a, depth(a).last);
  const middle = longest[Math.floor(longest.length / 2)];
  const deep = Math.max(...depth(middle).d);
  const leaves = (v: number, from: number): number => (adj[v].length === 1 && from >= 0 ? 1 : adj[v].reduce((s, w) => s + (w === from ? 0 : leaves(w, v)), 0));
  const at: Pt[] = Array(tree.n).fill([0, 0]);
  const place = (v: number, from: number, lo: number, hi: number, level: number) => {
    const angle = (lo + hi) / 2;
    if (from >= 0) at[v] = [(0.88 * level * Math.cos(angle)) / deep, (0.88 * level * Math.sin(angle)) / deep];
    const own = leaves(v, from);
    let start = lo;
    for (const w of adj[v]) {
      if (w === from) continue;
      const wide = ((hi - lo) * leaves(w, v)) / own;
      place(w, v, start, start + wide, level + 1);
      start += wide;
    }
  };
  place(middle, -1, -Math.PI / 2, 1.5 * Math.PI, 0);
  return at;
}

export function PruferCode() {
  const [code, setCode] = useState<readonly number[]>([3, 3, 7, 3, 7, 0, 7, 4]);
  const [taken, setTaken] = useState(0);
  const n = code.length + 2;
  const tree = useMemo(() => treeFromCode(code), [code]);
  const order = useMemo(() => pruferCode(tree), [tree]);
  const { at, set, glide } = usePositions(() => roundTree(tree));
  useEffect(() => {
    const to = roundTree(tree);
    if (to.length === at.length) glide(to, 700);
    else set(to);
    // Only a new tree moves the vertices.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tree]);
  const write = (c: readonly number[]) => (setTaken(0), setCode(c));
  /** Vertex a, with everything beyond it, lets go of its neighbour on the way to b and takes hold of b. */
  const hang = (a: number, b: number) => {
    const way = wayThrough(neighbours(tree), a, b);
    if (way.length < 3) return;
    const old = indexOfEdge(tree, a, way[1]);
    write(pruferCode(makeGraph(n, [...tree.edges.filter((_, k) => k !== old), [a, b]])).code);
  };
  const gone = new Set(order.leaves.slice(0, taken));
  const next = taken < code.length ? order.leaves[taken] : -1;
  const mentions = degrees(tree);
  return (
    <DemoFrame>
      <GraphBoard
        graph={tree}
        at={at.length === n ? at : roundTree(tree)}
        onLink={hang}
        node={(v) => (gone.has(v) ? { fill: '#1e293b', ink: '#94a3b8', label: String(v + 1), r: 11 } : { label: String(v + 1), r: 14, fill: v === next ? INK.pick : mentions[v] === 1 ? INK.other : INK.node })}
        edge={(k) => (tree.edges[k].some((v) => gone.has(v)) ? { colour: INK.faint, dash: [3, 6] } : tree.edges[k].includes(next) ? { colour: INK.pick, width: 4 } : { width: 2.5 })}
        label={`A tree on ${n} numbered vertices.`}
      />
      <div className="flex flex-wrap justify-center gap-2 px-3 py-4" style={{ background: INK.background }} role="group" aria-label="The code of the tree">
        {code.map((v, i) => (
          <button
            key={i}
            type="button"
            onClick={() => write(code.map((x, j) => (j === i ? (x + 1) % n : x)))}
            aria-label={`Place ${i + 1} of the code holds ${v + 1}. Press to raise it by one.`}
            className="h-11 w-11 rounded-md border-2 font-mono text-lg font-bold focus-visible:outline-2 focus-visible:outline-white"
            style={{ borderColor: i === taken ? INK.pick : i < taken ? piece(0) : 'rgba(148,163,184,0.4)', color: i < taken ? piece(0) : INK.text, background: i < taken ? INK.nodeSoft : 'transparent' }}
          >
            {v + 1}
          </button>
        ))}
      </div>
      <DemoControls>
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => setTaken((t) => t + 1)} disabled={taken >= code.length}>Take off the smallest leaf</ActionButton>
          <ActionButton onClick={() => setTaken(0)} disabled={!taken}>Put them back</ActionButton>
          <ActionButton onClick={() => write(code.map(((r) => () => Math.floor(r() * n))(makeRandom(code.reduce((s, v) => s * 31 + v + 1, 7)))))}>A random tree</ActionButton>
          <ActionButton onClick={() => write(code.map(() => 0))}>A star</ActionButton>
          <ActionButton onClick={() => write(code.map((_, i) => i + 1))}>A path</ActionButton>
        </div>
        <LabeledSlider label="Vertices" value={n} min={3} max={16} onValueChange={(m) => write(Array.from({ length: m - 2 }, (_, i) => Math.min(code[i] ?? i, m - 1)))} />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <DemoStat value={big(BigInt(n) ** BigInt(n - 2))} label={`trees on ${n} numbered vertices`} />
          <DemoStat value={mentions.filter((d) => d === 1).length} label="leaves (blue)" />
          <DemoStat value={count(code.length)} label="numbers in the code" />
        </div>
        <DemoCallout>
          {taken === 0
            ? `Tap a number of the code and the tree changes to match. Or drag from one vertex to another, and the first lets go and hangs itself there. Vertex v appears in the code one time fewer than it has edges, so the leaves, ${list(mentions.flatMap((d, v) => (d === 1 ? [v + 1] : [])))}, do not appear at all.`
            : taken < code.length
              ? `Leaf ${order.leaves[taken - 1] + 1} came off, and its neighbour ${code[taken - 1] + 1} was written down. The smallest leaf left is ${next + 1}, in amber.`
              : `Two vertices are left, and the code is complete: ${code.map((v) => v + 1).join(', ')}. No other tree on these numbers has it.`}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
