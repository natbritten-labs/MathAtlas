'use client';

import React, { useMemo, useState } from 'react';
import { PRIMES, squeeze } from '@/lib/schanuel/hermite';
import { ActionButton, bigText, Board, DemoCallout, DemoControls, DemoFrame, DemoNote, Ink, Key, LabeledSlider, Plot, powerTick, signed, small, Stat, withMath } from '../shared/Kit';
import { INK } from '../shared/palette';

const START = [-3, -5, 0, 0, 1];
const clean = (a: readonly number[]) => {
  let n = a.length;
  while (n > 1 && a[n - 1] === 0) n--;
  return a.slice(0, n);
};
/** "−3 − 5e + e^4" */
const show = (a: readonly number[]): string => {
  const parts: string[] = [];
  a.forEach((c, k) => {
    if (!c) return;
    const size = Math.abs(c) === 1 && k ? '' : Math.abs(c);
    parts.push(`${c < 0 ? (parts.length ? ' − ' : '−') : parts.length ? ' + ' : ''}${size}${k ? (k === 1 ? 'e' : `e^${k}`) : ''}`);
  });
  return parts.join('') || '0';
};

/** Hermite's proof run on the reader's own polynomial in e. */
export function HermiteSqueeze() {
  const [a, setA] = useState<number[]>(START);
  const [at, setAt] = useState(3);
  const used = clean(a);
  const n = used.length - 1;
  const steps = useMemo(() => PRIMES.map((p) => squeeze(clean(a), p)), [a]);
  const s = steps[at];
  const first = steps.findIndex((x) => x.decided);
  // The proof needs a₀ ≠ 0: if the constant term is 0, divide by e.
  const usable = used[0] !== 0 && n >= 1;
  const S = used.reduce((t, c, k) => t + c * Math.E ** k, 0);
  const log = (v: number) => Math.max(-40, Math.log10(Math.max(v, 1e-300)));
  const top = Math.max(2, Math.ceil(Math.max(...steps.map((x) => log(x.bound))) + 0.5));
  return (
    <DemoFrame>
      <Board>
        <p className="text-base sm:text-lg">
          <Ink c={INK.free}>S</Ink> = {withMath(show(a))}
        </p>
        <div className="rounded-md p-3 font-mono text-sm leading-relaxed [overflow-wrap:anywhere]" style={{ background: INK.panel }}>
          <div><Ink c={INK.free}>S</Ink> × {bigText(s.factor)}</div>
          <div>= <Ink c={INK.algebraic}>{bigText(s.whole)}</Ink></div>
          <div>{s.leftover < 0 ? '−' : '+'} <Ink c={INK.other}>{withMath(small(Math.abs(s.leftover)))}</Ink></div>
        </div>
        <Plot
          height={270}
          label={`Size of the leftover for each prime. The bound first drops below 1 at the prime ${first < 0 ? 'beyond this chart' : PRIMES[first]}.`}
          x={[1, 75]}
          y={[-40, top]}
          xLabel="prime p"
          yLabel="size of the leftover"
          formatX={(v) => String(v)}
          yTicks={[-40, -30, -20, -10, 0, ...(top >= 10 ? [10] : [])]}
          formatY={powerTick}
          onPoint={(x) => setAt(PRIMES.reduce((b, p, i) => (Math.abs(p - x) < Math.abs(PRIMES[b] - x) ? i : b), 0))}
        >
          {(c) => (
            <g>
              <rect x={c.box.left} y={c.y(0)} width={c.box.right - c.box.left} height={c.box.bottom - c.y(0)} fill={INK.good} opacity={0.09} />
              <line x1={c.box.left} x2={c.box.right} y1={c.y(0)} y2={c.y(0)} stroke={INK.good} strokeWidth={1.5} strokeDasharray="5 4" />
              <polyline points={steps.map((x) => `${c.x(x.p)},${c.y(log(x.bound))}`).join(' ')} fill="none" stroke={INK.slate} strokeWidth={2} strokeDasharray="6 4" />
              {steps.map((x, i) => <circle key={x.p} cx={c.x(x.p)} cy={c.y(log(Math.abs(x.leftover)))} r={i === at ? 7 : 4} fill={i === at ? INK.path : INK.other} />)}
            </g>
          )}
        </Plot>
        <Key items={[[INK.algebraic, 'whole number'], [INK.other, 'leftover'], [INK.slate, 'proved bound on the leftover'], [INK.good, 'smaller than 1']]} />
      </Board>
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {a.map((c, k) => <LabeledSlider key={k} label={k === 0 ? 'constant' : k === 1 ? 'times e' : `times e^${k}`} aria-label={k ? `Coefficient of e to the ${k}` : 'Constant term'} value={c} displayValue={signed(c, 0)} min={-9} max={9} onValueChange={(v) => setA(a.map((x, i) => (i === k ? v : x)))} />)}
          <LabeledSlider label="Prime p" value={at} displayValue={PRIMES[at]} min={0} max={PRIMES.length - 1} onValueChange={setAt} />
        </div>
        <div className="flex flex-wrap gap-2">
          <ActionButton primary disabled={first < 0 || !usable} onClick={() => setAt(first)}>Go to the prime that settles it</ActionButton>
          <ActionButton onClick={() => { setA(START); setAt(3); }}>Reset</ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Stat value={s.rest === 0 ? `0, so ${s.p} divides it` : `${s.rest}`} label={`remainder of the whole number on division by ${s.p}`} />
          <Stat value={small(s.bound)} label="the leftover is at most" />
        </div>
        <DemoCallout tone={usable && s.decided ? 'emerald' : undefined}>
          {!usable ? (
            <>Choose a constant that is not zero and at least one power of <i>e</i>. (If the constant is zero you can divide everything by <i>e</i>.)</>
          ) : s.decided ? (
            <>Settled. The whole number is not divisible by {s.p}, so it is not 0, so its size is at least 1. The leftover is smaller than 1. They cannot cancel, so <i>S</i> is not 0. This argument never looked at the digits of <i>e</i>. For the record, <i>S</i> = {withMath(small(S, 4))}.</>
          ) : s.rest === 0 ? (
            <>The prime {s.p} divides the whole number, so it might be 0 as far as this argument can tell. That can happen only while the prime is no larger than the constant or the highest power. Take a larger prime.</>
          ) : (
            <>The whole number is not 0, but the leftover is only known to be below {withMath(small(s.bound))}, which leaves room for them to cancel. Take a larger prime.</>
          )}
        </DemoCallout>
        <DemoNote>The dots use digits of e to show how large the leftover really is. The proof uses only the dashed bound, worked out from e &lt; 3.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
