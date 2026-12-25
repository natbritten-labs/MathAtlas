'use client';

import React, { useMemo, useState } from 'react';
import { DemoControls, DemoFrame, LabeledSlider } from '@/components/shared/DemoControls';
import { readLimit } from '@/lib/real-analysis/limits';
import { INK, Key, Legend, Stage, Stat, TypeBox, DemoCallout, axes, box, caption, clamp, count, cross, disc, graphOf, line, makeFrame, plain, powerTick, spanOf, ticks, trace, type Frame } from '../shared/kit';
import { PRESETS, checkFamily, good, presetFor } from './families';

const COLS = 260;
const TOP = 6;
/** Values of n at which the distance is checked: every one up to 60, then spread out. */
const STEPS = (() => {
  const out: number[] = [];
  for (let n = 1; n <= 10 ** TOP; n = Math.max(n + 1, Math.floor(n * 1.045))) out.push(n);
  return out;
})();

/** How long each x has to wait before the functions stay within ε of their limit there. */
export function PointwiseConvergenceDemo() {
  const [source, setSource] = useState('x^n');
  const [on, setOn] = useState<[number, number]>([0, 1]);
  const [e, setE] = useState(-0.6);
  const [ln, setLn] = useState(0.7);
  const [at, setAt] = useState(0.8);
  const eps = 10 ** e;
  const n = Math.round(10 ** ln);
  const f = useMemo(() => good(source).f, [source]);
  const limits = useMemo(() => Array.from({ length: COLS + 1 }, (_, i) => {
    const x = on[0] + ((on[1] - on[0]) * i) / COLS;
    const l = readLimit((m) => f(x, m));
    return { x, l: l.kind === 'number' ? l.v : null };
  }), [f, on]);
  const waits = useMemo(() => limits.map(({ x, l }) => {
    if (l === null) return Infinity;
    for (let k = STEPS.length - 1; k >= 0; k--) if (!(Math.abs(f(x, STEPS[k]) - l) < eps)) return k === STEPS.length - 1 ? Infinity : STEPS[k + 1];
    return 1;
  }), [limits, f, eps]);
  const col = Math.round(((at - on[0]) / (on[1] - on[0])) * COLS);
  const x = limits[col].x;
  const [wait, limit] = [waits[col], limits[col].l];
  const span = useMemo(() => spanOf(limits.flatMap(({ x: t, l }) => [f(t, 1), f(t, 4), f(t, 30), l ?? NaN]).filter(Number.isFinite), 0.12, 6), [limits, f]);
  const lower = (g: Frame) => makeFrame(g.w, g.h, on, [0, TOP], { left: g.left, right: g.w - g.left - g.width, top: g.h * 0.54 + 34, bottom: 26 });
  const late = waits.filter((w) => w > n).length / waits.length;
  // x that fall between the columns, closer and closer to the ends of the picture
  const straggler = useMemo(() => {
    const probes = [3, 4, 5].flatMap((k) => [on[1] - (on[1] - on[0]) * 10 ** -k, on[0] + (on[1] - on[0]) * 10 ** -k]);
    return probes.find((t) => {
      const l = readLimit((m) => f(t, m));
      return l.kind === 'number' && Math.abs(f(t, n) - l.v) >= eps;
    });
  }, [f, on, n, eps]);
  const none = limits.filter((l) => l.l === null).length / limits.length;
  return (
    <DemoFrame>
      <Stage
        height={(w) => clamp(w * 0.75, 440, 580)}
        label={`Function number ${n} of ${source}, and the wait at every x`}
        frame={(w, h) => makeFrame(w, h, on, span, { left: 46, right: 14, top: 26, bottom: h * 0.46 + 22 })}
        deps={[f, on, limits, waits, n, at]}
        scrub={(t) => Number.isFinite(t) && setAt(clamp(t, on[0], on[1]))}
        draw={(ctx, g) => {
          axes(ctx, g, ticks(on[0], on[1], 5), ticks(span[0], span[1], 4));
          for (const m of [1, 2, 4, 8, 16, 32]) trace(ctx, g, graphOf((t) => f(t, m), g), 'rgba(52, 211, 153, 0.20)', 1.2);
          for (const l of limits) if (l.l !== null) disc(ctx, g.x(l.x), g.y(l.l), 1.7, INK.exact);
          trace(ctx, g, graphOf((t) => f(t, n), g, 2), INK.curve, 2.8, [], 8);
          line(ctx, g.x(x), g.top, g.x(x), g.h - 26, INK.point, 1.3, [4, 4]);
          const y = f(x, n);
          if (limit !== null) line(ctx, g.x(x), clamp(g.y(y), 0, g.h), g.x(x), g.y(limit), INK.point, 4);
          disc(ctx, g.x(x), clamp(g.y(y), g.top, g.top + g.height), 5, INK.point);
          caption(ctx, 'value', 8, 11);
          const p = lower(g);
          axes(ctx, p, ticks(on[0], on[1], 5), [0, 2, 4, 6], undefined, powerTick);
          const w = p.width / COLS;
          waits.forEach((t, i) => {
            const X = p.x(limits[i].x) - w / 2;
            const never = !Number.isFinite(t);
            const Y = never ? p.top : p.y(Math.log10(t));
            const done = t <= n;
            box(ctx, X, Y, w + 0.4, p.top + p.height - Y, never ? 'rgba(251, 113, 133, 0.35)' : done ? 'rgba(52, 211, 153, 0.45)' : 'rgba(167, 139, 250, 0.45)');
          });
          line(ctx, p.left, p.y(ln), p.left + p.width, p.y(ln), INK.curve, 2);
          if (!Number.isFinite(wait)) cross(ctx, p.x(x), p.top + 8, 6);
          else disc(ctx, p.x(x), p.y(Math.log10(wait)), 5, INK.point);
          caption(ctx, 'n from which on the distance stays below ε', 8, p.top - 20);
        }}
      />
      <DemoControls>
        <Legend>
          <Key colour={INK.curve}>function number n; in the second picture, x that seem to have arrived</Key>
          <Key colour={INK.exact} dot>the limit at each x</Key>
          <Key colour={INK.epsilon}>x still waiting</Key>
          <Key colour={INK.fail}>not arrived by n = one million</Key>
        </Legend>
        <TypeBox label={<>f<sub>n</sub>(x) =</>} aria-label="nth function" value={source} check={checkFamily} onChange={(s) => {
          const p = presetFor(s);
          setSource(s);
          if (!p) return;
          setOn(p.on);
          setAt(p.on[0] + 0.8 * (p.on[1] - p.on[0]));
        }} presets={[...PRESETS.map((p) => p.source), 'sin(n x)']} />
        <LabeledSlider label="n" displayValue={count(n)} value={ln} min={0} max={TOP} step={0.01} onValueChange={setLn} />
        <LabeledSlider label="ε" displayValue={eps.toPrecision(2)} value={e} min={-3} max={0} step={0.01} onValueChange={setE} tone="violet" />
        <div className="grid grid-cols-3 gap-3">
          <Stat value={plain(Number(x.toPrecision(3)))} label="x (drag the picture)" tone="amber" />
          <Stat value={limit === null ? 'no limit seen' : Number.isFinite(wait) ? count(wait) : 'over a million'} label="wait at this x, as far as was checked" tone="amber" alarming={!Number.isFinite(wait)} />
          <Stat value={`${late > 0 && late < 0.005 ? 'under 1' : (100 * late).toFixed(0)}%`} label={`of the columns have not arrived at n = ${count(n)}`} tone="purple" />
        </div>
        <DemoCallout>
          {none > 0.5
            ? 'At most of these x the values do not settle, as far as n = one million, so no limit function was found.'
            : late === 0
              ? straggler !== undefined
                ? `At this n every column of the second picture has arrived. But there are x between the columns, and at x = ${plain(straggler)} the distance is still ${plain(Number(Math.abs(f(straggler, n) - (readLimit((m) => f(straggler, m)) as { v: number }).v).toPrecision(2)))}. Whether one n can serve every x at once is the question of uniform convergence.`
                : 'At this n every x in the picture seems to have arrived. If that can be managed for every ε, with an n that does not depend on x, the convergence is uniform.'
              : 'Each x waits for its own time and then stays within ε of its limit. That is pointwise convergence. It says nothing about the longest wait: look for places where the second picture grows without bound.'}
          {' The limits and the waits are read off from values for n up to a million, and in between only some n are checked. That is evidence, not proof.'}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
