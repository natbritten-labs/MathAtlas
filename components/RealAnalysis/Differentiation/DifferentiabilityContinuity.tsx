'use client';

import React, { useState } from 'react';
import { DemoControls, DemoFrame, LabeledSlider } from '@/components/shared/DemoControls';
import { INK, Key, Legend, Stage, Stat, DemoCallout, axes, caption, clamp, clipTo, disc, line, makeFrame, plain, sci, trace, type Ctx, type Frame } from '../shared/kit';

const value = (x: number, p: number) => (x === 0 ? 0 : Math.abs(x) ** p * Math.sin(1 / x));
const rate = (x: number, p: number) => {
  const r = Math.abs(x);
  return Math.sign(x) * p * r ** (p - 1) * Math.sin(1 / x) - r ** (p - 2) * Math.cos(1 / x);
};

/** A graph that wiggles faster than the pixels: each column is filled from its lowest to its highest value. */
function shiver(ctx: Ctx, f: Frame, g: (x: number) => number, envelope: (x: number) => [number, number], colour: string) {
  clipTo(ctx, f, () => {
    ctx.strokeStyle = colour;
    ctx.lineWidth = 2;
    ctx.beginPath();
    let pen = false;
    const step = (f.x1 - f.x0) / f.width;
    for (let i = 0; i <= f.width; i++) {
      const x = f.x0 + i * step;
      // turns of 1/x inside this column
      const near = Math.max(Math.abs(x) - step / 2, 1e-300);
      if (step / (near * near) > 5 || Math.abs(x) < step) {
        const [lo, hi] = envelope(Math.abs(x) + step / 2);
        const [t, b] = [clamp(f.y(hi), -9999, 9999), clamp(f.y(lo), -9999, 9999)];
        ctx.globalAlpha = 0.55;
        ctx.fillStyle = colour;
        ctx.fillRect(f.left + i - 0.5, t, 1, Math.max(1, b - t));
        ctx.globalAlpha = 1;
        pen = false;
        continue;
      }
      for (let k = 0; k < 6; k++) {
        const u = x + (k / 6) * step;
        const y = clamp(f.y(g(u)), -9999, 9999);
        if (pen) ctx.lineTo(f.x(u), y);
        else ctx.moveTo(f.x(u), y);
        pen = true;
      }
    }
    ctx.stroke();
  });
}

