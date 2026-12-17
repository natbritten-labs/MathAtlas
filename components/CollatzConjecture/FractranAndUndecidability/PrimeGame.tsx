'use client';

import React, { useCallback, useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { PRIMEGAME, advanceRun, parseInput, parseProgram, startRun, stateText, type Run } from '@/lib/collatz/fractran';
import { usePausableRun } from '@/components/CollatzConjecture/shared/usePausableRun';
import { Axes, FONT, PixelSvg, linear, niceTicks, superscript } from '../shared/chart';
import { INK } from '../shared/palette';

/**
 * Conway's PRIMEGAME running live from 2. Fourteen fractions; at each step multiply by the first
 * one that gives a whole number. The powers of 2 that appear are exactly 2^p for the primes p, in
 * increasing order. States are exponent vectors, so the run never builds huge numbers; it runs in
 * slices between frames, pauses off screen and stops at 200 million steps.
 */

const PROGRAM = (() => {
  const p = parseProgram(PRIMEGAME);
  if (!p.ok) throw new Error(p.error);
  return p.value;
})();
const FRACTIONS = PRIMEGAME.split(', ');
const MAX_STEPS = 200_000_000;
const CHUNK = 20_000;

function freshRun(): Run {
  const input = parseInput('2', PROGRAM);
  if (!input.ok) throw new Error(input.error);
  return startRun(PROGRAM, input.value);
}

export function PrimeGame() {
  const ref = useRef<HTMLDivElement>(null);
  const [paused, setPaused] = useState(true);
  const [generation, setGeneration] = useState(0);
  const start = useMemo(() => {
    void generation;
    return freshRun();
  }, [generation]);
  const advance = useCallback((r: Run) => advanceRun(PROGRAM, r, CHUNK, { maxSteps: MAX_STEPS }), []);
  const running = useCallback((r: Run) => !paused && !r.halted && r.steps < MAX_STEPS, [paused]);
  const run = usePausableRun(ref, start, advance, running);
  const [, force] = useState(0);

  const primes = run.powersOfTwo.map(([, e]) => e);
  const last = run.powersOfTwo[run.powersOfTwo.length - 1];
  const stepOnce = () => {
    advanceRun(PROGRAM, run, 1);
    force((f) => f + 1);
  };

  const callout =
    run.steps === 0
      ? 'Start at 2 and press Run. Each step multiplies by the first fraction in the list that gives a whole number. Watch for powers of 2.'
      : primes.length === 0
        ? `After ${run.steps} steps no power of 2 yet: the first, 2² = 4, appears at step 19.`
        : `${run.steps.toLocaleString('en-US')} steps so far. The powers of 2 that have appeared are 2 to the ${primes.slice(-12).join(', ')}${primes.length > 12 ? ' (latest twelve)' : ''}: exactly the primes, in order, with nothing in between. ${
            last ? `The prime ${last[1]} took until step ${last[0].toLocaleString('en-US')}; ` : ''
          }the gaps grow fast because the program tries every candidate divisor of every number, one at a time.`;

  return (
    <DemoFrame>
      <div ref={ref} className="space-y-3 p-3" style={{ background: INK.background, color: INK.text }}>
        <p className="font-mono text-xs leading-relaxed [overflow-wrap:anywhere]">
          {FRACTIONS.map((f, i) => (
            <span key={f} style={{ color: run.lastFraction === i ? INK.highlight : INK.dim }}>
              {f}
              {i < FRACTIONS.length - 1 ? ', ' : ''}
            </span>
          ))}
        </p>
        <p className="font-mono text-sm [overflow-wrap:anywhere]">
          <span style={{ color: INK.dim }}>n = </span>
          {stateText(PROGRAM, run.state)}
        </p>
        <PixelSvg height={(w) => Math.min(220, Math.max(160, w * 0.36))} label="The step at which each power 2^p appears, against p.">
          {(w, h) => {
            const box = { left: 46, right: w - 10, top: 12, bottom: h - 34 };
            const maxP = Math.max(10, ...primes);
            const maxLog = Math.max(2, ...run.powersOfTwo.map(([s]) => Math.log10(s)));
            const x = linear(0, maxP, box.left, box.right);
            const y = linear(1, Math.ceil(maxLog), box.bottom, box.top);
            return (
              <>
                <Axes
                  box={box}
                  x={x}
                  y={y}
                  xTicks={niceTicks(0, maxP, 5)}
                  yTicks={niceTicks(1, Math.ceil(maxLog), 4).filter((t) => Number.isInteger(t))}
                  formatY={(v) => `10${superscript(v)}`}
                  xLabel="prime p (the exponent of 2)"
                />
                {run.powersOfTwo.map(([s, e]) => (
                  <circle key={e} cx={x(e)} cy={y(Math.log10(s))} r={3} fill={INK.holds} />
                ))}
                {primes.length === 0 && (
                  <text x={(box.left + box.right) / 2} y={(box.top + box.bottom) / 2} fontSize={FONT.label} fill={INK.dim} textAnchor="middle">
                    no power of 2 yet
                  </text>
                )}
              </>
            );
          }}
        </PixelSvg>
      </div>
      <DemoControls>
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => setPaused((p) => !p)} disabled={run.steps >= MAX_STEPS}>
            {paused ? 'Run' : 'Pause'}
          </ActionButton>
          <ActionButton onClick={stepOnce} disabled={!paused}>
            One step
          </ActionButton>
          <ActionButton
            onClick={() => {
              setPaused(true);
              setGeneration((g) => g + 1);
            }}
          >
            Restart from 2
          </ActionButton>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          <DemoStat value={run.steps.toLocaleString('en-US')} label="Steps" />
          <DemoStat value={primes.length} label="Primes found" tone="emerald" />
          <DemoStat value={last ? `2${superscript(last[1])}` : '—'} label="Latest power of 2" />
        </div>
        <DemoCallout tone={primes.length ? 'emerald' : undefined}>{callout}</DemoCallout>
        <DemoNote>
          The state is stored as exponents of 2, 3, 5, 7, 11, 13, 17, 19, 23 and 29, which are the program’s registers. The run stops at{' '}
          {MAX_STEPS.toLocaleString('en-US')} steps and pauses while off screen. Step counts agree with OEIS A007547 (19, 69, 281, 710, …).
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
