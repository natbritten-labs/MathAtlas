'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { useSinglePointerDrag } from '@/hooks/useSinglePointerDrag';
import { indexOfEdge, makeGraph, neighbours, withEdge, withoutEdge, type Graph, type Pt } from '@/lib/graph-theory/graph';
import { treeOfBags, treewidth } from '@/lib/graph-theory/minors';
import * as P from '@/lib/graph-theory/presets';
import { GraphBoard, type Pen } from '../shared/GraphBoard';
import { DemoCallout, INK, cssPoint, disc, letter, line, list, several, usePositions, useCanvas } from '../shared/kit';

const chain = (): P.Drawn => ({
  // Triangles and squares glued along edges: a graph of width two.
  graph: makeGraph(12, [[0, 1], [1, 2], [0, 2], [1, 3], [2, 3], [3, 4], [2, 5], [4, 5], [4, 6], [5, 6], [4, 7], [6, 7], [5, 8], [6, 8], [7, 9], [9, 10], [6, 10], [8, 11], [6, 11]]),
  at: [[-0.95, 0.1], [-0.72, -0.6], [-0.55, 0.3], [-0.35, -0.5], [0, -0.6], [-0.05, 0.4], [0.35, 0], [0.45, -0.75], [0.25, 0.8], [0.85, -0.6], [0.8, 0.05], [0.75, 0.7]],
});
const GRAPHS = {
  chain: ['Triangles in a chain', chain],
  tree: ['A tree', () => ({ graph: makeGraph(10, [[0, 1], [1, 2], [1, 3], [3, 4], [3, 5], [5, 6], [5, 7], [7, 8], [7, 9]]), at: [[-0.95, -0.5], [-0.6, 0], [-0.95, 0.5], [-0.2, 0], [-0.2, -0.7], [0.25, 0.1], [0.25, 0.8], [0.65, 0], [0.95, -0.5], [0.95, 0.5]] as Pt[] })],
  streets: ['Four by four streets', () => P.grid(4, 4)],
  ladder: ['A ladder', () => P.grid(7, 2)],
  petersen: ['Petersen', P.petersen],
} as const;
type Name = keyof typeof GRAPHS;

/** What taking vertices out in the given order does: the edges it adds and how many neighbours each one had. */
export function takeOut(g: Graph, order: readonly number[]) {
  const adj = neighbours(g).map((r) => new Set(r));
  const added: [number, number][] = [];
  const sizes: number[] = [];
  const gone = new Set<number>();
  for (const v of order) {
    const rest = [...adj[v]].filter((w) => !gone.has(w));
    sizes.push(rest.length);
    rest.forEach((a, i) => rest.slice(0, i).forEach((b) => {
      if (adj[a].has(b)) return;
      adj[a].add(b);
      adj[b].add(a);
      added.push([a, b]);
    }));
    gone.add(v);
  }
  return { added, sizes, gone };
}

/** Places for the bags: columns by distance from an end of the tree, rows in the order they are met. */
export function lay(bags: number, links: readonly (readonly [number, number])[]): Pt[] {
  if (!bags) return [];
  const near = Array.from({ length: bags }, (_, i) => links.flatMap(([a, b]) => (a === i ? [b] : b === i ? [a] : [])));
  const walk = (s: number) => {
    const depth = new Array<number>(bags).fill(-1);
    depth[s] = 0;
    const queue = [s];
    for (const v of queue) for (const w of near[v]) if (depth[w] < 0) {
      depth[w] = depth[v] + 1;
      queue.push(w);
    }
    return { depth, queue };
  };
  const { depth, queue } = walk(walk(0).queue[bags - 1]);
  const deep = Math.max(...depth);
  const rows = Array.from({ length: deep + 1 }, (_, d) => queue.filter((v) => depth[v] === d));
  const at: Pt[] = Array.from({ length: bags }, () => [0, 0]);
  rows.forEach((r, d) => r.forEach((v, i) => (at[v] = [deep ? -0.86 + (1.72 * d) / deep : 0, r.length === 1 ? 0 : -0.72 + (1.44 * i) / (r.length - 1)])));
  return at;
}

