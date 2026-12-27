'use client';

import { useMemo, useState } from 'react';
import { DemoControls, DemoFrame, DemoNote, OptionGroup } from '@/components/shared/DemoControls';
import { abs, cx, sub, type Complex } from '@/lib/complex/arithmetic';
import { fromRoots } from '@/lib/complex/polynomial';
import { cardano, ferrari } from '@/lib/galois/lagrange';
import { bead, Callout, chart, clamp, cnum, drawGrid, fmt, gridStep, Grip, INK, Key, Legend, makeView, Pair, Panel, ring, ROOTS, Row, Rows, Stage } from '../shared/kit';

type Spot = { re: number; im: number; pair: boolean };
const START: Record<string, Spot[]> = {
  '2.0': [{ re: -1.4, im: 0, pair: false }, { re: 1.8, im: 0, pair: false }],
  '2.1': [{ re: 0.6, im: 1.2, pair: true }],
  '3.0': [{ re: -1.8, im: 0, pair: false }, { re: 0.4, im: 0, pair: false }, { re: 1.9, im: 0, pair: false }],
  '3.1': [{ re: -1.5, im: 0, pair: false }, { re: 0.9, im: 1.1, pair: true }],
  '4.0': [{ re: -2, im: 0, pair: false }, { re: -0.7, im: 0, pair: false }, { re: 0.8, im: 0, pair: false }, { re: 1.7, im: 0, pair: false }],
  '4.1': [{ re: -1.6, im: 0, pair: false }, { re: 1.5, im: 0, pair: false }, { re: 0.2, im: 1.3, pair: true }],
  '4.2': [{ re: -1.1, im: 0.8, pair: true }, { re: 1.1, im: 1.4, pair: true }],
  '5.0': [{ re: -2.2, im: 0, pair: false }, { re: -1.1, im: 0, pair: false }, { re: 0, im: 0, pair: false }, { re: 1.2, im: 0, pair: false }, { re: 2, im: 0, pair: false }],
  '5.1': [{ re: -1.8, im: 0, pair: false }, { re: 0.2, im: 0, pair: false }, { re: 1.7, im: 0, pair: false }, { re: 0.5, im: 1.4, pair: true }],
  '5.2': [{ re: 0.2, im: 0, pair: false }, { re: -1.3, im: 0.9, pair: true }, { re: 1.3, im: 1.3, pair: true }],
};
const REACH = 3;
const NAME = ['', '', 'x^{2}', 'x^{3}', 'x^{4}', 'x^{5}'];
const say = (c: readonly number[]) => c.map((v, i) => ({ v, i })).reverse().slice(1).filter(({ v }) => Math.abs(v) >= 0.005).map(({ v, i }) => `${v < 0 ? '−' : '+'} ${fmt(Math.abs(v))}${i ? (i > 1 ? `x^{${i}}` : 'x') : ''}`).join(' ');
export function FormulaRace() {
  const [deg, setDeg] = useState(3);
  const [pairs, setPairs] = useState(0);
  const [spots, setSpots] = useState<Spot[]>(START['3.0']);
  const roots = useMemo(() => spots.flatMap((s): Complex[] => (s.pair ? [cx(s.re, s.im), cx(s.re, -s.im)] : [cx(s.re)])), [spots]);
  const c = useMemo(() => fromRoots(roots).map((z) => z.re), [roots]);
  const load = (d: number, k: number) => { const m = Math.min(k, Math.floor(d / 2)); setDeg(d); setPairs(m); setSpots(START[`${d}.${m}`]); };
  const move = (i: number, re: number, im: number) => setSpots(spots.map((s, k) => (k === i ? { ...s, re: clamp(re, -2.8, 2.8), im: s.pair ? clamp(Math.abs(im), 0, 2.8) : 0 } : s)));
  const work = useMemo((): { steps: [string, React.ReactNode][]; found: Complex[] } | null => {
    if (deg === 2) {
      const D = c[1] * c[1] - 4 * c[0];
      const s = Math.sqrt(Math.abs(D));
      return { steps: [['Under the root', <>b<sup>2</sup> − 4c = {fmt(D, 3)}</>], ['The formula', <>(−b ± √D)/2 = ({fmt(-c[1], 3)} ± {D < 0 ? `${fmt(s, 3)}i` : fmt(s, 3)})/2</>]], found: D < 0 ? [cx(-c[1] / 2, s / 2), cx(-c[1] / 2, -s / 2)] : [cx((-c[1] + s) / 2), cx((-c[1] - s) / 2)] };
    }
    const shift = -c[deg - 1] / deg;
    if (deg === 3) {
      const p = c[1] - c[2] ** 2 / 3;
      const q = (2 * c[2] ** 3) / 27 - (c[2] * c[1]) / 3 + c[0];
      const w = cardano(p, q);
      return {
        steps: [
          ['Shift the middle', <>x = y {shift < 0 ? '−' : '+'} {fmt(Math.abs(shift), 3)} leaves y<sup>3</sup> + ({fmt(p, 3)})y + ({fmt(q, 3)}) = 0</>],
          ['Under the square root', <>(q/2)<sup>2</sup> + (p/3)<sup>3</sup> = {fmt(w.under, 3)}{w.under < -1e-9 ? ', which is negative' : ''}</>],
          ['Two cube roots', <>u = {cnum(w.u, 3)} and v = {cnum(w.v, 3)}</>],
          ['Add them', <>y = u + v, then with ω and ω<sup>2</sup> for the other two</>],
        ],
        found: w.roots.map((z) => cx(z.re + shift, z.im)),
      };
    }
    if (deg === 4) {
      const m = c[3];
      const a = c[2] - (3 * m * m) / 8;
      const b = c[1] - (m * c[2]) / 2 + m ** 3 / 8;
      const d = c[0] - (m * c[1]) / 4 + (m * m * c[2]) / 16 - (3 * m ** 4) / 256;
      const w = ferrari(a, b, d);
      return {
        steps: [
          ['Shift the middle', <>y<sup>4</sup> + ({fmt(a, 3)})y<sup>2</sup> + ({fmt(b, 3)})y + ({fmt(d, 3)}) = 0</>],
          ['Solve a cubic', <>s<sup>3</sup> + ({fmt(2 * a, 3)})s<sup>2</sup> + ({fmt(a * a - 4 * d, 3)})s − {fmt(b * b, 3)} = 0</>],
          ['Three square roots', w.halves.map((z) => cnum(z, 3)).join(',  ')],
          ['Add them', 'half of the sum, with an even number of minus signs'],
        ],
        found: w.roots.map((z) => cx(z.re + shift, z.im)),
      };
    }
    return null;
  }, [c, deg]);
  const worst = work ? Math.max(...roots.map((z) => Math.min(...work.found.map((y) => abs(sub(y, z)))))) : 0;
  const f = (x: number) => c.reduceRight((s, v) => s * x + v, 0);
  const real = spots.filter((s) => !s.pair);
  const letters = spots.reduce<number[]>((l, s) => [...l, (l[l.length - 1] ?? 0) + (s.pair ? 2 : 1)], [0]);
  const tall = 1.2 * Math.max(1, ...Array.from({ length: 81 }, (_, i) => f(-2.4 + 0.06 * i)).map(Math.abs));
  const top = Math.min(tall, 12);
  return (
    <DemoFrame>
      <Pair>
        <Panel title="The solutions. Drag them">
          <Stage
            height={(w) => Math.min(380, w)}
            label={`The solutions: ${roots.map((z) => cnum(z)).join(', ')}`}
            draw={(ctx, w, h) => {
              const v = makeView(w, h, REACH);
              drawGrid(ctx, v);
              work?.found.forEach((z) => ring(ctx, v.X(z.re), v.Y(z.im), 16, INK.out, 2.4));
              roots.forEach((z, i) => bead(ctx, v.X(z.re), v.Y(z.im), i));
            }}
            overlay={(w, h) => { const v = makeView(w, h, REACH); return spots.map((s, i) => <Grip key={i} x={v.X(s.re)} y={v.Y(s.im)} colour={ROOTS[letters[i]]} clear name={`Solution ${'ABCDE'[letters[i]]}`} value={cnum(s)} onMove={(x, y) => move(i, v.x(x), v.y(y))} onNudge={(x, y) => move(i, s.re + 0.05 * x, s.im + 0.05 * y)} />); }}
          />
        </Panel>
        <Panel title="The graph of the polynomial">
          <Stage height={(w) => Math.min(380, w)} label="The graph, which meets the axis at every real solution" draw={(ctx, w, h) => {
            const p = chart(ctx, w, h, { x: [-REACH, REACH], y: [-top, top], xTicks: [-2, -1, 0, 1, 2], yTicks: [-gridStep(top), 0, gridStep(top)], yText: (v) => String(Number(v.toPrecision(3))).replace('-', '−'), xName: 'x', yName: 'value', left: 42, bottom: 38 });
            p.level(0, INK.axis, []);
            p.curve(Array.from({ length: 241 }, (_, i) => { const x = -REACH + (i * REACH) / 120; return [x, clamp(f(x), -50 * top, 50 * top)] as const; }), INK.exact, 2.4);
            spots.forEach((s, i) => { if (!s.pair) bead(ctx, p.X(s.re), p.Y(0), letters[i], { r: 8 }); });
          }} />
        </Panel>
      </Pair>
      <Legend>
        <Key dot colour={ROOTS[0]}>the solutions you hold</Key>
        {work ? <Key colour={INK.out}>rings: what the formula finds</Key> : null}
      </Legend>
      <DemoControls>
        <OptionGroup aria-label="Degree" value={deg} onValueChange={(d) => load(d, pairs)} options={[2, 3, 4, 5].map((v) => ({ value: v, label: `Degree ${v}` }))} />
        <OptionGroup aria-label="Kind of solutions" value={pairs} onValueChange={(k) => load(deg, k)} options={Array.from({ length: Math.floor(deg / 2) + 1 }, (_, k) => ({ value: k, label: k === 0 ? 'All real' : k === 1 ? 'One mirror pair' : 'Two mirror pairs' }))} />
        <Callout><strong>{NAME[deg]} {say(c)} = 0.</strong> {work ? <>From these {deg} numbers alone the formula gets back {worst < 1e-6 ? `all ${deg} solutions` : 'the solutions, up to rounding'}.</> : <>The coefficients determine the solutions here too. But nobody can write a formula with roots for this step, and there is none to be found.</>}</Callout>
        {work ? <Rows>{work.steps.map(([name, text]) => <Row key={name} name={name}>{text}</Row>)}</Rows> : null}
        <DemoNote>{real.length === 1 ? 'One solution lies' : `${real.length === 0 ? 'No' : real.length} solutions lie`} on the real line, where the graph meets it. Solutions off the line come in mirror pairs, because the coefficients are real. The coefficients are shown to two places and computed with fifteen.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
