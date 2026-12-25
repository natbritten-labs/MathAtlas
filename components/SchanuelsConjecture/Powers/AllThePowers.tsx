'use client';

import React, { useMemo, useState } from 'react';
import { Plane } from '@/components/ComplexAnalysis/shared/Plane';
import { cx, type Complex } from '@/lib/complex/arithmetic';
import { describeAlgebraic, gelfondSchneider } from '@/lib/schanuel/powers';
import { Reals } from '@/lib/schanuel/ball';
import { isZero, type Num, numText, value } from '@/lib/schanuel/tower';
import { Board, Chips, DemoCallout, DemoControls, DemoFrame, DemoNote, Key, LabeledSlider, NumberField, readExact, small, Stat, Verdict, withMath } from '../shared/Kit';
import { INK } from '../shared/palette';

const PAIRS = [
  { a: '2', b: 'sqrt(2)', label: '2^(√2)' },
  { a: 'i', b: 'i', label: 'i^i' },
  { a: '-1', b: '-i', label: '(−1)^(−i)' },
  { a: '2', b: '1/3', label: '2^(1/3)' },
  { a: 'sqrt(2)^sqrt(2)', b: 'sqrt(2)', label: '(√2^(√2))^(√2)' },
  { a: '2', b: '1+i', label: '2^(1+i)' },
  { a: 'e', b: 'pi*i', label: 'e^(πi)' },
];
const R = Reals.forDigits(40);
const toComplex = (n: Num): Complex | null => {
  try {
    const v = value(R, n);
    const c = cx(R.toNumber(v.re), R.toNumber(v.im));
    return Number.isFinite(c.re) && Number.isFinite(c.im) ? c : null;
  } catch {
    return null;
  }
};
/** Distance from the center on a scale of powers of ten: 1 sits on the middle ring. */
const REACH = 4;
const place = (logSize: number, turn: number): Complex => {
  const r = Math.max(0.06, Math.min(1.94, 1 + logSize / Math.LN10 / REACH));
  return cx(r * Math.cos(turn), r * Math.sin(turn));
};

