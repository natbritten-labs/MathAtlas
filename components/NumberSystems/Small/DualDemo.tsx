'use client';

import { useMemo, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote } from '@/components/shared/DemoControls';
import { runDual, type Dual } from '@/lib/number-systems/small';
import { parse } from '@/lib/calculus/expr';
import { arrow, BOLD, Callout, clamp, disc, Grip, INK, Key, label, LabeledSlider, Legend, line, polyline, Row, Rows, sgn, SMALL, Stage, TextField, useGlide } from '../shared/kit';

const SAMPLES = ['x^2', 'x^3 - 2x', 'sin(x)', 'x*exp(-x)', '1/(1+x^2)', 'sqrt(x+4)'];
const num = (v: number) => sgn(String(Number(v.toPrecision(5)) + 0));
export const dualText = ({ v, d }: Dual) => (!Number.isFinite(v) || !Number.isFinite(d) ? 'no value here' : `${num(v)} ${d < 0 ? '−' : '+'} ${Math.abs(d) === 1 ? '' : num(Math.abs(d))}ε`);
type Read = { e: ReturnType<typeof parse>; problem: null } | { e: null; problem: string };
export function readFormula(source: string): Read {
  if (!source.trim()) return { e: null, problem: 'Type a formula in x' };
  if (source.length > 60) return { e: null, problem: 'This is too long' };
  try { return { e: parse(source, ['x']), problem: null }; } catch (err) { return { e: null, problem: err instanceof Error ? err.message : 'This is not understood' }; }
}
export function DualDemo() {
  const [source, setSource] = useState('x^3 - 2x');
  const [x, setX] = useState(1.2);
  const [zoom, setZoom] = useState(0);
  const read = useMemo(() => readFormula(source), [source]);
  const e = read.e;
  const out = useMemo(() => (e ? runDual(e, x) : null), [e, x]);
  const at = (t: number): number => (e ? runDual(e, t).value.v : NaN);
  const y = out?.value.v ?? NaN;
  const d = out?.value.d ?? NaN;
  const ok = Number.isFinite(y) && Number.isFinite(d);
  const z = useGlide(zoom);
  const half = 3 / 2 ** z;
  const set = (v: number) => setX(clamp(Math.round(v * 100) / 100, -3, 3));
  // The view slides from the whole picture to the point that is looked at.
  const share = 1 - 2 ** -z;
  const geo = (w: number, h: number) => { const cx = share * x; const cy = share * (Number.isFinite(y) ? y : 0); const u = w / (2 * half); const k = Math.min(u, h / (2 * half)); return { X: (t: number) => w / 2 + (t - cx) * u, Y: (t: number) => clamp(h / 2 - (t - cy) * k, -4000, 4000), x: (p: number) => cx + (p - w / 2) / u, cx }; };
  return (
    <DemoFrame>
      <Stage
        height={() => 330}
        label={ok ? `The curve of ${source}. At ${x} its height is ${num(y)} and its slope ${num(d)}.` : `The curve of ${source}`}
        draw={(ctx, w, h) => {
          const { X, Y, x: back } = geo(w, h);
          line(ctx, 0, Y(0), w, Y(0), INK.axis);
          line(ctx, X(0), 0, X(0), h, INK.axis);
          const step = 10 ** Math.floor(Math.log10(half));
          for (let k = Math.ceil(back(0) / step); k * step <= back(w); k++) { if (!k) continue; const px = X(k * step); line(ctx, px, 0, px, h, INK.grid); if (step >= 1 || k % 2 === 0) label(ctx, sgn(Number((k * step).toFixed(6))), px, clamp(Y(0) + 11, 10, h - 8), INK.dim, 'center', SMALL); }
          if (!e) return;
          let run: [number, number][] = [];
          const flush = () => { if (run.length > 1) polyline(ctx, run, INK.one, 3); run = []; };
          for (let p = -2; p <= w + 2; p += 2) { const v = at(back(p)); const q = Y(v); if (Number.isFinite(v) && (!run.length || Math.abs(run[run.length - 1][1] - q) < h * 1.5)) run.push([p, q]); else flush(); }
          flush();
          if (!ok) return;
          const [px, py] = [X(x), Y(y)];
          line(ctx, X(back(0)), Y(y + d * (back(0) - x)), X(back(w)), Y(y + d * (back(w) - x)), INK.two, 2, [7, 5]);
          // One step of ε to the side and d steps up, drawn at a size that can be seen.
          const s = half * 0.32;
          arrow(ctx, px, py, X(x + s), py, INK.exact, 2.5, 8);
          arrow(ctx, X(x + s), py, X(x + s), Y(y + d * s), INK.out, 3, 8);
          label(ctx, 'ε', X(x + s / 2), py + (d < 0 ? -11 : 13), INK.exact, 'center', BOLD);
          label(ctx, `${num(d)}ε`, X(x + s) + 8, (py + Y(y + d * s)) / 2, INK.out, 'left', BOLD);
          disc(ctx, px, py, 6, INK.two);
        }}
        overlay={(w, h) => { const g = geo(w, h); return ok ? <Grip x={g.X(x)} y={clamp(g.Y(0), 14, h - 14)} colour={INK.exact} name="x" value={num(x)} onMove={(p) => set(z > 0.2 ? x + (p - g.X(x)) * (2 * half / w) : g.x(p))} onNudge={(a, b) => set(x + 0.05 * (a || b))} /> : null; }}
      />
      <Legend>
        <Key colour={INK.one}>the curve</Key>
        <Key colour={INK.two}>the point, and the line of its slope</Key>
        <Key colour={INK.exact}>ε to the side</Key>
        <Key colour={INK.out}>the change in height</Key>
      </Legend>
      <DemoControls>
        <TextField label="A formula in x" value={source} onChange={setSource} problem={read.problem} mono />
        <div className="flex flex-wrap gap-2">{SAMPLES.map((s) => <ActionButton key={s} onClick={() => setSource(s)}>{s.replace(/\^2/g, '²').replace(/\^3/g, '³').replace(/ - /g, ' − ').replace('(-x)', '(−x)').replace('*', '·')}</ActionButton>)}</div>
        <LabeledSlider label="x" value={x} min={-3} max={3} step={0.05} displayValue={num(x)} onValueChange={set} />
        <LabeledSlider label="Look closer" value={Math.round(zoom * 10)} min={0} max={80} displayValue={`${Math.round(2 ** zoom)}×`} onValueChange={(v) => setZoom(v / 10)} />
        {out ? (
          <Rows>
            {out.steps.slice(0, 8).map((s) => <Row key={s.text} name={s.text}>{dualText(s.value)}</Row>)}
          </Rows>
        ) : null}
        <Callout tone={ok ? 'emerald' : 'rose'}>
          {ok ? <><strong>Put in {num(x)} + ε, and out comes {dualText(out!.value)}.</strong> The plain part is the height of the curve. The number in front of ε is its slope. No limit was taken, and nothing was rounded away on purpose: ε² is simply 0.</> : read.problem ? 'Waiting for a formula that can be read.' : 'The formula has no value or no slope at this x. Try another place.'}
        </Callout>
        <DemoNote>Each line is worked out from the ones before it, with (a + bε)(c + dε) = ac + (ad + bc)ε. For sin, exp and other functions the program knows f(a + bε) = f(a) + b·f′(a)ε. {out && out.steps.length > 8 ? 'Only the first eight steps are listed.' : ''}</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
