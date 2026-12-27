'use client';

import { useMemo, useRef, useState } from 'react';
import { DemoControls, DemoFrame, DemoNote, OptionGroup } from '@/components/shared/DemoControls';
import { orbitPoly } from '@/lib/galois/gf';
import { Callout, clamp, disc, fade, INK, Key, label, LabeledSlider, Legend, line, PlayButtons, polyline, ring, Row, Rows, SMALL, Stage, useRunning, useSimLoop, onRing, type P2 } from '../shared/kit';
import { digitsText, polyText, ringColour, wheel } from './wheel';

const SIZES: [number, number][] = [[2, 3], [2, 4], [2, 6], [2, 8], [3, 3], [3, 4], [5, 3], [7, 3]];
export function FrobeniusWheel() {
  const [size, setSize] = useState('2^6');
  const [p, n] = size.split('^').map(Number);
  const W = useMemo(() => wheel(p, n), [p, n]);
  const [sel, setSel] = useState(5);
  const [t, setT] = useState(0);
  const [running, setRunning] = useRunning(true);
  const box = useRef<HTMLDivElement>(null);
  const { m } = W;
  const e = Math.min(sel, m - 1);
  const o = W.orbits[W.orbitOf[e]];
  const poly = useMemo(() => orbitPoly(W.F, o), [W, o]);
  useSimLoop((dt) => setT((v) => (v + 0.45 * dt) % n), running, box);
  const step = Math.floor(t);
  const part = t - step;
  const ease = clamp((part - 0.15) / 0.7, 0, 1) ** 2 * (3 - 2 * clamp((part - 0.15) / 0.7, 0, 1));
  const s = p ** step % m;
  const text = (x: number) => digitsText(W.F.powers[x]);
  const small = m <= 30;
  const pick = (v: string) => { setSize(v); setSel(v === '2^3' ? 1 : 5); setT(0); };
  return (
    <DemoFrame>
      <div ref={box}>
        <Stage height={(w) => Math.min(540, w)} label={`The ${m} nonzero numbers of a field with ${p ** n} members in a circle, joined to their ${p}th powers`} pointer={{ start: (x, y, w, h) => { const a = Math.atan2(x - w / 2, h / 2 - y); setSel(((Math.round((a / (2 * Math.PI)) * m) % m) + m) % m); return null; }, move: () => {} }} draw={(ctx, w, h) => {
          const R = Math.min(w, h) / 2 - (small ? 40 : 24);
          const at = (x: number): P2 => onRing(m, x, w / 2, h / 2, R);
          for (let x = 0; x < m; x++) { const y = (x * p) % m; if (y !== x) line(ctx, ...at(x), ...at(y), fade(ringColour(W.orbits[W.orbitOf[x]].length), m > 130 ? 0.2 : m > 40 ? 0.3 : 0.4), m > 130 ? 0.9 : 1.3); }
          for (let x = 0; x < m; x++) disc(ctx, ...at(x), m > 130 ? 2.4 : m > 40 ? 3.6 : 5, fade(ringColour(W.orbits[W.orbitOf[x]].length), 0.9));
          if (small) for (let x = 0; x < m; x++) { const q = onRing(m, x, w / 2, h / 2, R + 20); label(ctx, x === 0 ? '1' : x === 1 ? 'γ' : `γ${[...String(x)].map((c) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[Number(c)]).join('')}`, ...q, x === e ? INK.exact : INK.dim, 'center', SMALL); }
          // The chosen ring, with its beads on the way from each number to its p-th power.
          if (o.length > 1) polyline(ctx, [...o, o[0]].map(at), INK.exact, 2.4);
          o.forEach((x) => {
            const [a, b] = [at((x * s) % m), at((x * s * p) % m)];
            disc(ctx, a[0] + (b[0] - a[0]) * ease, a[1] + (b[1] - a[1]) * ease, 6, INK.exact);
          });
          ring(ctx, ...at(e), 11, INK.out, 2.5);
          disc(ctx, w / 2, h / 2, 5, INK.exact);
          label(ctx, '0', w / 2, h / 2 + 15, INK.dim, 'center', SMALL);
        }} />
      </div>
      <Legend>
        {[...new Set(W.orbits.map((r) => r.length))].sort((a, b) => a - b).map((l) => <Key key={l} colour={ringColour(l)}>{l === 1 ? 'does not move' : `rings of ${l}`}</Key>)}
        <Key colour={INK.exact}>the ring of the chosen number</Key>
      </Legend>
      <DemoControls>
        <OptionGroup aria-label="Size of the field" value={size} onValueChange={pick} options={SIZES.map(([a, b]) => ({ value: `${a}^${b}`, label: `${a ** b}` }))} />
        <LabeledSlider label="Number chosen, as a power of γ" value={e} displayValue={`${e}`} min={0} max={m - 1} onValueChange={setSel} />
        <PlayButtons running={running} onToggle={() => setRunning(!running)} />
        <Callout>
          <strong>x goes to x<sup>{p}</sup>.</strong> {o.length === 1 ? <>This number is {text(e)}, one of the {p - 1} nonzero numbers that stay in place. With 0 that makes the {p} numbers you started from.</> : <>The chosen number comes home after {o.length} step{o.length > 1 ? 's' : ''}. The {o.length} numbers of its ring are the solutions of one equation of degree {o.length} modulo {p}.</>}
        </Callout>
        <Rows>
          <Row name="The number">γ<sup>{e}</sup> = {text(e)}, where γ solves {polyText(W.F.modulus)} = 0 modulo {p}</Row>
          <Row name="Its ring">{o.length <= 8 ? o.map((x) => (x ? `γ^{${x}}` : '1')).join(', ') : `${o.length} numbers`}</Row>
          <Row name="Its lowest equation">{polyText(poly)} = 0 modulo {p}</Row>
          <Row name="The whole group">{n} maps: x to x<sup>{p}</sup>, done 1, 2, … up to {n} times. After {n} times every number is back</Row>
        </Rows>
        <DemoNote>The numbers other than 0 stand in a circle, each one γ times the one before. Raising to the power {p} multiplies the position by {p}. The curve that the lines outline is an old friend: for p = 2 the cardioid, for p = 3 the nephroid.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
