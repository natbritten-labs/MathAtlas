'use client';

import React, { useMemo, useState } from 'react';
import { DemoControls, DemoFrame, LabeledSlider } from '@/components/shared/DemoControls';
import { formula, tryFormula } from '@/lib/real-analysis/formula';
import { jet, polyAt, radiusGuess } from '@/lib/real-analysis/taylor';
import { INK, Key, Legend, Stage, Stat, TypeBox, DemoCallout, axes, box, caption, clamp, cross, disc, equalScales, graphOf, line, makeFrame, plain, sci, spanOf, ticks, trace } from '../shared/kit';

const ORDER = 60;
/** The examples, with the points of the complex plane where each of them breaks down. */
const PRESETS: Record<string, { at: number; bad: [number, number][]; reach: number }> = {
  '1/(1 + x^2)': { at: 0, bad: [[0, 1], [0, -1]], reach: 3 },
  'ln(1 + x)': { at: 0, bad: [[-1, 0]], reach: 3 },
  'e^x': { at: 0, bad: [], reach: 4 },
  'tan(x)': { at: 0, bad: [[Math.PI / 2, 0], [-Math.PI / 2, 0]], reach: 3 },
  '1/(1 + e^x)': { at: 0, bad: [[0, Math.PI], [0, -Math.PI]], reach: 5 },
  'sqrt(x)': { at: 1.5, bad: [[0, 0]], reach: 3.5 },
};
const CELLS = 72;
/** The field is taller than wide, to fill a panel of either shape. */
const ROWS = 108;

