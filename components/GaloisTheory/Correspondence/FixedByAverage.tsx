'use client';

import { useMemo, useState } from 'react';
import { DemoControls, DemoFrame, DemoNote, OptionGroup } from '@/components/shared/DemoControls';
import { abs, type Complex } from '@/lib/complex/arithmetic';
import { lettersOf, readElt } from '@/lib/galois/elements';
import { act, average, correspondence, galoisField, type FieldId } from '@/lib/galois/fields';
import { clamp, Callout, indexed, plainText, cnum, disc, drawGrid, fade, glow, gridStep, INK, Key, label, LabeledSlider, Legend, line, makeView, Pair, Panel, Row, Rows, stamp, Stage, TextField } from '../shared/kit';
import { drawLattice, kindOf, nearest } from './parts';

const FIELDS: { value: FieldId; label: string }[] = [{ value: 's3', label: 'x^{3} − 2' }, { value: 'd4', label: 'x^{4} − 2' }, { value: 'z7', label: '7-gon' }, { value: 'z15', label: '15-gon' }, { value: 'v', label: '√2 and √3' }];
const FIRST: Record<string, [string, number]> = { s3: ['r + w', 1], d4: ['(1 + i)r + r^2', 3], z7: ['z + z^2/2', 1], z15: ['z + z^3', 3], v: ['(1 + r)(2 - s)', 2] };
export function FixedByAverage() {
  const [id, setId] = useState<FieldId>('s3');
  const [text, setText] = useState(FIRST.s3[0]);
  const [good, setGood] = useState(FIRST.s3[0]);
  const [sel, setSel] = useState(FIRST.s3[1]);
  const [pull, setPull] = useState(0);
  const F = useMemo(() => galoisField(id), [id]);
  const L = useMemo(() => correspondence(F), [F]);
  const t = F.tower;
  const { letters, means } = useMemo(() => lettersOf(F), [F]);
  const read = readElt(text, t, letters);
  const x = useMemo(() => (readElt(good, t, letters) as { e: ReturnType<typeof t.one> }).e, [good, t, letters]);
  const H = L.subgroups[sel];
  const names = useMemo(() => L.subgroups.map((S) => kindOf(F, S)), [F, L]);
  const images = useMemo(() => H.map((g) => act(F, g, x)), [F, H, x]);
  const mean = useMemo(() => average(F, H, x), [F, H, x]);
  const pts = images.map((e) => t.value(e));
  const m = t.value(mean);
  const far = Math.max(1.2, 1.25 * Math.max(...F.group.perms!.map((_, g) => abs(t.value(act(F, g, x))))));
  const apart = new Set(images.map((e) => t.show(e))).size;
  const at = (z: Complex): Complex => ({ re: z.re + (m.re - z.re) * pull, im: z.im + (m.im - z.im) * pull });
  const load = (v: FieldId) => { setId(v); setText(FIRST[v][0]); setGood(FIRST[v][0]); setSel(FIRST[v][1]); setPull(0); };
  return (
    <DemoFrame>
      <Pair>
        <Panel title="Choose a subgroup" tone={INK.two}>
          <Stage height={(w) => Math.min(380, w)} label={`The subgroups. Chosen: ${names[sel]}`} pointer={{ start: (a, b, w, h) => { const k = nearest(L, a, b, w, h, false); if (k !== null) setSel(k); return null; }, move: () => {} }} draw={(ctx, w, h) => drawLattice(ctx, L, names, w, h, { fields: false, chosen: sel })} />
        </Panel>
        <Panel title="Your number, moved by every member">
          <Stage height={(w) => Math.min(380, w)} label={`${apart} different images with the average ${cnum(m)}`} draw={(ctx, w, h) => {
            const v = makeView(w, h, far);
            drawGrid(ctx, v, { step: gridStep(far) });
            pts.forEach((z) => line(ctx, v.X(z.re), v.Y(z.im), v.X(m.re), v.Y(m.im), fade(INK.one, 0.45), 1.3));
            glow(ctx, v.X(m.re), v.Y(m.im), 8, INK.good);
            pts.forEach((z, k) => { const q = at(z); disc(ctx, v.X(q.re), v.Y(q.im), k ? 6 : 9, k ? INK.one : INK.exact); if (!k) stamp(ctx, 'x', v.X(q.re), v.Y(q.im)); });
            label(ctx, 'average', v.X(m.re) + (m.re > far * 0.5 ? -14 : 14), v.Y(m.im) + 16, INK.good, m.re > far * 0.5 ? 'right' : 'left');
          }} />
        </Panel>
      </Pair>
      <Legend>
        <Key dot colour={INK.exact}>x, your number</Key>
        <Key dot colour={INK.one}>its images</Key>
        <Key dot colour={INK.good}>their average, which stays put</Key>
      </Legend>
      <DemoControls>
        <OptionGroup aria-label="Field" value={id} onValueChange={load} options={FIELDS} />
        <TextField label={plainText(indexed(`A number of ${F.name}, with ${means}`))} value={text} onChange={(v) => { setText(v); if ('e' in readElt(v, t, letters)) setGood(v); }} problem={'error' in read ? read.error : null} mono max={60} />
        <LabeledSlider label="Pull the images together" value={pull} displayValue={`${Math.round(pull * 100)}%`} min={0} max={1} step={0.05} onValueChange={(v) => setPull(clamp(v, 0, 1))} />
        <Callout>
          The {H.length === 1 ? 'only member sends' : `${H.length} members send`} x to {apart === 1 ? 'itself' : `${apart} different numbers`}. {apart === 1 ? <>So x lies in {L.fields[sel].name} already, and the average is x.</> : <>Any member only shuffles these images, so <strong>their average cannot move</strong>. It is {t.show(mean)}, a number of {L.fields[sel].name}.</>}
        </Callout>
        <Rows>
          <Row name="x">{t.show(x)} ≈ {cnum(t.value(x), 3)}</Row>
          <Row name="Average">{t.show(mean)} ≈ {cnum(m, 3)}</Row>
          <Row name="The field it lands in">{L.fields[sel].name}, of degree {L.fields[sel].degree} = {F.group.n} ÷ {H.length}</Row>
        </Rows>
        <DemoNote>Subgroups are drawn with the whole group on top. Tap one. Averaging every number of the large field over it gives the whole smaller field, and nothing else.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
