'use client';

import React, { useMemo, useRef, useState } from 'react';
import { DemoControls, DemoFrame, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { useSinglePointerDrag } from '@/hooks/useSinglePointerDrag';
import { degrees, makeGraph, neighbours, type Graph } from '@/lib/graph-theory/graph';
import { gnp, newcomers, regular } from '@/lib/graph-theory/random';
import { largeShare, reach, threshold } from '@/lib/graph-theory/spreading';
import { makeRandom } from '@/lib/quantum-mechanics/random';
import { DemoCallout, INK, Key, Legend, chart, count, percent, polyline, useCanvas, useSimLoop, valueUnder } from '../shared/kit';

const N = 5000;
const DOTS = 1500;
const NETS = {
  chance: ['Joined at random', () => makeGraph(N, gnp(N, 4 / N, makeRandom(4)))],
  even: ['Four links each', () => regular(N, 4, makeRandom(4))],
  hubs: ['With hubs', () => makeGraph(N, newcomers(N, 2, true, makeRandom(4)))],
} as const satisfies Record<string, readonly [string, () => Graph]>;
type Kind = keyof typeof NETS;

export function DieOutOrTakeOff() {
  const box = useRef<HTMLDivElement>(null);
  const rand = useRef(makeRandom(8));
  const [kind, setKind] = useState<Kind>('chance');
  const [t, setT] = useState(0.35);
  const { adj, degree } = useMemo(() => {
    const g = NETS[kind][1]();
    return { adj: neighbours(g), degree: degrees(g) };
  }, [kind]);
  const [seen, setSeen] = useState<{ kind: Kind; dots: [number, number][] }>({ kind, dots: [] });
  const dots = seen.kind === kind ? seen.dots : [];
  useSimLoop(() => {
    const until = performance.now() + 7;
    const add: [number, number][] = [];
    do {
      const x = rand.current();
      add.push([x, reach(adj, x, Math.floor(rand.current() * N), rand.current) / N]);
    } while (performance.now() < until && dots.length + add.length < DOTS);
    setSeen({ kind, dots: [...dots, ...add] });
  }, dots.length < DOTS, box);
  const from = threshold(degree);
  const curve = useMemo(() => Array.from({ length: 101 }, (_, i): [number, number] => [i / 100, largeShare(degree, i / 100)]), [degree]);
  const canvas = useCanvas((ctx, w, h) => {
    const plot = chart(ctx, w, h, { x: [0, 1], y: [0, 1], xName: 'chance that a link passes it on', yName: 'share of the network reached', yTicks: [0, 0.5, 1], fmtX: (v) => percent(v, 0), fmtY: (v) => percent(v, 0) });
    ctx.fillStyle = 'rgba(148, 163, 184, 0.1)';
    ctx.fillRect(plot.left, plot.top, plot.x(Math.min(1, from)) - plot.left, plot.height);
    for (const [x, y] of dots) {
      ctx.fillStyle = y > 0.02 ? 'rgba(251, 113, 133, 0.65)' : 'rgba(56, 189, 248, 0.5)';
      ctx.beginPath();
      ctx.arc(plot.x(x), plot.y(y), 2.4, 0, 2 * Math.PI);
      ctx.fill();
    }
    polyline(ctx, curve.map(([x, y]): [number, number] => [plot.x(x), plot.y(y)]), INK.exact, 1.5);
    ctx.strokeStyle = INK.pick;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(plot.x(t), plot.top);
    ctx.lineTo(plot.x(t), plot.top + plot.height);
    ctx.stroke();
  }, [dots, curve, from, t]);
  const close = dots.filter(([x]) => Math.abs(x - t) < 0.05);
  const large = close.filter((d) => d[1] > 0.02);
  const next = t / from;
  /** How the outbreaks near the line are spread over the possible sizes, in steps of 4%. */
  const spread = useCanvas((ctx, w, h) => {
    const bins = Array.from({ length: 25 }, () => [0, 0]);
    for (const [, y] of close) bins[Math.min(24, Math.floor(y * 25))][y > 0.02 ? 1 : 0]++;
    const top = Math.max(5, ...bins.map(([a, b]) => a + b));
    const plot = chart(ctx, w, h, { x: [0, 1], y: [0, top], xName: 'share of the network reached', yName: 'outbreaks near the amber line', yTicks: [0, Math.floor(top / 2), top], fmtX: (v) => percent(v, 0) });
    bins.forEach(([small, big], i) => {
      const [x0, x1] = [plot.x(i / 25) + 1, plot.x((i + 1) / 25) - 1];
      ctx.fillStyle = INK.other;
      ctx.fillRect(x0, plot.y(small), x1 - x0, plot.y(0) - plot.y(small));
      ctx.fillStyle = INK.warn;
      ctx.fillRect(x0, plot.y(small + big), x1 - x0, plot.y(small) - plot.y(small + big));
    });
  }, [dots, t]);
  const aim = (e: { clientX: number; clientY: number; currentTarget: Element }) => setT(Math.round(100 * valueUnder(e, [0, 1])) / 100);
  const drag = useSinglePointerDrag<true>({ onStart: (e) => (aim(e), true), onMove: aim });
  return (
    <DemoFrame>
      <div ref={box}>
        <canvas ref={canvas} {...drag} role="img" aria-label={`${count(dots.length)} outbreaks, each a dot. Large ones are possible from a chance of ${percent(from, 0)} on.`} className="block h-[330px] w-full cursor-ew-resize sm:h-[440px]" style={{ background: INK.background, touchAction: 'pan-y pinch-zoom' }} />
        <canvas ref={spread} role="img" aria-label={`Of ${close.length} outbreaks near the line, ${large.length} grew large.`} className="block h-[170px] w-full border-t border-white/10" style={{ background: INK.background }} />
      </div>
      <DemoControls>
        <Legend>
          <Key dot colour={INK.other}>an outbreak that stayed below 2%</Key>
          <Key dot colour={INK.warn}>one that grew larger</Key>
          <Key colour={INK.exact}>predicted size of a large one</Key>
          <Key colour="rgba(148, 163, 184, 0.45)">shaded: too weak to take off</Key>
        </Legend>
        <OptionGroup aria-label="Network" value={kind} onValueChange={setKind} options={(Object.keys(NETS) as Kind[]).map((k) => ({ value: k, label: NETS[k][0] }))} />
        <LabeledSlider label="Chance that a link passes it on" value={t} displayValue={percent(t, 0)} min={0} max={1} step={0.01} onValueChange={setT} />
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={percent(from, 0)} label="is the threshold, from the numbers of links" />
          <DemoStat value={next.toFixed(1)} label="new cases caused by an early case, on average" />
          <DemoStat value={close.length ? percent(large.length / close.length, 0) : '—'} label={`of ${close.length} outbreaks near the amber line grew large, predicted ${percent(largeShare(degree, t), 0)}`} />
        </div>
        <DemoCallout>
          {next < 0.999
            ? 'Each case causes fewer than one new case on average, so every outbreak dies out. Some last a while, but none reaches a fixed share of a large network.'
            : next < 1.3
              ? 'This is close to the threshold. Outbreaks come in all sizes here, and it takes luck to grow large.'
              : t > 0.9
                ? `Almost every link passes it on, and nearly every outbreak reaches about ${percent(largeShare(degree, t), 0)} of the network.`
                : `Now there are two kinds of outbreak and hardly anything in between: some die out early by luck, the others reach about ${percent(largeShare(degree, t), 0)} of the network.`}
          {kind === 'hubs' && ' With hubs the threshold is low, because a hub is easily reached and then passes it to many. The larger such a network grows, the closer to zero the threshold moves. The white curve is slightly off here, because it takes the network to be joined at random and this one grew.'}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
