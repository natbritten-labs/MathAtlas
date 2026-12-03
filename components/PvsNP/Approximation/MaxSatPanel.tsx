'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { formatClause, mulberry32, randomKCnf, type Formula } from '@/lib/complexity/cnf';
import { countSatisfied, derandomise, maxSatisfiable, randomAssignmentHistogram, sevenEighthsFormula } from '@/lib/pnp/approximation';
import { INK, drawAxes, label, makePlot, useAnimationLoop, useCanvas } from '../shared/canvas';
import { grouped, percent } from './shared';

/**
 * MAX-3SAT. Lime histogram: clauses satisfied by 2,000 random assignments,
 * centred on 7/8. The sky marker is the conditional expectation as the
 * variables are fixed one at a time; it can only move right, and it ends on
 * an actual assignment.
 */

const VARIABLES = 12;
const CLAUSES = 40;
const SAMPLES = 2000;

type ClauseState = 'satisfied' | 'dead' | 'pending';

function clauseState(clause: number[], fixed: ReadonlyArray<boolean | null>): ClauseState {
  let open = false;
  for (const lit of clause) {
    const value = fixed[Math.abs(lit) - 1];
    if (value === null) open = true;
    else if (value === lit > 0) return 'satisfied';
  }
  return open ? 'pending' : 'dead';
}

