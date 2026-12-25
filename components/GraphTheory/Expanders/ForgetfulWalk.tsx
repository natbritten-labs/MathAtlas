'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { makeGraph, neighbours, type Pt } from '@/lib/graph-theory/graph';
import * as P from '@/lib/graph-theory/presets';
import { regular } from '@/lib/graph-theory/random';
import { farApart, lazyStep, normalisedSpectrum, settled } from '@/lib/graph-theory/walks';
import { makeRandom } from '@/lib/quantum-mechanics/random';
import { GraphBoard } from '../shared/GraphBoard';
import { DemoCallout, INK, PIECES, chart, clamp, label, percent, polyline, useCanvas, useSimLoop, useStill } from '../shared/kit';

/** Two crowds of 32 in which everyone knows everyone, and one link between them. */
const crowds = (): P.Drawn => {
  const half = P.complete(32).graph.edges;
  const ring = P.ring(32, 0.8);
  return {
    graph: makeGraph(64, [...half, ...half.map(([a, b]) => [a + 32, b + 32]), [8, 56]]),
    at: [...ring.map(([x, y]): Pt => [-0.55 + 0.42 * x, y]), ...ring.map(([x, y]): Pt => [0.55 + 0.42 * x, y])],
  };
};
const PLACES = {
  chance: ['By chance', () => ({ graph: regular(64, 4, makeRandom(3)), at: P.ring(64, 0.95) }), PIECES[0]],
  cube: ['Cube in six dimensions', () => P.hypercube(6), PIECES[2]],
  net: ['Net', () => P.grid(8, 8), PIECES[4]],
  ring: ['Ring', () => P.cycle(64), PIECES[1]],
  crowds: ['Two crowds', crowds, PIECES[3]],
} as const;
type Place = keyof typeof PLACES;
const NAMES = Object.keys(PLACES) as Place[];
const LAST = 400;

/** A six-dimensional cube flattened: three axes make small cubes, the other three place them. */
function drawn(k: Place): P.Drawn {
  const d = PLACES[k][1]() as P.Drawn;
  if (k !== 'cube') return d;
  const axes = [[0.13, 0.02], [0.02, 0.16], [0.07, -0.08], [0.46, 0.03], [0.04, 0.42], [0.2, -0.22]];
  return { ...d, at: d.at.map((_, i): Pt => [0, 1].map((c) => axes.reduce((s, a, b) => s + ((i >> b) & 1 ? a[c] : -a[c]), 0)) as unknown as Pt) };
}

/** Distance from the long run after 0, 1, 2, … steps of a lazy walk. */
export function forgetting(k: Place, from: number, steps = LAST): number[] {
  const { graph } = PLACES[k][1]() as P.Drawn;
  const adj = neighbours(graph);
  const goal = settled(graph);
  let p: Float64Array = Float64Array.from(adj, (_, v) => (v === from ? 1 : 0));
  const out = [farApart(p, goal)];
  for (let i = 0; i < steps; i++) {
    p = lazyStep(adj, p);
    out.push(farApart(p, goal));
  }
  return out;
}

