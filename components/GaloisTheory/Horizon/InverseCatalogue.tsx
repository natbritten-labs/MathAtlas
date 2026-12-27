'use client';

import { useMemo, useState } from 'react';
import { DemoControls, DemoFrame, DemoNote, OptionGroup } from '@/components/shared/DemoControls';
import { showP } from '@/lib/galois/exact';
import { primesUpTo, splitting, type PrimeRow } from '@/lib/galois/finder';
import { Callout, clamp, comma, fade, INK, Key, label, LabeledSlider, Legend, line, ROOTS, Row, Rows, SMALL, Stage } from '../shared/kit';
import { entry, IDS } from './catalogue';

const PRIMES = primesUpTo(1300);
const NAMES: Record<string, string> = { c3: 'C_{3}', d4: 'D_{4}', a4: 'A_{4}', s4: 'S_{4}', c5: 'C_{5}', f20: 'F_{20}', a5: 'A_{5}', s5: 'S_{5}', q8: 'Q_{8}', l7: 'PSL(2, 7)', m12: 'M_{12}', m23: 'M_{23}' };
const rowsOf = new Map<string, PrimeRow[]>();
/** 7+7+7+1+1 as 7³ 1². */
const brief = (t: string) => { const parts = t.split('+'); return [...new Set(parts)].map((q) => { const k = parts.filter((x) => x === q).length; return q + (k > 1 ? [...String(k)].map((d) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[Number(d)]).join('') : ''); }).join(' '); };
export function InverseCatalogue() {
  const [id, setId] = useState<string>('m23');
  const [count, setCount] = useState(80);
  const E = entry(id);
  // Only the primes asked for are worked out, and each only once.
  const rows = useMemo(() => {
    const old = rowsOf.get(id) ?? [];
    let good = old.filter((r) => r.type).length;
    let k = old.length;
    const all = old.slice();
    while (good < count && k < PRIMES.length) { const [r] = splitting(E.c, [PRIMES[k++]]); all.push(r); if (r.type) good++; }
    rowsOf.set(id, all);
    return all.filter((r) => r.type).slice(0, count);
  }, [id, count, E]);
  const seen = new Map<string, number>();
  rows.forEach((r) => seen.set(r.type!, (seen.get(r.type!) ?? 0) + 1));
  const n = rows.length;
  const strange = [...seen.keys()].find((t) => !E.shares.some(([s]) => s === t));
  const top = Math.max(...E.shares.map(([, s]) => s), ...[...seen.values()].map((v) => v / n));
  const missing = E.shares.filter(([t]) => !seen.has(t));
  return (
    <DemoFrame>
      <Stage height={() => Math.max(260, 62 + E.shares.length * 26)} label={`${n} primes against the shares in ${NAMES[id].replace(/[_{}]/g, '')}`} draw={(ctx, w, h) => {
        const wide = w >= 520;
        const left = wide ? 168 : 124;
        const right = w - 52;
        const H = (h - 62) / E.shares.length;
        const X = (v: number) => left + ((right - left) * v) / top;
        label(ctx, 'pieces modulo a prime', 8, 14, INK.dim, 'left', SMALL);
        label(ctx, 'share of the primes', right, 14, INK.dim, 'right', SMALL);
        for (const v of [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7]) if (v <= top) { line(ctx, X(v), 26, X(v), h - 28, INK.grid); label(ctx, `${Math.round(v * 100)}%`, X(v), h - 16, INK.dim, 'center', SMALL); }
        E.shares.forEach(([t, s], i) => {
          const y = 28 + H * i;
          const got = (seen.get(t) ?? 0) / n;
          label(ctx, brief(t), left - 8, y + H / 2, got ? INK.exact : INK.dim, 'right', SMALL);
          ctx.fillStyle = fade(ROOTS[i % ROOTS.length], 0.8);
          ctx.fillRect(left, y + H * 0.2, Math.max(got ? 1.5 : 0, X(got) - left), H * 0.6);
          line(ctx, X(s), y + H * 0.05, X(s), y + H * 0.95, INK.exact, 2.5);
          label(ctx, String(seen.get(t) ?? 0), clamp(Math.max(X(got), X(s)) + 7, left + 8, w - 24), y + H / 2, INK.dim, 'left', SMALL);
        });
      }} />
      <Legend>
        <Key dot colour={ROOTS[0]}>bars: what the primes show, with how many</Key>
        <Key colour={INK.exact}>white marks: the share of the group members with such rings</Key>
      </Legend>
      <DemoControls>
        <OptionGroup aria-label="Group" value={id} onValueChange={setId} options={IDS.map((v) => ({ value: v as string, label: NAMES[v] }))} />
        <LabeledSlider label="Primes to test" value={count} min={5} max={200} step={5} onValueChange={setCount} />
        <Callout>
          <strong>{NAMES[id]}, with {comma(E.order)} members.</strong> {E.proved ? <>The exact method of this module proves that this equation has this group. </> : <>The primes cannot prove it, but they could have refuted it. </>}{strange ? <>One prime gives the pieces {strange}, which no member allows.</> : <>All {n} primes split the equation in a way that some member of the group allows.</>}
        </Callout>
        <Rows>
          <Row name="The group">{E.about}</Row>
          <Row name="An equation for it">{showP(E.c.map((v) => ({ n: v, d: BigInt(1) })))} = 0</Row>
          {missing.length ? <Row name="Not seen yet">{missing.map(([t, s]) => `${brief(t)} (one member in ${comma(Math.round(1 / s))})`).join(', ')}</Row> : null}
        </Rows>
        <DemoNote>7³ 1² means three rings of 7 and two roots that stay. Primes that divide the discriminant are left out. By a theorem of Chebotarev the bars approach the white marks as more and more primes are tested.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
