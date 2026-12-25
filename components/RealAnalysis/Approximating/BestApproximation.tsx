'use client';

import React, { useMemo, useState } from 'react';
import { DemoControls, DemoFrame, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { distances, gridX, leastSquares, minimax } from '@/lib/real-analysis/approximate';
import { formula, tryFormula } from '@/lib/real-analysis/formula';
import { INK, Key, Legend, Stage, Stat, TypeBox, DemoCallout, axes, box, caption, clamp, disc, line, makeFrame, sci, spanOf, ticks, trace } from '../shared/kit';

const N = 2001;
const X = gridX(N).map((t) => 2 * t - 1);
const PRESETS = ['abs(x)', 'e^x', 'sqrt(abs(x))', 'sin(5x)', '1/(1 + 25x^2)'];

/** The best polynomial of a given degree gives itself away: its error touches the limit again and again. */
export function BestApproximation() {
  const [source, setSource] = useState('abs(x)');
  const [n, setN] = useState(4);
  const [way, setWay] = useState<'best' | 'squares'>('best');
  const [tilt, setTilt] = useState(0);
  const f = useMemo(() => formula(source), [source]);
  const v = useMemo(() => X.map(f.f), [f]);
  const ok = v.every((y) => Number.isFinite(y) && Math.abs(y) < 1e6);
  const best = useMemo(() => (ok ? minimax(v, n) : null), [v, n, ok]);
  const shown = useMemo(() => {
    if (!best) return null;
    const base = way === 'best' ? best.values : leastSquares(v, n);
    return base.map((y, i) => y + tilt * best.error * X[i]);
  }, [best, way, v, n, tilt]);
  const sup = shown ? distances(v, shown).sup : NaN;
  const E = best?.floor ?? 1;
  const exact = !!best && best.error < 1e-10;
  const settled = !!best && best.error <= best.floor * 1.001;
  const span = ok ? spanOf([...v, ...(shown ?? [])], 0.12, 1e6) : ([-1, 1] as [number, number]);
  const errTop = exact ? 1e-9 : Math.max(E, Number.isFinite(sup) ? sup : 0) * 1.25;
  const pure = way === 'best' && tilt === 0;
  return (
    <DemoFrame>
      <Stage
        height={(w) => clamp(w * 0.75, 440, 580)}
        label={`Polynomial of degree ${n} near ${source}, and its error`}
        frame={(w, h) => makeFrame(w, h, [-1, 1], span, { left: 58, right: 16, top: 26, bottom: h * 0.5 + 24 })}
        deps={[v, shown, best]}
        draw={(ctx, g) => {
          axes(ctx, g, [-1, -0.5, 0, 0.5, 1], ticks(span[0], span[1], 4));
          trace(ctx, g, Array.from(X, (x, i): [number, number] => [x, v[i]]), INK.exact, 2.2);
          if (shown) trace(ctx, g, Array.from(X, (x, i): [number, number] => [x, shown[i]]), INK.curve, 2.8, [], 8);
          caption(ctx, 'f and the polynomial', 8, 11);
          if (!shown || !best) return;
          const q = makeFrame(g.w, g.h, [-1, 1], [-errTop, errTop], { left: 58, right: 16, top: g.h * 0.5 + 36, bottom: 26 });
          axes(ctx, q, [-1, -0.5, 0, 0.5, 1], ticks(-errTop, errTop, 4), undefined, (y) => (y === 0 ? '0' : sci(y)));
          if (!exact) {
            box(ctx, q.left, q.y(E), q.width, q.y(-E) - q.y(E), INK.epsilonSoft);
            for (const s of [1, -1]) line(ctx, q.left, q.y(s * E), q.left + q.width, q.y(s * E), INK.epsilon, 1.6, [6, 4]);
          }
          trace(ctx, q, Array.from(X, (x, i): [number, number] => [x, v[i] - shown[i]]), INK.other, 2.4);
          if (pure && !exact) for (const t of best.touches) disc(ctx, q.x(2 * t.x - 1), q.y(t.sign * E), 5, INK.point);
          caption(ctx, 'error', 8, q.top - 14);
        }}
      />
      <DemoControls>
        <Legend>
          <Key colour={INK.exact}>f</Key>
          <Key colour={INK.curve}>the polynomial</Key>
          <Key colour={INK.other}>error</Key>
          <Key colour={INK.epsilon}>no polynomial of this degree stays inside a narrower band</Key>
        </Legend>
        <TypeBox label="f(x) =" aria-label="function" value={source} check={(s) => tryFormula(s).error} onChange={setSource} presets={PRESETS} />
        <OptionGroup aria-label="Polynomial" options={[{ value: 'best', label: 'Least largest error' }, { value: 'squares', label: 'Least squares' }]} value={way} onValueChange={setWay} />
        <LabeledSlider label="Degree" value={n} min={0} max={24} onValueChange={setN} />
        <LabeledSlider label="Tilt it yourself" displayValue={tilt === 0 ? 'untouched' : tilt.toFixed(2)} value={tilt} min={-1} max={1} step={0.01} onValueChange={(t) => setTilt(Math.abs(t) < 0.02 ? 0 : t)} tone="amber" />
        <div className="grid grid-cols-2 gap-3">
          <Stat value={ok ? (exact ? 'none' : sci(sup)) : 'none'} label="largest error of the polynomial shown" />
          <Stat value={ok ? (exact ? '0' : sci(E)) : 'none'} label="no polynomial of this degree gets below" tone="purple" />
        </div>
        <DemoCallout>
          {!ok
            ? 'The function has no value, or runs away, somewhere between −1 and 1. Then no polynomial stays close to it.'
            : exact
              ? 'Up to the rounding of the computer this polynomial is the function itself.'
              : pure
                ? settled
                  ? `The error touches its limit at ${n + 2} points at least, on alternating sides. Whoever wants to lower one peak has to raise another. So this is the best polynomial of degree ${n} or less.`
                  : 'The search has not quite settled here. The violet band shows how much could still be gained at most.'
                : 'The largest error now reaches the violet band or goes beyond it. Whatever you change, it can’t stay strictly inside.'}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