/** xᵖ sin(1/x) and its derivative, near the one point where all the trouble is. */
export function DifferentiabilityContinuity() {
  const [p, setP] = useState(2);
  const [zoom, setZoom] = useState(0.6);
  const [goal, setGoal] = useState(0.5);
  const half = 10 ** -zoom;
  const tall = half ** p;
  // heights of the second picture: what the derivative does at the edge of the window
  const wild = p < 2;
  const high = p >= 2 ? Math.max(1.6 * half ** Math.max(0, p - 2), 1e-12) : Math.min(1e6, 1.8 * (half / 4) ** (p - 2));
  const chord = (h: number) => (h === 0 ? 0 : value(h, p) / h);
  // where the derivative takes the value asked for, closest to 0 first
  const hits: number[] = [];
  if (p <= 2 || Math.abs(goal * high) < 1e-9) {
    const wanted = goal * high;
    let k = Math.ceil(1 / half / Math.PI);
    for (; hits.length < 40 && k < 1 / half / Math.PI + 400; k++) {
      const [x0, x1] = [1 / (Math.PI * (k + 1)), 1 / (Math.PI * k)];
      let [l, r] = [x0, x1];
      const [a, b] = [rate(l, p) - wanted, rate(r, p) - wanted];
      if (a * b > 0) continue;
      for (let i = 0; i < 50; i++) {
        const m = (l + r) / 2;
        if ((rate(m, p) - wanted) * a > 0) l = m;
        else r = m;
      }
      hits.push(l);
    }
  }
  return (
    <DemoFrame>
      <Stage
        height={(w) => clamp(w * 0.72, 430, 560)}
        label={`x to the power ${p} times sin(1/x), and its derivative, for x up to ${sci(half)}`}
        frame={(w, h) => makeFrame(w, h, [-half, half], [-tall * 1.15, tall * 1.15], { left: 58, right: 14, top: 26, bottom: h / 2 + 22 })}
        deps={[p, zoom, goal]}
        draw={(ctx, f) => {
          axes(ctx, f, [-half, -half / 2, 0, half / 2, half], [-tall, 0, tall], (v) => sci(v), (v) => sci(v));
          for (const s of [1, -1]) trace(ctx, f, Array.from({ length: 201 }, (_, i): [number, number] => [half * (-1 + i / 100), s * Math.abs(half * (-1 + i / 100)) ** p]), INK.epsilon, 1.3, [5, 4]);
          shiver(ctx, f, (x) => value(x, p), (x) => [-(x ** p), x ** p], INK.curve);
          disc(ctx, f.x(0), f.y(0), 4.5, INK.point);
          caption(ctx, 'f(x)', 8, 11);
          const g = makeFrame(f.w, f.h, [-half, half], [-high * 1.1, high * 1.1], { left: 58, right: 14, top: f.h / 2 + 26, bottom: 26 });
          axes(ctx, g, [-half, -half / 2, 0, half / 2, half], [-high, 0, high], (v) => sci(v), (v) => sci(v));
          shiver(ctx, g, (x) => rate(x, p), (x) => {
            // near 0 the second part rules; with p < 2 it has no bound
            const m = p * x ** (p - 1) + (wild ? 1e9 : x ** (p - 2));
            return [-m, m];
          }, INK.other);
          line(ctx, g.left, g.y(goal * high), g.left + g.width, g.y(goal * high), INK.point, 1.4, [6, 4]);
          for (const x of hits) disc(ctx, g.x(x), g.y(goal * high), 3, INK.point);
          if (p > 1) disc(ctx, g.x(0), g.y(0), 5, INK.exact);
          caption(ctx, 'f′(x)', 8, g.top - 13);
        }}
      />
      <DemoControls>
        <Legend>
          <Key colour={INK.curve}>f(x) = |x|<sup>p</sup> sin(1/x), with f(0) = 0</Key>
          <Key colour={INK.epsilon}>|x|<sup>p</sup> and −|x|<sup>p</sup></Key>
          <Key colour={INK.other}>its derivative</Key>
          {p > 1 && <Key colour={INK.exact} dot>f′(0) = 0</Key>}
        </Legend>
        <LabeledSlider label="p" displayValue={plain(p)} value={p} min={0.2} max={4} step={0.1} onValueChange={(v) => setP(Math.round(v * 10) / 10)} />
        <LabeledSlider label="Zoom" displayValue={<>10<sup>{zoom.toFixed(1)}</sup></>} value={zoom} min={0} max={6} step={0.05} onValueChange={setZoom} />
        <LabeledSlider label="Slope to look for" displayValue={sci(goal * high)} value={goal} min={-0.6} max={0.6} step={0.01} onValueChange={setGoal} />
        <div className="grid grid-cols-3 gap-3">
          <Stat value="yes" label="continuous at 0, for every p above 0" />
          <Stat value={p > 1 ? 'yes, 0' : 'no'} label="derivative at 0" alarming={p <= 1} />
          <Stat value={p > 2 ? 'yes' : 'no'} label="derivative continuous at 0" alarming={p <= 2} />
        </div>
        <DemoCallout>
          {p <= 1
            ? `The line from 0 to a point of the curve has a slope, and as the point moves towards 0 this slope ${p === 1 ? 'keeps swinging between −1 and 1' : 'swings between ever larger values of both signs'}. At x = ${sci(half * 0.9)} it is ${sci(chord(half * 0.9)).replace('-', '−')}. It never settles. So the function is continuous at 0 and has no derivative there.`
            : p <= 2
              ? `The derivative exists everywhere, even at 0. But close to 0 it ${p === 2 ? 'keeps swinging between about −1 and 1' : 'swings without bound'}, and so it has no limit there. A derivative can fail to be continuous. It still never skips a value: the amber line is met again and again.`
              : 'With p above 2 the swings of the derivative shrink towards 0 as well, and it is continuous. Lower p to 2 to see that change.'}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
