'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { newcomers } from '@/lib/graph-theory/random';
import { makeRandom } from '@/lib/quantum-mechanics/random';
import { NetworkView, bytes, makeNet } from '../shared/NetworkView';
import { useLayout } from '../shared/useLayout';
import { DemoCallout, INK, Key, Legend, chart, count, percent, polyline, useCanvas, useSimLoop } from '../shared/kit';

const N = 1500;
const M = 2;

/** The share of vertices with at least k links that each rule leads to in the long run. */
export const tail = (byLinks: boolean, k: number) => (k <= M ? 1 : byLinks ? (M * (M + 1)) / (k * (k + 1)) : (M / (M + 1)) ** (k - M));

export function ScaleFreeDemo() {
  const box = useRef<HTMLDivElement>(null);
  const [rule, setRule] = useState<'links' | 'even'>('links');
  const [seed, setSeed] = useState(3);
  const [shown, setShown] = useState(N);
  const [run, setRun] = useState(false);
  const edges = useMemo(() => newcomers(N, M, rule === 'links', makeRandom(seed)), [rule, seed]);
  const net = useMemo(() => {
    const out = makeNet(N, edges, { size: 2 });
    out.edgeColour = new Uint8Array(4 * edges.length);
    return out;
  }, [edges]);
  const layout = useLayout(net, edges, seed);
  const degree = useMemo(() => {
    const d = new Int32Array(N);
    for (const [a, b] of edges) {
      if (b >= shown) break;
      d[a]++;
      d[b]++;
    }
    return d;
  }, [edges, shown]);
  useMemo(() => {
    const [hub, plain, link] = [bytes(INK.pick), bytes(INK.node), bytes('rgba(148, 163, 184, 0.28)')];
    for (let v = 0; v < N; v++) {
      net.size[v] = 1 + 0.85 * Math.sqrt(degree[v]);
      net.colour.set(degree[v] >= 25 ? hub : plain, 4 * v);
      if (v >= shown) net.colour[4 * v + 3] = 0;
    }
    edges.forEach(([, b], i) => {
      net.edgeColour.set(link, 4 * i);
      if (b >= shown) net.edgeColour[4 * i + 3] = 0;
    });
  }, [net, edges, degree, shown]);
  useSimLoop((dt) => {
    const next = Math.min(N, Math.ceil(shown * (1 + 0.5 * dt)) + 1);
    setShown(next);
    if (next >= N) setRun(false);
  }, run, box);
  const sorted = useMemo(() => [...degree.subarray(0, shown)].sort((a, b) => b - a), [degree, shown]);
  const top = Math.max(1, Math.ceil(shown / 100));
  const held = sorted.slice(0, top).reduce((a, b) => a + b, 0) / Math.max(1, sorted.reduce((a, b) => a + b, 0));
  const canvas = useCanvas((ctx, w, h) => {
    const plot = chart(ctx, w, h, { x: [0, 2.4], y: [-3.3, 0], xName: 'links', yName: 'share of vertices with at least that many', xTicks: [0, 1, 2], yTicks: [-3, -2, -1, 0], fmtX: (v) => String(10 ** v), fmtY: (v) => percent(10 ** v, v < -2 ? 1 : 0) });
    ctx.save();
    ctx.beginPath();
    ctx.rect(plot.left, plot.top, plot.width, plot.height);
    ctx.clip();
    ctx.setLineDash([5, 4]);
    for (const byLinks of [true, false]) {
      const line = Array.from({ length: 120 }, (_, i) => 2 + i * 2);
      polyline(ctx, line.map((k): [number, number] => [plot.x(Math.log10(k)), plot.y(Math.log10(Math.max(1e-9, tail(byLinks, k))))]), (rule === 'links') === byLinks ? INK.exact : 'rgba(226, 232, 240, 0.3)', 1.3);
    }
    ctx.setLineDash([]);
    const dots = new Map<number, number>();
    sorted.forEach((k, i) => dots.set(k, (i + 1) / sorted.length));
    for (const [k, share] of dots) {
      ctx.fillStyle = k >= 25 ? INK.pick : INK.node;
      ctx.beginPath();
      ctx.arc(plot.x(Math.log10(Math.max(1, k))), plot.y(Math.log10(share)), 3, 0, 2 * Math.PI);
      ctx.fill();
    }
    ctx.restore();
  }, [sorted, rule]);
  return (
    <DemoFrame>
      <div ref={box}>
        <NetworkView net={net} version={`${rule} ${seed} ${shown}`} moving onFrame={layout.tick} onGrab={layout.grab} fitKey={`${rule} ${seed}`} label={`A network of ${count(shown)} vertices that grew one at a time.`} />
        <canvas ref={canvas} role="img" aria-label={`The best linked vertex has ${sorted[0]} links.`} className="block h-[230px] w-full border-t border-white/10" style={{ background: INK.background }} />
      </div>
      <DemoControls>
        <Legend>
          <Key dot colour={INK.pick}>25 links or more</Key>
          <Key dot colour={INK.node}>fewer</Key>
          <Key dashed colour={INK.exact}>predicted for a very large network</Key>
        </Legend>
        <OptionGroup aria-label="Whom newcomers choose" value={rule} onValueChange={setRule} options={[{ value: 'links', label: 'Prefer the well connected' }, { value: 'even', label: 'Choose anyone' }]} />
        <LabeledSlider label="Vertices so far" value={shown} displayValue={count(shown)} min={3} max={N} step={1} onValueChange={(v) => (setShown(v), setRun(false))} />
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => (!run && shown >= N ? setShown(3) : undefined, setRun(!run))}>{run ? 'Pause' : 'Watch it grow'}</ActionButton>
          <ActionButton onClick={() => setSeed(seed + 1)}>Another history</ActionButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={sorted[0]} label="links of the best linked" />
          <DemoStat value={degree.indexOf(sorted[0]) + 1} label="its place in the order of arrival" />
          <DemoStat value={percent(held, 0)} label="of all links end at the best linked 1%" />
        </div>
        <DemoCallout>
          {rule === 'links'
            ? 'Each newcomer links to two others, and a vertex with twice as many links is twice as likely to be chosen. The rich get richer: a few early vertices grow into hubs. On these axes, the dots follow a nearly straight line.'
            : 'Each newcomer links to two others, picked evenly. Early vertices still have an advantage, but it stays small. The dots bend down steeply, and there are no hubs.'}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
