'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { withoutEdge, withoutVertex, type Graph, type Pt } from '@/lib/graph-theory/graph';
import { contract, findInside, findMinor } from '@/lib/graph-theory/minors';
import { isPlanar } from '@/lib/graph-theory/planarity';
import * as P from '@/lib/graph-theory/presets';
import { GraphBoard } from '../shared/GraphBoard';
import { DemoCallout, INK, letter, list, piece, usePositions, useSimLoop, useStill } from '../shared/kit';

const START = {
  petersen: ['Petersen', P.petersen],
  cube: ['Cube', () => P.hypercube(3)],
  mobius: ['Möbius ladder', () => P.circulant(8, [1, 4])],
  prism: ['Five-sided prism', () => P.petersenLike(5, 1)],
  icosa: ['Icosahedron less one', () => { const d = P.icosahedron(); return { graph: withoutVertex(d.graph, 0), at: d.at.slice(1) }; }],
} as const;
type Start = keyof typeof START;
const GOAL = {
  four: ['Four, all joined', P.complete(4).graph],
  five: ['Five, all joined', P.complete(5).graph],
  wells: ['Three houses, three wells', P.bipartite(3, 3).graph],
} as const;
type Goal = keyof typeof GOAL;

interface State {
  graph: Graph;
  /** The first vertices that each present vertex is made of. */
  from: number[][];
  at: readonly Pt[];
}
const fresh = (k: Start): State => {
  const d: P.Drawn = START[k][1]();
  return { graph: d.graph, at: d.at, from: d.at.map((_, i) => [i]) };
};
/** Shrinks an edge: its ends become one vertex, put at the given place. */
export function shrink({ graph, from, at }: State, k: number, place?: Pt): State {
  const [a, b] = graph.edges[k];
  const mid: Pt = place ?? [(at[a][0] + at[b][0]) / 2, (at[a][1] + at[b][1]) / 2];
  return {
    graph: contract(graph, a, b),
    from: from.map((s, i) => (i === a ? [...s, ...from[b]].sort((x, y) => x - y) : s)).filter((_, i) => i !== b),
    at: at.map((p, i) => (i === a ? mid : p)).filter((_, i) => i !== b),
  };
}

