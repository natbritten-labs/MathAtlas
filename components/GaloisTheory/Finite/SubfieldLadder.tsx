'use client';

import { useMemo, useState } from 'react';
import { DemoControls, DemoFrame, DemoNote, OptionGroup } from '@/components/shared/DemoControls';
import { countIrreducible, divisors } from '@/lib/galois/gf';
import { BOLD, Callout, clamp, comma, disc, fade, INK, Key, label, LabeledSlider, Legend, line, MIST, onRing, Pair, Panel, ring, Row, Rows, SMALL, Stage, type P2 } from '../shared/kit';
import { ringColour } from './wheel';

const SIZES: [number, number][] = [[2, 4], [2, 6], [2, 8], [2, 10], [2, 12], [3, 4], [3, 6], [5, 4]];
/** Exponents of γ that lie in the subfield with p^d members. */
const inside = (p: number, n: number, d: number) => { const s = (p ** n - 1) / (p ** d - 1); return Array.from({ length: p ** d - 1 }, (_, k) => k * s); };
export function SubfieldLadder() {
  const [size, setSize] = useState('2^12');
  const [p, n] = size.split('^').map(Number);
  const [pick, setPick] = useState(6);
  const ds = useMemo(() => divisors(n), [n]);
  const d = ds.includes(pick) ? pick : ds[ds.length - 2];
  const m = p ** n - 1;
  const primes = useMemo(() => ds.filter((x) => x > 1 && ds.every((y) => y === 1 || y === x || x % y)), [ds]);
  // Height by the number of prime factors, side by the share that is the second prime.
  const place = (x: number, w: number, h: number): P2 => {
    const a = (q: number) => { let [k, v] = [0, x]; while (q && v % q === 0) { v /= q; k++; } return k; };
    const top = (q: number) => { let [k, v] = [0, n]; while (q && v % q === 0) { v /= q; k++; } return k; };
    const [i, j, I, J] = [a(primes[0]), a(primes[1] ?? 0), top(primes[0]), top(primes[1] ?? 0)];
    return [w / 2 + (J ? (j - i + (I - J) / 2) * Math.min(90, w / (I + J + 1.4)) : 0), h - 36 - ((i + j) / (I + J)) * (h - 78)];
  };
  const rows = ds.filter((x) => d % x === 0);
  const nearest = (x: number, y: number, w: number, h: number) => ds.reduce((b, q) => { const [u, v] = place(q, w, h); const e = Math.hypot(u - x, v - y); return e < b[1] ? [q, e] : b; }, [-1, 34])[0];
  return (
    <DemoFrame>
      <Pair>
        <Panel title="Fields inside fields. Tap one">
          <Stage height={(w) => Math.min(400, w)} label={`Subfields with ${ds.map((x) => p ** x).join(', ')} members`} pointer={{ start: (x, y, w, h) => { const q = nearest(x, y, w, h); if (q > 0) setPick(q); return null; }, move: () => {} }} draw={(ctx, w, h) => {
            ds.forEach((a) => ds.forEach((b) => { if (b % a === 0 && primes.includes(b / a)) { const lit = d % b === 0; line(ctx, ...place(a, w, h), ...place(b, w, h), lit ? INK.one : fade(MIST, 0.35), lit ? 2.6 : 1.3); } }));
            ds.forEach((x) => { const [u, v] = place(x, w, h); const lit = d % x === 0; disc(ctx, u, v, 11, INK.background); disc(ctx, u, v, 9, lit ? ringColour(x) : fade(ringColour(x), 0.4)); if (x === d) ring(ctx, u, v, 15, INK.exact, 2); label(ctx, comma(p ** x), u + 20, v, x === d ? INK.exact : INK.dim, 'left', x === d ? BOLD : SMALL); });
          }} />
        </Panel>
        <Panel title="Where its numbers sit in the big wheel">
          <Stage height={(w) => Math.min(400, w)} label={`${p ** d - 1} of ${m} places on a circle`} draw={(ctx, w, h) => {
            const R = Math.min(w, h) / 2 - 22;
            const c: P2 = [w / 2, h / 2];
            ring(ctx, ...c, R, fade(MIST, 0.35), 5);
            // The smaller fields sit on their own circles too, further in, and at the same angles.
            rows.forEach((x, i) => {
              const r = R * (1 - (rows.length - 1 - i) * Math.min(0.2, 0.75 / rows.length));
              if (x !== d) ring(ctx, ...c, r, fade(MIST, 0.18), 1);
              const own = inside(p, n, x);
              const size0 = clamp(130 / own.length, 1.3, 6);
              own.forEach((e) => { const smaller = rows.slice(0, i).some((y) => e % (m / (p ** y - 1)) === 0); const at = onRing(m, e, ...c, r); disc(ctx, ...at, smaller ? size0 + 0.8 : size0, smaller ? INK.exact : ringColour(x)); });
            });
            disc(ctx, ...c, 4, INK.exact);
          }} />
        </Panel>
      </Pair>
      <Legend>
        {rows.map((x) => <Key key={x} dot colour={ringColour(x)}>field with {comma(p ** x)}</Key>)}
        <Key dot colour={INK.exact}>belongs to a smaller field already</Key>
      </Legend>
      <DemoControls>
        <OptionGroup aria-label="Size of the big field" value={size} onValueChange={(v) => { setSize(v); setPick(0); }} options={SIZES.map(([a, b]) => ({ value: `${a}^${b}`, label: comma(a ** b) }))} />
        <LabeledSlider label="Field to light up" value={ds.indexOf(d)} displayValue={`${comma(p ** d)} members`} min={0} max={ds.length - 1} onValueChange={(v) => setPick(ds[v])} />
        <Callout><strong>The field with {comma(p ** d)} members is what stays put under x to x<sup>{comma(p ** d)}</sup>.</strong> That map is {p === 2 ? 'squaring' : p === 3 ? 'cubing' : `the ${p}th power`}, done {d} time{d > 1 ? 's' : ''}. It generates {n / d === 1 ? 'only the map that moves nothing, so all numbers stay' : `a group of ${n / d} maps`}.</Callout>
        <Rows>
          <Row name="Who sits in whom">p<sup>a</sup> members inside p<sup>b</sup> members exactly when a divides b. Here b = {n}, and its divisors are {ds.join(', ')}</Row>
          {rows.map((x) => <Row key={x} name={`Rings of ${x}`}>{comma(countIrreducible(p, x) * x)} numbers in {comma(countIrreducible(p, x))} ring{countIrreducible(p, x) > 1 ? 's' : ''}, so {comma(countIrreducible(p, x))} polynomial{countIrreducible(p, x) > 1 ? 's' : ''} of degree {x} modulo {p} that {countIrreducible(p, x) > 1 ? 'do' : 'does'} not split</Row>)}
          <Row name="The count checks" tone="good">{rows.map((x) => comma(countIrreducible(p, x) * x)).join(' + ')} = {comma(p ** d)}</Row>
        </Rows>
        <DemoNote>The number 0 is the dot in the middle and counts as a ring of one. Only polynomials with first coefficient 1 are counted.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
