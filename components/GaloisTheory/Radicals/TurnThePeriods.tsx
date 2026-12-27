'use client';

import { useMemo, useRef, useState } from 'react';
import { DemoControls, DemoFrame, DemoNote, OptionGroup } from '@/components/shared/DemoControls';
import { add, cx, mul, polar, powInt, type Complex } from '@/lib/complex/arithmetic';
import { gaussResolvent, period, primeFactors } from '@/lib/galois/periods';
import { arrow, bead, Callout, cnum, disc, drawGrid, fade, fmt, gridStep, INK, Key, LabeledSlider, Legend, makeView, Pair, Panel, PlayButtons, ring, ROOTS, Row, Rows, Stage, useRunning, useSimLoop } from '../shared/kit';

const PRIMES = [5, 7, 11, 13, 31, 41, 43];
/** A whole combination of powers of the n-th root of one. */
export function inPowers(c: readonly number[], n: number): string {
  if (n === 2) return String(c[0]).replace('-', '−');
  const name = n === 3 ? 'ω' : 'ζ';
  let out = '';
  c.forEach((v, k) => { if (!v) return; const m = Math.abs(v); const body = `${k && m === 1 ? '' : m.toLocaleString('en-US')}${k ? name + (k > 1 ? `^{${k}}` : '') : ''}`; out += out ? ` ${v < 0 ? '−' : '+'} ${body}` : `${v < 0 ? '−' : ''}${body}`; });
  return out || '0';
}
export function TurnThePeriods() {
  const [p, setP] = useState(11);
  const [n, setN] = useState(5);
  const [turn, setTurn] = useState(0);
  const [running, setRunning] = useRunning(false);
  const box = useRef<HTMLDivElement>(null);
  const clock = useRef(0);
  const options = [...new Set(primeFactors(p - 1))];
  useSimLoop((dt) => { clock.current += dt; if (clock.current > 1.1) { clock.current = 0; setTurn((t) => (t + 1) % n); } }, running, box);
  const g = useMemo(() => gaussResolvent(p, n), [p, n]);
  const parts = useMemo(() => Array.from({ length: n }, (_, k) => period(p, n, k)), [p, n]);
  const word = ['', '', 'square', 'cube', '', 'fifth', '', 'seventh'][n];
  // After the turn, the k-th place holds the sum that was at place k + turn.
  const held = (k: number) => (k + turn) % n;
  const terms = Array.from({ length: n }, (_, k) => mul(g.periods[held(k)], polar(1, (2 * Math.PI * k) / n)));
  const line = terms.reduce(add, cx(0));
  const reach = 1.25 * Math.max(Math.sqrt(p), ...g.periods.map((z) => Math.hypot(z.re, z.im)));
  const choose = (q: number) => { setP(q); const o = primeFactors(q - 1); setN(o[o.length - 1]); setTurn(0); };
  const steps: Complex[] = [cx(0)];
  terms.forEach((t) => steps.push(add(steps[steps.length - 1], t)));
  const far = Math.max(reach, ...steps.map((s) => 1.15 * Math.hypot(s.re, s.im)));
  return (
    <DemoFrame>
      <div ref={box}>
        <Pair>
          <Panel title={<>{p - 1} roots of 1, sorted into {n} heaps</>}>
            <Stage height={(w) => Math.min(390, w)} label={`The ${p}th roots of one in ${n} heaps with sums ${g.periods.map((z) => cnum(z)).join(', ')}`} draw={(ctx, w, h) => {
              const v = makeView(w, h, 1.3);
              drawGrid(ctx, v);
              ring(ctx, v.X(0), v.Y(0), v.unit, fade('#94a3b8', 0.5), 1.2);
              disc(ctx, v.X(1), v.Y(0), 4, INK.exact);
              parts.forEach((l, k) => l.forEach((j) => { const z = polar(1, (2 * Math.PI * j) / p); const now = (k - turn + n) % n; const [x, y] = [v.X(z.re), v.Y(z.im)]; if (p < 20) bead(ctx, x, y, now, { r: 10, text: String(j) }); else disc(ctx, x, y, 5.5, ROOTS[now]); }));
            }} />
          </Panel>
          <Panel title="The heap sums, turned and added">
            <Stage height={(w) => Math.min(390, w)} label={`${n} arrows that add up to ${cnum(line)}`} draw={(ctx, w, h) => {
              const v = makeView(w, h, far);
              drawGrid(ctx, v, { step: gridStep(far) });
              ring(ctx, v.X(0), v.Y(0), Math.sqrt(p) * v.unit, fade(INK.good, 0.6), 1.6);
              for (let k = 0; k < n; k++) { const z = mul(g.line, polar(1, (2 * Math.PI * k) / n)); ring(ctx, v.X(z.re), v.Y(z.im), 6, fade(INK.out, 0.8), 1.6); }
              terms.forEach((_, k) => arrow(ctx, v.X(steps[k].re), v.Y(steps[k].im), v.X(steps[k + 1].re), v.Y(steps[k + 1].im), ROOTS[k], 3));
              arrow(ctx, v.X(0), v.Y(0), v.X(line.re), v.Y(line.im), INK.out, 3.5, 11);
            }} />
          </Panel>
        </Pair>
      </div>
      <Legend>
        <Key colour={ROOTS[0]}>first heap, not turned</Key>
        <Key colour={ROOTS[1]}>second heap, turned by 1/{n} of a circle, and so on</Key>
        <Key colour={INK.out}>their sum L, with its {n} possible places</Key>
        <Key colour={INK.good}>circle of radius √{p}</Key>
      </Legend>
      <DemoControls>
        <OptionGroup aria-label="Prime" value={p} onValueChange={choose} options={PRIMES.map((q) => ({ value: q, label: `${q}-gon` }))} />
        {options.length > 1 ? <OptionGroup aria-label="Heaps" value={n} onValueChange={(v) => { setN(v); setTurn(0); }} options={options.map((q) => ({ value: q, label: `${q} heaps` }))} /> : null}
        <LabeledSlider label="Turn: every heap becomes the next" value={turn} displayValue={turn === 0 ? 'not turned' : `${turn} step${turn > 1 ? 's' : ''}`} min={0} max={n - 1} onValueChange={(v) => { setRunning(false); setTurn(v); }} />
        <PlayButtons running={running} onToggle={() => setRunning(!running)} />
        <Callout><strong>L moves, and L<sup>{n}</sup> does not.</strong> L<sup>{n}</sup> = {inPowers(g.under, n)}, a number made only of {n === 2 ? 'whole numbers' : n === 3 ? 'the cube root of one ω' : `powers of a ${word} root of one ζ`}. So one {word} root gives L, and L gives the heaps.</Callout>
        <Rows>
          <Row name="L now">{cnum(line, 5)}, at distance √{p} ≈ {fmt(Math.sqrt(p), 4)} from 0</Row>
          <Row name={`L^{${n}} in decimals`}>{cnum(powInt(g.line, n), 2)}, whatever the turn</Row>
          <Row name="The first heap adds to">{cnum(g.periods[held(0)], 5)}{n === 2 ? <> = (−1 + L)/2</> : <>, which is (−1 + L + {n - 2} more numbers like L)/{n}</>}</Row>
        </Rows>
        <DemoNote>{p === 11 && n === 5 ? <>Vandermonde wrote the solutions of x<sup>11</sup> = 1 with fifth roots in about 1770, long before Galois. </> : null}A heap is made by starting at one root and raising to a fixed power again and again. The number under the root is worked out in whole numbers.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
