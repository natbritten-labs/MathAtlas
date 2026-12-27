'use client';

import { useMemo, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, OptionGroup } from '@/components/shared/DemoControls';
import { abs, type Complex } from '@/lib/complex/arithmetic';
import { readElt } from '@/lib/galois/elements';
import { galoisField } from '@/lib/galois/fields';
import { identity, isIdentity } from '@/lib/group-theory/perm';
import { arrowKey, bead, bend, Callout, cnum, drawGrid, fade, INK, Key, label, Legend, makeView, pretty, ring, ROOTS, Row, Rows, Stage, TextField, type P2 } from '../shared/kit';
import { RELATIONS } from './relations';

type Verdict = { ok: boolean; left: Complex; right: Complex } | { error: string };
const IDS = Object.keys(RELATIONS);
export function RespectTheRules() {
  const [id, setId] = useState('d4');
  const { rules, id: field } = RELATIONS[id];
  const F = useMemo(() => galoisField(field), [field]);
  const n = F.roots.length;
  // seat[i]: which root now stands in place i.
  const [p, setP] = useState([1, 0, 2, 3]);
  const [held, setHeld] = useState<number | null>(null);
  const [found, setFound] = useState<string[]>(['0,1,2,3']);
  const [own, setOwn] = useState('AB = CD');
  const group = useMemo(() => new Set(F.group.perms!.map((q) => q.join())), [F]);
  const test = (rule: string, q: readonly number[]): Verdict => {
    const sides = rule.split('=');
    if (sides.length !== 2) return { error: 'Write a relation with one equals sign, such as A^2 = B.' };
    const letters = Object.fromEntries(F.roots.map((_, i) => ['ABCDEF'[i], F.roots[q[i]]]));
    const [a, b] = sides.map((s) => readElt(s.toUpperCase(), F.tower, letters));
    if ('error' in a) return a;
    if ('error' in b) return b;
    return { ok: F.tower.eq(a.e, b.e), left: F.tower.value(a.e), right: F.tower.value(b.e) };
  };
  const legal = group.has(p.join());
  const set = (q: number[]) => { setP(q); setHeld(null); if (group.has(q.join()) && !found.includes(q.join())) setFound([...found, q.join()]); };
  const tap = (i: number) => {
    if (held === null) { setHeld(i); return; }
    set(p.map((v) => (v === p[held] ? p[i] : v === p[i] ? p[held] : v)));
  };
  const load = (v: string) => { const m = galoisField(RELATIONS[v].id).roots.length; setId(v); setFound([identity(m).join()]); setP([1, 0, ...identity(m).slice(2)]); setHeld(null); setOwn(m === 3 ? 'A^2 = B + 2' : v === 'v' ? 'AC = BD' : 'AB = CD'); };
  const values = F.roots.map((r) => F.tower.value(r));
  const far = 1.45 * Math.max(...values.map(abs));
  const start = test(own, identity(n));
  const now = test(own, p);
  const place = (w: number, h: number) => { const v = makeView(w, h, far); return values.map((z): P2 => [v.X(z.re), v.Y(z.im)]); };
  const broken = rules.filter((r) => { const t = test(r, p); return 'ok' in t && !t.ok; });
  return (
    <DemoFrame>
      <Stage
        height={(w) => Math.min(400, w * 0.95)}
        label={`The roots of ${RELATIONS[id].label}. ${identity(n).map((i) => `${'ABCDEF'[i]} plays ${F.rootNames[p[i]]}`).join(', ')}`}
        pointer={{ start: (x, y, w, h) => { const at = place(w, h); const k = at.findIndex(([a, b]) => Math.hypot(a - x, b - y) < 30); if (k >= 0) tap(p.indexOf(k)); return null; }, move: () => {} }}
        onKeyDown={(e) => { const d = arrowKey(e); if (d) setHeld(((held ?? 0) + (d[0] || d[1]) + n) % n); }}
        draw={(ctx, w, h) => {
          const v = makeView(w, h, far);
          drawGrid(ctx, v);
          const at = place(w, h);
          const flat = values.every((z) => Math.abs(z.im) < 1e-9);
          p.forEach((j, i) => { if (i !== j) bend(ctx, at[i], at[j], fade(ROOTS[i], 0.8), { gap: 20, lift: flat ? 0.5 : 0.2 }); });
          at.forEach(([x, y], k) => {
            ring(ctx, x, y, 20, ROOTS[k], 1.5);
            label(ctx, F.rootNames[k].replace(/\^\{(\d)\}/g, (_, c: string) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[Number(c)]), x, y + (flat ? 34 : y > h / 2 ? 34 : -32), INK.dim, 'center');
          });
          p.forEach((k, i) => { bead(ctx, ...at[k], i, { r: 14 }); if (held === i) ring(ctx, ...at[k], 18, INK.exact, 3); });
        }}
      />
      <Legend>
        <Key colour={ROOTS[0]}>rings: the places of the roots</Key>
        <Key dot colour={ROOTS[0]}>letters: who plays which root now</Key>
      </Legend>
      <DemoControls>
        <OptionGroup aria-label="Equation" value={id} onValueChange={load} options={IDS.map((v) => ({ value: v, label: RELATIONS[v].label }))} />
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm text-muted-foreground">Swap:</span>
          {identity(n).map((i) => <ActionButton key={i} primary={held === i} onClick={() => (held === i ? setHeld(null) : tap(i))}>{'ABCDEF'[i]}</ActionButton>)}
          <ActionButton onClick={() => set(identity(n))}>All home</ActionButton>
        </div>
        <Rows>
          {rules.map((r) => { const t = test(r, p); return 'ok' in t ? <Row key={r} name={pretty(r)} tone={t.ok ? 'good' : 'bad'}>{t.ok ? 'still true' : `broken: ${cnum(t.left)} on one side, ${cnum(t.right)} on the other`}</Row> : null; })}
        </Rows>
        <Callout>
          {isIdentity(p) ? 'Every letter is at its own root. Tap two letters to swap them.' : legal ? <><strong>Every rule survives.</strong> This reordering belongs to the Galois group.</> : <><strong>{broken.length === 1 ? 'A rule breaks' : `${broken.length} rules break`}.</strong> This reordering is not allowed.</>} You have found {found.length} of {group.size}.
        </Callout>
        <TextField label="A relation of your own between the letters" value={own} onChange={setOwn} problem={'error' in start ? start.error : null} mono max={40} />
        {'ok' in start && 'ok' in now ? <p className="text-sm text-muted-foreground">{!start.ok ? 'With every letter at home this is false, so it is not a rule of the equation.' : now.ok ? 'This is true at home, and it is true now.' : <>This is true at home and false now. {legal ? '' : 'So it shows, too, that the reordering is not allowed.'}</>}</p> : null}
        <DemoNote>Tap one letter and then another, in the picture or on the buttons. The rules are checked with exact arithmetic. The ones listed are enough: whoever keeps them all belongs to the group.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
