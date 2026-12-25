'use client';

import React, { useMemo, useState } from 'react';
import { DemoControls, DemoFrame, LabeledSlider } from '@/components/shared/DemoControls';
import { stepsFor } from '@/lib/real-analysis/fixed-points';
import { derivativeOf, formula, tryFormula } from '@/lib/real-analysis/formula';
import { rangeOf } from '@/lib/real-analysis/interval';
import { INK, Key, Legend, Stage, Stat, TypeBox, DemoCallout, axes, box, caption, clamp, count, disc, equalScales, graphOf, plain, ticks, trace } from '../shared/kit';

const PRESETS: Record<string, [number, number, number]> = {
  'cos(x)': [0, 1, 0.1],
  '1 + 1/x': [1.3, 2.5, 1.4],
  'x/2 + 1/x': [1, 2.5, 2.4],
  'sqrt(2 + x)': [0, 3, 0.2],
  '3.3 x (1 - x)': [0, 1, 0.12],
  'x + 0.2': [0, 3, 0.3],
};
const TOLERANCE = 1e-6;

/** Repeat one step: on an interval that the function maps into itself and shrinks, it must settle. */
export function CobwebContraction() {
  const [source, setSource] = useState('cos(x)');
  const [[a, b], setEnds] = useState<[number, number]>([0, 1]);
  const [x0, setX0] = useState(0.1);
  const [n, setN] = useState(8);
  const g = useMemo(() => formula(source), [source]);
  const image = useMemo(() => rangeOf(g.enclose, a, b, 1e-7, 300), [g, a, b]);
  const slope = useMemo(() => {
    const d = derivativeOf(g);
    const r = d && rangeOf(d.enclose, a, b, 1e-6, 400);
    return r?.def ? { hi: Math.max(r.maxHi, -r.minLo), lo: Math.max(r.maxLo, -r.minHi) } : null;
  }, [g, a, b]);
  const stays = !!image && image.cont && image.minLo >= a && image.maxHi <= b;
  const leaves = !image || image.minHi < a || image.maxLo > b;
  const k = slope?.hi ?? Infinity;
  const sure = stays && k < 1;
  const orbit = useMemo(() => {
    const o = [x0];
    for (let i = 0; i < 400; i++) o.push(g.f(o[i]));
    return o;
  }, [g, x0]);
  const move = Math.abs(orbit[1] - x0);
  const end = orbit[400];
  const settled = Number.isFinite(end) && Math.abs(end - orbit[399]) < 1e-9;
  const taken = settled ? orbit.findIndex((v) => Math.abs(v - end) < TOLERANCE) : -1;
  const pad = 0.12 * (b - a);
  return (
    <DemoFrame>
      <Stage
        height={(w) => clamp(w * 0.72, 320, 520)}
        label={`Repeating ${source} from ${plain(x0)}`}
        frame={(w, h) => equalScales(w, h, [a - pad, b + pad], [a - pad, b + pad], { left: 42, right: 14, top: 26, bottom: 28 })}
        deps={[g, a, b, x0, n]}
        handles={[
          { id: 'a', label: 'start of the interval', axis: 'x', x: a, y: a - pad, colour: INK.epsilon, step: 0.01, set: (x) => {
            const v = clamp(x, -5, b - 0.2);
            setEnds([v, b]);
            setX0(Math.max(x0, v));
          } },
          { id: 'b', label: 'end of the interval', axis: 'x', x: b, y: a - pad, colour: INK.epsilon, step: 0.01, set: (x) => {
            const v = clamp(x, a + 0.2, 6);
            setEnds([a, v]);
            setX0(Math.min(x0, v));
          } },
          { id: 'x', label: 'where the walk starts', axis: 'x', x: x0, y: x0, colour: INK.point, step: 0.01, set: (x) => setX0(clamp(x, a, b)) },
        ]}
        draw={(ctx, f) => {
          axes(ctx, f, ticks(f.x0, f.x1, 6), ticks(f.y0, f.y1, 5));
          box(ctx, f.x(a), f.y(b), f.x(b) - f.x(a), f.y(a) - f.y(b), INK.epsilonSoft, 'rgba(167, 139, 250, 0.7)');
          trace(ctx, f, [[f.x0, f.x0], [f.x1, f.x1]], INK.exact, 1.6, [6, 5]);
          trace(ctx, f, graphOf(g.f, f, 2), INK.curve, 2.8, [], 8);
          const web: [number, number][] = [[x0, x0]];
          for (let i = 0; i < n; i++) web.push([orbit[i], orbit[i + 1]], [orbit[i + 1], orbit[i + 1]]);
          trace(ctx, f, web, INK.point, 1.8);
          if (Number.isFinite(orbit[n])) disc(ctx, f.x(orbit[n]), f.y(orbit[n]), 5, INK.point);
          caption(ctx, 'next value', 8, 11);
        }}
      />
      <DemoControls>
        <Legend>
          <Key colour={INK.curve}>g</Key>
          <Key colour={INK.exact}>next value = value</Key>
          <Key colour={INK.point}>the walk</Key>
          <Key colour={INK.epsilon}>the interval, and its square</Key>
        </Legend>
        <TypeBox label="g(x) =" aria-label="function to repeat" value={source} check={(s) => tryFormula(s).error} onChange={(s) => {
          setSource(s);
          const p = PRESETS[s];
          if (!p) return;
          setEnds([p[0], p[1]]);
          setX0(p[2]);
        }} presets={Object.keys(PRESETS)} />
        <LabeledSlider label="Steps" value={n} min={0} max={60} onValueChange={setN} />
        <div className="grid grid-cols-3 gap-3">
          <Stat value={slope && Number.isFinite(k) ? (k < 1 && k > 0.9999 ? 'just below 1' : k - slope.lo < 1e-3 ? plain(Math.ceil(k * 1e4) / 1e4) : `at most ${plain(Math.ceil(k * 1e3) / 1e3)}`) : 'not bounded'} label="k: steepest slope on the interval" tone="purple" alarming={!(k < 1)} />
          <Stat value={sure ? count(stepsFor(k, move, TOLERANCE)) : 'no promise'} label="steps that surely suffice for six decimals" alarming={!sure} />
          <Stat value={Number.isFinite(orbit[n]) ? orbit[n].toFixed(6).replace('-', '−') : 'no value'} label={`value after ${n} step${n === 1 ? '' : 's'}${taken > 0 && n >= taken ? ', settled' : ''}`} tone="amber" />
        </div>
        <DemoCallout>
          {!image
            ? 'The function has no value somewhere on this interval.'
            : sure
              ? 'Proved with bounds that hold for the whole interval: the function maps it into itself and shrinks all distances. So there is exactly one fixed point in it, and every walk that starts in it goes there.'
              : leaves
                ? 'The function leads out of this interval from some of its points, so the theorem does not apply here. Move the violet ends.'
                : !stays
                  ? image.cont
                    ? 'The bounds are too close to call whether the function stays in the interval.'
                    : 'The function was not shown to be continuous on this interval, so nothing is promised.'
                  : settled
                    ? 'The slope was not shown to stay below 1, so the theorem promises nothing here. This walk settles all the same. Shrink the interval around the end of it, and the proof may go through.'
                    : 'The slope was not shown to stay below 1, so the theorem promises nothing, and this walk had not settled after 400 steps.'}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
