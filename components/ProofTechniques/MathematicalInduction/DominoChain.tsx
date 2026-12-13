'use client';

import React, { useEffect, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { type DominoClaimId, runDominoes, stepValidFrom } from '@/lib/proofs/induction';
import { INK } from '../shared/palette';

/**
 * Induction as a row of dominoes. Each domino is coloured by whether P(n) is actually true
 * (computed exactly), and each gap carries an arrow when the inductive step's argument is valid
 * at that k. Pushing the base domino knocks over exactly the dominoes the proof reaches.
 */

const COUNT = 21;
const X0 = 16;
const GAP = 29.6;
const TOP = 30;
const H = 64;
const W = 13;

const CLAIMS: { value: DominoClaimId; label: string }[] = [
  { value: 'power-beats-poly', label: 'bⁿ > nᵖ' },
  { value: 'factorial-beats-power', label: 'n! > bⁿ' },
  { value: 'bernoulli', label: 'Bernoulli: (1 + x)ⁿ ≥ 1 + nx' },
  { value: 'never-even', label: 'n² + n + 1 is even' },
];

const SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹';
const sup = (n: number) => String(n).split('').map((d) => SUP[Number(d)]).join('');

function statement(id: DominoClaimId, b: number, p: number, x: string): string {
  switch (id) {
    case 'power-beats-poly':
      return `${b}ⁿ > n${sup(p)}`;
    case 'factorial-beats-power':
      return `n! > ${b}ⁿ`;
    case 'bernoulli':
      return `(1 + (${x}))ⁿ ≥ 1 + (${x})·n`;
    case 'never-even':
      return 'n² + n + 1 is even';
  }
}

function sideCondition(id: DominoClaimId, b: number, p: number): string {
  switch (id) {
    case 'power-beats-poly':
      return `${b}·k${sup(p)} ≥ (k + 1)${sup(p)}, which the step needs to pass from ${b}·${b}ᵏ > ${b}·k${sup(p)} to ${b}ᵏ⁺¹ > (k + 1)${sup(p)}`;
    case 'factorial-beats-power':
      return `k + 1 ≥ ${b}, which the step needs to pass from (k + 1)·k! > (k + 1)·${b}ᵏ to (k + 1)! > ${b}ᵏ⁺¹`;
    case 'bernoulli':
      return '1 + x ≥ 0, which the step needs to multiply both sides of (1 + x)ᵏ ≥ 1 + kx by 1 + x';
    case 'never-even':
      return 'nothing: (k + 1)² + (k + 1) + 1 = (k² + k + 1) + 2(k + 1), so evenness always passes on';
  }
}

export function DominoChain() {
  const [claim, setClaim] = useState<DominoClaimId>('power-beats-poly');
  const [b, setB] = useState(2);
  const [p, setP] = useState(2);
  const [tenths, setTenths] = useState(5);
  const [base, setBase] = useState(0);
  const [revealed, setRevealed] = useState(COUNT);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const params = { b, p, tenths };
  const run = runDominoes(claim, params, base, COUNT);
  const from = stepValidFrom(claim, params);
  const x = (tenths / 10).toFixed(1);

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  const stop = () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
  };

  const change = <T,>(set: (v: T) => void) => (v: T) => {
    stop();
    setRevealed(COUNT);
    set(v);
  };

  const push = () => {
    stop();
    setRevealed(base);
    const tick = (n: number) => {
      setRevealed(n);
      if (n < COUNT) timer.current = setTimeout(() => tick(n + 1), 110);
      else timer.current = null;
    };
    timer.current = setTimeout(() => tick(base + 1), 110);
  };

  const fallen = (n: number) => run.fallen[n] && n < revealed;
  const stopAt = run.stopsAt;

  return (
    <DemoFrame>
      <div className="p-2" style={{ background: INK.background }}>
        <p className="px-2 pt-1 text-center font-serif text-sm" style={{ color: INK.text }}>
          P(n): {statement(claim, b, p, x)}
        </p>
        <svg viewBox="0 0 640 150" width="100%" role="img" aria-label={`Dominoes for n = 0 to ${COUNT - 1}. Base case at n = ${base}. ${run.provedForAll ? 'Every domino from the base falls.' : stopAt !== null ? `The chain stops at n = ${stopAt}.` : ''}`}>
          {Array.from({ length: COUNT }, (_, n) => {
            const cx = X0 + n * GAP;
            const fill = run.truth[n] ? INK.holds : INK.fails;
            const down = fallen(n);
            return (
              <g key={n}>
                <rect
                  x={cx}
                  y={TOP}
                  width={W}
                  height={H}
                  rx={2}
                  fill={fill}
                  fillOpacity={down ? 0.9 : 0.28}
                  stroke={fill}
                  strokeWidth={1.5}
                  transform={down ? `rotate(58 ${cx + W} ${TOP + H})` : undefined}
                />
                <text x={cx + W / 2} y={TOP + H + 16} fontSize={9} fill={n === base ? INK.highlight : INK.muted} textAnchor="middle">
                  {n}
                </text>
                {n < COUNT - 1 && (
                  <line
                    x1={cx + W + 2}
                    x2={cx + GAP - 3}
                    y1={TOP + H + 30}
                    y2={TOP + H + 30}
                    stroke={run.step[n] ? INK.step : INK.muted}
                    strokeWidth={run.step[n] ? 2 : 1}
                    strokeDasharray={run.step[n] ? undefined : '2 3'}
                    markerEnd={run.step[n] ? 'url(#domino-arrow)' : undefined}
                  />
                )}
              </g>
            );
          })}
          <path d={`M${X0 + base * GAP + W / 2} ${TOP + H + 38} l-5 8 h10 z`} fill={INK.highlight} />
          <defs>
            <marker id="domino-arrow" viewBox="0 0 6 6" refX={5} refY={3} markerWidth={5} markerHeight={5} orient="auto">
              <path d="M0 0 L6 3 L0 6 z" fill={INK.step} />
            </marker>
          </defs>
          <text x={8} y={16} fontSize={10} fill={INK.dim}>
            green: P(n) true · rose: P(n) false · blue arrow: the step is valid at k · tipped over: proved
          </text>
        </svg>
      </div>
      <DemoControls>
        <OptionGroup aria-label="Statement" options={CLAIMS} value={claim} onValueChange={change(setClaim)} />
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider label="Base case n₀" value={base} min={0} max={12} onValueChange={change(setBase)} />
          {claim === 'power-beats-poly' || claim === 'factorial-beats-power' ? (
            <LabeledSlider label="b" value={b} min={2} max={5} onValueChange={change(setB)} />
          ) : null}
          {claim === 'power-beats-poly' ? <LabeledSlider label="p" value={p} min={1} max={6} onValueChange={change(setP)} /> : null}
          {claim === 'bernoulli' ? (
            <LabeledSlider label="x" value={tenths} min={-30} max={30} displayValue={x} onValueChange={change(setTenths)} />
          ) : null}
        </div>
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={push}>
            Push domino {base}
          </ActionButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={run.truth[base] ? 'true' : 'false'} label={`Base case P(${base})`} tone={run.truth[base] ? 'emerald' : undefined} alarming={!run.truth[base]} />
          <DemoStat value={from === null ? 'never' : `k ≥ ${from}`} label="Step valid for" />
          <DemoStat value={run.provedForAll ? `all n ≥ ${base}` : stopAt !== null && stopAt > base ? `${base} to ${stopAt - 1}` : 'nothing'} label="Proved" tone={run.provedForAll ? 'emerald' : undefined} />
        </div>
        <DemoCallout tone={run.provedForAll ? 'emerald' : !run.truth[base] ? 'rose' : 'amber'}>
          {!run.truth[base] ? (
            <>
              P({base}) is false, so the first domino cannot fall and the argument proves nothing.
              {run.stepAlwaysValid
                ? ' The step is valid at every k from here on, which is exactly the trap: a perfect inductive step with no true base case. '
                : ' '}
              {claim === 'never-even'
                ? 'n² + n + 1 is odd for every n, so no choice of base can start this chain.'
                : run.workingBase !== null
                  ? `Move the base to ${run.workingBase}, where P is true and the step works from there on.`
                  : 'Move the base to a value where P is true.'}
            </>
          ) : run.provedForAll ? (
            <>
              Proved for every n ≥ {base}: the base case holds, and the step’s side condition, {sideCondition(claim, b, p)}, holds for every k ≥ {base}.
              {run.truth.slice(0, base).some((t) => !t) ? ` P is false somewhere below ${base}, which is why the base cannot start any lower.` : ''}
            </>
          ) : stopAt !== null ? (
            <>
              The chain stops at n = {stopAt}. The step from {stopAt - 1} to {stopAt} needs {sideCondition(claim, b, p)}, and at k = {stopAt - 1} that fails.{' '}
              {run.truth[stopAt]
                ? `P(${stopAt}) is in fact true, but this argument does not reach it.`
                : `P(${stopAt}) is false as well, so no argument could have reached it.`}
              {run.workingBase !== null
                ? ` Start the base at ${run.workingBase}: P(${run.workingBase}) is true and the step works at every k from there on.`
                : ''}
            </>
          ) : (
            <>Every domino shown falls, but the step is not valid at every k beyond them, so the argument does not cover all n.</>
          )}
        </DemoCallout>
        <DemoNote>
          Truth values are computed exactly in integer arithmetic for n = 0 to {COUNT - 1}. A blue arrow means the standard inductive argument is valid at that k,
          which is a different question from whether P(k + 1) happens to be true: a domino can be green and still standing.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
