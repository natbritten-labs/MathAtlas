'use client';

import React, { useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { digitCount, grouped } from '@/lib/abc/bigint';
import { formValue, startTest, stepTest, testApplies, type PrimalityRun } from '@/lib/twin-primes/proth';
import { INK, useChunkedLoop } from '../shared/canvas';

/**
 * Proth's test for k·2ⁿ + 1 and the Lucas–Lehmer–Riesel test for k·2ⁿ − 1, run step by step in
 * BigInt. Each step is one squaring modulo N; the residue is drawn as a strip of bits.
 */

type Which = 'both' | 'plus' | 'minus';
const PRESETS: { label: string; k: number; n: number }[] = [
  { label: '3·2¹⁸ ± 1', k: 3, n: 18 },
  { label: '4107·2¹⁰⁰ ± 1', k: 4107, n: 100 },
  { label: '2⁵²¹ − 1 (Mersenne)', k: 1, n: 521 },
  { label: '1·2⁶⁷ − 1 (Cole)', k: 1, n: 67 },
];

function bitsOf(v: bigint, width: number): string {
  const s = v.toString(2);
  return s.length > width ? s.slice(0, width) : s.padStart(width, '0');
}

export function ProthTester() {
  const [k, setK] = useState(4107);
  const [n, setN] = useState(100);
  const [which, setWhich] = useState<Which>('both');
  const [runs, setRunsState] = useState<PrimalityRun[]>([]);
  const runsRef = useRef<PrimalityRun[]>([]);
  const setRuns = (r: PrimalityRun[]) => {
    runsRef.current = r;
    setRunsState(r);
  };
  const [running, setRunning] = useState(false);
  const kk = BigInt(Math.max(1, Math.round(k) | 1));
  const forms = (which === 'both' ? [-1, 1] : which === 'plus' ? [1] : [-1]).map((sign) => ({ k: kk, n, sign: sign as 1 | -1 }));
  const valid = forms.every(testApplies);

  useChunkedLoop(
    () => {
      // About 90 frames per test, whatever n is, so long tests still finish in a couple of seconds.
      const next = runsRef.current.map((r) => (r.done ? r : stepTest(r, Math.max(8, Math.ceil(r.total / 90)))));
      setRuns(next);
      const more = next.some((r) => !r.done);
      if (!more) setRunning(false);
      return more;
    },
    running,
    { budgetMs: 10 }
  );

  const start = () => {
    if (!valid) return;
    setRuns(forms.map(startTest));
    setRunning(true);
  };

  const N = formValue(forms[0]);
  const digits = digitCount(N);
  const bothPrime = runs.length === 2 && runs.every((r) => r.done && r.prime);
  const anyDone = runs.length > 0 && runs.every((r) => r.done);

  return (
    <DemoFrame>
      <div className="space-y-3 p-4">
        {runs.length === 0 && <p className="text-sm text-muted-foreground">Pick k and n, then run the tests.</p>}
        {runs.map((r) => {
          const done = r.total - r.remaining;
          const ok = r.prime === true;
          return (
            <div key={`${r.form.sign}`} className="space-y-1 rounded border border-border p-3">
              <div className="flex flex-wrap items-baseline justify-between gap-2 text-sm">
                <span className="font-mono">
                  {r.form.k.toString()}·2<sup>{r.form.n}</sup> {r.form.sign > 0 ? '+' : '−'} 1
                </span>
                <span className="text-xs text-muted-foreground">
                  {r.kind === 'proth' ? `Proth, base a = ${r.parameter}` : `Lucas–Lehmer–Riesel, P = ${r.parameter}`} · step {done} of {r.total}
                </span>
              </div>
              <div className="h-2 rounded bg-muted">
                <div className="h-2 rounded" style={{ width: `${r.total ? (done / r.total) * 100 : 100}%`, background: r.done ? (ok ? INK.twin : INK.claim) : INK.prime }} />
              </div>
              <div className="overflow-hidden whitespace-nowrap font-mono text-[9px] leading-tight text-muted-foreground" aria-hidden>
                {bitsOf(r.value, 120)}
              </div>
              {r.done && (
                <div className="text-xs" style={{ color: ok ? INK.twin : INK.claim }}>
                  {ok
                    ? r.kind === 'proth'
                      ? `a^((N−1)/2) ≡ −1 (mod N): prime.`
                      : 'u_{n−2} ≡ 0 (mod N): prime.'
                    : r.factor
                      ? `Composite: divisible by ${r.factor}.`
                      : r.kind === 'proth'
                        ? 'a^((N−1)/2) is not −1 (mod N): composite.'
                        : 'u_{n−2} is not 0 (mod N): composite.'}
                </div>
              )}
            </div>
          );
        })}
      </div>
      <DemoControls>
        <div className="flex flex-wrap gap-2">
          {PRESETS.map((p) => (
            <ActionButton
              key={p.label}
              onClick={() => {
                setK(p.k);
                setN(p.n);
                setWhich(p.k === 1 ? 'minus' : 'both');
                setRuns([]);
              }}
            >
              {p.label}
            </ActionButton>
          ))}
        </div>
        <LabeledSlider label="k (odd)" min={1} max={9999} step={2} value={k | 1} displayValue={String(kk)} onValueChange={(v) => {
            setK(v);
            setRuns([]);
          }} />
        <LabeledSlider label="n" min={2} max={3000} step={1} value={n} onValueChange={(v) => {
            setN(v);
            setRuns([]);
          }} />
        <OptionGroup
          aria-label="Which numbers"
          options={[
            { value: 'both', label: 'k·2ⁿ ± 1' },
            { value: 'minus', label: 'k·2ⁿ − 1' },
            { value: 'plus', label: 'k·2ⁿ + 1' },
          ]}
          value={which}
          onValueChange={(v) => {
            setWhich(v);
            setRuns([]);
          }}
        />
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton primary onClick={start} disabled={running || !valid}>
            Run the test{forms.length > 1 ? 's' : ''}
          </ActionButton>
          <div className="grid flex-1 grid-cols-2 gap-3">
            <DemoStat value={grouped(digits)} label="digits" tone="cyan" />
            <DemoStat value={n} label="squarings each" tone="cyan" />
          </div>
        </div>
        <DemoCallout tone={bothPrime ? undefined : anyDone ? 'rose' : 'cyan'}>
          {!valid
            ? `The tests need k < 2ⁿ; ${kk} is too big for n = ${n}.`
            : bothPrime
              ? `Both are prime: ${kk}·2^${n} ± 1 is a twin pair with ${grouped(digits)} digits, proved with about ${2 * n} modular squarings. Trial division would need about 10^${Math.round(digits / 2)} divisions.`
              : anyDone
                ? `Not a twin pair. ${runs.filter((r) => r.prime).length === 1 ? 'One of the two is prime, which is common; both at once is rare.' : 'Searches throw most candidates away before testing; see the next demo.'}`
                : `Each test is n squarings of a ${grouped(digits)}-digit number. Proth’s test raises a non-residue a to the power (N − 1)/2 and asks for −1; the Riesel test squares and subtracts 2, and asks for 0.`}
        </DemoCallout>
        <DemoNote>
          Both tests are deterministic proofs, not probable-prime checks. They agree with the Miller–Rabin test on every k·2ⁿ ± 1 with k &lt; 300 and n ≤ 60
          in this module’s tests. Record searches use the same tests with fast Fourier transform multiplication.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
