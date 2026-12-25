'use client';

import React, { useMemo, useState } from 'react';
import { readNumber } from '@/lib/schanuel/evaluate';
import { isAlgebraic, numText } from '@/lib/schanuel/tower';
import { DIGITS, zeroTest } from '@/lib/schanuel/zero';
import { Board, Chips, DemoCallout, DemoControls, DemoFrame, DemoNote, Key, NumberField, pathThrough, Plot, powerTick, Verdict, withMath } from '../shared/Kit';
import { INK } from '../shared/palette';

const SETS = [
  { s: 'e^(pi*sqrt(163)) - 262537412640768744', label: 'e^(π√163) − 262537412640768744' },
  { s: 'log(6) - log(2) - log(3)', label: 'log 6 − log 2 − log 3' },
  { s: 'e^pi - pi - 20', label: 'e^π − π − 20' },
  { s: 'e^(log(pi)/2) - sqrt(pi)', label: 'e^(log π / 2) − √π' },
  { s: '(e+1)^2 - e^2 - 2*e - 1', label: '(e + 1)^2 − e^2 − 2e − 1' },
  { s: 'log(2+sqrt(3)) + log(2-sqrt(3))', label: 'log(2 + √3) + log(2 − √3)' },
];
/** Type a number made from exponentials and logarithms. Two searches race to prove that it is 0, or that it is not. */
export function ZeroTest() {
  const [text, setText] = useState(SETS[0].s);
  const result = useMemo(() => {
    try {
      return { r: zeroTest(readNumber(text)), error: null };
    } catch (e) {
      return { r: null, error: e instanceof Error && e.message ? e.message : 'This page cannot read that' };
    }
  }, [text]);
  const { r } = result;
  // Nothing to test when neither side could even start.
  const empty = r && !r.form && r.looks.every((l) => l.radius === null);
  const looks = r && !empty ? r.looks : [];
  const last = looks[looks.length - 1];
  const highs = looks.flatMap((l) => [l.middle, l.radius]).filter((v): v is number => v !== null);
  const [low, high] = [Math.min(-14, ...highs) - 3, Math.max(1, ...highs) + 1];
  const right = Math.max(40, last?.digits ?? 40) * 1.05;
  const step = right > 100 ? 80 : 20;
  const ticks = Array.from({ length: 12 }, (_, k) => -k * step * (low < -100 ? 1 : low < -40 ? 1 : 0.25)).filter((v) => v > low);
  const box = 'flex min-h-20 min-w-0 flex-col justify-center rounded-lg border-2 p-2.5 text-center text-sm';
  return (
    <DemoFrame>
      <Board>
        <div className="grid gap-2 sm:grid-cols-2">
          <div className={box} style={{ borderColor: r && (r.answer === 'zero' || r.byForm) ? INK.good : INK.faint, background: INK.panel }}>
            <span className="text-xs" style={{ color: INK.dim }}>Search 1: rewrite to an exact form</span>
            <span className="mt-1 font-semibold [overflow-wrap:anywhere]" style={{ color: r && (r.answer === 'zero' || r.byForm) ? INK.good : INK.text }}>{!r || empty ? '…' : r.form ? withMath(numText(r.form)) : 'no exact form here'}</span>
          </div>
          <div className={box} style={{ borderColor: last?.misses ? INK.good : INK.faint, background: INK.panel }}>
            <span className="text-xs" style={{ color: INK.dim }}>Search 2: add digits until 0 is excluded</span>
            <span className="mt-1 font-semibold" style={{ color: last?.misses ? INK.good : INK.text }}>{!last ? (r && !empty ? 'too large to compute' : '…') : last.misses ? `excluded with ${last.digits} digits` : `not excluded with ${last.digits} digits`}</span>
          </div>
        </div>
        <Plot height={250} label="The size of the computed value and the size of its possible error, as digits are added" x={[0, right]} y={[low, high]} yTicks={ticks} formatY={powerTick} xLabel="digits used" yLabel="size">
          {(s) => (
            <g>
              <path d={pathThrough(looks.filter((l) => l.radius !== null).map((l): [number, number] => [s.x(l.digits), s.y(l.radius!)]))} stroke={INK.bad} strokeWidth={2.5} fill="none" />
              <path d={pathThrough(looks.filter((l) => l.middle !== null).map((l): [number, number] => [s.x(l.digits), s.y(l.middle!)]))} stroke={INK.path} strokeWidth={2} strokeDasharray="5 4" fill="none" />
              {looks.map((l) => (
                <g key={l.digits}>
                  {l.radius !== null && <circle cx={s.x(l.digits)} cy={s.y(l.radius)} r={4} fill={INK.bad} />}
                  {l.middle !== null && <circle cx={s.x(l.digits)} cy={s.y(l.middle)} r={l.misses ? 8 : 4} fill={l.misses ? INK.good : INK.path} />}
                </g>
              ))}
            </g>
          )}
        </Plot>
        <Key items={[[INK.path, 'computed value'], [INK.bad, 'possible error'], [INK.good, 'value beats error: not 0']]} />
      </Board>
      <DemoControls>
        <Chips label="Numbers to test" options={SETS.map((x) => ({ value: x.s, label: x.label }))} value={text} onPick={setText} />
        <NumberField label="Number to test" value={text} onChange={setText} error={result.error ?? (empty ? r.problem ?? 'No value could be computed' : null)} />
        <DemoCallout>
          {!r || empty ? (
            <>Type a number that the page can work with.</>
          ) : r.answer === 'zero' ? (
            <><Verdict good>Exactly 0.</Verdict> The rules of arithmetic turn it into the word 0, which is a proof. Digits alone could never have shown this{last ? ': the error shrinks, but the value always stays inside it' : ''}.</>
          ) : r.answer === 'not zero' && !last?.misses ? (
            <><Verdict good>Not 0.</Verdict> This time the exact form decides: {r.form!.terms.length === 1 ? 'it is a product of numbers that are not 0' : isAlgebraic(r.form!) ? 'it is an algebraic number other than 0' : 'an older theorem makes it transcendental'}. {last ? `The number itself is too small to show up in ${last.digits} digits.` : 'The number itself is too large to compute here.'}</>
          ) : r.answer === 'not zero' ? (
            <><Verdict good>Not 0.</Verdict> With {last!.digits} digits the possible error is smaller than the value itself, so 0 is excluded for certain. {last!.digits > 10 ? 'With fewer digits you might have been fooled.' : ''}</>
          ) : r.complete ? (
            <><Verdict good={null}>Not 0, if Schanuel’s conjecture holds.</Verdict> The exact form is complete and is not the word 0, so the conjecture says that the number is not 0. But {last?.digits} digits do not show it, so the page has no proof.</>
          ) : last?.radius == null ? (
            <><Verdict good={null}>This page gives up.</Verdict> Some part of it cannot be told from a forbidden value, such as 0 under a fraction bar or in a logarithm. It may not even have a value.</>
          ) : (
            <><Verdict good={null}>This page gives up.</Verdict> It is within about {withMath(`10^${last.radius < 0 ? '−' : ''}${Math.abs(Math.round(last.radius))}`)} of 0. That is no proof that it is 0, and the page’s rewriting rules do not settle it. A complete method would look for the missing algebraic step.</>
          )}
        </DemoCallout>
        <DemoNote>Neither search can give a wrong answer. The question is whether one of them always succeeds. For numbers in this page’s complete form, such as those made from e, π and logarithms of primes, Schanuel’s conjecture says yes{r && !empty ? r.complete ? '. This number is one of them' : '. This number falls outside that form' : ''}. The page stops at {DIGITS[DIGITS.length - 1]} digits.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