/** A power series works inside a circle, and the reason for its size may lie off the real line. */
export function TaylorPolynomials() {
  const [source, setSource] = useState('1/(1 + x^2)');
  const [a, setA] = useState(0);
  const [n, setN] = useState(10);
  const f = useMemo(() => formula(source), [source]);
  const known = PRESETS[source];
  const reach = known?.reach ?? 4;
  const c = useMemo(() => {
    try {
      return jet(f.expr, a, ORDER);
    } catch {
      return new Float64Array(ORDER + 1).fill(NaN);
    }
  }, [f, a]);
  const good = c.every(Number.isFinite);
  const zero = useMemo(() => c.slice(20).every((v) => v === 0), [c]);
  const radius = useMemo(() => {
    if (!good || zero) return good ? Infinity : NaN;
    if (known) return known.bad.length ? Math.min(...known.bad.map(([x, y]) => Math.hypot(x - a, y))) : Infinity;
    const r = radiusGuess(c);
    return r > 12 ? Infinity : r;
  }, [c, good, zero, known, a]);
  // how far the polynomial still moves when many more terms are added, in the complex plane
  const field = useMemo(() => {
    if (!good) return null;
    const out: number[] = [];
    for (let j = 0; j < ROWS; j++) for (let i = 0; i < CELLS; i++) {
      const [x, y] = [-reach + (2 * reach * (i + 0.5)) / CELLS - a, (2 * reach * (j + 0.5 - ROWS / 2)) / CELLS];
      let [re, im] = [0, 0];
      for (let k = ORDER; k > n; k--) [re, im] = [re * x - im * y + c[k], re * y + im * x];
      // what is left has a factor z^(n+1)
      out.push(Math.log10(Math.hypot(re, im)) + (n + 1) * Math.log10(Math.hypot(x, y)));
    }
    return out;
  }, [c, n, a, reach, good]);
  const span = useMemo(() => spanOf(Array.from({ length: 200 }, (_, i) => f.f(-reach + (2 * reach * i) / 199)).map((v) => (Math.abs(v) < 6 ? v : NaN)).filter(Number.isFinite), 0.5, 6), [f, reach]);
  // |x| about 1 has the series 1 + (x − 1) and nothing more: it converges everywhere, but to another function
  const strays = useMemo(() => zero && !known && Array.from({ length: 81 }, (_, i) => -reach + (reach * i) / 40).some((x) => {
    const y = f.f(x);
    return Number.isFinite(y) && Math.abs(polyAt(c, ORDER, x - a) - y) > 1e-6 * Math.max(1, Math.abs(y));
  }), [zero, known, reach, f, c, a]);
  const move = (x: number) => setA(clamp(Math.round(x * 50) / 50, -reach * 0.95, reach * 0.95));
  const edge = Math.min(radius, reach) * 0.5;
  const err = Math.abs(polyAt(c, n, edge) - f.f(a + edge));
  return (
    <DemoFrame>
      <div className="grid sm:grid-cols-[1.35fr_1fr]">
        <Stage
          height={(w) => (w > 420 ? 400 : 300)}
          label={`${source} and its Taylor polynomial of degree ${n} about ${plain(a)}`}
          frame={(w, h) => makeFrame(w, h, [-reach, reach], span, { left: 40, right: 12, top: 26, bottom: 26 })}
          deps={[f, c, n, radius]}
          handles={[{ id: 'a', label: 'centre of the series', axis: 'x', x: a, y: span[0], colour: INK.point, step: 0.02, set: move }]}
          draw={(ctx, g) => {
            axes(ctx, g, ticks(-reach, reach, 6), ticks(span[0], span[1], 5));
            if (radius > 0) {
              const [l, r] = [clamp(g.x(a - radius), g.left, g.left + g.width), clamp(g.x(a + radius), g.left, g.left + g.width)];
              box(ctx, l, g.top, r - l, g.height, 'rgba(56, 189, 248, 0.10)');
              for (const x of [a - radius, a + radius]) if (Math.abs(x) < reach) line(ctx, g.x(x), g.top, g.x(x), g.top + g.height, INK.answer, 1.5, [6, 4]);
            }
            trace(ctx, g, graphOf(f.f, g, 2), INK.exact, 2);
            if (good) trace(ctx, g, graphOf((x) => polyAt(c, n, x - a), g, 2), INK.curve, 2.8, [], 8);
            disc(ctx, g.x(a), g.y(f.f(a)), 5, INK.point);
            caption(ctx, 'on the real line', 8, 11);
          }}
        />
        <Stage
          height={(w) => (w < 380 && window.innerWidth < 640 ? w : 400)}
          className="border-t border-white/10 sm:border-l sm:border-t-0"
          label="The complex plane: dark where the polynomial has settled, bright where more terms still change it"
          frame={(w, h) => equalScales(w, h, [-reach, reach], [-reach, reach], { left: 0, right: 0, top: 0, bottom: 0 })}
          deps={[field, radius, known]}
          scrub={(x) => Number.isFinite(x) && move(x)}
          draw={(ctx, g) => {
            const s = (g.x(reach) - g.x(-reach)) / CELLS;
            field?.forEach((v, k) => {
              const [i, j] = [k % CELLS, Math.floor(k / CELLS)];
              const t = clamp((v + 4) / 6, 0, 1);
              box(ctx, g.x(-reach) + i * s, g.y(0) - (j + 1 - ROWS / 2) * s, s + 0.6, s + 0.6, `hsl(${345 - 100 * (1 - t)}, ${45 + 15 * t}%, ${8 + 24 * t}%)`);
            });
            line(ctx, 0, g.y(0), g.w, g.y(0), 'rgba(226, 232, 240, 0.6)', 1.5);
            if (Number.isFinite(radius)) {
              ctx.strokeStyle = INK.answer;
              ctx.lineWidth = 2.2;
              ctx.setLineDash([7, 5]);
              ctx.beginPath();
              ctx.arc(g.x(a), g.y(0), g.x(radius) - g.x(0), 0, 2 * Math.PI);
              ctx.stroke();
              ctx.setLineDash([]);
            }
            known?.bad.forEach(([x, y]) => cross(ctx, g.x(x), g.y(y), 7, '#ffffff'));
            disc(ctx, g.x(a), g.y(0), 5, INK.point);
            caption(ctx, 'complex numbers around that line', 8, 11, INK.text);
          }}
        />
      </div>
      <DemoControls>
        <Legend>
          <Key colour={INK.exact}>f</Key>
          <Key colour={INK.curve}>its Taylor polynomial</Key>
          <Key colour={INK.answer}>where the series converges</Key>
          <Key colour={INK.fail}>more terms still change it a lot</Key>
        </Legend>
        <TypeBox label="f(x) =" aria-label="function" value={source} check={(s) => tryFormula(s).error} onChange={(s) => {
          setSource(s);
          setA(PRESETS[s]?.at ?? a);
        }} presets={Object.keys(PRESETS)} />
        <LabeledSlider label="Degree" value={n} min={0} max={40} onValueChange={setN} />
        <LabeledSlider label="Centre a" displayValue={plain(a)} value={a} min={-reach * 0.95} max={reach * 0.95} step={0.02} onValueChange={move} tone="amber" />
        <div className="grid grid-cols-2 gap-3">
          <Stat value={!good ? 'no series' : radius === Infinity ? (known || zero ? 'no limit' : 'none seen') : plain(Number(radius.toPrecision(4)))} label={known ? 'radius of convergence' : `radius, estimated from ${ORDER} coefficients`} tone="blue" alarming={!good} />
          <Stat value={good && Number.isFinite(err) ? sci(err) : 'none'} label={good ? `error at a + ${plain(Number(edge.toPrecision(3)))}` : 'error'} />
        </div>
        <DemoCallout>
          {!good
            ? 'At this centre the function has no Taylor series: it, or one of its derivatives, has no value there. Move the centre.'
            : radius === Infinity
              ? strays
                ? 'Near this centre the function is a polynomial, and its series is that polynomial. It converges everywhere, but further out the function goes another way. A series knows only what happens near its centre.'
                : known || zero
                ? 'Nothing stands in the way anywhere, on the line or off it. The polynomials close in on the function as far out as you like.'
                : 'The coefficients shrink so fast that no wall is seen near by. This is an estimate, not a proof.'
              : known
                ? 'Inside the circle more terms help. Outside they make things worse. The circle reaches exactly to the nearest white cross, where the function breaks down.'
                : 'Inside the circle more terms help, outside they make things worse. Its size is an estimate from the coefficients.'}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
