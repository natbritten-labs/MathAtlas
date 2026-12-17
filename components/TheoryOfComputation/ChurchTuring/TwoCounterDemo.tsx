'use client';

import React, { useCallback, useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { Axes, FONT, linear, pathThrough, PixelSvg, superscript } from '@/components/CollatzConjecture/shared/chart';
import { usePausableRun } from '@/components/CollatzConjecture/shared/usePausableRun';
import { counterRun, counterStart, godelUnpack, parseCounterProgram } from '@/lib/computation/counter';
import { REGISTER_PROGRAM, startTwoCounter, twoCounterProgram, twoCounterValue, type Op, type TwoCounterRun } from '@/lib/computation/models';
import { INK } from '../shared/palette';

/**
 * Minsky's two counters. Every register of a register machine is packed into one number,
 * x = 2^r₁ · 3^r₂ · 5^r₃ ⋯; adding one to register i multiplies x by its prime, subtracting divides,
 * and testing for zero asks whether the prime divides x. Each of those needs a loop through a
 * second counter, y. The demo runs the compiled machine in chunks, decodes x as it goes, and
 * measures the slowdown against the original register machine.
 */

const PRIMES = [2, 3, 5, 7];
const CAP = 120_000_000;
const CHUNK = 1_500_000;
const CHART_N = 6;

interface ChartState {
  n: number;
  run: TwoCounterRun;
  points: { n: number; register: number; two: number }[];
}

function registerSteps(op: Op, a: number, b: number) {
  const p = parseCounterProgram(REGISTER_PROGRAM[op]);
  return counterRun(p, counterStart(p, { a, b }), 1e6).steps;
}

const powerText = (n: bigint) => {
  const s = n.toString();
  return s.length > 24 ? `${s.slice(0, 10)}…${s.slice(-6)} (${s.length} digits)` : Number(s).toLocaleString('en-US');
};

export function TwoCounterDemo({ cap = CAP, chartN = CHART_N }: { cap?: number; chartN?: number }) {
  const [op, setOp] = useState<Op>('add');
  const [aWanted, setA] = useState(2);
  const [bWanted, setB] = useState(3);
  // Multiplication allows smaller inputs; clamp so switching from a + b keeps them in range.
  const maxInput = op === 'add' ? 6 : 3;
  const a = Math.min(aWanted, maxInput);
  const b = Math.min(bWanted, maxInput);
  const [go, setGo] = useState(0);
  const box = useRef<HTMLDivElement>(null);
  const { source, program } = twoCounterProgram(op);

  const start = useMemo(() => ({ run: startTwoCounter(op, a, b), go }), [op, a, b, go]);
  const advance = useCallback((s: { run: TwoCounterRun; go: number }) => {
    if (s.go > 0) counterRun(s.run.program, s.run.state, Math.min(CHUNK, cap - s.run.state.steps));
    return { ...s };
  }, [cap]);
  const running = useCallback((s: { run: TwoCounterRun; go: number }) => s.go > 0 && !s.run.state.halted && s.run.state.steps < cap, [cap]);
  const live = usePausableRun(box, start, advance, running, 30);
  const st = live.run.state;
  const regs = godelUnpack(st.regs.x, source.registers.length);
  const value = twoCounterValue(op, live.run);
  const regSteps = registerSteps(op, a, b);

  const chartStart = useMemo<ChartState>(() => ({ n: 0, run: startTwoCounter('add', 0, 0), points: [] }), []);
  const chartAdvance = useCallback((s: ChartState): ChartState => {
    counterRun(s.run.program, s.run.state, CHUNK);
    if (!s.run.state.halted) return s;
    const points = [...s.points, { n: s.n, register: registerSteps('add', s.n, s.n), two: s.run.state.steps }];
    const n = s.n + 1;
    return { n, run: startTwoCounter('add', n, n), points };
  }, []);
  const chartRunning = useCallback((s: ChartState) => s.n <= chartN, [chartN]);
  const chart = usePausableRun(box, chartStart, chartAdvance, chartRunning, 20);

  const packed = source.registers.map((r, i) => `${PRIMES[i]}${superscript(Number(r === 'a' ? a : r === 'b' ? b : 0))}`).join(' · ');
  const started = live.go > 0;
  let callout: string;
  if (!started) callout = `The register machine for ${op === 'add' ? 'a + b' : 'a × b'} has registers ${source.registers.join(', ')}. Packed into one number, x = ${packed} = ${powerText(live.run.start)}. Press Run to start the two-counter machine, which knows only x and a scratch counter y.`;
  else if (st.halted) callout = `Halted after ${st.steps.toLocaleString('en-US')} steps with x = ${powerText(st.regs.x)}, which decodes to ${op === 'add' ? `a = ${value}` : `c = ${value}`}: the right answer. The register machine took ${regSteps} steps, so the encoding cost a factor of about ${Math.round(st.steps / Math.max(1, regSteps)).toLocaleString('en-US')}.`;
  else if (st.steps >= cap) callout = `Stopped at the demo's cap of ${cap.toLocaleString('en-US')} steps. The packed number has reached ${st.regs.x.toString().length} digits; each further step of the register machine costs a pass over all of it.`;
  else callout = `${st.steps.toLocaleString('en-US')} steps. Right now x = ${powerText(st.regs.x)} and y = ${powerText(st.regs.y)}. Every instruction of the original machine is a loop that moves x into y, multiplying or dividing by a prime on the way, and then moves it back.`;

  return (
    <DemoFrame>
      <div ref={box} className="space-y-3 p-3" style={{ background: INK.background, color: INK.text }}>
        <div className="grid gap-2 sm:grid-cols-2">
          <div>
            <div className="text-xs" style={{ color: INK.dim }}>
              the register machine ({source.instructions.length} instructions)
            </div>
            <pre className="mt-1 overflow-x-auto rounded p-2 text-xs" style={{ background: INK.panel, color: INK.machine }}>
              {REGISTER_PROGRAM[op]}
            </pre>
          </div>
          <div className="space-y-1 text-sm">
            <div className="text-xs" style={{ color: INK.dim }}>
              the two-counter machine ({program.instructions.length} instructions), decoded live
            </div>
            {source.registers.map((r, i) => (
              <div key={r} className="font-mono">
                <span style={{ color: INK.dim }}>
                  {r} = exponent of {PRIMES[i]} in x ={' '}
                </span>
                <span style={{ color: INK.symbol }}>{String(regs[i])}</span>
              </div>
            ))}
            <div className="font-mono break-all">
              <span style={{ color: INK.dim }}>x = </span>
              <span style={{ color: INK.stack }}>{powerText(st.regs.x)}</span>
            </div>
            <div className="font-mono break-all">
              <span style={{ color: INK.dim }}>y = </span>
              <span style={{ color: INK.stack }}>{powerText(st.regs.y)}</span>
            </div>
          </div>
        </div>
        <PixelSvg height={230} label="Steps to add n to n: the register machine against the two-counter machine, on a log scale.">
          {(w, h) => {
            const bx = { left: 48, right: w - 12, top: 40, bottom: h - 36 };
            const x = linear(0, chartN, bx.left, bx.right);
            const y = linear(0, 8, bx.bottom, bx.top);
            const ly = (v: number) => y(Math.log10(Math.max(1, v)));
            const series = [
              { key: 'register' as const, label: 'register machine', colour: INK.machine },
              { key: 'two' as const, label: 'two-counter machine', colour: INK.stack },
            ];
            return (
              <>
                <Axes box={bx} x={x} y={y} xTicks={Array.from({ length: chartN + 1 }, (_, i) => i)} yTicks={[0, 2, 4, 6, 8]} formatY={(v) => `10${superscript(v)}`} xLabel="n, adding n + n" />
                {series.map((s, i) => (
                  <g key={s.key}>
                    <path d={pathThrough(chart.points.map((p) => [x(p.n), ly(p[s.key])]))} fill="none" stroke={s.colour} strokeWidth={2} />
                    {chart.points.map((p) => (
                      <circle key={p.n} cx={x(p.n)} cy={ly(p[s.key])} r={3} fill={s.colour} />
                    ))}
                    <rect x={bx.left + 6} y={4 + i * 15} width={10} height={10} fill={s.colour} />
                    <text x={bx.left + 20} y={13 + i * 15} fontSize={FONT.tick} fill={INK.text}>
                      {s.label}
                    </text>
                  </g>
                ))}
              </>
            );
          }}
        </PixelSvg>
      </div>
      <DemoControls>
        <OptionGroup aria-label="Function" options={[{ value: 'add', label: 'a + b' }, { value: 'mult', label: 'a × b' }]} value={op} onValueChange={(v) => { setOp(v); setGo(0); }} />
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider label="a" value={a} min={0} max={maxInput} onValueChange={(v) => { setA(Math.round(v)); setGo(0); }} />
          <LabeledSlider label="b" value={b} min={0} max={maxInput} onValueChange={(v) => { setB(Math.round(v)); setGo(0); }} />
        </div>
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => setGo((g) => g + 1)} disabled={started && (st.halted || st.steps >= cap)}>
            {started ? 'Restart' : 'Run'}
          </ActionButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={regSteps} label="Register machine steps" />
          <DemoStat value={st.steps.toLocaleString('en-US')} label="Two-counter steps" tone="violet" />
          <DemoStat value={st.halted ? String(value) : '…'} label={op === 'add' ? 'a + b, decoded' : 'a × b, decoded'} tone={st.halted ? 'emerald' : undefined} />
        </div>
        <DemoCallout tone={st.halted ? 'emerald' : started && st.steps >= cap ? 'orange' : 'teal'}>{callout}</DemoCallout>
        <DemoNote>
          The chart’s step counts are measured as the page runs them, in chunks while the demo is on screen. The slowdown grows exponentially: each register step costs a pass
          over x, and x is exponential in the register values.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
