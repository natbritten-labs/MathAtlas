'use client';

import { useMemo, useState } from 'react';
import { DemoControls, DemoFrame, DemoNote, OptionGroup } from '@/components/shared/DemoControls';
import { abs, type Complex } from '@/lib/complex/arithmetic';
import { lettersOf, readElt } from '@/lib/galois/elements';
import { act, galoisField, type FieldId } from '@/lib/galois/fields';
import { rat } from '@/lib/galois/exact';
import type { Elt } from '@/lib/galois/tower';
import { BOLD, Callout, cnum, disc, drawGrid, fillArea, indexed, INK, Key, label, LabeledSlider, Legend, line, makeView, Pair, Panel, rooted, Row, Rows, Stage, TextField, type View } from '../shared/kit';

const FIELDS: { value: FieldId; label: string }[] = [{ value: 's3', label: 'ℚ(ω, ∛2)' }, { value: 'd4', label: 'ℚ(i, ∜2)' }, { value: 'z5', label: 'ℚ(ζ), 5-gon' }, { value: 'v', label: 'ℚ(√2, √3)' }, { value: 'c3', label: 'x^{3} − 3x + 1' }];
const FIRST: Record<string, [string, string]> = { s3: ['1 + r', 'w'], d4: ['r', '1 + i'], z5: ['1 + z', 'z^2'], v: ['r', 's - 1'], c3: ['a', 'a^2 - 1'] };
const REACH = 4.2;
export function MovingField() {
  const [id, setId] = useState<FieldId>('s3');
  const [xs, setXs] = useState(FIRST.s3);
  const [good, setGood] = useState(FIRST.s3);
  const [g, setG] = useState(3);
  const F = useMemo(() => galoisField(id), [id]);
  const t = F.tower;
  const { letters, means } = useMemo(() => lettersOf(F), [F]);
  const n = F.group.n;
  // Small numbers of the field, each with its image and one colour for both.
  const dust = useMemo(() => {
    const out: { from: Complex; to: Complex; hue: string }[] = [];
    const span = t.dim > 6 ? 1 : t.dim > 4 ? 1 : t.dim > 2 ? 2 : 5;
    const basis = Array.from({ length: t.dim }, (_, i) => { const e = t.zero(); e[i] = rat(1); return e; });
    const [a, b] = [basis.map((e) => t.value(e)), basis.map((e) => t.value(act(F, g, e)))];
    const go = (i: number, z: Complex, w: Complex) => {
      if (i === basis.length) { if (abs(z) < 1.5 * REACH) out.push({ from: z, to: w, hue: `hsl(${(Math.atan2(z.im, z.re) * 180) / Math.PI + (Math.abs(z.im) < 1e-9 ? 60 * z.re : 0)} 85% ${72 - 7 * Math.min(5, abs(z))}%)` }); return; }
      for (let c = -span; c <= span; c++) go(i + 1, { re: z.re + c * a[i].re, im: z.im + c * a[i].im }, { re: w.re + c * b[i].re, im: w.im + c * b[i].im });
    };
    go(0, { re: 0, im: 0 }, { re: 0, im: 0 });
    const every = Math.max(1, Math.ceil(out.length / 900));
    return out.filter((_, i) => i % every === 0);
  }, [F, t, g]);
  const reads = xs.map((s) => readElt(s, t, letters));
  const [x, y] = useMemo(() => good.map((s) => (readElt(s, t, letters) as { e: Elt }).e), [good, t, letters]);
  const set = (k: number, v: string) => { const next = xs.map((s, i) => (i === k ? v : s)) as [string, string]; setXs(next); if ('e' in readElt(v, t, letters)) setGood(good.map((s, i) => (i === k ? v : s)) as [string, string]); };
  const four = [x, y, t.add(x, y), t.mul(x, y)];
  const moved = four.map((e) => act(F, g, e));
  const sumOk = t.eq(moved[2], t.add(moved[0], moved[1]));
  const mulOk = t.eq(moved[3], t.mul(moved[0], moved[1]));
  const far = Math.min(12, Math.max(REACH * 0.7, 1.2 * Math.max(...[...four, ...moved].map((e) => abs(t.value(e))))));
  const scene = (list: readonly Elt[], side: 'from' | 'to') => (ctx: CanvasRenderingContext2D, w: number, h: number) => {
    const v: View = makeView(w, h, far);
    drawGrid(ctx, v, { step: far > 6 ? 2 : 1 });
    for (const d of dust) { ctx.fillStyle = d.hue; const z = d[side]; ctx.fillRect(v.X(z.re) - 1.3, v.Y(z.im) - 1.3, 2.6, 2.6); }
    const at = list.map((e) => { const z = t.value(e); return [v.X(z.re), v.Y(z.im)] as const; });
    const O = [v.X(0), v.Y(0)] as const;
    fillArea(ctx, [O, at[0], at[2], at[1]], 'rgba(248, 250, 252, 0.1)');
    line(ctx, ...O, ...at[0], INK.one, 2.2);
    line(ctx, ...O, ...at[1], INK.two, 2.2);
    line(ctx, ...at[0], ...at[2], INK.two, 1.4, [5, 4]);
    line(ctx, ...at[1], ...at[2], INK.one, 1.4, [5, 4]);
    [INK.one, INK.two, INK.exact, INK.out].forEach((c, k) => { disc(ctx, ...at[k], 6.5, INK.background); disc(ctx, ...at[k], 5, c); label(ctx, ['x', 'y', 'x + y', 'xy'][k] + (side === 'to' ? '′' : ''), at[k][0] + 9, at[k][1] - (k === 3 ? -12 : 11), c, 'left', BOLD); });
  };
  const images = t.steps.map((s, k) => `${s.name} → ${t.show(F.images[g][k])}`).join(', ');
  return (
    <DemoFrame>
      <Pair>
        <Panel title="Numbers of the field"><Stage height={(w) => Math.min(380, w)} label="x, y, their sum and their product" draw={scene(four, 'from')} /></Panel>
        <Panel title="The same numbers, each moved to its image"><Stage height={(w) => Math.min(380, w)} label="The images of x, y, their sum and their product" draw={scene(moved, 'to')} /></Panel>
      </Pair>
      <Legend>
        <Key dot colour={INK.one}>x</Key>
        <Key dot colour={INK.two}>y</Key>
        <Key dot colour={INK.exact}>x + y</Key>
        <Key dot colour={INK.out}>xy</Key>
        <Key dot colour="#94a3b8">dust: other numbers, in the same colour before and after</Key>
      </Legend>
      <DemoControls>
        <OptionGroup aria-label="Field" value={id} onValueChange={(v) => { setId(v); setXs(FIRST[v]); setGood(FIRST[v]); setG(v === 's3' ? 3 : 1); }} options={FIELDS.map((f) => ({ ...f, label: rooted(f.label) }))} />
        <div className="grid gap-3 sm:grid-cols-2">
          {[0, 1].map((k) => { const r = reads[k]; return <TextField key={k} label={`${'xy'[k]}, with ${indexed(means)}`} value={xs[k]} onChange={(v) => set(k, v)} problem={'error' in r ? r.error : null} mono max={60} />; })}
        </div>
        <LabeledSlider label="Automorphism" value={g + 1} displayValue={`${g + 1} of ${n}`} min={1} max={n} onValueChange={(v) => setG(v - 1)} />
        <Callout><strong>{images}.</strong> {g === 0 ? 'This one moves nothing.' : <>The dust flies apart, yet every sum still closes its parallelogram{sumOk && mulOk ? ', and every product goes to the product' : ''}.</>}</Callout>
        <Rows>
          <Row name="x and x′">{t.show(x)} → {t.show(moved[0])} ≈ {cnum(t.value(moved[0]))}</Row>
          <Row name="y and y′">{t.show(y)} → {t.show(moved[1])} ≈ {cnum(t.value(moved[1]))}</Row>
          <Row name="(x + y)′ = x′ + y′" tone={sumOk ? 'good' : 'bad'}>{t.show(moved[2])}</Row>
          <Row name="(xy)′ = x′y′" tone={mulOk ? 'good' : 'bad'}>{t.show(moved[3])}</Row>
        </Rows>
        <DemoNote>Both lines with a tick are checked with exact fractions. Neighbours in the plane do not stay neighbours: such a map keeps + and ×, and in general it keeps neither distances nor order.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
