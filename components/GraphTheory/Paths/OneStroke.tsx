'use client';

import React, { useCallback, useMemo, useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { degrees, indexOfEdge, makeGraph, withEdge, withoutEdge, type Graph, type Pt } from '@/lib/graph-theory/graph';
import { eulerWalk, inspection, linkDegrees } from '@/lib/graph-theory/routes';
import * as P from '@/lib/graph-theory/presets';
import { GraphBoard, type Pen } from '../shared/GraphBoard';
import { DemoCallout, INK, letter, percent, several, useAspect, useSimLoop, usePositions, useStill } from '../shared/kit';

const town: P.Drawn = {
  graph: makeGraph(14, [[0, 1], [1, 2], [2, 3], [0, 4], [1, 5], [2, 6], [3, 7], [4, 5], [5, 6], [6, 7], [4, 8], [5, 9], [6, 10], [7, 11], [8, 9], [9, 10], [10, 11], [8, 12], [10, 13], [12, 13], [11, 13], [5, 10], [9, 12]]),
  at: [[-0.9, -0.8], [-0.35, -0.88], [0.25, -0.75], [0.9, -0.85], [-0.95, -0.2], [-0.4, -0.3], [0.3, -0.2], [0.92, -0.3], [-0.85, 0.35], [-0.3, 0.25], [0.35, 0.4], [0.9, 0.3], [-0.55, 0.88], [0.5, 0.88]],
};
const PRESETS = {
  town: ['A small town', () => town],
  house: ['An envelope', () => ({ graph: makeGraph(5, [[0, 1], [1, 2], [2, 3], [3, 0], [0, 2], [1, 3], [0, 4], [1, 4]]), at: [[-0.6, -0.2], [0.6, -0.2], [0.6, 0.8], [-0.6, 0.8], [0, -0.85]] as Pt[] })],
  star: ['A star in a pentagon', () => P.complete(5)],
  cube: ['A cube', () => P.hypercube(3)],
  petersen: ['Petersen', P.petersen],
} as const;
type Preset = keyof typeof PRESETS;

export function OneStroke() {
  const [preset, setPreset] = useState<Preset | ''>('town');
  const [graph, setGraph] = useState<Graph>(town.graph);
  const { at, set, move } = usePositions(town.at);
  const [tool, setTool] = useState<'trace' | 'draw' | 'move'>('trace');
  const [trace, setTrace] = useState<readonly number[]>([]);
  const still = useStill();
  const [show, setShow] = useState(false);
  const [running, setRunning] = useState(false);
  const [gone, setGone] = useState(0);
  const box = useRef<HTMLDivElement>(null);
  const aspect = useAspect(box);
  const metres = useCallback((a: Pt, b: Pt) => 500 * Math.hypot(aspect * (a[0] - b[0]), a[1] - b[1]), [aspect]);
  const long = useMemo(() => graph.edges.map(([a, b]) => metres(at[a], at[b])), [graph, at, metres]);
  const plan = useMemo(() => inspection(graph.n, graph.edges, long), [graph, long]);
  const total = long.reduce((a, b) => a + b, 0);
  const d = degrees(graph);
  const odd = d.flatMap((v, i) => (v % 2 ? [i] : []));
  const round = useMemo(() => {
    if (!plan) return null;
    const links = [...graph.edges, ...plan.twice.map((k) => graph.edges[k])];
    return eulerWalk(graph.n, links, linkDegrees(graph.n, links).findIndex((v) => v > 0));
  }, [plan, graph]);
  useSimLoop((dt) => {
    if (!round) return setRunning(false);
    setGone((g) => Math.min(round.links.length, g + dt * 2.6));
    if (gone >= round.links.length) setRunning(false);
  }, running && show, box);

  const reset = () => (setTrace([]), setGone(0), setRunning(false));
  const change = (g: Graph) => (setGraph(g), setPreset(''), reset(), setShow(false));
  const used = new Map<number, number>();
  for (let i = 1; i < trace.length; i++) {
    const k = indexOfEdge(graph, trace[i - 1], trace[i]);
    used.set(k, (used.get(k) ?? 0) + 1);
  }
  const extra = [...used.values()].reduce((s, v) => s + v - 1, 0);
  const walked = trace.slice(1).reduce((s, v, i) => s + metres(at[trace[i]], at[v]), 0);
  const covered = used.size === graph.edges.length && graph.edges.length > 0;
  const closed = trace.length > 1 && trace[0] === trace[trace.length - 1];
  const here = trace[trace.length - 1];
  /** The rest can still be drawn from here without repeating a street. */
  const smooth = extra === 0 && !!eulerWalk(graph.n, graph.edges.filter((_, k) => !used.has(k)), here);

  const over = ({ ctx, x, y }: Pen) => {
    const line = show && round ? round.places.slice(0, Math.floor(gone) + 1) : trace;
    if (!line.length || line.some((v) => !at[v])) return;
    // Repeated stretches are drawn side by side.
    const seen = new Map<string, number>();
    ctx.lineCap = 'round';
    ctx.lineWidth = 4;
    const seg = (a: number, b: number, f = 1): [number, number] => {
      const key = `${Math.min(a, b)},${Math.max(a, b)}`;
      const n = seen.get(key) ?? 0;
      seen.set(key, n + 1);
      const [ax, ay, bx, by] = [x(at[a][0]), y(at[a][1]), x(at[b][0]), y(at[b][1])];
      const len = Math.hypot(bx - ax, by - ay) || 1;
      const off = (n * 7 * (a < b ? 1 : -1)) / len;
      const [ox, oy] = [-(by - ay) * off, (bx - ax) * off];
      const end: [number, number] = [ax + f * (bx - ax) + ox, ay + f * (by - ay) + oy];
      ctx.strokeStyle = n ? INK.warn : INK.pick;
      ctx.beginPath();
      ctx.moveTo(ax + ox, ay + oy);
      ctx.lineTo(...end);
      ctx.stroke();
      return end;
    };
    let me: [number, number] = [x(at[line[0]][0]), y(at[line[0]][1])];
    for (let i = 1; i < line.length; i++) me = seg(line[i - 1], line[i]);
    const f = gone % 1;
    if (show && round && f > 0 && line.length < round.places.length) me = seg(line[line.length - 1], round.places[line.length], f);
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#0a0a1a';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(me[0], me[1], 7, 0, 2 * Math.PI);
    ctx.fill();
    ctx.stroke();
  };
  return (
    <DemoFrame>
      <div ref={box}>
        <GraphBoard
          graph={graph}
          at={at}
          over={over}
          onMove={tool === 'move' ? move : undefined}
          onLink={tool === 'draw' ? (a, b) => { const k = indexOfEdge(graph, a, b); change(k >= 0 ? withoutEdge(graph, k) : withEdge(graph, a, b)); } : undefined}
          onVertex={tool === 'trace' ? (v) => {
            setShow(false);
            if (here === undefined) setTrace([v]);
            else if (indexOfEdge(graph, here, v) >= 0) setTrace([...trace, v]);
          } : undefined}
          node={(v) => ({ label: letter(v), fill: d[v] % 2 ? INK.pick : INK.node, ring: v === here && !show ? '#ffffff' : undefined })}
          edge={(k) => ({ colour: show && plan?.twice.includes(k) ? INK.warnSoft : INK.edge, width: show && plan?.twice.includes(k) ? 14 : 5 })}
          className="h-[360px] sm:h-[480px]"
          label="Streets and corners. Corners where an odd number of streets meet are amber."
        />
      </div>
      <DemoControls>
        <div className="flex flex-wrap gap-2">
          <OptionGroup aria-label="Streets" value={preset as Preset} onValueChange={(k) => { const q = PRESETS[k][1](); setGraph(q.graph); set(q.at); setPreset(k); reset(); setShow(false); }} options={(Object.keys(PRESETS) as Preset[]).map((k) => ({ value: k, label: PRESETS[k][0] }))} />
          <OptionGroup aria-label="Tool" value={tool} onValueChange={(t) => (setTool(t), setShow(false))} options={[{ value: 'trace', label: 'Walk it yourself' }, { value: 'draw', label: 'Change the streets' }, { value: 'move', label: 'Move corners' }]} />
        </div>
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => (setTrace([]), setShow(true), setGone(still ? (round?.links.length ?? 0) : 0), setRunning(!still))} disabled={!round}>Show the shortest round</ActionButton>
          <ActionButton onClick={() => (setShow(false), setTrace(trace.slice(0, -1)))} disabled={!trace.length || show}>Step back</ActionButton>
          <ActionButton onClick={() => (reset(), setShow(false))} disabled={!trace.length && !show}>Clear</ActionButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={odd.length} label="odd corners (amber)" />
          <DemoStat value={plan ? `${Math.round(plan.total)} m` : '—'} label="shortest round over every street" />
          <DemoStat value={show ? (plan ? percent(plan.extra / total, 1) : '—') : `${Math.round(walked)} m`} label={show ? 'extra, for streets walked twice (rose)' : 'you have walked'} />
        </div>
        <DemoCallout>
          {!plan
            ? 'The streets do not hang together, or there are none, so no single round covers them.'
            : show
              ? plan.twice.length ? `${several(odd.length, 'corner', 'corners')} are odd, so some streets must be walked twice. The computer tried every way to pair the odd corners off and took the pairing whose connecting routes are shortest in total. No round is shorter than ${Math.round(plan.total)} metres.` : 'No corner is odd, so one stroke covers everything and ends where it began.'
              : covered
                ? closed && walked < plan.total + 0.5 ? 'Every street covered and home again, by a shortest round. Nobody can do better.' : `Every street covered${extra ? `, ${several(extra, 'time', 'times')} over one already walked` : ', none of them twice'}. ${closed ? `The shortest round is ${Math.round(walked - plan.total)} metres shorter.` : 'You have not come home, though.'}`
                : trace.length ? `${several(graph.edges.length - used.size, 'street is', 'streets are')} left. ${extra ? 'You have been over a street twice already, so aim for as little repetition as you can.' : smooth ? 'The rest can still be drawn without repeating any.' : odd.length > 2 ? 'You will have to repeat some.' : 'From here you will have to repeat some. Another way of drawing it would not.'}` : odd.length === 0 ? 'No odd corners. Tap a corner to start anywhere, and draw it all in one stroke.' : odd.length === 2 ? 'Two odd corners. It can be drawn in one stroke, if you start at one of the amber corners and end at the other.' : `${odd.length} odd corners. One stroke is not enough. Tap from corner to corner, and cover every street with as little repetition as you can.`}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
