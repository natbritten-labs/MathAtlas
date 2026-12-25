'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { bernstein, distances, fourierSum, gridX, leastSquares, lerp } from '@/lib/real-analysis/approximate';
import { INK, Key, Legend, Stage, Stat, DemoCallout, axes, caption, clamp, disc, line, makeFrame, plain, ticks, trace } from '../shared/kit';

const N = 401;
const X = gridX(N);
type Way = 'bernstein' | 'squares' | 'waves' | 'mean';
const MOST: Record<Way, number> = { bernstein: 300, squares: 40, waves: 60, mean: 60 };
const WAYS: { value: Way; label: string }[] = [
  { value: 'bernstein', label: 'Bernstein' },
  { value: 'squares', label: 'Least squares' },
  { value: 'waves', label: 'Waves' },
  { value: 'mean', label: 'Averaged waves' },
];
const make = (f: (x: number) => number) => X.map(f);
const SHAPES: Record<string, (x: number) => number> = {
  Skyline: (x) => 0.55 * Math.sin(7 * x) + 0.5 * Math.abs(Math.sin(11 * x)) - 0.35,
  Tent: (x) => 0.9 - 2.8 * Math.abs(x - 0.45),
  Step: (x) => (x < 0.5 ? -0.6 : 0.6),
};
/** A jump of this size between neighbouring samples counts as a break in the curve. */
const BREAK = 0.25;

/** Draw a curve and let polynomials and waves chase it. */
export function ApproximationStudio() {
  const [v, setV] = useState(() => make(SHAPES.Skyline));
  const [way, setWay] = useState<Way>('bernstein');
  const [n, setN] = useState(24);
  const last = useRef<[number, number] | null>(null);
  const deg = Math.min(n, MOST[way]);
  const p = useMemo(() => (way === 'bernstein' ? bernstein((x) => lerp(v, x), deg, X) : way === 'squares' ? leastSquares(v, deg) : fourierSum(v, deg, way === 'mean')), [v, way, deg]);
  const d = useMemo(() => distances(v, p), [v, p]);
  const broken = useMemo(() => v.some((y, i) => i > 0 && Math.abs(y - v[i - 1]) > BREAK), [v]);
  const ends = Math.abs(v[0] - v[N - 1]) > 0.05;
  const wavy = way === 'waves' || way === 'mean';
  const pen = (x: number, y: number) => {
    const i = Math.round(clamp(x, 0, 1) * (N - 1));
    const h = clamp(y, -1.2, 1.2);
    const [j, g] = last.current ?? [i, h];
    last.current = [i, h];
    setV((old) => old.map((was, k) => (k < Math.min(i, j) || k > Math.max(i, j) ? was : i === j ? h : g + ((h - g) * (k - j)) / (i - j))));
  };
  const errTop = Math.max(0.02, d.sup * 1.15);
  return (
    <DemoFrame>
      <Stage
        height={(w) => clamp(w * 0.68, 420, 540)}
        label={`Your curve and its approximation by ${WAYS.find((s) => s.value === way)!.label}, number ${deg}`}
        frame={(w, h) => makeFrame(w, h, [0, 1], [-1.3, 1.3], { left: 46, right: 14, top: 26, bottom: h * 0.3 + 24 })}
        deps={[v, p]}
        scrub={(x, y, phase) => {
          if (phase === 'start') last.current = null;
          if (phase === 'end' || phase === 'cancel') last.current = null;
          else pen(x, y);
        }}
        draw={(ctx, f) => {
          axes(ctx, f, [0, 0.25, 0.5, 0.75, 1], [-1, 0, 1]);
          trace(ctx, f, Array.from(X).flatMap((x, i): [number, number][] => (i && Math.abs(v[i] - v[i - 1]) > BREAK ? [[NaN, NaN], [x, v[i]]] : [[x, v[i]]])), INK.exact, 2.4);
          trace(ctx, f, Array.from(X, (x, i): [number, number] => [x, p[i]]), INK.curve, 2.8, [], 8);
          const i = Math.round(d.at * (N - 1));
          line(ctx, f.x(d.at), f.y(v[i]), f.x(d.at), f.y(p[i]), INK.fail, 3);
          disc(ctx, f.x(d.at), f.y(v[i]), 3.5, INK.fail);
          disc(ctx, f.x(d.at), f.y(p[i]), 3.5, INK.fail);
          caption(ctx, 'your curve: draw here', 8, 11);
          const g = makeFrame(f.w, f.h, [0, 1], [-errTop, errTop], { left: 46, right: 14, top: f.h * 0.7 + 36, bottom: 24 });
          axes(ctx, g, [0, 0.25, 0.5, 0.75, 1], ticks(-errTop, errTop, 3));
          trace(ctx, g, Array.from(X, (x, k): [number, number] => [x, v[k] - p[k]]), INK.fail, 1.8);
          caption(ctx, 'what is still missing', 8, g.top - 16);
        }}
      />
      <DemoControls>
        <Legend>
          <Key colour={INK.exact}>your curve</Key>
          <Key colour={INK.curve}>the approximation</Key>
          <Key colour={INK.fail}>error, largest at the bar</Key>
        </Legend>
        <OptionGroup aria-label="Method" options={WAYS} value={way} onValueChange={setWay} />
        <LabeledSlider label={wavy ? 'Number of waves' : 'Degree of the polynomial'} value={deg} min={1} max={MOST[way]} onValueChange={setN} />
        <div className="flex flex-wrap gap-2">
          {Object.entries(SHAPES).map(([s, f]) => <ActionButton key={s} onClick={() => setV(make(f))}>{s}</ActionButton>)}
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Stat value={plain(Number(d.sup.toPrecision(3)))} label="largest distance" alarming={d.sup > 0.3} />
          <Stat value={plain(Number(d.l2.toPrecision(3)))} label="root-mean-square distance" tone="blue" />
        </div>
        <DemoCallout>
          {broken
            ? 'Your curve has a jump. Everything drawn in green is continuous, so on one side of the jump or the other it is always wrong by about half the jump or more. Only the mean-square distance can still become small.'
            : wavy && ends
              ? 'Waves repeat, so they see your curve’s end joined to its beginning. The two heights differ, and there the waves have a jump to fight with. Draw both ends at one height to help them.'
              : way === 'bernstein'
                ? 'Bernstein’s polynomials are slow and never overshoot. For every continuous curve their largest error tends to 0 as the degree grows.'
                : way === 'squares'
                  ? 'Of all polynomials of this degree, this one has the least mean-square distance. It hurries, and it may swing a little where your curve has corners.'
                  : way === 'mean'
                    ? 'Each wave is turned down a little, the last ones most. These averages never overshoot your curve’s highest or lowest point.'
                    : 'Plain partial sums of the Fourier series. They are the best in mean square, and usually fine for a curve that you can draw.'}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
