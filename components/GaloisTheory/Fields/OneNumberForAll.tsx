'use client';

import { useMemo, useRef, useState } from 'react';
import { DemoControls, DemoFrame, DemoNote, OptionGroup } from '@/components/shared/DemoControls';
import { abs, add, scale } from '@/lib/complex/arithmetic';
import { deg, nullspace, plain, rat, showP, showR, type Rat } from '@/lib/galois/exact';
import { act, galoisField, sameElt, type FieldId } from '@/lib/galois/fields';
import type { Elt } from '@/lib/galois/tower';
import { Callout, clamp, disc, drawGrid, fade, gridStep, INK, Key, label, LabeledSlider, Legend, line, makeView, MIST, PlayButtons, ring, rooted, ROOTS, Row, Rows, SMALL, Stage, tags, useRunning, useSimLoop } from '../shared/kit';

const CHOICES: { value: FieldId; label: string; a: string; b: string }[] = [
  { value: 'v', label: '√2 and √3', a: '√2', b: '√3' }, { value: 's3', label: '∛2 and ω', a: '∛2', b: 'ω' }, { value: 'd4', label: '∜2 and i', a: '∜2', b: 'i' }, { value: 'z15', label: '√5 and ω', a: '√5', b: 'ω' },
];
/** t₂ as a polynomial in x with fractions, if x gives the whole field. */
function inTerms(F: ReturnType<typeof galoisField>, x: Elt, of: Elt, n: number): Rat[] | null {
  const powers: Elt[] = [F.tower.one()];
  while (powers.length < n) powers.push(F.tower.mul(powers[powers.length - 1], x));
  const k = nullspace(Array.from({ length: F.tower.dim }, (_, r) => [...powers.map((p) => p[r]), of[r]]), n + 1);
  const v = k.find((c) => c[n].n !== BigInt(0));
  return v ? v.slice(0, n).map((c) => rat(-c.n * v[n].d, c.d * v[n].n)) : null;
}
export function OneNumberForAll() {
  const [id, setId] = useState<FieldId>('s3');
  const [quarter, setQuarter] = useState(4);
  const [running, setRunning] = useRunning(false);
  const box = useRef<HTMLDivElement>(null);
  const clock = useRef(0);
  const live = useRef(4);
  const [smooth, setSmooth] = useState(4);
  const C = CHOICES.find((c) => c.value === id)!;
  const F = useMemo(() => galoisField(id), [id]);
  const T = F.tower;
  const pair = useMemo((): [Elt, Elt] => {
    if (id === 'z15') { const z = T.gen(0); const five = [3, 12].reduce<Elt>((s, k) => T.add(s, T.pow(z, k)), T.zero()); return [T.add(T.scale(five, rat(2)), T.one()), T.pow(z, 5)]; }
    return id === 'v' ? [T.gen(0), T.gen(1)] : [T.gen(1), T.gen(0)];
  }, [id, T]);
  // The pairs (image of a, image of b), each once, with their colours by the image of a.
  const twins = useMemo(() => {
    const out: { a: Elt; b: Elt }[] = [];
    F.group.perms!.forEach((_, g) => { const [a, b] = [act(F, g, pair[0]), act(F, g, pair[1])]; if (!out.some((o) => sameElt(o.a, a) && sameElt(o.b, b))) out.push({ a, b }); });
    const as: Elt[] = [];
    out.forEach((o) => { if (!as.some((v) => sameElt(v, o.a))) as.push(o.a); });
    return out.map((o) => ({ ...o, k: as.findIndex((v) => sameElt(v, o.a)), za: T.value(o.a), zb: T.value(o.b) }));
  }, [F, T, pair]);
  const set = (q: number) => { live.current = q; setSmooth(q); setQuarter(q); };
  useSimLoop((dt) => {
    clock.current += dt;
    live.current += 2.2 * dt;
    if (live.current > 12) live.current = -12;
    setSmooth(live.current);
    const q = Math.round(live.current);
    if (q !== quarter) setQuarter(q);
  }, running, box);
  const t = quarter / 4;
  const x = useMemo(() => T.add(pair[0], T.scale(pair[1], rat(quarter, 4))), [T, pair, quarter]);
  const minimal = useMemo(() => T.minimal(x), [T, x]);
  const n = twins.length;
  const d = deg(minimal);
  const back = useMemo(() => (d === n && n <= 6 ? inTerms(F, x, pair[1], n) : null), [F, x, pair, d, n]);
  const u = running ? smooth / 4 : t;
  const now = twins.map((p) => add(p.za, scale(p.zb, u)));
  const reach = 1.15 * Math.max(...twins.map((p) => abs(p.za) + 3 * abs(p.zb))) * 0.75;
  const shown = `${showR(rat(quarter, 4))}`;
  const x0 = quarter === 0 ? C.a : `${C.a} ${quarter < 0 ? '−' : '+'} ${Math.abs(quarter) === 4 ? '' : quarter % 4 ? `(${showR(rat(Math.abs(quarter), 4))})` : Math.abs(quarter) / 4}${C.b}`;
  return (
    <DemoFrame>
      <div ref={box}>
        <Stage height={(w) => Math.min(470, w)} label={`The ${n} images of ${x0}: ${d} different places`} draw={(ctx, w, h) => {
          const v = makeView(w, h, reach);
          drawGrid(ctx, v, { step: gridStep(reach) });
          twins.forEach((p, i) => {
            const [a, z] = [p.za, now[i]];
            const [e, f] = [add(p.za, scale(p.zb, -3)), add(p.za, scale(p.zb, 3))];
            line(ctx, v.X(e.re), v.Y(e.im), v.X(f.re), v.Y(f.im), fade(ROOTS[p.k], 0.25), 1.5);
            ring(ctx, v.X(a.re), v.Y(a.im), 4, fade(ROOTS[p.k], 0.8), 1.5);
            disc(ctx, v.X(z.re), v.Y(z.im), 7, ROOTS[p.k]);
          });
          const tag = tags(ctx, w);
          now.forEach((z, i) => { const same = now.filter((y) => Math.hypot(y.re - z.re, y.im - z.im) < 1e-6 * reach).length; if (same > 1) { ring(ctx, v.X(z.re), v.Y(z.im), 13, INK.bad, 2.5); tag(`${same} in one place`, v.X(z.re), v.Y(z.im) - 22, INK.bad, 'center'); } if (i === 0) tag(plain(C.a) + ' + t' + C.b, v.X(z.re), v.Y(z.im) + 20, INK.exact, 'center'); });
          label(ctx, `t = ${running ? (smooth / 4).toFixed(2).replace('-', '−') : shown}`, 10, h - 14, INK.exact, 'left', SMALL);
        }} />
      </div>
      <Legend>
        <Key dot colour={ROOTS[0]}>{rooted(`the images of ${C.a} + t${C.b}, one colour for each image of ${C.a}`)}</Key>
        <Key colour={MIST}>small rings: their places at t = 0</Key>
        <Key colour={INK.bad}>images that coincide</Key>
      </Legend>
      <DemoControls>
        <OptionGroup aria-label="Two numbers" value={id} onValueChange={(v) => { setId(v); set(4); }} options={CHOICES.map(({ value, label: l }) => ({ value, label: rooted(l) }))} />
        <LabeledSlider label="t" value={clamp(quarter, -12, 12)} displayValue={shown} min={-12} max={12} onValueChange={(v) => { setRunning(false); set(v); }} />
        <PlayButtons running={running} onToggle={() => { if (running) set(Math.round(live.current)); setRunning(!running); }} />
        <Callout>
          {d === n ? <><strong>{x0} alone gives the whole field.</strong> It has {n} different images, so its lowest equation has degree {n}, the same as the field with both numbers.</>
            : <><strong>{x0} is not enough.</strong> Images fall together, its lowest equation has degree only {d}, and the field needs {n}.</>}
        </Callout>
        <Rows>
          <Row name="Lowest equation">{showP(minimal)} = 0</Row>
          {back ? <Row name={`${C.b} out of x = ${x0}`} tone="good">{showP(back)}</Row> : null}
        </Rows>
        <DemoNote>Two images can only meet for a few special t. There are finitely many pairs, and infinitely many fractions to choose from. So some t always works, for any two solutions of equations.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
