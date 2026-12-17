'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { groupDigits } from '@/lib/collatz/input';
import { ANTIHYDRA_START, antihydraMachine, antihydraRun, antihydraStep, modelHaltProbability, runToConfiguration, type AntihydraState } from '@/lib/collatz/antihydra';
import { bitLength } from '@/lib/collatz/core';
import type { TuringRun } from '@/lib/collatz/turing';
import { Axes, PixelSvg, linear, niceTicks, pathThrough, useInView } from '../shared/chart';
import { INK } from '../shared/palette';
import { usePausableRun } from '@/components/CollatzConjecture/shared/usePausableRun';

/**
 * Antihydra, live. First the real six-state machine is run from a blank tape and stopped each time
 * its tape reads A(a, b) = 1^a 0 1^b with the head at the right in state E; each configuration is
 * checked against the high-level rule b ↦ ⌊3b/2⌋ + 2 with its counter. Then the rule alone is
 * iterated in exact BigInt arithmetic, as far as the reader asks, chunked and paused off screen,
 * with the counter plotted against the random-walk model. The machine halts if the counter is 0
 * when b is odd; nobody knows whether that ever happens.
 */

interface MachineRow {
  a: number;
  b: number;
  steps: number;
  matches: boolean;
}

const MACHINE_CONFIGS = 14;
const MACHINE_BUDGET = 3_000_000;

interface IterState {
  state: AntihydraState;
  target: number;
  trace: number[];
}

const CHUNK = 400;
const advanceIter = (s: IterState): IterState => ({ ...s, state: antihydraRun(s.state, Math.min(CHUNK, s.target - s.state.step), s.trace) });
const iterRunning = (s: IterState) => !s.state.halted && s.state.step < s.target;

const TARGETS = [1_000, 10_000, 100_000] as const;

export function AntihydraDemo({ targets = TARGETS }: { targets?: readonly number[] }) {
  return (
    <DemoFrame>
      <MachinePart />
      <IterationPart targets={targets} />
    </DemoFrame>
  );
}

