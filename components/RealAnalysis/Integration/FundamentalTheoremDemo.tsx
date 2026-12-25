'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, LabeledSlider, ToggleButton } from '@/components/shared/DemoControls';
import { runningArea } from '@/lib/real-analysis/darboux';
import { INK, Key, Legend, Stage, Stat, DemoCallout, axes, box, caption, clamp, disc, line, makeFrame, plain, spanOf, ticks, trace, type Frame } from '../shared/kit';

const BINS = 200;
const LONG = 10;
const SHAPES: Record<string, (t: number) => number> = {
  Tides: (t) => 1.1 * Math.sin(t * 1.25) + 0.45 * Math.sin(t * 3.1 + 1),
  Tap: (t) => (t < 3 ? 0.4 : t < 7 ? 1.6 : -1.1),
  Ramp: (t) => 0.4 * t - 2,
};
const make = (g: (t: number) => number) => Array.from({ length: BINS + 1 }, (_, i) => g((i / BINS) * LONG));
/** A step between two samples this large is drawn and treated as a jump. */
const JUMP = 0.75;

/** Draw how fast water flows in; the second curve is how much there is. Its slope gives back what you drew. */
export function FundamentalTheoremDemo() {
  const [rate, setRate] = useState(() => make(SHAPES.Tides));
  const [at, setAt] = useState(3.7);
  const [zoom, setZoom] = useState(false);
  const last = useRef<{ i: number; v: number } | null>(null);
  const x = useMemo(() => rate.map((_, i) => (i / BINS) * LONG), [rate]);
  const total = useMemo(() => runningArea(x, rate), [x, rate]);
  const k = Math.min(BINS - 1, Math.floor((at / LONG) * BINS));
  const u = (at / LONG) * BINS - k;
  const now = rate[k] + (rate[k + 1] - rate[k]) * u;
  const step = LONG / BINS;
  const here = total[k] + u * step * (rate[k] + (u * (rate[k + 1] - rate[k])) / 2);
  const jump = Math.abs(rate[k + 1] - rate[k]) > JUMP || (u < 0.05 && k > 0 && Math.abs(rate[k] - rate[k - 1]) > JUMP);
  const span = spanOf([...total, 0], 0.12);
  const lower = (f: Frame) => {
    const half = zoom ? 0.35 : LONG / 2;
    const m = { left: f.left, right: f.w - f.left - f.width, top: f.h / 2 + 28, bottom: 26 };
    return zoom ? makeFrame(f.w, f.h, [at - half, at + half], [here - 0.7, here + 0.7], m) : makeFrame(f.w, f.h, [0, LONG], span, m);
  };
  const draw = (t: number, v: number) => {
    const i = Math.round(clamp(t / LONG, 0, 1) * BINS);
    const y = clamp(v, -2.4, 2.4);
    const from = last.current ?? { i, v: y };
    last.current = { i, v: y };
    setRate((r) => r.map((old, j) => (j < Math.min(from.i, i) || j > Math.max(from.i, i) ? old : from.i === i ? y : from.v + ((y - from.v) * (j - from.i)) / (i - from.i))));
  };
  return (
    <DemoFrame>
      <Stage
        height={(w) => clamp(w * 0.75, 440, 580)}
        label="A rate that you draw, and the total that it builds up"
        frame={(w, h) => makeFrame(w, h, [0, LONG], [-2.5, 2.5], { left: 40, right: 14, top: 26, bottom: h / 2 + 22 })}
        deps={[rate, at, zoom]}
        handles={[{ id: 'at', label: 'the moment t', axis: 'x', x: at, y: -2.5, colour: INK.point, step: 0.05, set: (t) => setAt(clamp(t, 0, LONG - 1e-6)) }]}
        scrub={(t, v, phase, f) => {
          if (phase === 'end' || phase === 'cancel') last.current = null;
          else if (phase === 'start' && f.y(v) > f.h / 2) last.current = null;
          else {
            if (phase === 'start') last.current = null;
            else if (!last.current) return;
            draw(t, v);
          }
        }}
        draw={(ctx, f) => {
          axes(ctx, f, [0, 2, 4, 6, 8, 10], [-2, -1, 0, 1, 2]);
          const zero = f.y(0);
          for (let i = 0; i <= k; i++) {
            const y = f.y(rate[i]);
            const [x0, x1] = [f.x(x[i]), Math.min(f.x(at), f.x(x[i + 1]))];
            box(ctx, x0, Math.min(y, zero), x1 - x0 + 0.4, Math.abs(y - zero), rate[i] >= 0 ? 'rgba(52, 211, 153, 0.30)' : 'rgba(251, 113, 133, 0.30)');
          }
          const pieces: [number, number][] = [];
          rate.forEach((v, i) => {
            if (i && Math.abs(v - rate[i - 1]) > JUMP) pieces.push([NaN, NaN]);
            pieces.push([x[i], v]);
          });
          trace(ctx, f, pieces, INK.curve, 2.8, [], 8);
          line(ctx, f.x(at), f.top, f.x(at), f.top + f.height, INK.point, 1.5);
          disc(ctx, f.x(at), f.y(now), 4.5, INK.point);
          caption(ctx, 'rate f(t): draw here', 8, 11);
          const g = lower(f);
          axes(ctx, g, zoom ? ticks(g.x0, g.x1, 4) : [0, 2, 4, 6, 8, 10], ticks(g.y0, g.y1, 4));
          trace(ctx, g, total.map((v, i): [number, number] => [x[i], v]), INK.other, 2.8, [], 8);
          const reach = zoom ? 1 : 1.3;
          trace(ctx, g, [[at - reach, here - reach * now], [at + reach, here + reach * now]], INK.point, 2, [6, 4]);
          disc(ctx, g.x(at), g.y(here), 5, INK.point);
          caption(ctx, 'total so far, F(t)', 8, g.top - 14);
        }}
      />
      <DemoControls>
        <Legend>
          <Key colour={INK.curve}>the rate</Key>
          <Key colour={INK.other}>the total: area above zero minus area below, up to t</Key>
          <Key colour={INK.point}>line with slope f(t)</Key>
        </Legend>
        <div className="flex flex-wrap gap-2">
          {Object.entries(SHAPES).map(([n, g]) => <ActionButton key={n} onClick={() => setRate(make(g))}>{n}</ActionButton>)}
          <ToggleButton pressed={zoom} onPressedChange={setZoom}>Look closely at the total</ToggleButton>
        </div>
        <LabeledSlider label="t" displayValue={at.toFixed(2)} value={at} min={0} max={LONG - 0.01} step={0.01} onValueChange={setAt} />
        <div className="grid grid-cols-2 gap-3">
          <Stat value={plain(Number(now.toFixed(3)))} label="rate at t = slope of the total at t" tone="amber" alarming={jump} />
          <Stat value={plain(Number(here.toFixed(3)))} label="total at t" tone="blue" />
        </div>
        <DemoCallout>
          {jump
            ? 'Here the rate jumps. The total has no gap, but it has a corner, and at a corner there is no single slope. The theorem needs the rate to be continuous at t.'
            : 'In a short time h the total grows by about f(t) times h, because the rate hardly changes. So the slope of the total is the rate. Differentiating undoes the integral.'}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
