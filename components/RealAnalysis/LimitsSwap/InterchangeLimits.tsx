'use client';

import React, { useMemo, useState } from 'react';
import { DemoControls, DemoFrame, LabeledSlider } from '@/components/shared/DemoControls';
import { family, tryFamily } from '@/lib/real-analysis/formula';
import { bothWays, readLimit, showEnd, type End } from '@/lib/real-analysis/limits';
import { FONT, INK, Key, Legend, Stage, Stat, TypeBox, DemoCallout, axes, box, caption, clamp, count, disc, label, line, makeFrame, plain, powerTick, spanOf, ticks, trace } from '../shared/kit';

const PRESETS = ['m/(m + n)', 'm n/(m^2 + n^2)', '(1 - 1/m)^n', '(1 + 1/m)^n', 'cos(pi m)/n', '1/(m + n)'];
/** Cells of the table, growing towards infinity: position u on an axis stands for 1/(1 − u). */
const CELLS = 90;
const wholeAt = (u: number) => Math.max(1, Math.round(1 / (1 - Math.min(u, 0.99999))));
const spot = (n: number) => 1 - 1 / n;
const FAR = 1e9;

/** Dark green for the least value, pale for the greatest; grey where there is no number. */
function shade(v: number, [lo, hi]: [number, number]): string {
  if (Number.isNaN(v)) return '#475569';
  const s = clamp((v - lo) / (hi - lo), 0, 1);
  return `hsl(${Math.round(215 - 65 * s)}, 65%, ${Math.round(10 + 66 * s)}%)`;
}

