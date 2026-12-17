'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { PixelSvg } from '@/components/CollatzConjecture/shared/chart';
import { CLOCK_TO_Q, SETUP, historyOf, minimumPeriod, runAccumulator, settleTimes } from '@/lib/computers/sequential';
import { Waveform } from '../shared/Waveform';
import { INK } from '../shared/palette';

/**
 * An 8-bit accumulator: a register of flip-flops feeding a gate-level ripple-carry adder whose
 * sum goes back into the register, so every clock edge adds K. The reader sets the clock period.
 * Each cycle's adder settling time is measured on the simulator; clock faster than the slowest
 * cycle needs and the flip-flops catch their inputs mid-change: with the setup check on they
 * capture X, with it off they capture a half-finished sum.
 */

const N = 8;
const CYCLES = 12;
const ADDENDS = [1, 37, 85, 127] as const;

const bin = (v: number) => v.toString(2).padStart(N, '0');

export function AccumulatorClockDemo() {
  const [addend, setAddend] = useState<number>(85);
  const [period, setPeriod] = useState(24);
  const [check, setCheck] = useState(true);
  const settle = useMemo(() => settleTimes(N, addend, CYCLES), [addend]);
  const minP = minimumPeriod(settle.slice(0, CYCLES - 1));
  const run = useMemo(() => runAccumulator({ n: N, addend, period, cycles: CYCLES, setup: check ? SETUP : 0 }), [addend, period, check]);

  const traces = useMemo(
    () => [{ name: 'CLK', history: historyOf(run.sim, 'CLK') }, ...Array.from({ length: N }, (_, k) => ({ name: `Q${N - 1 - k}`, history: historyOf(run.sim, `q${N - 1 - k}`) }))],
    [run],
  );

  // The slowest cycle: settle[k] is the time after edge k until the sum captured at edge k + 1 is ready.
  const worst = settle.slice(0, CYCLES - 1).reduce((best, t, k) => (t > settle[best] ? k : best), 0);
  const fw = run.firstWrong;
  let culprit: { bit: number; before: number } | null = null;
  if (fw !== null && check && run.firstX === fw) {
    const edge = run.edges[fw - 1];
    for (let i = 0; i < N && !culprit; i++) {
      const h = historyOf(run.sim, `fa${i}_s`);
      const lastBefore = [...h].reverse().find((e) => e.time < edge);
      if (lastBefore && edge - lastBefore.time < SETUP) culprit = { bit: i, before: edge - lastBefore.time };
    }
  }

  let callout: React.ReactNode;
  if (fw === null)
    callout = (
      <>
        Every edge captured the right sum: {run.values.slice(0, 4).join(', ')}, … The slowest cycle was the one after edge {worst + 1}, from {bin(run.expected[worst])} to{' '}
        {bin(run.expected[worst + 1])}: the sum bits were still changing {settle[worst]} gate delays after the edge ({CLOCK_TO_Q} of them for the register’s own output). Add the{' '}
        {SETUP}-delay setup time and the period must be at least <strong>{minP}</strong>; yours is {period}
        {period - minP > 0 ? `, with ${period - minP} to spare` : ', with nothing to spare'}. Shorten it below {minP}.
      </>
    );
  else if (check)
    callout = (
      <>
        <strong style={{ color: INK.unknown }}>Timing violation at edge {fw}.</strong>{' '}
        {culprit
          ? `Sum bit ${culprit.bit} was still changing ${culprit.before} gate delay${culprit.before === 1 ? '' : 's'} before the edge, inside the ${SETUP}-delay setup window, so its flip-flop captured X.`
          : 'A sum bit was still changing inside the setup window, so its flip-flop captured X.'}{' '}
        The X feeds straight back into the adder, and from then on every value is X. The period is {period}, but the slowest cycle needs {minP}.
      </>
    );
  else
    callout = (
      <>
        <strong style={{ color: INK.fault }}>Wrong, and nothing says so.</strong> With the setup check off, the flip-flops took whatever the adder showed at edge {fw}: the
        register became {run.values[fw - 1] ?? 'X'} instead of {run.expected[fw - 1]}, a sum caught half-finished, and the error carries on into every later cycle. Real flip-flops
        do not raise a flag either; they capture a wrong value or, worse, hover between 0 and 1 for a while.
      </>
    );

  const barMax = Math.max(40, ...settle) + SETUP;
  return (
    <DemoFrame>
      <div className="space-y-3 p-3" style={{ background: INK.background }}>
        <Waveform traces={traces} start={run.start - 2} end={run.end} marks={run.edges} label="Clock and the register's eight bits" rowHeight={22} />
        <PixelSvg height={130} label="Time each cycle needs, against the clock period">
          {(w) => {
            const left = 34;
            const right = 10;
            const top = 10;
            const bottom = 100;
            const bw = (w - left - right) / (CYCLES - 1);
            const y = (t: number) => bottom - (t / barMax) * (bottom - top);
            return (
              <g fontFamily="ui-monospace, monospace">
                {settle.slice(0, CYCLES - 1).map((t, k) => {
                  const need = t + SETUP;
                  const bad = need > period;
                  return (
                    <g key={k}>
                      <rect x={left + k * bw + 3} y={y(need)} width={Math.max(2, bw - 6)} height={bottom - y(need)} fill={bad ? 'rgba(251, 113, 133, 0.55)' : 'rgba(192, 132, 252, 0.5)'} />
                      <text x={left + k * bw + bw / 2} y={bottom + 14} textAnchor="middle" fontSize={11} fill={INK.dim}>
                        {k + 2}
                      </text>
                    </g>
                  );
                })}
                <line x1={left} x2={w - right} y1={y(period)} y2={y(period)} stroke={INK.one} strokeWidth={2} />
                <text x={left - 4} y={y(period) + 4} textAnchor="end" fontSize={11} fill={INK.one}>
                  {period}
                </text>
                <text x={left} y={bottom + 28} fontSize={11} fill={INK.dim}>
                  bar: time a cycle needs · line: period
                </text>
              </g>
            );
          }}
        </PixelSvg>
        <div className="overflow-x-auto">
          <table className="font-mono text-xs" aria-label="Register after each edge">
            <tbody>
              <tr>
                <td className="pr-2 text-muted-foreground">edge</td>
                {run.values.map((_, k) => (
                  <td key={k} className="px-1 text-right text-muted-foreground">
                    {k + 1}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="pr-2 text-muted-foreground">wanted</td>
                {run.expected.map((v, k) => (
                  <td key={k} className="px-1 text-right" style={{ color: INK.dim }}>
                    {v}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="pr-2 text-muted-foreground">got</td>
                {run.values.map((v, k) => (
                  <td key={k} className="px-1 text-right font-bold" style={{ color: v === null ? INK.unknown : v !== run.expected[k] ? INK.fault : INK.good }}>
                    {v === null ? 'X' : v}
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      </div>
      <DemoControls>
        <LabeledSlider label="Clock period (gate delays)" value={period} min={6} max={40} onValueChange={setPeriod} />
        <div className="flex flex-wrap items-center gap-3">
          <OptionGroup<number> aria-label="Number added each cycle" value={addend} onValueChange={setAddend} options={ADDENDS.map((k) => ({ value: k, label: `add ${k}` }))} />
          <ToggleButton pressed={check} onPressedChange={setCheck}>
            Flag setup violations as X
          </ToggleButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={period} label="clock period" />
          <DemoStat value={minP} label="shortest safe period" />
          <DemoStat value={fw === null ? 'none' : `edge ${fw}`} label="first wrong value" alarming={fw !== null} />
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>
          Every gate takes one time unit; each flip-flop takes {CLOCK_TO_Q} to show a new value and needs its input steady for {SETUP} before the edge. The settling times are
          measured on the simulator with a slow clock, cycle by cycle: they depend on how far each carry ripples.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
