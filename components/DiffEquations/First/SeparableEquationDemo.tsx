'use client';

import { useMemo, useRef, useState } from 'react';
import { separate } from '@/lib/diff-equations/one';
import { readFormula } from '@/lib/diff-equations/plane';
import { strokes } from '../shared/flow';
import { ActionButton, Callout, chart, clamp, DemoControls, DemoFrame, DemoNote, DemoStat, fmt, INK, Key, LabeledSlider, Legend, Pair, Panel, PlayButtons, Row, Stage, Stats, TextField, trace, useRunning, useSimLoop } from '../shared/kit';

const X1 = 4;
const TOP = 6;
const PRESETS = [
  { name: 'Growth that speeds up', f: 'x/2', g: '1/y', y0: 0.5 },
  { name: 'Round a circle', f: '-x', g: 'y', y0: 3 },
  { name: 'Seasons', f: 'cos(2*x)*2', g: '1/y', y0: 2 },
  { name: 'Runs away', f: '1', g: '3/y^2', y0: 1.2 },
];
const top = (f: (v: number) => number, from: number, to: number) => {
  const v = Array.from({ length: 121 }, (_, i) => f(from + ((i + 0.5) / 121) * (to - from))).filter(Number.isFinite);
  const s = v.map(Math.abs).sort((a, b) => a - b);
  const most = Math.max(0.5, 1.15 * (s[Math.floor(s.length * 0.9)] ?? 1));
  return { hi: v.some((q) => q > 1e-9) ? most : 0.15 * most, lo: v.some((q) => q < -1e-9) ? -most : 0 };
};
const nice = (v: number) => {
  const p = 10 ** Math.floor(Math.log10(v));
  return [1, 2, 5, 10].map((k) => k * p).filter((q) => q <= v).at(-1)!;
};
/** Separation of variables as a balance of two areas. */
export function SeparableEquationDemo() {
  const box = useRef<HTMLDivElement>(null);
  const [fText, setF] = useState(PRESETS[0].f);
  const [gText, setG] = useState(PRESETS[0].g);
  const [y0, setY0] = useState(PRESETS[0].y0);
  const [x, setX] = useState(2.2);
  const [running, setRunning] = useRunning(false);
  const rf = useMemo(() => readFormula(fText, ['x', 'z']), [fText]);
  const rg = useMemo(() => readFormula(gText, ['y', 'z']), [gText]);
  const keep = useRef({ f: rf.value!, g: rg.value! });
  if (rf.value) keep.current.f = rf.value;
  if (rg.value) keep.current.g = rg.value;
  const [F, G] = [keep.current.f, keep.current.g];
  const f = useMemo(() => (v: number) => F(v, 0), [F]);
  const g = useMemo(() => (v: number) => G(v, 0), [G]);
  const s = useMemo(() => separate(f, g, y0, X1, 0, TOP), [f, g, y0]);
  const last = s ? s.path.length - 1 : 0;
  const i = Math.min(last, Math.round((x / X1) * 400));
  const y = s ? s.path[i][1] : y0;
  const here = s ? s.path[i][0] : 0;
  const area = s ? s.area[i] : 0;
  const stopped = !!s && x > s.path[last][0] + 1e-9;
  useSimLoop((dt) => setX((v) => (v >= X1 ? 0 : Math.min(X1, v + dt * 0.7))), running, box);
  const patch = (ctx: CanvasRenderingContext2D, c: ReturnType<typeof chart>, h: (v: number) => number, from: number, to: number, colour: string) =>
    c.inside(() => {
      ctx.fillStyle = colour;
      ctx.beginPath();
      ctx.moveTo(c.X(from), c.Y(0));
      for (let k = 0; k <= 100; k++) {
        const v = from + (k / 100) * (to - from);
        const q = h(v);
        ctx.lineTo(c.X(v), c.Y(Number.isFinite(q) ? q : 0));
      }
      ctx.lineTo(c.X(to), c.Y(0));
      ctx.fill();
    });
  const axes = (h: (v: number) => number, width: number) => {
    const { hi, lo } = top(h, 0, width);
    const step = nice((hi - lo) / 2.2);
    const digits = step < 1 ? 1 : 0;
    return { x: [0, width] as [number, number], y: [lo, hi] as [number, number], yTicks: Array.from({ length: 13 }, (_, k) => (k - 6) * step).filter((v) => v >= lo && v <= hi), yText: (v: number) => fmt(v, digits), left: 34, bottom: 36 };
  };
  const bad = rf.error !== null || rg.error !== null;
  return (
    <DemoFrame>
      <div ref={box}>
        <Pair>
          <Panel title={`Area under f(x) from 0 to x: ${fmt(area, 2)}`}>
            <Stage
              label="The function of x with the area from 0 to x"
              height={() => 210}
              draw={(ctx, w, h) => {
                const c = chart(ctx, w, h, { ...axes(f, X1), xTicks: [0, 1, 2, 3, 4], xName: 'x', yName: 'f(x)' });
                patch(ctx, c, f, 0, here, INK.startSoft);
                c.level(0, INK.axis, []);
                c.curve(trace(f, 0.0001, X1, 300), INK.start, 2.4);
                c.upright(here, INK.start, []);
              }}
            />
          </Panel>
          <Panel title={`Area under g(y) from the start to y: ${fmt(area, 2)}`}>
            <Stage
              label="The function of y with the area from the starting value to y"
              height={() => 210}
              draw={(ctx, w, h) => {
                const c = chart(ctx, w, h, { ...axes(g, TOP), xTicks: [0, 2, 4, 6], xName: 'y', yName: 'g(y)' });
                patch(ctx, c, g, y0, y, INK.pathSoft);
                c.level(0, INK.axis, []);
                c.curve(trace(g, 0.0001, TOP, 300), INK.path, 2.4);
                c.upright(y0, INK.exact, [4, 4]);
                c.upright(y, INK.path, []);
              }}
            />
          </Panel>
        </Pair>
        <Stage
          label="The solution built from equal areas"
          height={(w) => clamp(w * 0.5, 250, 330)}
          draw={(ctx, w, h) => {
            const view = { x0: 0, x1: X1, y0: 0, y1: TOP };
            const c = chart(ctx, w, h, { x: [0, X1], y: [0, TOP], xTicks: [0, 1, 2, 3, 4], yTicks: [0, 2, 4, 6], xName: 'x', yName: 'the solution y(x)', left: 34, bottom: 36 });
            strokes(ctx, c, (a, b) => { const q = g(b); const p = f(a); return q ? [Math.abs(q), p * Math.sign(q)] : [0, 1]; }, view, 26);
            if (s) {
              c.curve(s.path, 'rgba(34, 211, 238, 0.35)', 2);
              c.curve(s.path.slice(0, i + 1), INK.path, 3);
              c.dot(here, y, INK.path, 6);
            }
            c.dot(0, y0, INK.exact, 5);
          }}
        />
      </div>
      <DemoControls>
        <Legend>
          <Key colour={INK.start}>area in x</Key>
          <Key colour={INK.path}>area in y, and the solution</Key>
          <Key colour={INK.exact} dashed>starting value</Key>
        </Legend>
        <Row>{PRESETS.map((p) => <ActionButton key={p.name} onClick={() => { setF(p.f); setG(p.g); setY0(p.y0); }}>{p.name}</ActionButton>)}</Row>
        <div className="grid gap-3 sm:grid-cols-2">
          <TextField label="f(x)" value={fText} onChange={setF} problem={rf.error} mono />
          <TextField label="g(y)" value={gText} onChange={setG} problem={rg.error} mono />
        </div>
        <LabeledSlider label="x" value={x} min={0} max={X1} step={0.01} displayValue={fmt(x, 2)} onValueChange={setX} />
        <LabeledSlider label="Starting value y(0)" value={y0} min={0.1} max={5.5} step={0.05} displayValue={fmt(y0, 2)} onValueChange={setY0} />
        <PlayButtons running={running} onToggle={() => setRunning(!running)} />
        <Stats>
          <DemoStat value={fmt(area, 3)} label="both areas" />
          <DemoStat value={s ? fmt(y, 3) : '—'} label={`y at x = ${fmt(here, 2)}`} />
        </Stats>
        <Callout>
          {bad
            ? 'One of the formulas cannot be read yet. The pictures show the last one that could.'
            : !s
              ? 'g is zero or has no value at this start, so the equation gives no slope there. Move the start.'
              : stopped
                ? s.end === 'upright'
                  ? `At x ≈ ${fmt(here, 2)} the area in y is used up: g changes sign at y ≈ ${fmt(y, 2)}. There the solution stands upright and cannot go on as a function of x.`
                  : `Beyond x ≈ ${fmt(here, 2)} the solution leaves the picture. To see whether it becomes infinite, ask if the area under g up to infinity is finite.`
                : `Go along x, and the amber area changes to ${fmt(area, 2)}. Now move y until the cyan area is the same. That gives y = ${fmt(y, 2)}, one point of the solution. No area may go to waste.`}
        </Callout>
        <DemoNote>The equation is y′ = ({fText}) / ({gText}). Areas below the axis count as negative, and so do areas swept backwards. Areas are added up from thin strips. Type * for times and ^ for powers.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
