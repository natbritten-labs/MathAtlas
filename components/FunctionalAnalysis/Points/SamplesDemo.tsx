'use client';

import { useMemo, useState } from 'react';
import { DemoControls, DemoFrame, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { shape, size, type Curve } from '@/lib/functional-analysis/curves';
import { arrow, Callout, chart, clamp, disc, fmt, Grip, INK, Key, label, LabeledSlider, layout, Legend, line, Pair, Panel, planeAxes, planeOf, pointsOf, Shapes, SMALL, Stage } from '../shared/kit';

const AXES = { x: [0, 1] as const, y: [-1.3, 1.3] as const, xTicks: [0, 0.5, 1], yTicks: [-1, 0, 1], left: 34, right: 12, top: 24, bottom: 30 };
const layoutOf = (w: number, h: number) => layout(w, h, AXES);
/** From 2 to 128 numbers. */
const STEPS = [2, 3, 4, 8, 16, 32, 64, 128];
/** Averages of the curve over n equal cells. */
const cells = (f: Curve, n: number) => {
  const out = new Float64Array(n);
  f.forEach((v, i) => {
    // A sample may lie across two cells when n doesn't divide 128.
    const [a, b] = [(i * n) / f.length, ((i + 1) * n) / f.length];
    for (let k = Math.floor(a); k < Math.min(n, Math.ceil(b - 1e-12)); k++) out[k] += (v * (Math.min(b, k + 1) - Math.max(a, k)));
  });
  return out;
};
export function SamplesDemo() {
  const [f, setF] = useState<Curve>(() => shape('mixed'));
  const [step, setStep] = useState(0);
  const n = STEPS[step];
  const v = useMemo(() => cells(f, n), [f, n]);
  const [i, j] = [0, 1];
  const set = (k: number, y: number) => {
    const by = clamp(y, -1.1, 1.1) - v[k];
    setF((g) => g.map((q, m) => (Math.floor(((m + 0.5) * n) / g.length) === k ? clamp(q + by, -1.6, 1.6) : q)));
  };
  const whole = size(f, 'two');
  const slant = (p: ArrayLike<number>): [number, number] => [p[0] * 0.86 - p[1] * 0.86, p[2] - 0.45 * (p[0] + p[1])];
  return (
    <DemoFrame>
      <Pair>
        <Panel title={`${n} numbers in a row${n === 128 ? ': a curve' : ''}`} tone={INK.one}>
          <Stage<number>
            label={`${n} numbers as bars. Drag a bar up or down.`}
            height={(w) => Math.min(w * 0.8, 300)}
            pointer={{
              start: (px, py, w, h) => { const c = layoutOf(w, h); const k = clamp(Math.floor(c.atX(px) * n), 0, n - 1); set(k, c.atY(py)); return k; },
              move: (px, py, _k, w, h) => { const c = layoutOf(w, h); set(clamp(Math.floor(c.atX(px) * n), 0, n - 1), c.atY(py)); },
            }}
            draw={(ctx, w, h) => {
              const c = chart(ctx, w, h, AXES);
              c.curve(pointsOf(f), INK.old, 1.2, [3, 4]);
              v.forEach((q, k) => {
                ctx.fillStyle = k === i ? INK.one : k === j ? INK.out : k === 2 && n === 3 ? INK.two : INK.oneSoft;
                ctx.globalAlpha = n > 3 && k > 1 ? 1 : 0.55;
                ctx.fillRect(c.X(k / n) + 0.5, Math.min(c.Y(0), c.Y(q)), Math.max(1, c.X((k + 1) / n) - c.X(k / n) - 1), Math.abs(c.Y(q) - c.Y(0)));
                ctx.globalAlpha = 1;
                line(ctx, c.X(k / n), c.Y(q), c.X((k + 1) / n), c.Y(q), INK.one, 2.4);
              });
            }}
          />
        </Panel>
        <Panel title={n === 2 ? 'The same two numbers as one point' : n === 3 ? 'Three numbers: a point in space' : `A point in ${n} dimensions, seen along all but two`} tone={INK.crowd}>
          <Stage
            label={`The point with ${n} coordinates`}
            height={(w) => Math.min(w * 0.8, 300)}
            draw={(ctx, w, h) => {
              const p = planeOf(w, h, n === 3 ? 1.55 : 1.3);
              if (n === 3) {
                const at = (q: number[]) => { const [x, y] = slant(q); return [p.X(x), p.Y(y)] as [number, number]; };
                const names = [INK.one, INK.out, INK.two];
                [0, 1, 2].forEach((k) => {
                  const e = [0, 0, 0];
                  e[k] = 1.1;
                  line(ctx, ...at(e.map((q) => -q)), ...at(e), INK.axis);
                  const only = [0, 0, 0];
                  only[k] = v[k];
                  line(ctx, ...at([0, 0, 0]), ...at(only), names[k], 3);
                });
                const foot = at([v[0], v[1], 0]);
                line(ctx, ...at([v[0], 0, 0]), ...foot, INK.dim, 1, [3, 3]);
                line(ctx, ...at([0, v[1], 0]), ...foot, INK.dim, 1, [3, 3]);
                line(ctx, ...foot, ...at([...v]), INK.dim, 1, [3, 3]);
                arrow(ctx, ...at([0, 0, 0]), ...at([...v]), INK.crowd, 2.6, 10);
                return;
              }
              planeAxes(ctx, w, h, p);
              line(ctx, p.X(v[i]), p.Y(0), p.X(v[i]), p.Y(v[j]), INK.out, 1.4, [4, 4]);
              line(ctx, p.X(0), p.Y(v[j]), p.X(v[i]), p.Y(v[j]), INK.one, 1.4, [4, 4]);
              arrow(ctx, p.X(0), p.Y(0), p.X(v[i]), p.Y(v[j]), INK.crowd, 2.6, 10);
              label(ctx, 'first number', w - 8, p.Y(0) + 13, INK.one, 'right', SMALL);
              label(ctx, 'second number', p.X(0) + 8, 14, INK.out, 'left', SMALL);
              if (n > 3) label(ctx, `${n - 2} more directions, all square to these`, 8, h - 12, INK.dim, 'left', SMALL);
              disc(ctx, p.X(v[i]), p.Y(v[j]), 5, INK.crowd);
            }}
            overlay={(w, h) => {
              if (n === 3) return null;
              const p = planeOf(w, h, 1.3);
              return <Grip x={p.X(v[i])} y={p.Y(v[j])} colour={INK.crowd} name="The point" value={`${fmt(v[i], 2)}, ${fmt(v[j], 2)}`} onMove={(px, py) => { const [x, y] = p.at(px, py); set(i, x); set(j, y); }} onNudge={(dx, dy) => { if (dx) set(i, v[i] + 0.05 * dx); if (dy) set(j, v[j] + 0.05 * dy); }} />;
            }}
          />
        </Panel>
      </Pair>
      <DemoControls>
        <Legend>
          <Key colour={INK.one}>the function</Key>
          <Key colour={INK.crowd}>the point</Key>
          <Key colour={INK.old} dashed>the curve behind the numbers</Key>
        </Legend>
        <LabeledSlider label="Numbers" value={step} min={0} max={STEPS.length - 1} onValueChange={setStep} displayValue={n} />
        <Shapes onPick={(g) => setF(g)} only={['mixed', 'hill', 'slope', 'saw']} />
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={n} label="dimensions" />
          <DemoStat value={fmt(Math.sqrt(v.reduce((s, q) => s + q * q, 0) / n), 3)} label="length: root of the average square" />
          <DemoStat value={fmt(whole, 3)} label="the same for the curve" />
        </div>
        <Callout>
          {n === 2
            ? <>Two bars are two numbers, and two numbers are one point in the plane. Drag the point, and the bars follow. So a point <em>is</em> a small function, one with two values.</>
            : n === 3
              ? <>Three bars, one point in space. Nothing essential has changed.</>
              : n < 128
                ? <>{n} bars are still one point, now in a space of {n} dimensions. We can’t see it all at once, but its length and its angles are worked out just as before.</>
                : <>With enough bars you see a curve. A real function has a value at every one of infinitely many places, so its space has infinitely many dimensions, and the average square becomes an integral.</>}
        </Callout>
        <DemoNote>Each bar shows the average of the curve over its stretch. Each time every bar is cut in two the length grows or stays the same, and it never passes the length of the curve.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
