'use client';

import React, { useMemo, useState } from 'react';
import { DemoControls, DemoFrame, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { byInverse, growth, honeycomb, secondLargest, type Links } from '@/lib/graph-theory/expanders';
import { distances, neighbours } from '@/lib/graph-theory/graph';
import { regular } from '@/lib/graph-theory/random';
import { makeRandom } from '@/lib/quantum-mechanics/random';
import { DemoCallout, INK, PIECES, chart, count, label, percent, polyline, useCanvas } from '../shared/kit';

const KINDS = {
  chance: ['By chance', () => neighbours(regular(1000, 3, makeRandom(6))), PIECES[0]],
  rule: ['By a rule', () => byInverse(1009), PIECES[1]],
  comb: ['Honeycomb', () => honeycomb(40, 24), PIECES[2]],
} as const;
type Kind = keyof typeof KINDS;
const NAMES = Object.keys(KINDS) as Kind[];

/** Places for a picture of a graph seen from one vertex: a ring for each distance, everyone near the one they were reached from. */
export function seenFrom(links: Links, from: number) {
  const n = links.length;
  const d = distances(links, [from]);
  const parent = new Int32Array(n).fill(-1);
  const kids: number[][] = Array.from({ length: n }, () => []);
  const order = [...d.keys()].filter((v) => d[v] >= 0).sort((a, b) => d[a] - d[b]);
  for (const v of order) {
    if (v === from) continue;
    parent[v] = links[v].find((w) => d[w] === d[v] - 1)!;
    kids[parent[v]].push(v);
  }
  // A share of the circle for each branch, by the number of vertices in it.
  const size = new Int32Array(n).fill(1);
  for (let i = order.length - 1; i > 0; i--) size[parent[order[i]]] += size[order[i]];
  const angle = new Float64Array(n);
  const start = new Float64Array(n);
  const width = new Float64Array(n);
  width[from] = 2 * Math.PI;
  for (const v of order) {
    angle[v] = start[v] + width[v] / 2;
    let a = start[v];
    for (const w of kids[v]) {
      start[w] = a;
      width[w] = (width[v] * size[w]) / Math.max(1, size[v] - 1);
      a += width[w];
    }
  }
  return { d, angle, parent, most: d.reduce((a, b) => Math.max(a, b), 0) };
}

export function RoomToGrow() {
  const [kind, setKind] = useState<Kind>('chance');
  const [radius, setRadius] = useState(6);
  const [look, setLook] = useState<'steps' | 'circle'>('steps');
  const all = useMemo(() => Object.fromEntries(NAMES.map((k) => {
    const links = KINDS[k][1]();
    return [k, { links, grown: growth(links, 5), second: secondLargest(links, 3), seen: seenFrom(links, 5) }];
  })) as unknown as Record<Kind, { links: Links; grown: number[]; second: number; seen: ReturnType<typeof seenFrom> }>, []);
  const { links, grown, second, seen } = all[kind];
  const far = Math.max(...NAMES.map((k) => all[k].seen.most));
  const n = links.length;
  const reached = grown[Math.min(radius, grown.length - 1)];
  const canvas = useCanvas((ctx, w, h) => {
    const R = Math.min(w, h) / 2 - 14;
    // Each picture is as wide as the frame; how many rings it needs is the point of the numbers below it.
    const place = (v: number): [number, number] => {
      if (look === 'circle') return [w / 2 + R * Math.sin((2 * Math.PI * v) / n), h / 2 - R * Math.cos((2 * Math.PI * v) / n)];
      const r = (R * seen.d[v]) / seen.most;
      return [w / 2 + r * Math.sin(seen.angle[v]), h / 2 - r * Math.cos(seen.angle[v])];
    };
    const at = links.map((_, v) => place(v));
    for (const lit of [false, true]) {
      ctx.strokeStyle = lit ? KINDS[kind][2] : 'rgba(148, 163, 184, 0.16)';
      ctx.globalAlpha = lit ? 0.6 : 1;
      ctx.lineWidth = lit ? 1 : 0.7;
      ctx.beginPath();
      links.forEach((l, v) => l.forEach((u) => {
        if (u <= v || (seen.d[u] <= radius && seen.d[v] <= radius) !== lit) return;
        ctx.moveTo(at[v][0], at[v][1]);
        ctx.lineTo(at[u][0], at[u][1]);
      }));
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    at.forEach(([x, y], v) => {
      const on = seen.d[v] <= radius;
      ctx.fillStyle = seen.d[v] === 0 ? '#ffffff' : seen.d[v] === radius ? '#ffffff' : on ? KINDS[kind][2] : '#475569';
      ctx.beginPath();
      ctx.arc(x, y, seen.d[v] === 0 ? 5 : on ? 2.2 : 1.4, 0, 2 * Math.PI);
      ctx.fill();
    });
  }, [links, seen, radius, look, kind, n]);
  const curve = useCanvas((ctx, w, h) => {
    const plot = chart(ctx, w, h, { x: [0, far], y: [0, 1], xName: 'steps', yName: 'share within reach', yTicks: [0, 0.5, 1], fmtY: (v) => percent(v, 0) });
    for (const k of NAMES) {
      const { grown: g, links: l } = all[k];
      polyline(ctx, Array.from({ length: far + 1 }, (_, i): [number, number] => [plot.x(i), plot.y(g[Math.min(i, g.length - 1)] / l.length)]), k === kind ? KINDS[k][2] : `${KINDS[k][2]}77`, k === kind ? 3 : 1.5);
    }
    label(ctx, KINDS[kind][0], w - 16, 14, KINDS[kind][2], 'right');
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(plot.x(radius), plot.y(reached / n), 4, 0, 2 * Math.PI);
    ctx.fill();
  }, [all, kind, radius, far, reached, n]);
  return (
    <DemoFrame>
      <canvas ref={canvas} role="img" aria-label={`${count(reached)} of ${count(n)} vertices lie within ${radius} steps.`} className="block h-[360px] w-full sm:h-[500px]" style={{ background: INK.background }} />
      <canvas ref={curve} role="img" aria-label="The share of the vertices within reach, for the three graphs." className="block h-[200px] w-full border-t border-white/10" style={{ background: INK.background }} />
      <DemoControls>
        <div className="flex flex-wrap gap-2">
          <OptionGroup aria-label="Graph" value={kind} onValueChange={setKind} options={NAMES.map((k) => ({ value: k, label: KINDS[k][0] }))} />
          <OptionGroup aria-label="Picture" value={look} onValueChange={setLook} options={[{ value: 'steps', label: 'Rings by distance' }, { value: 'circle', label: 'All on a circle' }]} />
        </div>
        <LabeledSlider label="Steps" value={radius} displayValue={String(radius)} min={0} max={far} step={1} onValueChange={setRadius} />
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={count(reached)} label={`of ${count(n)} vertices within reach`} />
          <DemoStat value={seen.most} label="steps to the farthest one" />
          <DemoStat value={second.toFixed(3)} label="second eigenvalue, with 3 the largest" />
        </div>
        <DemoCallout>
          {kind === 'comb'
            ? 'In a honeycomb the number within reach grows like the square of the distance, and there is always an easy cut. The second eigenvalue is close to 3.'
            : kind === 'rule'
              ? 'The vertices are the numbers from 0 to 1008. Each is joined to the next, to the one before and to its inverse, counting round after 1008. Nothing is left to chance, and still the graph spreads nearly as well as a random one.'
              : 'Everyone has three links, chosen by chance. At first the number within reach doubles with every step, as it would in a tree. After that there is hardly anyone left to reach.'}
          {kind !== 'comb' && ` Large graphs with three links each can’t stay below 2.828 for the second eigenvalue, and this one is ${second < Math.sqrt(8) ? 'even a little below that' : 'not far above it'}.`}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
