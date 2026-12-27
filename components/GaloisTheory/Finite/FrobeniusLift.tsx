'use client';

import { useMemo, useState } from 'react';
import { DemoControls, DemoFrame, DemoNote } from '@/components/shared/DemoControls';
import { orbitPoly, gf } from '@/lib/galois/gf';
import { totient } from '@/lib/galois/periods';
import { cyclotomic } from '@/lib/galois/fields';
import { num } from '@/lib/galois/exact';
import { gcd } from '@/lib/group-theory/perm';
import { arrow, BOLD, Callout, disc, fade, INK, Key, label, LabeledSlider, Legend, onRing, Pair, Panel, polyline, ring, ROOTS, Row, Rows, SMALL, Stage, type P2 } from '../shared/kit';
import { polyText } from './wheel';

const NS = [5, 7, 8, 9, 12, 15, 16, 20, 21, 24];
const PS = [2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41];
export function FrobeniusLift() {
  const [n, setN] = useState(15);
  const [p0, setP] = useState(2);
  const usable = PS.filter((q) => n % q);
  const p = usable.includes(p0) ? p0 : usable[0];
  const { units, rings, f } = useMemo(() => {
    const u = Array.from({ length: n }, (_, k) => k).filter((k) => gcd(k, n) === 1);
    const seen = new Set<number>();
    const out: number[][] = [];
    for (const k of u) if (!seen.has(k)) { const o: number[] = []; for (let x = k; !seen.has(x); x = (x * p) % n) { seen.add(x); o.push(x); } out.push(o); }
    return { units: u, rings: out, f: out[0].length };
  }, [n, p]);
  const phi = totient(n);
  const factors = useMemo(() => {
    if (f === phi) return [cyclotomic(n).map((c) => ((num(c) % p) + p) % p)];
    if (p ** f > 30000) return null;
    const F = gf(p, f);
    const s = (F.q - 1) / n;
    return rings.map((o) => orbitPoly(F, o.map((k) => (k * s) % (F.q - 1))));
  }, [n, p, f, phi, rings]);
  const ringOf = (k: number) => rings.findIndex((o) => o.includes(k));
  const draw = (finite: boolean) => (ctx: CanvasRenderingContext2D, w: number, h: number) => {
    const R = Math.min(w, h) / 2 - 42;
    const c: P2 = [w / 2, h / 2];
    // In the plane the positions run counterclockwise from the right.
    const at = (k: number, r = R): P2 => [c[0] + r * Math.cos((2 * Math.PI * k) / n), c[1] - r * Math.sin((2 * Math.PI * k) / n)];
    if (finite) polyline(ctx, Array.from({ length: n + 1 }, (_, k) => at(k)), fade('#94a3b8', 0.45), 1.2);
    else ring(ctx, ...c, R, fade('#94a3b8', 0.45), 1.2);
    for (const k of units) { const j = (k * p) % n; if (j === k) ring(ctx, ...at(k), 14, INK.good, 2); else { const [a, b] = [at(k), at(j)]; const d = Math.hypot(b[0] - a[0], b[1] - a[1]); const u: P2 = [(b[0] - a[0]) / d, (b[1] - a[1]) / d]; arrow(ctx, a[0] + u[0] * 9, a[1] + u[1] * 9, b[0] - u[0] * 11, b[1] - u[1] * 11, fade(ROOTS[ringOf(k) % 12], 0.85), 2, 8); } }
    for (let k = 0; k < n; k++) {
      const prim = units.includes(k);
      disc(ctx, ...at(k), prim ? 7 : 3, prim ? ROOTS[ringOf(k) % 12] : fade('#94a3b8', 0.6));
      if (prim || k === 0) label(ctx, k === 0 ? '1' : `${finite ? 'g' : 'ζ'}${k === 1 ? '' : [...String(k)].map((d) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[Number(d)]).join('')}`, ...at(k, R + 21), prim ? INK.exact : INK.dim, 'center', n > 16 ? SMALL : BOLD);
    }
  };
  return (
    <DemoFrame>
      <Pair>
        <Panel title={<>Complex numbers with x<sup>{n}</sup> = 1</>}>
          <Stage height={(w) => Math.min(390, w)} label={`Roots of one of order ${n}, each joined to its ${p}th power, in ${rings.length} rings`} draw={draw(false)} />
        </Panel>
        <Panel title={f === 1 ? <>The same equation modulo {p}</> : <>The same equation in the field with {p}<sup>{f}</sup> numbers</>}>
          <Stage height={(w) => Math.min(390, w)} label={`The same picture over the numbers modulo ${p}`} draw={draw(true)} />
        </Panel>
      </Pair>
      <Legend>
        {rings.slice(0, 6).map((_, i) => <Key key={i} dot colour={ROOTS[i]}>ring {i + 1}</Key>)}
        <Key colour={INK.good}>stays in place</Key>
        <Key dot colour="#94a3b8">solutions of an equation x<sup>d</sup> = 1 with smaller d</Key>
      </Legend>
      <DemoControls>
        <LabeledSlider label="n" value={NS.indexOf(n)} displayValue={String(n)} min={0} max={NS.length - 1} onValueChange={(v) => setN(NS[v])} />
        <LabeledSlider label="Prime p" value={usable.indexOf(p)} displayValue={String(p)} min={0} max={usable.length - 1} onValueChange={(v) => setP(usable[v])} />
        <Callout>
          <strong>One symmetry, two worlds.</strong> In the field with {p}{f > 1 ? <sup>{f}</sup> : null} numbers, x to x<sup>{p}</sup> is a symmetry because of the prime {p}. Among complex numbers, sending ζ to ζ<sup>{p % n === 1 ? 1 : p % n}</sup> is a symmetry too, and it moves the solutions in the same way. {f === 1 ? <>Here p leaves the remainder 1 when divided by {n}, and nothing moves.</> : null}
        </Callout>
        <Rows>
          <Row name="Rings"><strong>{rings.length}</strong> of length {f}, since {p}<sup>{f}</sup> is the first power of {p} with remainder 1 when divided by {n}</Row>
          <Row name="In whole numbers">{polyText2(cyclotomic(n).map((c) => num(c)))} does not split over the fractions</Row>
          <Row name={`Modulo ${p}`}>{factors ? (factors.length === 1 ? 'it does not split either' : <>it splits into {factors.slice(0, 4).map((q, i) => <span key={i}>({polyText(q)}){i < Math.min(4, factors.length) - 1 ? ' · ' : ''}</span>)}{factors.length > 4 ? ` and ${factors.length - 4} more` : ''}</>) : `it splits into ${rings.length} pieces of degree ${f}`}</Row>
        </Rows>
        <DemoNote>g is a number of the finite field whose powers give all solutions there. The rings on both sides agree for every prime that does not divide {n}.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
const polyText2 = (c: readonly number[]) => { let out = ''; [...c].map((v, i) => ({ v, i })).reverse().forEach(({ v, i }) => { if (!v) return; const m = Math.abs(v); const b = `${m === 1 && i ? '' : m}${i ? (i > 1 ? `x^{${i}}` : 'x') : ''}`; out += out ? ` ${v < 0 ? '−' : '+'} ${b}` : `${v < 0 ? '−' : ''}${b}`; }); return out; };
