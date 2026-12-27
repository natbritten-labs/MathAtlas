'use client';

import { useMemo, useState } from 'react';
import { cdiv, cexp, cmul, laplaceOf, type C } from '@/lib/diff-equations/kicks';
import { lottery } from '@/lib/diff-equations/solve';
import { ActionButton, Callout, chart, clamp, DemoControls, DemoFrame, DemoNote, DemoStat, fmt, Grip, INK, KeepPair, Key, layout, Legend, line, Pair, Panel, paste, picture, Row, Stage, Stats, ToggleButton, trace, type Axes } from '../shared/kit';

interface Part {
  pole: C;
  weight: C;
}
/** A recording of a few fading tones; the first is always the same. */
function secret(n: number): Part[] {
  if (n === 0) return [{ pole: [-0.3, 2], weight: [0.5, -0.3] }, { pole: [-0.9, 5], weight: [0.45, 0.2] }];
  const r = lottery(n * 31 + 5);
  return Array.from({ length: 2 + Math.floor(2 * r()) }, (_, i) => ({ pole: [-0.2 - 1.1 * r(), 0.8 + 2.1 * i + 1.4 * r()] as const, weight: [0.3 + 0.4 * r(), 0.8 * (r() - 0.5)] as const }));
}
const LONG = 40;
const DT = 0.01;
const AXES: Axes = { x: [-1.6, 1.6], y: [0, 8], xTicks: [-1, 0, 1], yTicks: [0, 2, 4, 6, 8], xName: 'fading a', yName: 'turning b', left: 26, bottom: 36 };
const [NX, NY] = [96, 120];
/** Laplace's transform as a search: multiply by a trial tone, add up, and watch for the sum to run away. */
export function HiddenTonesDemo() {
  const [which, setWhich] = useState(0);
  const [at, setAt] = useState<[number, number]>([0.1, 1.2]);
  const [formula, setFormula] = useState(false);
  const [a, b] = at;
  const parts = useMemo(() => secret(which), [which]);
  const f = useMemo(() => (t: number) => parts.reduce((s, p) => s + 2 * cmul(p.weight, cexp([p.pole[0] * t, p.pole[1] * t]))[0], 0), [parts]);
  const data = useMemo(() => Float64Array.from({ length: LONG / DT + 1 }, (_, i) => f(i * DT)), [f]);
  const F = useMemo(() => (s: C): C => {
    let v: C = [0, 0];
    for (const { pole: p, weight: w } of parts) for (const q of [1, -1]) {
      const d = cdiv([w[0], q * w[1]], [s[0] - p[0], s[1] - q * p[1]]);
      v = [v[0] + d[0], v[1] + d[1]];
    }
    return v;
  }, [parts]);
  const edge = Math.max(...parts.map((p) => p.pole[0]));
  const settles = a > edge + 1e-9;
  const map = useMemo(() => picture(NX, NY, (d) => {
    for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) {
      const s: C = [-1.6 + (3.2 * (i + 0.5)) / NX, 8 - (8 * (j + 0.5)) / NY];
      const known = formula || s[0] > edge;
      const q = clamp(Math.log10(Math.hypot(...F(s))) / 1.6 + 0.55, 0, 1);
      const k = 4 * (NX * j + i);
      const hatch = (i + j) % 8 < 2 ? 38 : 24;
      [d[k], d[k + 1], d[k + 2], d[k + 3]] = known ? [20 + 225 * q ** 1.6, 24 + 190 * q ** 2.4, 60 + 130 * Math.sin(Math.PI * q), 255] : [hatch, hatch, hatch + 14, 255];
    }
  }), [F, edge, formula]);
  // The sum as it grows with time, as the size of a complex number.
  const run = useMemo(() => {
    const out: [number, number][] = [[0, 0]];
    let [re, im] = [0, 0];
    const h = 0.02;
    for (let t = 0; t < 20; t += h) {
      const e = cexp([-a * (t + h / 2), -b * (t + h / 2)]);
      const v = f(t + h / 2) * h;
      re += v * e[0];
      im += v * e[1];
      out.push([t + h, Math.hypot(re, im)]);
    }
    return out;
  }, [a, b, f]);
  const value = settles && a - edge > 0.25 ? laplaceOf(data, DT, [a, b]) : F([a, b]);
  const size = Math.hypot(...value);
  const near = parts.map((p) => ({ p, d: Math.hypot(p.pole[0] - a, p.pole[1] - b) })).sort((x, y) => x.d - y.d)[0];
  const set = (x: number, y: number) => setAt([clamp(x, -1.6, 1.6), clamp(y, 0, 8)]);
  const top = Math.max(1.5, Math.min(12, 1.25 * Math.max(...run.map((p) => p[1]))));
  const tilt = (t: number) => f(t) * Math.exp(-a * t) * Math.cos(b * t);
  return (
    <DemoFrame>
      <Pair>
        <Panel title="Map of all trial tones: bright where the sum is large">
          <Stage
            label="Map of the Laplace transform over fading and turning rates"
            height={(w) => clamp(w * 1.05, 330, 430)}
            pointer={{ start: (px, py, w, h) => { const l = layout(w, h, AXES); set(l.atX(px), l.atY(py)); return {}; }, move: (px, py, _s, w, h) => { const l = layout(w, h, AXES); set(l.atX(px), l.atY(py)); } }}
            draw={(ctx, w, h) => {
              const c = chart(ctx, w, h, AXES);
              paste(ctx, map, c.left, c.top, c.right - c.left, c.bottom - c.top, formula);
              c.upright(0, 'rgba(248, 250, 252, 0.35)', []);
              c.upright(edge, INK.exact, [6, 5], 1.6);
              if (formula) c.inside(() => parts.forEach(({ pole: [x, y] }) => {
                line(ctx, c.X(x) - 7, c.Y(y) - 7, c.X(x) + 7, c.Y(y) + 7, INK.warn, 2.4);
                line(ctx, c.X(x) - 7, c.Y(y) + 7, c.X(x) + 7, c.Y(y) - 7, INK.warn, 2.4);
              }));
            }}
            overlay={(w, h) => {
              const l = layout(w, h, AXES);
              return <Grip x={l.X(a)} y={l.Y(b)} colour={INK.start} name="Trial tone" value={`a = ${fmt(a, 2)}, b = ${fmt(b, 2)}`} onMove={(x, y) => set(l.atX(x), l.atY(y))} onNudge={(x, y) => set(a + 0.04 * x, b + 0.1 * y)} />;
            }}
          />
        </Panel>
        <div>
          <Panel title="Recording, and recording times trial tone">
            <Stage
              label="The recording and its product with the trial tone"
              height={(w) => clamp(w * 1.05, 330, 430) / 2 - 16}
              draw={(ctx, w, h) => {
                const c = chart(ctx, w, h, { x: [0, 12], y: [-2, 2], xTicks: [0, 3, 6, 9, 12], yTicks: [0], xName: 'time', left: 34, bottom: 34, top: 8 });
                c.level(0, INK.axis, []);
                c.inside(() => {
                  ctx.fillStyle = INK.startSoft;
                  ctx.beginPath();
                  ctx.moveTo(c.X(0), c.Y(0));
                  trace(tilt, 0, 12, 500).forEach(([t, v]) => ctx.lineTo(c.X(t), c.Y(clamp(v, -9, 9))));
                  ctx.lineTo(c.X(12), c.Y(0));
                  ctx.fill();
                });
                c.curve(trace(f, 0, 12, 500), INK.path, 1.8);
                c.curve(trace(tilt, 0, 12, 500), INK.start, 1.6);
              }}
            />
          </Panel>
          <Panel title="Size of the sum so far">
            <Stage
              label="Size of the running integral"
              height={(w) => clamp(w * 1.05, 330, 430) / 2 - 16}
              draw={(ctx, w, h) => {
                const c = chart(ctx, w, h, { x: [0, 20], y: [0, top], xTicks: [0, 5, 10, 15, 20], yTicks: [0, Math.max(1, Math.round(top / 2))], xName: 'time', left: 34, bottom: 34, top: 8 });
                if (settles) c.level(size, INK.exact, [5, 5]);
                c.curve(run, settles ? INK.start : INK.warn, 2.6);
              }}
            />
          </Panel>
        </div>
      </Pair>
      <DemoControls>
        <Legend>
          <Key colour={INK.path}>recording</Key>
          <Key colour={INK.start}>times the trial tone</Key>
          <Key colour={INK.exact} dashed>border: beyond it the sum runs away</Key>
          {formula && <Key colour={INK.warn}>poles</Key>}
        </Legend>
        <KeepPair name="trial tone" x={[-1.6, 1.6]} y={[0, 8]} value={at} onRestore={setAt} />
        <Row>
          <ToggleButton pressed={formula} onPressedChange={setFormula}>Go on by formula</ToggleButton>
          <ActionButton onClick={() => { setWhich(which + 1); setFormula(false); }}>Another recording</ActionButton>
          <ActionButton onClick={() => setAt([near.p.pole[0] + 0.12, near.p.pole[1]])}>Creep up to the nearest tone</ActionButton>
        </Row>
        <Stats>
          <DemoStat value={settles || formula ? (size > 1e4 ? 'huge' : fmt(size, 2)) : 'none'} label={settles ? 'size of the whole sum' : 'size of the sum (by formula)'} />
          <DemoStat value={fmt(a, 2)} label="a, trial fading" />
          <DemoStat value={fmt(b, 2)} label="b, trial turning" />
          {formula && <DemoStat value={parts.map((p) => fmt(p.pole[1], 1)).join(', ')} label="tones hidden in the recording" />}
        </Stats>
        <Callout>
          {!settles
            ? formula
              ? near.d < 0.25
                ? `You are next to a pole at a = ${fmt(near.p.pole[0], 2)}, b = ${fmt(near.p.pole[1], 2)}. The recording contains a tone that turns ${fmt(near.p.pole[1], 2)} radians a second and fades at the rate ${fmt(-near.p.pole[0], 2)}.`
                : 'Here the sum itself has no value, but the formula found on the other side of the border still has one. Its peaks are the tones hidden in the recording.'
              : 'Your trial tone undoes all the fading of the recording, or more. The product no longer dies out, and the sum does not settle. The sum alone can say nothing beyond the border.'
            : near.d < 0.35
              ? `The trial tone turns almost in step with something in the recording, so the sum piles up to ${fmt(size, 2)}. The closer you come, the larger it gets.`
              : 'The recording and the trial tone run out of step, and most of the sum cancels. Move along the border and look for places where it lights up.'}
        </Callout>
        <DemoNote>F(s) = ∫ f(t) e<sup>−st</sup> dt over all t from 0 on, with s = a + ib. The amber curve shows the real part of the product. The map gives the size of F on a logarithmic scale.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