/** A table of numbers with an edge at infinity on two sides. Which way do you walk to its corner? */
export function InterchangeLimits() {
  const [source, setSource] = useState('m/(m + n)');
  const [slope, setSlope] = useState(0);
  const a = useMemo(() => family(source, 'm', 'n').f, [source]);
  const both = useMemo(() => bothWays(a), [a]);
  const table = useMemo(() => {
    const at = Array.from({ length: CELLS }, (_, i) => wholeAt((i + 0.5) / CELLS));
    return {
      rows: at.map((n) => at.map((m) => a(m, n))),
      // one variable already at infinity
      mGone: at.map((n) => readLimit((m) => a(m, n))),
      nGone: at.map((m) => readLimit((n) => a(m, n))),
    };
  }, [a]);
  const value = (e: End) => (e.kind === 'number' ? e.v : e.kind === 'infinite' ? e.sign * Infinity : NaN);
  const span = useMemo(() => {
    const [lo, hi] = spanOf(table.rows.flat().filter((v) => Math.abs(v) < 20), 0);
    return [Math.min(0, lo), hi] as [number, number];
  }, [table]);
  // the path: m = t^α and n = t^β, the faster of the two with exponent 1
  const [alpha, beta] = [Math.min(1, 3 ** -slope), Math.min(1, 3 ** slope)];
  const walk = (t: number): [number, number] => [Math.max(1, Math.round(t ** alpha)), Math.max(1, Math.round(t ** beta))];
  const path = Array.from({ length: 181 }, (_, i) => {
    const t = i / 20;
    const [m, n] = walk(10 ** t);
    return { t, m, n, v: a(m, n) };
  });
  const end = a(...walk(FAR));
  const along = useMemo(() => readLimit((t) => a(t, t)), [a]);
  const [p, q] = [both.mFirst, both.nFirst];
  const same = showEnd(p) === showEnd(q);
  const size = (w: number) => Math.min(w, 430);
  return (
    <DemoFrame>
      <div className="grid sm:grid-cols-2">
        <Stage
          height={size}
          label={`Table of ${source}: m grows along the bottom, n upwards, and both edges are at infinity`}
          frame={(w, h) => makeFrame(w, h, [0, 1], [0, 1], { left: 34, right: 34, top: 40, bottom: 30 })}
          deps={[table, span, slope, p, q]}
          draw={(ctx, f) => {
            const [cw, ch] = [f.width / CELLS, f.height / CELLS];
            table.rows.forEach((row, j) => row.forEach((v, i) => box(ctx, f.left + i * cw, f.top + f.height - (j + 1) * ch, cw + 0.6, ch + 0.6, shade(v, span))));
            table.mGone.forEach((e, j) => box(ctx, f.left + f.width + 5, f.top + f.height - (j + 1) * ch, 9, ch + 0.6, shade(value(e), span)));
            table.nGone.forEach((e, i) => box(ctx, f.left + i * cw, f.top - 14, cw + 0.6, 9, shade(value(e), span)));
            const tk = [1, 2, 3, 5, 10];
            for (const n of tk) {
              label(ctx, String(n), f.x(spot(n)), f.top + f.height + 12, INK.dim, 'center');
              label(ctx, String(n), f.left - 8, f.y(spot(n)), INK.dim, 'right');
            }
            label(ctx, '∞', f.left + f.width + 9, f.top + f.height + 12, INK.dim, 'center');
            label(ctx, '∞', f.left - 8, f.top - 9, INK.dim, 'right');
            label(ctx, 'm', f.left + f.width * 0.95, f.top + f.height + 12, INK.text, 'center', FONT);
            caption(ctx, 'n', 8, 11);
            trace(ctx, f, path.map((s): [number, number] => [1 - 1 / 10 ** (s.t * alpha), 1 - 1 / 10 ** (s.t * beta)]), INK.background, 5);
            trace(ctx, f, path.map((s): [number, number] => [1 - 1 / 10 ** (s.t * alpha), 1 - 1 / 10 ** (s.t * beta)]), INK.point, 2.6);
            const [X, Y] = [f.left + f.width + 9, f.top - 9];
            // the two orders: along an edge at infinity, up to the corner
            line(ctx, X + 11, f.top + f.height * 0.5, X + 11, f.top, INK.answer, 2.5);
            line(ctx, f.left + f.width * 0.5, Y - 12, f.left + f.width, Y - 12, INK.epsilon, 2.5);
            disc(ctx, X, Y, 6, INK.exact);
          }}
        />
        <Stage
          height={(w) => (w > 330 ? size(w) : 230)}
          className="border-t border-white/10 sm:border-l sm:border-t-0"
          label="The value along the path"
          frame={(w, h) => makeFrame(w, h, [0, 9], spanOf([...span, ...path.map((s) => s.v).filter((v) => Math.abs(v) < 20)], 0.1), { left: 42, right: 14, top: 40, bottom: 40 })}
          deps={[path, span, p, q]}
          draw={(ctx, f) => {
            axes(ctx, f, [0, 3, 6, 9], ticks(f.y0, f.y1, 5), powerTick);
            const flat = (e: End, c: string, dash: number[]) => e.kind === 'number' && trace(ctx, f, [[0, e.v], [9, e.v]], c, 2, dash);
            flat(p, INK.answer, [8, 5]);
            flat(q, INK.epsilon, [3, 5]);
            trace(ctx, f, path.map((s) => [s.t, s.v]), INK.point, 2.6, [], 6);
            caption(ctx, 'value along the path', 8, 11);
            caption(ctx, 'the larger of m and n', f.left + f.width, f.h - 9, INK.dim, 'right');
          }}
        />
      </div>
      <DemoControls>
        <Legend>
          <Key colour={INK.answer}>first m to infinity, then n</Key>
          <Key colour={INK.epsilon}>first n to infinity, then m</Key>
          <Key colour={INK.point}>your path, both at once</Key>
        </Legend>
        <TypeBox label="a(m, n) =" aria-label="double sequence" value={source} check={(s) => tryFamily(s, 'm', 'n').error} onChange={setSource} presets={PRESETS} />
        <LabeledSlider label="Path" displayValue={slope === 0 ? 'n = m' : slope > 0 ? `m grows more slowly: like n to the power ${plain(Number(alpha.toFixed(2)))}` : `n grows more slowly: like m to the power ${plain(Number(beta.toFixed(2)))}`} value={slope} min={-1} max={1} step={0.05} onValueChange={setSlope} />
        <div className="grid grid-cols-3 gap-3">
          <Stat value={showEnd(p)} label="first m, then n" tone="blue" />
          <Stat value={showEnd(q)} label="first n, then m" tone="purple" />
          <Stat value={Number.isFinite(end) ? plain(Number(end.toPrecision(3))) : end > 0 ? 'huge' : 'no value'} label={`on your path, where the larger is ${count(FAR)}`} tone="amber" />
        </div>
        <DemoCallout>
          {p.kind === 'none' || q.kind === 'none'
            ? 'In one of the orders no limit was seen. The other order may still have one, so the order can decide whether there is an answer at all.'
            : !same
              ? 'The same table, and two different answers, it seems. The corner belongs to both edges, and each edge arrives there with a value of its own.'
              : showEnd(along) !== showEnd(p)
                ? 'The two orders agree, and yet the walk with m = n ends somewhere else, or nowhere. So even agreement of the two orders does not make a limit in both variables at once.'
                : 'The two orders agree here, and so does the walk with m = n.'}
          {' All these limits are read off from entries far out in the table. That is evidence, not proof.'}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