export function TreeOfBags() {
  const [name, setName] = useState<Name | ''>('chain');
  const [graph, setGraph] = useState<Graph>(() => chain().graph);
  const { at, set, move } = usePositions(() => chain().at);
  const [tool, setTool] = useState<'out' | 'draw' | 'move'>('out');
  const [order, setOrder] = useState<readonly number[]>([]);
  const [bag, setBag] = useState(0);
  const best = useMemo(() => treewidth(graph), [graph]);
  const now = useMemo(() => takeOut(graph, order), [graph, order]);
  const whole = order.length === graph.n;
  const used = whole ? order : best.order;
  const { bags, links } = useMemo(() => treeOfBags(graph, used), [graph, used]);
  const spots = useMemo(() => lay(bags.length, links), [bags, links]);
  const width = Math.max(0, ...now.sizes);
  const b = Math.min(bag, bags.length - 1);
  const mine = bags[b] ?? [];
  const load = (k: Name) => {
    const d: P.Drawn = GRAPHS[k][1]();
    setName(k);
    setGraph(d.graph);
    set(d.at);
    setOrder([]);
    setBag(0);
  };
  const edit = (p: number, q: number) => {
    const k = indexOfEdge(graph, p, q);
    setGraph(k >= 0 ? withoutEdge(graph, k) : withEdge(graph, p, q));
    setOrder([]);
    setName('');
  };
  const under = ({ ctx, x, y }: Pen) => {
    if (order.length && !whole) return;
    // A soft shape round the vertices of the chosen bag.
    const pts = mine.map((v): [number, number] => [x(at[v][0]), y(at[v][1])]);
    const c = pts.reduce(([p, q], [r, s]) => [p + r / pts.length, q + s / pts.length], [0, 0]);
    pts.sort((p, q) => Math.atan2(p[1] - c[1], p[0] - c[0]) - Math.atan2(q[1] - c[1], q[0] - c[0]));
    ctx.fillStyle = ctx.strokeStyle = '#3d3118';
    ctx.lineWidth = 44;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    pts.forEach(([p, q], i) => (i ? ctx.lineTo(p, q) : ctx.moveTo(p, q)));
    ctx.closePath();
    ctx.stroke();
    ctx.fill();
  };
  const over = ({ ctx, x, y }: Pen) => {
    for (const [p, q] of now.added) {
      if (now.gone.has(p) || now.gone.has(q)) continue;
      line(ctx, x(at[p][0]), y(at[p][1]), x(at[q][0]), y(at[q][1]), INK.pick, 2, [5, 5]);
    }
  };
  const place = (w: number, h: number) => spots.map(([p, q]): [number, number] => [w / 2 + p * (w / 2 - 8), h / 2 + q * (h / 2 - 8)]);
  const treeCanvas = useCanvas((ctx, w, h) => {
    const pos = place(w, h);
    for (const [p, q] of links) line(ctx, ...pos[p], ...pos[q], INK.edge, 3);
    const r = Math.max(15, Math.min(28, w / (2.3 * (new Set(spots.map((s) => s[0])).size + 1))));
    bags.forEach((s, i) => {
      const [x, y] = pos[i];
      disc(ctx, x, y, r + 2, INK.background);
      disc(ctx, x, y, r, i === b ? INK.pick : '#24344d');
      ctx.fillStyle = i === b ? '#0a0a1a' : INK.text;
      ctx.font = `600 ${Math.max(10, Math.min(13, (2.6 * r) / Math.max(2, s.length)))}px ui-sans-serif, system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const text = s.map(letter);
      if (s.length > 3) {
        const half = Math.ceil(s.length / 2);
        ctx.fillText(text.slice(0, half).join(''), x, y - 6);
        ctx.fillText(text.slice(half).join(''), x, y + 7);
      } else ctx.fillText(text.join(''), x, y + 0.5);
    });
  }, [bags, links, spots, b]);
  const tap = useSinglePointerDrag<{ x: number; y: number }>({
    onStart: (e) => {
      const [x, y] = cssPoint(e);
      return { x, y };
    },
    onMove: () => {},
    onEnd: ({ x, y }) => {
      const el = treeCanvas.current;
      if (!el) return;
      const d = place(el.clientWidth, el.clientHeight).map(([p, q]) => Math.hypot(p - x, q - y));
      const i = d.indexOf(Math.min(...d));
      if (d[i] < 34) setBag(i);
    },
  });
  const last = order[order.length - 1];
  return (
    <DemoFrame>
      <GraphBoard
        graph={graph}
        at={at}
        under={under}
        over={over}
        onMove={tool === 'move' ? move : undefined}
        onLink={tool === 'draw' ? edit : undefined}
        onEdge={tool === 'draw' ? (k) => edit(graph.edges[k][0], graph.edges[k][1]) : undefined}
        onVertex={tool === 'out' ? (v) => !whole && !order.includes(v) && setOrder([...order, v]) : undefined}
        node={(v) => {
          const out = now.gone.has(v) && !whole;
          return { label: letter(v), alpha: out ? 0.3 : 1, fill: out ? '#475569' : (!order.length || whole) && mine.includes(v) ? INK.pick : INK.node };
        }}
        edge={(k) => (!whole && graph.edges[k].some((v) => now.gone.has(v)) ? { colour: INK.faint, width: 1, dash: [3, 5] } : { width: 2.5 })}
        className="h-[320px] sm:h-[400px]"
        label="A graph to be taken apart."
      />
      <canvas
        ref={treeCanvas}
        {...tap}
        tabIndex={0}
        data-keyboard-scope
        role="application"
        aria-label={`A tree of ${bags.length} bags. Arrow keys go from bag to bag. Chosen: ${mine.map(letter).join(' ')}.`}
        onKeyDown={(e) => {
          const d = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 }[e.key];
          if (!d) return;
          e.preventDefault();
          setBag((b + d + bags.length) % bags.length);
        }}
        className="block h-[190px] w-full cursor-pointer border-t border-white/10 outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white/70 sm:h-[210px]"
        style={{ background: INK.background, touchAction: 'pinch-zoom' }}
      />
      <DemoControls>
        <OptionGroup aria-label="Graph" value={name as Name} onValueChange={load} options={(Object.keys(GRAPHS) as Name[]).map((k) => ({ value: k, label: GRAPHS[k][0] }))} />
        <div className="flex flex-wrap gap-2">
          <OptionGroup aria-label="Tool" value={tool} onValueChange={setTool} options={[{ value: 'out', label: 'Take vertices out' }, { value: 'draw', label: 'Change edges' }, { value: 'move', label: 'Move' }]} />
          <ActionButton onClick={() => setOrder(order.slice(0, -1))} disabled={!order.length}>Put one back</ActionButton>
          <ActionButton onClick={() => setOrder([])} disabled={!order.length}>Put all back</ActionButton>
          <ActionButton primary onClick={() => setOrder(best.order)} disabled={whole && width === best.width}>A best order</ActionButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={order.length ? width : '—'} label="most neighbours when taken out, in your order" alarming={width > best.width} />
          <DemoStat value={best.width} label="the best order: the treewidth" />
          <DemoStat value={bags.length} label={whole ? 'bags from your order' : 'bags from a best order'} />
        </div>
        <DemoCallout>
          {!order.length
            ? `The lower picture is the graph cut into a tree of small bags. The chosen bag holds ${list(mine.map(letter))}. Tap other bags, or take the graph apart yourself: tap its vertices one after another.`
            : !whole
              ? `${letter(last)} had ${several(now.sizes[now.sizes.length - 1], 'neighbour', 'neighbours')} left when it went, and they have all been joined to one another. The amber dashes are edges that were added. Keep the numbers small.`
              : width === best.width
                ? `All out, and no vertex had more than ${several(width, 'neighbour', 'neighbours')} when it went. No order does better, so the treewidth is ${width}. Tap the bags that come of it.`
                : `All out. At worst a vertex had ${width} neighbours. A better order gets by with ${best.width}.`}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