function MachinePart() {
  const machine = useRef<TuringRun | null>(null);
  const expected = useRef<AntihydraState>(ANTIHYDRA_START);
  const [rows, setRows] = useState<MachineRow[]>([]);
  const [running, setRunning] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const visible = useInView(box);

  useEffect(() => {
    if (!running || !visible) return;
    let live = true;
    let timer: ReturnType<typeof setTimeout>;
    const tick = () => {
      if (!live) return;
      if (!machine.current) machine.current = antihydraMachine();
      const m = machine.current;
      const { config } = runToConfiguration(m, MACHINE_BUDGET);
      if (config) {
        const want = expected.current;
        const matches = config.a === want.a && BigInt(config.b) === want.b;
        setRows((r) => [...r, { a: config.a, b: config.b, steps: m.steps, matches }]);
        expected.current = antihydraStep(want);
        if (machineDone(m, expected.current.step)) {
          setRunning(false);
          return;
        }
      }
      if (m.halted) {
        setRunning(false);
        return;
      }
      timer = setTimeout(tick, 0);
    };
    timer = setTimeout(tick, 0);
    return () => {
      live = false;
      clearTimeout(timer);
    };
  }, [running, visible]);

  const reset = () => {
    setRunning(false);
    machine.current = null;
    expected.current = ANTIHYDRA_START;
    setRows([]);
  };

  const last = rows[rows.length - 1];
  const allMatch = rows.every((r) => r.matches);
  // The run stops itself once MACHINE_CONFIGS configurations have been checked (see machineDone).
  const finished = rows.length >= MACHINE_CONFIGS || (machine.current?.halted ?? false);
  return (
    <div ref={box} className="space-y-3 border-b p-3" style={{ background: INK.background, color: INK.text }}>
      <p className="text-sm" style={{ color: INK.dim }}>
        The machine <span className="font-mono text-xs [overflow-wrap:anywhere]">1RB1RA_0LC1LE_1LD1LC_1LA0LB_1LF1RE_---0RA</span>, run from a blank tape. Each row is a moment
        when the tape reads 1ᵃ 0 1ᵇ with the head at its right end in state E.
      </p>
      {rows.length > 0 && (
        <div className="max-h-48 overflow-auto">
          <table className="w-full text-xs tabular-nums">
            <thead>
              <tr style={{ color: INK.dim }}>
                <th className="px-1 text-left font-normal">machine steps</th>
                <th className="px-1 text-left font-normal">a (counter)</th>
                <th className="px-1 text-left font-normal">b</th>
                <th className="px-1 text-left font-normal">rule says</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r, i) => (
                <tr key={i}>
                  <td className="px-1">{groupDigits(r.steps)}</td>
                  <td className="px-1">{r.a}</td>
                  <td className="px-1" style={{ color: r.b % 2 === 0 ? INK.even : INK.odd }}>
                    {groupDigits(r.b)}
                  </td>
                  <td className="px-1" style={{ color: r.matches ? INK.holds : INK.fails }}>
                    {r.matches ? '✓' : '✗'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <div className="flex flex-wrap gap-2">
        <ActionButton primary onClick={() => setRunning((v) => !v)} disabled={finished}>
          {running ? 'Pause the machine' : rows.length ? 'Continue the machine' : 'Run the machine'}
        </ActionButton>
        <ActionButton onClick={reset}>Reset</ActionButton>
      </div>
      <DemoCallout tone={rows.length === 0 ? 'blue' : allMatch ? 'emerald' : 'rose'}>
        {rows.length === 0
          ? 'From a blank tape the machine reaches A(0, 4) after 11 steps. Run it to watch it pass through the configurations the rule predicts.'
          : `${rows.length} configurations reached, ${allMatch ? 'every one exactly as the rule b ↦ ⌊3b/2⌋ + 2 predicts' : 'with a mismatch'}. The latest, A(${last.a}, ${groupDigits(last.b)}), came after ${groupDigits(last.steps)} machine steps. Each rule step costs about b²·¾ machine steps, so the machine itself slows to a crawl${finished ? '; the page stops it here and continues with the rule alone, below' : ''}.`}
      </DemoCallout>
    </div>
  );
}

function machineDone(m: TuringRun, configs: number) {
  return m.halted || configs >= MACHINE_CONFIGS;
}

function IterationPart({ targets }: { targets: readonly number[] }) {
  const [target, setTarget] = useState<number>(targets[1] ?? targets[0]);
  const box = useRef<HTMLDivElement>(null);
  const start = useMemo<IterState>(() => ({ state: ANTIHYDRA_START, target, trace: [] }), [target]);
  const it = usePausableRun(box, start, advanceIter, iterRunning);
  const s = it.state;
  const digits = Math.max(1, Math.round(bitLength(s.b) * Math.LOG10E * Math.LN2));
  let lowestLate: number | null = null;
  for (let i = 20; i < it.trace.length; i++) if (lowestLate === null || it.trace[i] < lowestLate) lowestLate = it.trace[i];
  const done = !iterRunning(it);

  const plot = useMemo(() => {
    const n = it.trace.length;
    const stride = Math.max(1, Math.ceil(n / 600));
    const pts: [number, number][] = [];
    for (let i = 0; i < n; i += stride) pts.push([i + 1, it.trace[i]]);
    if (n) pts.push([n, it.trace[n - 1]]);
    return pts;
    // The trace grows in place; the step count changes whenever it does.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [it.trace, s.step]);

  const callout = s.halted
    ? `The machine would halt here, at rule step ${s.step}.`
    : s.step === 0
      ? `Antihydra starts with b = 4 and the counter at 0. Each rule step adds 2 to the counter for an even b and takes 1 away for an odd one; the run goes while this demo is on screen. The machine halts only if the counter ever hits 0 on an odd b.`
      : `After ${groupDigits(s.step)} rule steps b has ${groupDigits(digits)} digits and the counter stands at ${groupDigits(s.a)}: ${groupDigits(s.evens)} even values (+2 each) against ${groupDigits(s.odds)} odd ones (−1 each). The machine halts only if the counter ever hits 0 on an odd b; the closest it came after the first 20 steps was ${lowestLate ?? '—'}. If parities were fair coin flips the counter would drift up by ½ per step (pink), and the chance of ever falling from ${groupDigits(s.a)} to −1 would be about 0.618 to the power ${groupDigits(s.a + 1)}${s.a > 1500 ? ', less than 10⁻³⁰⁰' : `, ${modelHaltProbability(s.a).toExponential(1)}`}. That is a heuristic. Proving Antihydra never halts is a Collatz-like problem nobody can solve, and BB(6) cannot be settled without it.`;

  return (
    <>
      <div ref={box} className="space-y-3 p-3" style={{ background: INK.background, color: INK.text }}>
        <PixelSvg height={(w) => Math.min(250, Math.max(190, w * 0.4))} label={`The counter a over ${s.step} rule steps (blue), with the model's drift of one half per step (pink) and the halting line at 0 (rose).`}>
          {(w, h) => {
            const b = { left: 52, right: w - 10, top: 14, bottom: h - 36 };
            const maxX = Math.max(10, s.step);
            const maxY = Math.max(10, ...plot.map((p) => p[1]), maxX / 2) * 1.05;
            const x = linear(0, maxX, b.left, b.right);
            const y = linear(-maxY * 0.04, maxY, b.bottom, b.top);
            return (
              <>
                <Axes box={b} x={x} y={y} xTicks={niceTicks(0, maxX, w < 420 ? 4 : 6)} yTicks={niceTicks(0, maxY, 4)} xLabel="rule steps" yLabel="counter a" />
                <line x1={b.left} x2={b.right} y1={y(0)} y2={y(0)} stroke={INK.fails} strokeDasharray="3 3" />
                <line x1={x(0)} y1={y(0)} x2={x(maxX)} y2={y(maxX / 2)} stroke={INK.model} strokeDasharray="6 4" />
                <path d={pathThrough(plot.map(([i, a]) => [x(i), y(a)]))} stroke={INK.orbit} strokeWidth={2} fill="none" />
              </>
            );
          }}
        </PixelSvg>
        <div className="h-1.5 w-full overflow-hidden rounded bg-white/10" aria-hidden>
          <div className="h-full" style={{ width: `${(100 * s.step) / Math.max(1, it.target)}%`, background: INK.orbit }} />
        </div>
      </div>
      <DemoControls>
        <OptionGroup aria-label="Rule steps to run" options={targets.map((t) => ({ value: t, label: `${groupDigits(t)} steps` }))} value={target} onValueChange={setTarget} />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={groupDigits(s.step)} label="Rule steps" />
          <DemoStat value={groupDigits(s.a)} label="Counter a" tone={s.a < 5 ? 'rose' : undefined} />
          <DemoStat value={groupDigits(digits)} label="Digits of b" />
          <DemoStat value={s.odds ? (s.evens / s.odds).toFixed(3) : '—'} label="Even : odd values (halts if below ½)" />
        </div>
        <DemoCallout tone={s.halted ? 'rose' : done ? 'violet' : 'blue'}>{callout}</DemoCallout>
        <DemoNote>
          The rule is b ↦ ⌊3b/2⌋ + 2 from b = 4, exact in BigInt, with the counter starting at 0. bbchallenge contributors report running it for 2³⁸ rule steps without a halt
          (bbchallenge wiki, “Antihydra”, retrieved 13 December 2026).
        </DemoNote>
      </DemoControls>
    </>
  );
}