/** All the values of a^b, and what the Gelfond–Schneider theorem says about them. */
export function AllThePowers() {
  const [a, setA] = useState('2');
  const [b, setB] = useState('sqrt(2)');
  const [turns, setTurns] = useState(6);
  const [ra, rb] = useMemo(() => [readExact(a), readExact(b)], [a, b]);
  const good = ra.num && rb.num && !isZero(ra.num);
  const [A, B] = [good ? toComplex(ra.num!) : null, good ? toComplex(rb.num!) : null];
  const verdict = good ? gelfondSchneider(ra.num!, rb.num!) : null;
  const points = A && B ? Array.from({ length: 2 * turns + 1 }, (_, j) => {
    const k = j - turns;
    const l = cx(Math.log(Math.hypot(A.re, A.im)), Math.atan2(A.im, A.re) + 2 * Math.PI * k);
    const [re, im] = [B.re * l.re - B.im * l.im, B.re * l.im + B.im * l.re];
    return { k, size: re, turn: im };
  }) : [];
  const main = points[turns];
  const pair = PAIRS.findIndex((p) => p.a === a && p.b === b);
  const out = points.filter((p) => Math.abs(p.size / Math.LN10) > REACH * 0.94).length;
  const mainText = main ? (Math.abs(main.size) > 230 ? 'out of range' : (() => {
    const [re, im] = [Math.exp(main.size) * Math.cos(main.turn), Math.exp(main.size) * Math.sin(main.turn)];
    const tiny = 1e-12 * Math.exp(main.size);
    return Math.abs(im) < tiny ? small(re, 5) : Math.abs(re) < tiny ? `${small(im, 5)} i` : `${small(re, 4)} ${im < 0 ? '−' : '+'} ${small(Math.abs(im), 4)} i`;
  })()) : '';
  return (
    <DemoFrame>
      <Board>
        <Plane
          className="mx-auto max-w-[440px]"
          view={{ re: 0, im: 0, half: 2.05 }}
          axes={false}
          label={points.length ? `${points.length} values of the power, drawn on rings for powers of ten` : 'Nothing to draw'}
          overlay={(pen) => {
            for (let e = -3; e <= 3; e++) {
              const r = 1 + e / REACH;
              pen.line(Array.from({ length: 121 }, (_, k) => cx(r * Math.cos((k * Math.PI) / 60), r * Math.sin((k * Math.PI) / 60))), e ? INK.faint : 'rgba(148,163,184,0.75)', { width: e ? 1 : 1.6 });
            }
            // Name the circles in the direction with the fewest dots in the way.
            const spots = points.map((p) => place(p.size, p.turn));
            const clear = (u: { re: number; im: number }) => Math.min(9, ...spots.map((q) => Math.hypot(q.re - u.re, q.im - u.im)));
            const way = [90, 270, 60, 120, 240, 300, 45, 135, 225, 315].map((d) => (d * Math.PI) / 180).reduce((b, a) => (clear(cx(Math.cos(a) + 0.08, Math.sin(a) + 0.04)) > clear(cx(Math.cos(b) + 0.08, Math.sin(b) + 0.04)) + 0.05 ? a : b));
            const on = (r: number) => cx(r * Math.cos(way), r * Math.sin(way));
            pen.text(on(1), 'size 1', INK.dim, { dx: 5, dy: -5 });
            pen.text(on(1.75), '1000', INK.dim, { dx: 5, dy: -4, size: 11 });
            pen.text(on(0.25), '1/1000', INK.dim, { dx: 5, dy: -3, size: 11 });
            if (points.length > 1) pen.line(points.map((p) => place(p.size, p.turn)), 'rgba(253,224,71,0.35)', { width: 1.2 });
            for (const p of points) if (p.k) pen.dot(place(p.size, p.turn), verdict?.kind === 'transcendental' ? INK.free : verdict?.kind === 'silent' ? INK.slate : INK.algebraic, 5);
            if (main) {
              const z = place(main.size, main.turn);
              pen.dot(z, verdict?.kind === 'transcendental' ? INK.free : verdict?.kind === 'silent' ? INK.slate : INK.algebraic, 9);
              pen.text(z, 'main value', INK.white, { dx: 12, dy: 18 });
            }
          }}
        />
        <Key items={[[INK.algebraic, 'algebraic'], [INK.free, 'transcendental'], [INK.slate, 'the theorem does not say']]} />
      </Board>
      <DemoControls>
        <Chips label="Powers to try" options={PAIRS.map((p, i) => ({ value: i, label: p.label }))} value={pair} onPick={(i) => { setA(PAIRS[i].a); setB(PAIRS[i].b); }} />
        <div className="grid gap-3 sm:grid-cols-2">
          <NumberField label="The base a" value={a} onChange={setA} error={ra.error ?? (isZero(ra.num!) ? 'The base must not be 0' : null)} echo={ra.num && <>Read as {withMath(numText(ra.num))}{describeAlgebraic(ra.num) ? `, which is ${describeAlgebraic(ra.num)}` : ''}</>} />
          <NumberField label="The exponent b" value={b} onChange={setB} error={rb.error} echo={rb.num && <>Read as {withMath(numText(rb.num))}{describeAlgebraic(rb.num) ? `, which is ${describeAlgebraic(rb.num)}` : ''}</>} />
        </div>
        <LabeledSlider label="Extra turns of the logarithm, each way" value={turns} min={0} max={20} onValueChange={setTurns} />
        <Stat value={main ? withMath(mainText) : 'nothing to show'} label="the main value of a^b" />
        <DemoCallout>
          {!verdict || !main ? (
            <>Type a base that is not 0 and an exponent.</>
          ) : verdict.kind === 'transcendental' ? (
            <><Verdict good={null}>Transcendental, every one.</Verdict> The base is algebraic and not 0 or 1, and the exponent is algebraic but not a fraction. The Gelfond–Schneider theorem covers all the values of the power.{b === '-i' && a === '-1' ? <> The main value here is <i>e</i><sup>π</sup>, since −1 = <i>e</i><sup>π<i>i</i></sup>.</> : a === 'i' && b === 'i' ? <> All the values are real numbers. The main one is <i>e</i><sup>−π/2</sup>.</> : ''}</>
          ) : verdict.kind === 'algebraic' ? (
            <><Verdict good>Algebraic.</Verdict> The exponent is a fraction, so the power is a root of a simple polynomial. The turns of the logarithm keep landing on the same {verdict.values === 1 ? 'value' : `${verdict.values} values`}.</>
          ) : verdict.kind === 'trivial' ? (
            <>The base is 1, so the main value is 1 and tells you nothing.</>
          ) : (
            <><Verdict good={false}>The theorem does not apply.</Verdict> {withMath(!describeAlgebraic(ra.num!) ? `The base ${numText(ra.num!)}` : `The exponent ${numText(rb.num!)}`)} is not one of the algebraic numbers this page can recognize.{pair === 4 ? ' Here the answer is known anyway: the two exponents multiply to 2, so the main value is 2.' : pair === 6 ? ' Here the answer is known anyway: it is Euler’s −1.' : ''}</>
          )}
        </DemoCallout>
        <DemoNote>A power means a<sup>b</sup> = e<sup>b log a</sup>, and log a is only fixed up to whole turns 2πi. That is why there are many values. Distance from the center is on a scale of powers of ten{out ? `; ${out} ${out === 1 ? 'value lies' : 'values lie'} beyond it and are drawn at the edge or the center` : ''}.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
