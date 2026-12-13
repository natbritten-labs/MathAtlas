'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { isqrt, rootDescent, sqrtConvergents } from '@/lib/proofs/irrationality';
import { INK } from '../shared/palette';

/**
 * Suppose √n = p/q. Then √n = (nq − ap)/(p − aq) as well, with a = ⌊√n⌋, and the new denominator is
 * a smaller positive integer. The reader proposes p/q; the page runs the descent on it and shows
 * where it has to stop, and why an exact fraction could never stop.
 */

const MAX_DIGITS = 40;
const BAR_W = 300;

function parsePositive(text: string): { value: bigint } | { error: string } {
  const t = text.trim().replace(/[,_\s]/g, '');
  if (!t) return { error: 'empty' };
  if (!/^\d+$/.test(t)) return { error: 'Use whole numbers only, digits 0–9.' };
  if (t.length > MAX_DIGITS) return { error: `Numbers are capped at ${MAX_DIGITS} digits.` };
  const value = BigInt(t);
  if (value === BigInt(0)) return { error: 'Use a positive whole number.' };
  return { value };
}

const digits = (x: bigint) => (x < BigInt(0) ? -x : x).toString().length;

export function RootDescent() {
  const [n, setN] = useState(2);
  const [pText, setPText] = useState('99');
  const [qText, setQText] = useState('70');
  const p = parsePositive(pText);
  const q = parsePositive(qText);
  const ok = 'value' in p && 'value' in q;
  const N = BigInt(n);
  const a = isqrt(N);
  const descent = ok ? rootDescent(N, p.value, q.value) : null;
  const convergents = useMemo(() => sqrtConvergents(BigInt(n), BigInt(10) ** BigInt(15)), [n]);

  const loadConvergent = (step: number) => {
    if (!convergents.length) return;
    const current = ok ? convergents.findIndex((c) => c.p === p.value && c.q === q.value) : -1;
    const next = convergents[Math.min(convergents.length - 1, Math.max(0, current + step))];
    setPText(String(next.p));
    setQText(String(next.q));
  };

  const steps = descent?.steps ?? [];
  const maxDigits = steps.length ? digits(steps[0].q) : 1;
  const square = a * a === N;
  const lastGap = steps.length ? steps[steps.length - 1].gap : BigInt(0);
  const inputError = !ok ? [p, q].map((x) => ('error' in x && x.error !== 'empty' ? x.error : '')).find(Boolean) || 'Type a numerator and a denominator.' : null;

  const chartH = steps.length ? 34 + Math.min(12, steps.length) * 15 + (steps.length > 12 ? 16 : 0) : 70;

  return (
    <DemoFrame>
      <div className="p-2" style={{ background: INK.background }}>
        <svg viewBox={`0 0 400 ${chartH}`} width="100%" role="img" aria-label={`Denominators in the descent for the square root of ${n}, ${steps.length} step${steps.length === 1 ? '' : 's'}.`}>
          <text x={8} y={16} fontSize={10} fill={INK.dim}>
            denominator at each step (bar length = number of digits)
          </text>
          {steps.slice(0, 12).map((s, i) => {
            const w = Math.max(6, (digits(s.q) / Math.max(1, maxDigits)) * BAR_W);
            const exact = s.gap === BigInt(0);
            return (
              <g key={i}>
                <text x={8} y={38 + i * 15} fontSize={9} fill={INK.muted}>
                  {i}
                </text>
                <rect x={26} y={29 + i * 15} width={w} height={11} rx={2} fill={i === 0 ? INK.highlight : INK.step} opacity={0.85} />
                <text x={30 + w} y={38 + i * 15} fontSize={9} fill={exact ? INK.holds : INK.fails} fontFamily="monospace">
                  {s.q.toString().length > 14 ? `${s.q.toString().slice(0, 12)}…` : s.q.toString()}
                </text>
              </g>
            );
          })}
          {steps.length > 12 && (
            <text x={26} y={chartH - 6} fontSize={9} fill={INK.muted}>
              … {steps.length - 12} more steps
            </text>
          )}
          {!steps.length && (
            <text x={200} y={48} fontSize={11} fill={INK.dim} textAnchor="middle">
              type a fraction p/q below
            </text>
          )}
        </svg>
      </div>
      <DemoControls>
        <LabeledSlider label="n (the claim: √n is irrational)" value={n} min={2} max={99} onValueChange={setN} />
        <div className="flex flex-wrap items-end gap-3">
          <label className="text-xs text-muted-foreground">
            p
            <input
              type="text"
              inputMode="numeric"
              value={pText}
              onChange={(e) => setPText(e.target.value)}
              className="mt-1 block h-9 w-40 rounded-md border bg-background px-2 font-mono text-sm text-foreground"
              aria-label="Numerator p"
            />
          </label>
          <span className="pb-2 text-lg text-muted-foreground">/</span>
          <label className="text-xs text-muted-foreground">
            q
            <input
              type="text"
              inputMode="numeric"
              value={qText}
              onChange={(e) => setQText(e.target.value)}
              className="mt-1 block h-9 w-40 rounded-md border bg-background px-2 font-mono text-sm text-foreground"
              aria-label="Denominator q"
            />
          </label>
          <ActionButton onClick={() => loadConvergent(1)} disabled={square}>
            Closer fraction
          </ActionButton>
          <ActionButton onClick={() => loadConvergent(-1)} disabled={square}>
            Simpler fraction
          </ActionButton>
        </div>
        {inputError && <p className="text-xs text-rose-400">{inputError}</p>}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${a}`} label={`a = ⌊√${n}⌋`} />
          <DemoStat value={ok ? `${steps[0].gap}` : '—'} label="p² − n q² for your fraction" alarming={ok && steps[0].gap !== BigInt(0)} tone={ok && steps[0].gap === BigInt(0) ? 'emerald' : undefined} />
          <DemoStat value={ok ? steps.length - 1 : '—'} label="Descent steps before it stopped" />
          <DemoStat value={ok ? `${steps[steps.length - 1].p}/${steps[steps.length - 1].q}` : '—'} label="Where it stopped" />
        </div>
        {ok && (
          <div className="max-h-40 overflow-y-auto rounded-md border p-2 font-mono text-xs">
            {steps.map((s, i) => (
              <p key={i} className="[overflow-wrap:anywhere]">
                {i}: {s.p.toString()}/{s.q.toString()}, p² − {n}q² = <span className={s.gap === BigInt(0) ? 'text-emerald-400' : 'text-rose-400'}>{s.gap.toString()}</span>
              </p>
            ))}
          </div>
        )}
        <DemoCallout tone={!descent ? undefined : square ? 'amber' : 'emerald'}>
          {!descent ? (
            <>Type a fraction p/q, or press “Closer fraction” to load a good approximation to √{n}.</>
          ) : square ? (
            <>
              {n} is a perfect square, √{n} = {a.toString()}, so there is nothing to contradict: {lastGap === BigInt(0) ? `your fraction equals √${n} exactly` : `the fraction ${a}/1 is exact`}. The
              descent needs a &lt; √n &lt; a + 1 to make the denominator shrink, and here a = √n, so p − aq is 0 at once. That one strict inequality is where the proof uses that n is
              not a square.
            </>
          ) : descent.end === 'left-interval' && steps.length === 1 ? (
            <>
              {steps[0].p.toString()}/{steps[0].q.toString()} is too far from √{n} for even one step. The step needs {a.toString()} &lt; p/q &lt; {(a + BigInt(1)).toString()}, so
              that the new denominator p − {a.toString()}q is positive and smaller than q, and p/q &lt; {n}/{a.toString()}, so that the new numerator {n}q − {a.toString()}p is
              positive. Press “Closer fraction”.
            </>
          ) : descent.end === 'cap' ? (
            <>
              After {steps.length - 1} steps, the demo’s limit, the denominator has come down from {steps[0].q.toString().length} digits to {steps[steps.length - 1].q.toString().length},
              and it is still shrinking. It must stop eventually, since your p² − {n}q² ={' '}
              {steps[0].gap.toString()} is not 0 and every step multiplies it by {(a * a - N).toString()}; only an exact fraction could go on forever, and no list of positive
              integers decreases forever. Press “Simpler fraction” to watch a complete descent.
            </>
          ) : (
            <>
              The descent ran {steps.length - 1} step{steps.length === 2 ? '' : 's'}, from denominator {steps[0].q.toString()} down to {steps[steps.length - 1].q.toString()}, and then stopped,
              because your fraction is not exactly √{n}: p² − {n}q² is {steps[0].gap.toString()}, not 0, and every step multiplies it by −(n − a²) = {(a * a - N).toString()}. If p² = {n}q²
              held, the gap would stay 0, every new fraction would again equal √{n}, and the denominators would shrink forever. No list of positive integers can do that, so no such
              p/q exists.
            </>
          )}
        </DemoCallout>
        <DemoNote>
          Exact integer arithmetic (BigInt) throughout; inputs are capped at {MAX_DIGITS} digits and the descent at 200 steps. “Closer fraction” walks through the continued-fraction
          convergents of √{n}, the best approximations there are, with denominators up to 10¹⁵.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
