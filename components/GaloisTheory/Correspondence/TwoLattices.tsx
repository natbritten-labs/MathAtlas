'use client';

import { useMemo, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, OptionGroup } from '@/components/shared/DemoControls';
import { abs } from '@/lib/complex/arithmetic';
import { showP } from '@/lib/galois/exact';
import { correspondence, galoisField, type FieldId } from '@/lib/galois/fields';
import { generate } from '@/lib/group-theory/finite';
import { arrowKey, bead, bend, Callout, drawGrid, fade, INK, Key, label, LabeledSlider, Legend, makeView, Pair, Panel, permText, ring, rooted, ROOTS, Row, Rows, SMALL, Stage, type P2 } from '../shared/kit';
import { CHOICES, drawLattice, kindOf, nearest, nodeAt } from './parts';

export function TwoLattices() {
  const [id, setId] = useState<FieldId>('d4');
  const F = useMemo(() => galoisField(id), [id]);
  const L = useMemo(() => correspondence(F), [F]);
  const [sel, setSel] = useState(3);
  const [other, setOther] = useState<number | null>(null);
  const [member, setMember] = useState(2);
  const i = Math.min(sel, L.subgroups.length - 1);
  const H = L.subgroups[i];
  const E = L.fields[i];
  const groupNames = useMemo(() => L.subgroups.map((S) => kindOf(F, S)), [F, L]);
  const fieldNames = L.fields.map((f) => f.name);
  const normal = L.families[L.family[i]].length === 1;
  const n = F.group.n;
  const pick = (k: number | null) => { if (k !== null) { setSel(k); setMember(2); } };
  const meet = other === null ? null : (() => {
    const K = L.subgroups[Math.min(other, L.subgroups.length - 1)];
    const find = (list: readonly number[]) => L.subgroups.findIndex((S) => S.length === list.length && S.every((g) => list.includes(g)));
    return { join: find(generate(F.group, [...new Set([...H, ...K])])), both: find(H.filter((g) => K.includes(g))) };
  })();
  const step = (d: [number, number], fields: boolean) => {
    // The nearest node in the direction of the key.
    const at = (k: number) => nodeAt(L, k, 400, 400, fields);
    const [x, y] = at(i);
    let [best, cost] = [-1, Infinity];
    L.subgroups.forEach((_, k) => { const [a, b] = at(k); const along = (a - x) * d[0] - (b - y) * d[1]; const off = Math.abs((a - x) * d[1]) + Math.abs((b - y) * d[0]); if (k !== i && along > 2 && along + 2.5 * off < cost) [best, cost] = [k, along + 2.5 * off]; });
    if (best >= 0) pick(best);
  };
  const g = H[Math.min(member, H.length) - 1];
  const p = F.group.perms![g];
  const values = F.roots.map((r) => F.tower.value(r));
  const names = F.rootNames;
  const far = 1.32 * Math.max(...values.map(abs));
  const lattice = (fields: boolean) => (
    <Stage
      height={(w) => Math.min(400, w)}
      label={fields ? `The subfields. Chosen: ${E.name}, degree ${E.degree}` : `The subgroups. Chosen: ${groupNames[i]}, ${H.length} members`}
      pointer={{ start: (x, y, w, h) => { pick(nearest(L, x, y, w, h, fields)); return null; }, move: () => {} }}
      onKeyDown={(e) => { const d = arrowKey(e); if (d) step(d, fields); }}
      draw={(ctx, w, h) => drawLattice(ctx, L, fields ? fieldNames : groupNames, w, h, { fields, chosen: i, other })}
    />
  );
  return (
    <DemoFrame>
      <Pair>
        <Panel title="Subgroups: the whole group on top" tone={INK.two}>{lattice(false)}</Panel>
        <Panel title="Subfields: the whole field on top" tone={INK.one}>{lattice(true)}</Panel>
      </Pair>
      <Stage height={(w) => Math.min(300, w * 0.8)} label={`What member ${member} of the chosen subgroup does to the roots: ${permText(p, names)}`} draw={(ctx, w, h) => {
        const v = makeView(w, h, far);
        drawGrid(ctx, v, { names: false });
        label(ctx, 'the roots, moved by one member of the chosen subgroup', 10, 13, INK.dim, 'left', SMALL);
        const pts = values.map((z): P2 => [v.X(z.re), v.Y(z.im)]);
        const flat = values.every((z) => Math.abs(z.im) < 1e-9);
        p.forEach((j, k) => { if (j !== k) bend(ctx, pts[k], pts[j], fade(ROOTS[k % ROOTS.length], 0.9), { gap: 12, lift: flat ? 0.45 : 0.2 }); });
        pts.forEach(([x, y], k) => { if (p[k] === k) ring(ctx, x, y, 13, INK.good, 2); bead(ctx, x, y, k, { r: 9, text: '' }); });
      }} />
      <Legend>
        <Key dot colour={INK.two}>a subgroup</Key>
        <Key dot colour={INK.one}>a subfield</Key>
        <Key colour={INK.exact}>white ring: the chosen pair</Key>
        <Key colour="#94a3b8">hollow: not normal</Key>
        <Key colour={INK.good}>green ring: a root that stays</Key>
      </Legend>
      <DemoControls>
        <OptionGroup aria-label="Field" value={id} onValueChange={(v) => { setId(v); setSel(v === 'c3' ? 1 : v === 'v' ? 1 : 2); setOther(null); setMember(2); }} options={CHOICES} />
        <Callout>
          <strong>{H.length === 1 ? 'The identity alone' : H.length === n ? 'The whole group' : `A subgroup with ${H.length} members`}</strong> keeps exactly the numbers of <strong>{E.name}</strong>. {H.length} × {E.degree} = {n}: members times degree. {H.length === n || H.length === 1 ? '' : normal ? 'The subgroup is normal, and the field holds all roots of its polynomial.' : `The subgroup is not normal. It has ${L.families[L.family[i]].length - 1} ${L.families[L.family[i]].length === 2 ? 'twin' : 'twins'}, and so has the field.`}
        </Callout>
        {H.length > 1 ? <LabeledSlider label="Member of the chosen subgroup" value={Math.min(member, H.length)} displayValue={`${Math.min(member, H.length)} of ${H.length}`} min={1} max={H.length} onValueChange={setMember} /> : null}
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => setOther(i)}>Hold this one and tap another</ActionButton>
          {other !== null ? <ActionButton onClick={() => setOther(null)}>Let go</ActionButton> : null}
        </div>
        <Rows>
          <Row name="Subgroup">{groupNames[i] === 'e' ? 'only the identity' : groupNames[i]}, {H.length} of {n} members</Row>
          <Row name="Subfield">{E.name}, degree {E.degree} over ℚ{E.degree > 1 ? <>, made by a root of {showP(E.minimal)}</> : ''}</Row>
          {meet && other !== null ? <Row name="The held pair">{L.fields[Math.min(other, L.fields.length - 1)].name}. In both fields: {L.fields[meet.join].name}, kept by the group that the two subgroups generate. Both fields together: {L.fields[meet.both].name}, kept by the {L.subgroups[meet.both].length === 1 ? 'one member' : `${L.subgroups[meet.both].length} members`} that the two subgroups share.</Row> : null}
        </Rows>
        <DemoNote>The field is {rooted(F.name)}. Every subgroup of its group is in the first picture and every subfield in the second, worked out exactly. Tap either one, or use the arrow keys.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
