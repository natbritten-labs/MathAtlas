'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, LabeledSlider } from '@/components/shared/DemoControls';
import { definedOn, formula, gapOf } from '@/lib/real-analysis/formula';
import { rangeOf } from '@/lib/real-analysis/interval';
import { INK, Key, Legend, MARGIN, Stage, Stat, TypeBox, DemoCallout, axes, caption, clamp, clipTo, count, cross, graphOf, makeFrame, plain, sci, spanOf, ticks, trace } from '../shared/kit';
import { PRESETS, checkFamily, checkLimit, good, presetFor } from './families';

const NS = [1, 2, 3, 5, 7, 10, 15, 22, 32, 47, 68, 100, 150, 220, 320, 470, 680, 1000];

/** Fit a whole graph into a tube around the limit, with a certified bound on the largest distance. */
export function UniformConvergenceDemo() {
  const [source, setSource] = useState('sqrt(x^2 + 1/n)');
  const [limit, setLimit] = useState('abs(x)');
  const [[a, b], setOn] = useState<[number, number]>([-1, 1]);
  const [e, setE] = useState(-0.7);
  const [ln, setLn] = useState(0.6);
  const eps = 10 ** e;
  const n = Math.round(10 ** ln);
  const f = useMemo(() => good(source), [source]);
  const g = useMemo(() => formula(limit), [limit]);
  const odd = presetFor(source)?.limit === limit ? presetFor(source)?.odd : undefined;
  const most = presetFor(source)?.most;
  /** Certain bounds for the largest distance between the nth function and the limit on [a, b]. */
  const measure = useMemo(() => (k: number, budget = 160) => {
    const r = rangeOf(gapOf(f, k, g).enclose, a, b, 1e-6, budget);
    if (!r) return null;
    const [lo, hi] = [Math.max(r.maxLo, -r.minHi, 0), Math.max(r.maxHi, -r.minLo)];
    return { lo, hi, at: r.maxLo >= -r.minHi ? r.maxAt : r.minAt };
  }, [f, g, a, b]);
  const d = useMemo(() => measure(n, 500), [measure, n]);
  const everywhere = useMemo(() => definedOn(gapOf(f, n, g).typed, a, b), [f, g, n, a, b]);
  const list = useMemo(() => NS.map((k) => ({ k, d: measure(k) })), [measure]);
  const fits = !!d && d.hi < eps;
  const breaks = !!d && d.lo >= eps;
  const span = useMemo(() => spanOf([...Array.from({ length: 120 }, (_, i) => a + ((b - a) * i) / 119).flatMap((x) => [f.f(x, 1), f.f(x, 6), g.f(x)])].filter(Number.isFinite), 0.25, 8), [f, g, a, b]);
  const range: [number, number] = [Math.min(span[0], -eps * 0.3), span[1]];
  const first = list.find((l) => l.d && l.d.hi < eps);
  const shrinks = list.every((l) => l.d) && list[NS.length - 1].d!.hi < 0.15 * Math.max(1e-9, list[0].d!.lo);
  const pick = (s: string) => {
    const p = presetFor(s);
    setSource(s);
    if (!p) return;
    setLimit(p.limit);
    setOn(p.odd ? [p.on[0], 0.8] : p.on);
  };
  return (
    <DemoFrame>
      <div className="grid sm:grid-cols-[minmax(0,1fr)_230px]">
        <Stage
          height={(w) => (w > 500 ? 380 : 280)}
          label={`Function number ${n} of ${source} and a tube around ${limit}`}
          frame={(w, h) => makeFrame(w, h, [a, b], range, { ...MARGIN, left: 44, top: 26 })}
          deps={[f, g, a, b, eps, n, d]}
          draw={(ctx, q) => {
            axes(ctx, q, ticks(a, b, 5), ticks(range[0], range[1], 5));
            clipTo(ctx, q, () => {
              ctx.beginPath();
              const xs = Array.from({ length: 201 }, (_, i) => a + ((b - a) * i) / 200);
              xs.forEach((x) => ctx.lineTo(q.x(x), q.y(g.f(x) + eps)));
              [...xs].reverse().forEach((x) => ctx.lineTo(q.x(x), q.y(g.f(x) - eps)));
              ctx.fillStyle = INK.epsilonSoft;
              ctx.fill();
            });
            for (const s of [1, -1]) trace(ctx, q, graphOf((x) => g.f(x) + s * eps, q), INK.epsilon, 1.2);
            trace(ctx, q, graphOf(g.f, q), INK.exact, 1.6, [6, 4]);
            const curve = graphOf((x) => f.f(x, n), q, 2);
            trace(ctx, q, curve, INK.curve, 2.6, [], 8);
            trace(ctx, q, curve.map(([x, y]) => [x, Math.abs(y - g.f(x)) >= eps ? y : NaN]), INK.fail, 3.4);
            if (breaks) cross(ctx, q.x(d!.at), clamp(q.y(f.f(d!.at, n)), q.top + 7, q.top + q.height - 7), 7);
            caption(ctx, 'value', 8, 11);
          }}
        />
        <Stage
          height={(w) => (w > 240 ? 210 : 380)}
          className="border-t border-white/10 sm:border-l sm:border-t-0"
          label="Largest distance from the limit against n"
          frame={(w, h) => makeFrame(w, h, [0, 3], [-3.2, 0.6], { left: 42, right: 14, top: 26, bottom: 28 })}
          deps={[list, eps, n]}
          draw={(ctx, q) => {
            axes(ctx, q, [0, 1, 2, 3], [-3, -2, -1, 0], (v) => String(10 ** v), (v) => (v === 0 ? '1' : `10^${v}`));
            trace(ctx, q, [[0, e], [3, e]], INK.epsilon, 1.6, [6, 4]);
            const pts = list.filter((l) => l.d).map((l): [number, number] => [Math.log10(l.k), Math.log10(Math.max(1e-9, l.d!.hi))]);
            trace(ctx, q, pts, INK.other, 2.2);
            if (d) trace(ctx, q, [[ln, -3.2], [ln, Math.log10(Math.max(1e-9, d.hi))]], INK.curve, 2);
            caption(ctx, 'largest distance, against n', 8, 11);
          }}
        />
      </div>
      <DemoControls>
        <Legend>
          <Key colour={INK.curve}>function number n</Key>
          <Key colour={INK.exact}>the limit</Key>
          <Key colour={INK.epsilon}>tube of half-width ε</Key>
          <Key colour={INK.fail}>outside the tube</Key>
        </Legend>
        <TypeBox label={<>f<sub>n</sub>(x) =</>} aria-label="nth function" value={source} check={checkFamily} onChange={pick} presets={PRESETS.map((p) => p.source)} />
        <TypeBox label="limit =" aria-label="limit function" value={limit} check={checkLimit} onChange={setLimit} />
        <LabeledSlider label="n" displayValue={count(n)} value={ln} min={0} max={3} step={0.005} onValueChange={setLn} />
        <LabeledSlider label="ε" displayValue={eps.toPrecision(2)} value={e} min={-3} max={0} step={0.01} onValueChange={setE} tone="violet" />
        {most !== undefined && <LabeledSlider label="Second end of the interval" displayValue={plain(b)} value={b} min={0.2} max={most} step={0.01} onValueChange={(v) => setOn([a, Math.round(v * 100) / 100])} />}
        <div className="flex flex-wrap gap-2">
          <ActionButton primary disabled={!first} onClick={() => setLn(Math.log10(first!.k))}>Find an n that fits</ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Stat value={d ? (d.hi - d.lo < 1e-3 * Math.max(d.hi, 1e-3) ? sci(d.hi) : `${sci(d.lo)} to ${sci(d.hi)}`) : 'none'} label="largest distance from the limit on the whole interval" tone="blue" />
          <Stat value={d ? (fits ? 'inside' : breaks ? 'outside' : 'could not tell') : 'no value'} label="the graph and the tube" tone={fits ? 'emerald' : 'rose'} />
        </div>
        <DemoCallout>
          {!d
            ? 'One of the formulas has no value on part of this interval.'
            : odd && b >= odd.x
              ? `With the point x = ${plain(odd.x)} included the limit there is ${plain(odd.y)}, not 0. Next to it are points where the function is as close to 1 as you like, so no n gets the whole graph into a thin tube. Move the end in, to 0.95 say.`
              : fits
                ? everywhere
                  ? 'The whole graph is inside the tube. That is proved for every x at once, by bounds on the difference.'
                  : 'The whole graph is inside the tube, at least at every x where both formulas were shown to have a value. There may be gaps.'
                : breaks
                  ? shrinks
                    ? 'Part of the graph is still outside. The second picture shows the largest distance shrinking for the n that were tried, so a larger n looks promising.'
                    : 'Part of the graph is outside. The second picture shows that the largest distance is not shrinking much for the n up to 1,000 that were tried. A bump that moves but does not get lower keeps the convergence from being uniform.'
                  : 'The bounds are not sharp enough to say whether the graph is inside.'}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