export function ForgetfulWalk() {
  const box = useRef<HTMLDivElement>(null);
  const still = useStill();
  const [place, setPlace] = useState<Place>('chance');
  const [from, setFrom] = useState(0);
  const [step, setStep] = useState(3);
  const [run, setRun] = useState(false);
  const due = useRef(0);
  const { graph, at } = useMemo(() => drawn(place), [place]);
  const goal = useMemo(() => settled(graph), [graph]);
  const history = useMemo(() => {
    const adj = neighbours(graph);
    const out: Float64Array[] = [Float64Array.from(adj, (_, v) => (v === from ? 1 : 0))];
    for (let i = 0; i < LAST; i++) out.push(lazyStep(adj, out[i]));
    return out;
  }, [graph, from]);
  const p = history[step];
  const far = farApart(p, goal);
  const gap = useMemo(() => normalisedSpectrum(graph).values[1], [graph]);
  const curves = useMemo(() => Object.fromEntries(NAMES.map((k) => [k, forgetting(k, 0)])) as Record<Place, number[]>, []);
  const own = useMemo(() => history.map((q) => farApart(q, goal)), [history, goal]);
  const enough = own.findIndex((d) => d < 0.01);
  useSimLoop((dt) => {
    due.current += dt * (step < 30 ? 6 : 40);
    const by = Math.floor(due.current);
    due.current -= by;
    if (step + by >= LAST || far < 0.002) setRun(false);
    if (by) setStep(Math.min(LAST, step + by));
  }, run, box);
  const load = (k: Place) => {
    setPlace(k);
    setFrom(0);
    setStep(3);
    setRun(false);
  };
  const canvas = useCanvas((ctx, w, h) => {
    const plot = chart(ctx, w, h, { x: [0, LAST], y: [0, 1], xName: 'steps', yName: 'distance from having forgotten', yTicks: [0, 0.5, 1], fmtY: (v) => percent(v, 0) });
    for (const k of NAMES) {
      const c = k === place ? own : curves[k];
      polyline(ctx, c.map((d, i): [number, number] => [plot.x(i), plot.y(d)]), k === place ? PLACES[k][2] : `${PLACES[k][2]}66`, k === place ? 3 : 1.5);
    }
    ctx.strokeStyle = INK.axis;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(plot.x(step), plot.y(0));
    ctx.lineTo(plot.x(step), plot.y(1));
    ctx.stroke();
    ctx.setLineDash([]);
    label(ctx, PLACES[place][0], w - 16, 14, PLACES[place][2], 'right');
  }, [curves, own, place, step]);
  return (
    <DemoFrame>
      <div ref={box}>
        <GraphBoard
          graph={graph}
          at={at}
          onVertex={(v) => (setFrom(v), setStep(0), setRun(!still))}
          node={(v) => {
            // Against the long run: dark is unreached, teal is as it will be, amber is more than that.
            const u = p[v] / goal[v];
            return { r: 4 + 5 * Math.min(1.6, Math.sqrt(u)), fill: u > 1.25 ? INK.pick : u > 0.8 ? INK.node : u > 0.02 ? '#0f766e' : '#334155', ring: v === from ? '#ffffff' : undefined };
          }}
          edge={() => ({ width: place === 'crowds' ? 0.4 : 1.2, colour: place === 'crowds' ? 'rgba(148, 163, 184, 0.35)' : INK.edge })}
          className="h-[320px] sm:h-[440px]"
          label="Where a random walker may be. Choose the vertex to start from."
        />
        <canvas ref={canvas} role="img" aria-label={`After ${step} steps the distance is ${percent(far, 1)}.`} className="block h-[210px] w-full border-t border-white/10" style={{ background: INK.background }} />
      </div>
      <DemoControls>
        <OptionGroup aria-label="Graph" value={place} onValueChange={load} options={NAMES.map((k) => ({ value: k, label: PLACES[k][0] }))} />
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => (step >= LAST || far < 0.002 ? setStep(0) : undefined, setRun(!run))}>{run ? 'Pause' : 'Walk on'}</ActionButton>
          <ActionButton onClick={() => (setRun(false), setStep((s) => clamp(s + 1, 0, LAST)))} disabled={step >= LAST}>One step</ActionButton>
          <ActionButton onClick={() => (setRun(false), setStep(0))} disabled={step === 0}>Back to the start</ActionButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={step} label="steps so far" />
          <DemoStat value={percent(far, 1)} label="distance from having forgotten" />
          <DemoStat value={enough < 0 ? `over ${LAST}` : enough} label="steps until under 1%" />
        </div>
        <DemoCallout>
          {far < 0.01
            ? 'The walker could be anywhere, each vertex with a chance in proportion to its links. Where it began can hardly be told any more.'
            : {
              chance: `Sixty-four vertices with four links each, drawn at random. ${p.some((q, v) => q <= 0.02 * goal[v]) ? 'The large amber dots are where the walker is likeliest to be now, and the dark ones are hardly ever reached so soon.' : 'There is no vertex left that the walker could not have reached, and the differences fade quickly.'}`,
              cube: 'Sixty-four corners with six links each, and never more than six steps apart. The walker forgets quickly.',
              net: 'In a net the walker spreads like a drop of ink. Twice as far takes about four times as long.',
              ring: 'On a ring there are only two directions, and the walker undoes much of what it has done. It forgets very slowly.',
              crowds: 'Within the first crowd everything is forgotten almost at once. But finding the single link to the other crowd takes ages.',
            }[place]}
          {` The second eigenvalue is ${gap < 0.001 ? gap.toFixed(5) : gap.toFixed(3)}, so in the long run each step leaves ${percent(1 - gap / 2, gap < 0.01 ? 3 : 1)} of the distance.`}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