export function MakeAMinor() {
  const [start, setStart] = useState<Start>('petersen');
  const [goal, setGoal] = useState<Goal>('five');
  const [state, setState] = useState<State>(() => fresh('petersen'));
  const [past, setPast] = useState<State[]>([]);
  const { at, set, move } = usePositions(state.at);
  const [tool, setTool] = useState<'shrink' | 'cut' | 'move'>('shrink');
  const [closing, setClosing] = useState<{ k: number; t: number } | null>(null);
  const [hint, setHint] = useState<number[][] | 'none' | null>(null);
  const still = useStill();
  const box = useRef<HTMLDivElement>(null);
  const { graph, from } = state;
  const want = GOAL[goal][1];
  const inside = useMemo(() => findInside(graph, want), [graph, want]);
  const put = (next: State) => {
    setPast((p) => [...p, { ...state, at }]);
    setState(next);
    set(next.at);
    setClosing(null);
    // The plan still holds after two vertices of one colour ran together. What cannot be done stays impossible whatever is shrunk or deleted.
    const joined = next.from.find((s) => !from.some((t) => t.join() === s.join()));
    const follows = !!joined && !!hint && hint !== 'none' && hint.some((p) => joined.every((v) => p.includes(v)));
    if (hint !== 'none' && !follows) setHint(null);
  };
  const load = (k: Start) => (setStart(k), setState(fresh(k)), set(fresh(k).at), setPast([]), setHint(null), setClosing(null));
  useSimLoop((dt) => {
    if (!closing) return;
    if (closing.t + dt / 0.45 >= 1) put(shrink({ ...state, at }, closing.k));
    else setClosing({ ...closing, t: closing.t + dt / 0.45 });
  }, !!closing, box);
  const begin = (k: number) => {
    if (closing) return;
    if (still) put(shrink({ ...state, at }, k));
    else setClosing({ k, t: 0 });
  };
  // While an edge shrinks, its ends run towards each other.
  const shownAt = useMemo(() => {
    if (!closing) return at;
    const [a, b] = graph.edges[closing.k];
    const s = closing.t ** 2 / 2;
    return at.map((p, i): Pt => (i === a || i === b ? [p[0] + s * (at[a + b - i][0] - p[0]), p[1] + s * (at[a + b - i][1] - p[1])] : p));
  }, [at, closing, graph]);
  const cut = (k: number) => put({ ...state, at, graph: withoutEdge(graph, k) });
  const drop = (v: number) => put({ graph: withoutVertex(graph, v), from: from.filter((_, i) => i !== v), at: at.filter((_, i) => i !== v) });
  const ask = () => {
    // Shrinking and deleting keep a flat graph flat, so a flat one holds nothing that can't be drawn flat. That saves a long search.
    const found = isPlanar(graph) && !isPlanar(want) ? null : findMinor(graph, want);
    setHint(found ? found.map((s) => s.flatMap((v) => from[v])) : 'none');
  };
  /** The part of the wanted graph that a present vertex belongs to, by the hint. */
  const part = (v: number) => (hint && hint !== 'none' ? hint.findIndex((s) => from[v].every((x) => s.includes(x))) : -1);
  const next = hint && hint !== 'none' ? graph.edges.findIndex(([a, b]) => part(a) >= 0 && part(a) === part(b)) : -1;
  const done = !!inside;
  const chosen = new Set(inside ?? []);
  const wanted = (a: number, b: number) => !!inside && want.edges.some(([p, q]) => (inside[p] === a && inside[q] === b) || (inside[p] === b && inside[q] === a));
  return (
    <DemoFrame>
      <div ref={box}>
        <GraphBoard
          graph={graph}
          at={shownAt}
          onMove={tool === 'move' ? move : undefined}
          onEdge={tool === 'shrink' ? begin : tool === 'cut' ? cut : undefined}
          onVertex={tool === 'cut' ? drop : undefined}
          node={(v) => {
            const p = part(v);
            return { r: 11 + 3.5 * Math.sqrt(from[v].length - 1), fill: done ? (chosen.has(v) ? INK.pick : '#475569') : p >= 0 ? piece(p) : from[v].length > 1 ? INK.node : '#94a3b8', label: from[v].length > 1 ? String(from[v].length) : letter(from[v][0]) };
          }}
          edge={(k) => {
            const [a, b] = graph.edges[k];
            if (done) return wanted(a, b) ? { colour: INK.pick, width: 4 } : { colour: INK.faint, width: 1.5 };
            if (closing?.k === k) return { colour: INK.pick, width: 7 };
            return part(a) >= 0 && part(a) === part(b) ? { colour: piece(part(a)), width: 7 } : { width: 2.5 };
          }}
          className="h-[360px] sm:h-[480px]"
          label="A graph whose edges can be shrunk."
        />
      </div>
      <DemoControls>
        <OptionGroup aria-label="Begin with" value={start} onValueChange={load} options={(Object.keys(START) as Start[]).map((k) => ({ value: k, label: START[k][0] }))} />
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm text-muted-foreground">Turn it into</span>
          <OptionGroup aria-label="Turn it into" value={goal} onValueChange={(g) => (setGoal(g), setHint(null))} options={(Object.keys(GOAL) as Goal[]).map((k) => ({ value: k, label: GOAL[k][0] }))} />
        </div>
        <div className="flex flex-wrap gap-2">
          <OptionGroup aria-label="Tool" value={tool} onValueChange={setTool} options={[{ value: 'shrink', label: 'Shrink edges' }, { value: 'cut', label: 'Delete' }, { value: 'move', label: 'Move' }]} />
          <ActionButton primary onClick={ask} disabled={done || !!hint}>Can it be done?</ActionButton>
          <ActionButton onClick={() => begin(next)} disabled={next < 0 || done || !!closing}>Next step</ActionButton>
          <ActionButton onClick={() => { const last = past[past.length - 1]; setPast(past.slice(0, -1)); setState(last); set(last.at); setClosing(null); setHint(null); }} disabled={!past.length}>Undo</ActionButton>
          <ActionButton onClick={() => load(start)} disabled={!past.length}>Start again</ActionButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={graph.n} label="vertices" />
          <DemoStat value={graph.edges.length} label="edges" />
          <DemoStat value={done ? 'yes' : hint === 'none' ? 'never' : 'not yet'} label="the wanted graph is there" alarming={hint === 'none' && !done} />
        </div>
        <DemoCallout tone={hint === 'none' && !done ? 'rose' : undefined}>
          {done
            ? past.length ? `There it is, in amber. So ${GOAL[goal][0].toLowerCase()}, is a minor of the graph you began with.` : 'It is already there, in amber. Nothing has to be shrunk.'
            : hint === 'none'
              ? `From here it cannot be done. The computer has tried every way to shrink${past.length ? ', though an earlier step may have spoilt it: undo, and ask again' : ''}.`
              : hint
                ? `It can be done. Shrink everything of one colour to a point: ${list(hint.filter((s) => s.length > 1).map((s) => s.map(letter).join('')))}. Vertices without a colour are not needed.`
                : tool === 'cut' ? 'Tap an edge or a vertex to delete it.' : 'Tap an edge to shrink it. Its two ends become one vertex, joined to everything that either was joined to. A number tells how many vertices went into it.'}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