export function MaxSatPanel() {
  const [seed, setSeed] = useState(11);
  const [worst, setWorst] = useState(false);
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);

  const formula: Formula = useMemo(
    () => (worst ? sevenEighthsFormula(VARIABLES / 3) : randomKCnf(VARIABLES, CLAUSES, 3, mulberry32(seed))),
    [seed, worst],
  );
  const m = formula.clauses.length;
  const histogram = useMemo(() => randomAssignmentHistogram(formula, SAMPLES, mulberry32(seed + 1000)), [formula, seed]);
  const mean = histogram.reduce((total, count, satisfied) => total + count * satisfied, 0) / SAMPLES;
  const trace = useMemo(() => derandomise(formula), [formula]);
  const maximum = useMemo(() => maxSatisfiable(formula), [formula]);
  const achieved = countSatisfied(formula, trace.bits);

  const fixed: Array<boolean | null> = Array.from({ length: VARIABLES }, (_, v) => (v < step ? trace.steps[v].value : null));
  const expected = step === 0 ? trace.start : trace.steps[step - 1].expected;
  const next = step < VARIABLES ? trace.steps[step] : null;
  const states = formula.clauses.map((clause) => clauseState(clause, fixed));
  const count = (state: ClauseState) => states.filter((s) => s === state).length;

  const clock = useRef(0);
  useAnimationLoop((dt) => {
    clock.current += dt;
    if (clock.current < 0.7) return;
    clock.current = 0;
    setStep(Math.min(VARIABLES, step + 1));
    if (step + 1 >= VARIABLES) setPlaying(false);
  }, playing);

  const reset = (nextWorst: boolean, nextSeed: number) => {
    setWorst(nextWorst);
    setSeed(nextSeed);
    setStep(0);
    setPlaying(false);
  };

  const lo = Math.floor(m * 0.65);
  const canvasRef = useCanvas(
    (ctx, width, height) => {
      const tallest = Math.max(...histogram);
      const plot = makePlot(width, height, [lo - 0.5, m + 0.5], [0, tallest * 1.25], { left: 46, right: 14, top: 30, bottom: 38 });
      const ticks: number[] = [];
      for (let c = lo; c <= m; c += 2) ticks.push(c);
      drawAxes(ctx, plot, ticks, [0, Math.round(tallest / 2), tallest], {
        xLabel: `clauses satisfied, out of ${m}`,
        yLabel: 'random assignments',
      });
      const barWidth = plot.x(1) - plot.x(0);
      histogram.forEach((value, c) => {
        if (!value || c < lo) return;
        ctx.fillStyle = INK.coin;
        ctx.globalAlpha = 0.75;
        ctx.fillRect(plot.x(c) - barWidth / 2 + 1, plot.y(value), barWidth - 2, plot.y(0) - plot.y(value));
        ctx.globalAlpha = 1;
      });
      const marker = (x: number, colour: string, text: string, row: number, dash: number[] = []) => {
        ctx.strokeStyle = colour;
        ctx.lineWidth = 2;
        ctx.setLineDash(dash);
        ctx.beginPath();
        ctx.moveTo(plot.x(x), plot.top);
        ctx.lineTo(plot.x(x), plot.top + plot.height);
        ctx.stroke();
        ctx.setLineDash([]);
        const right = plot.x(x) > plot.left + plot.width * 0.6;
        label(ctx, text, plot.x(x) + (right ? -6 : 6), plot.top + 10 + 16 * row, colour, right ? 'right' : 'left');
      };
      marker((7 / 8) * m, INK.text, `7/8 of ${m} = ${((7 / 8) * m).toFixed(m % 8 ? 1 : 0)}`, 0, [5, 4]);
      marker(maximum.best, INK.hard, `true maximum ${maximum.best}`, 1);
      marker(expected, INK.easy, `expected now ${expected.toFixed(2)}`, 2);
    },
    [histogram, maximum, expected, m, lo],
  );

  const chip = (state: ClauseState) =>
    state === 'satisfied'
      ? { background: INK.yesSoft, color: INK.yes, borderColor: 'rgba(52, 211, 153, 0.5)' }
      : state === 'dead'
        ? { background: INK.hardSoft, color: INK.hard, borderColor: 'rgba(251, 113, 133, 0.5)' }
        : { background: 'transparent', color: INK.dim, borderColor: 'rgba(148, 163, 184, 0.3)' };

  return (
    <>
      <div style={{ background: INK.background }}>
        <canvas
          ref={canvasRef}
          className="block h-[280px] w-full"
          role="img"
          aria-label={`Histogram of clauses satisfied by ${grouped(SAMPLES)} random assignments, mean ${mean.toFixed(2)} of ${m}. Conditional expectation now ${expected.toFixed(2)}; true maximum ${maximum.best}.`}
        />
        <div className="space-y-3 px-4 pb-4">
          <div className="flex flex-wrap gap-1.5" role="list" aria-label="Variables">
            {Array.from({ length: VARIABLES }, (_, v) => {
              const value = fixed[v];
              const isNext = v === step;
              return (
                <div
                  key={v}
                  role="listitem"
                  className="rounded-md border px-2 py-1 text-center font-mono text-xs"
                  style={{
                    borderColor: isNext ? INK.accent : 'rgba(148, 163, 184, 0.3)',
                    background: value === null ? 'transparent' : INK.easySoft,
                    color: value === null ? INK.dim : INK.text,
                    boxShadow: isNext ? `0 0 0 1px ${INK.accent}` : undefined,
                  }}
                >
                  x<sub>{v + 1}</sub> = {value === null ? '?' : value ? '1' : '0'}
                </div>
              );
            })}
          </div>
          <div className="flex max-h-32 flex-wrap gap-1 overflow-y-auto" role="list" aria-label="Clauses">
            {formula.clauses.map((clause, i) => (
              <span key={i} role="listitem" className="rounded border px-1.5 py-0.5 font-mono text-[11px]" style={chip(states[i])}>
                {formatClause(clause)}
              </span>
            ))}
          </div>
        </div>
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton
            primary
            onClick={() => {
              if (!playing && step >= VARIABLES) setStep(0);
              clock.current = 0;
              setPlaying(!playing);
            }}
          >
            {playing ? 'Pause' : 'Fix the variables one by one'}
          </ActionButton>
          <ActionButton
            onClick={() => {
              setPlaying(false);
              setStep(step >= VARIABLES ? 0 : step + 1);
            }}
          >
            Step
          </ActionButton>
          <ActionButton
            onClick={() => {
              setPlaying(false);
              setStep(0);
            }}
          >
            Reset
          </ActionButton>
          <ActionButton onClick={() => reset(false, seed + 1)}>New instance</ActionButton>
          <ActionButton onClick={() => reset(true, seed)}>Worst case</ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${mean.toFixed(2)} = ${percent(mean / m)}`} label={`mean over ${grouped(SAMPLES)} random assignments`} tone="emerald" />
          <DemoStat value={expected.toFixed(2)} label={`expected count with ${step} of ${VARIABLES} variables fixed`} tone="cyan" />
          <DemoStat value={`${achieved} = ${percent(achieved / m)}`} label="clauses the finished assignment satisfies" tone="cyan" />
          <DemoStat value={`${maximum.best} = ${percent(maximum.best / m)}`} label={`true maximum, over all ${grouped(2 ** VARIABLES)} assignments`} tone="rose" />
        </div>
        <DemoCallout tone="cyan">
          {next ? (
            <>
              Next is x<sub>{next.variable}</sub>. If it is 1 the expected count becomes {next.ifTrue.toFixed(2)}; if 0,{' '}
              {next.ifFalse.toFixed(2)}. Their average is the current {expected.toFixed(2)}, so one of them is at least
              that: choose {next.value ? '1' : '0'}. So far {count('satisfied')} clauses are certainly satisfied and{' '}
              {count('dead')} certainly lost.
            </>
          ) : (
            <>
              Every variable is fixed, so nothing is left to chance: the expectation {expected.toFixed(0)} is now the
              actual count. It started at 7/8 of {m} and never fell, so the assignment satisfies at least 7/8 of the
              clauses, with no coins flipped.{' '}
              {achieved === maximum.best ? 'Here it also reaches the true maximum.' : `The true maximum is ${maximum.best}.`}
            </>
          )}
        </DemoCallout>
        <DemoNote>
          {worst
            ? `Worst case: all 8 sign patterns on each of ${VARIABLES / 3} separate triples of variables. Every assignment falsifies exactly one clause per triple, so nothing beats 7/8 and the histogram is a single bar.`
            : `A random formula with ${VARIABLES} variables and ${CLAUSES} clauses, each on three different variables.`}{' '}
          Lime: random assignments (coins). Sky: the conditional expectation and the variables fixed so far. Rose: the
          true maximum, found by trying every assignment. Clauses turn emerald once a fixed variable satisfies them and
          rose once all three of their variables are fixed the wrong way. A clause fails a random assignment with
          probability 1/8, which is where 7/8 comes from.
        </DemoNote>
      </DemoControls>
    </>
  );
}
