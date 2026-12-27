'use client';

import { useMemo, useRef, useState } from 'react';
import { DemoControls, DemoFrame, DemoNote, OptionGroup } from '@/components/shared/DemoControls';
import { showP } from '@/lib/galois/exact';
import { act, conjugateBy, correspondence, galoisField, type FieldId } from '@/lib/galois/fields';
import { quotient } from '@/lib/group-theory/finite';
import { describe } from '@/lib/group-theory/catalogue';
import { bend, Callout, drawGrid, fade, INK, Key, LabeledSlider, Legend, makeView, Pair, Panel, permText, PlayButtons, Row, Rows, Stage, useRunning, useSimLoop, type P2 } from '../shared/kit';
import { cloud, drawLattice, kindOf, nearest, nodeAt } from './parts';

const FIELDS: { value: FieldId; label: string }[] = [{ value: 's3', label: 'x^{3} − 2' }, { value: 'd4', label: 'x^{4} − 2' }, { value: 'f20', label: 'x^{5} − 2' }, { value: 'q8', label: 'Dedekind’s field' }, { value: 'z24', label: '24-gon' }];
export function MovedFields() {
  const [id, setId] = useState<FieldId>('s3');
  const [sel, setSel] = useState(1);
  const [g, setG] = useState(1);
  const [running, setRunning] = useRunning(false);
  const box = useRef<HTMLDivElement>(null);
  const clock = useRef(0);
  const F = useMemo(() => galoisField(id), [id]);
  const L = useMemo(() => correspondence(F), [F]);
  const names = L.fields.map((f) => f.name);
  const n = F.group.n;
  useSimLoop((dt) => { clock.current += dt; if (clock.current > 1.1) { clock.current = 0; setG((v) => (v + 1) % n); } }, running, box);
  const to = useMemo(() => {
    const key = new Map(L.subgroups.map((H, i) => [H.join(), i]));
    return L.subgroups.map((H) => key.get(conjugateBy(F, H, g).join())!);
  }, [F, L, g]);
  const family = L.families[L.family[sel]];
  const normal = family.length === 1;
  const E = L.fields[sel];
  const image = to[sel];
  const reach = 3.2;
  const [a, b] = useMemo(() => [cloud(F, L.fields[sel].basis, reach), cloud(F, L.fields[sel].basis.map((e) => act(F, g, e)), reach)], [F, L, sel, g]);
  const Q = useMemo(() => (normal && L.subgroups[sel].length > 1 && L.subgroups[sel].length < n ? describe(quotient(F.group, L.subgroups[sel]).Q) : null), [F, L, normal, sel, n]);
  const p = F.group.perms![g];
  return (
    <DemoFrame>
      <div ref={box}>
        <Pair>
          <Panel title="The subfields, and where this member takes them" tone={INK.one}>
            <Stage height={(w) => Math.min(400, w)} label={`The subfields. ${E.name} goes to ${names[image]}`} pointer={{ start: (x, y, w, h) => { const k = nearest(L, x, y, w, h, true); if (k !== null) setSel(k); return null; }, move: () => {} }} draw={(ctx, w, h) => {
              drawLattice(ctx, L, names, w, h, { fields: true, chosen: sel, other: image === sel ? null : image, moved: to.flatMap((j, i) => (j === i ? [] : [i])) });
              to.forEach((j, i) => { if (i !== j) bend(ctx, nodeAt(L, i, w, h, true) as P2, nodeAt(L, j, w, h, true) as P2, INK.two, { gap: 15, lift: 0.3, width: 2.2 }); });
            }} />
          </Panel>
          <Panel title="Numbers of the chosen field and of its image">
            <Stage height={(w) => Math.min(400, w)} label={`Numbers of ${E.name} and of ${names[image]} in the plane`} draw={(ctx, w, h) => {
              const v = makeView(w, h, reach);
              drawGrid(ctx, v);
              const dots = (list: typeof a, colour: string, r: number) => { ctx.fillStyle = colour; for (const z of list) ctx.fillRect(v.X(z.re) - r, v.Y(z.im) - r, 2 * r, 2 * r); };
              dots(a, fade(INK.one, 0.75), 1.5);
              dots(b, image === sel ? fade(INK.good, 0.7) : fade(INK.out, 0.75), image === sel ? 0.8 : 1.3);
            }} />
          </Panel>
        </Pair>
      </div>
      <Legend>
        <Key dot colour={INK.one}>the chosen field</Key>
        <Key dot colour={INK.out}>its image, where that is another field</Key>
        <Key colour={INK.two}>where the member takes a field</Key>
        <Key colour="#94a3b8">hollow: a field that some member moves</Key>
      </Legend>
      <DemoControls>
        <OptionGroup aria-label="Field" value={id} onValueChange={(v) => { setId(v); setSel(1); setG(1); setRunning(false); }} options={FIELDS} />
        <LabeledSlider label="Member of the group" value={g + 1} displayValue={`${g + 1} of ${n}`} min={1} max={n} onValueChange={(v) => { setRunning(false); setG(v - 1); }} />
        <PlayButtons running={running} onToggle={() => setRunning(!running)} />
        <Callout>
          {image === sel ? <>This member takes {E.name} to itself{p.every((v, i) => v === i) ? ', as it moves nothing at all' : ''}. </> : <>This member takes <strong>{E.name}</strong> to <strong>{names[image]}</strong>. </>}
          {normal ? <>No member ever moves it to another field. That is what normal means.{Q ? <> The members that agree on it count as one, and what is left is {Q}, the group of {E.name} by itself.</> : null}</> : <>Its images are {family.map((k) => names[k]).join(', ')}. So its subgroup is not normal.</>}
        </Callout>
        <Rows>
          <Row name="On the roots">{permText(p, F.rootNames)}</Row>
          <Row name="Lowest equation">{showP(E.minimal)}, {normal ? 'with all its roots in the field' : 'with only some of its roots in the field'}</Row>
        </Rows>
        <DemoNote>The dots are small whole-number combinations of a basis. The true field fills its line or its plane densely. Tap a field to choose it.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
