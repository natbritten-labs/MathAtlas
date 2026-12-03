'use client';

import React, { useMemo, useRef, useState } from 'react';
import {
  ActionButton,
  DemoCallout,
  DemoControls,
  DemoFrame,
  DemoNote,
  DemoStat,
  OptionGroup,
} from '@/components/shared/DemoControls';
import { mulberry32 } from '@/lib/complexity/cnf';
import {
  MULTIPLES_TRIED,
  SHOR_MODULI,
  baseVerdicts,
  combSpectrum,
  extractFactors,
  gcd,
  modPow,
  readPeriod,
  recoveryProbability,
  registerSize,
  sampleIndex,
} from '@/lib/pnp/quantum';
import { INK, disc, label, useCanvas } from '../shared/canvas';
import { ShorScaling } from './ShorScaling';
import { grouped, percent } from './shared';

/**
 * Shor's algorithm in three stages: the periodic sequence aˣ mod N; the
 * simulated quantum part (a comb of spacing r and its Fourier transform,
 * which is measured); and the classical post-processing (continued fractions,
 * then two gcds).
 */

type Stage = 1 | 2 | 3;

const STAGES = [
  { value: 1 as const, label: '1 · The period' },
  { value: 2 as const, label: '2 · Quantum part' },
  { value: 3 as const, label: '3 · Fractions' },
];

const MODULI = SHOR_MODULI.map((n) => ({ value: n as number, label: String(n) }));
const MAX_RUNS = 2000;

interface Run {
  y: number;
  /** Where the comb starts: the value of x₀ left by measuring the second register. */
  offset: number;
}

function drawRun(spectrum: Float64Array, period: number, rng: () => number): Run {
  return { offset: Math.floor(rng() * period), y: sampleIndex(spectrum, rng()) };
}

export function ShorPeriodFinding() {
  const [modulus, setModulus] = useState(21);
  const [base, setBase] = useState(2);
  const [stage, setStage] = useState<Stage>(1);
  const [extra, setExtra] = useState<Run[]>([]);
  const coins = useRef(mulberry32(2024));

  const verdicts = useMemo(() => baseVerdicts(modulus), [modulus]);
  const verdict = verdicts.find((v) => v.base === base) ?? verdicts[0];
  const period = verdict.period;
  const size = registerSize(modulus);
  const registerQubits = Math.round(Math.log2(size));
  const spectrum = useMemo(() => combSpectrum(size, period, 0), [size, period]);
  const exact = useMemo(() => recoveryProbability(modulus, verdict.base, spectrum), [modulus, verdict.base, spectrum]);
  const first = useMemo(() => drawRun(spectrum, period, mulberry32(modulus * 1000 + verdict.base)), [spectrum, period, modulus, verdict.base]);
  const runs = useMemo(() => [first, ...extra], [first, extra]);
  const latest = runs[runs.length - 1];
  const reading = useMemo(() => readPeriod(latest.y, size, modulus, verdict.base), [latest, size, modulus, verdict.base]);
  const recovered = useMemo(
    () => runs.reduce((count, run) => count + (readPeriod(run.y, size, modulus, verdict.base).period === period ? 1 : 0), 0),
    [runs, size, modulus, verdict.base, period],
  );
  const works = verdicts.filter((v) => v.outcome.kind === 'factors').length;
  const outcome = reading.period === null ? null : extractFactors(modulus, verdict.base, reading.period);

  const sequence = useMemo(() => {
    const length = Math.min(96, Math.max(24, 3 * period + 1));
    const values: number[] = [];
    let value = 1;
    for (let x = 0; x < length; x++) {
      values.push(value);
      value = (value * verdict.base) % modulus;
    }
    return values;
  }, [period, verdict.base, modulus]);

  const choose = (nextModulus: number, nextBase: number) => {
    setModulus(nextModulus);
    setBase(nextBase);
    setExtra([]);
  };

  const measure = (count: number) => {
    const fresh: Run[] = [];
    for (let i = 0; i < count; i++) fresh.push(drawRun(spectrum, period, coins.current));
    setExtra((previous) => [...previous, ...fresh].slice(-(MAX_RUNS - 1)));
    if (stage === 1) setStage(2);
  };

  const canvasRef = useCanvas(
    (ctx, width, height) => {
      const left = 40;
      const right = 12;
      const plotW = Math.max(1, width - left - right);

      if (stage === 1) {
        const top = 26;
        const bottom = height - 40;
        const xOf = (x: number) => left + (x / (sequence.length - 1)) * plotW;
        const yOf = (v: number) => bottom - (v / modulus) * (bottom - top);
        ctx.strokeStyle = INK.grid;
        ctx.lineWidth = 1;
        ctx.strokeRect(left, top, plotW, bottom - top);
        for (let x = 0; x < sequence.length; x += period) {
          ctx.strokeStyle = INK.open;
          ctx.setLineDash([3, 4]);
          ctx.beginPath();
          ctx.moveTo(xOf(x), top);
          ctx.lineTo(xOf(x), bottom);
          ctx.stroke();
          ctx.setLineDash([]);
          label(ctx, String(x), xOf(x), bottom + 12, INK.dim, 'center');
        }
        ctx.strokeStyle = INK.accentSoft;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        sequence.forEach((v, x) => (x === 0 ? ctx.moveTo(xOf(x), yOf(v)) : ctx.lineTo(xOf(x), yOf(v))));
        ctx.stroke();
        sequence.forEach((v, x) => disc(ctx, xOf(x), yOf(v), v === 1 ? 5 : 3, v === 1 ? INK.yes : x < period ? INK.witness : INK.accent));
        ctx.strokeStyle = INK.witness;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(xOf(0), top - 8);
        ctx.lineTo(xOf(period), top - 8);
        ctx.moveTo(xOf(0), top - 12);
        ctx.lineTo(xOf(0), top - 4);
        ctx.moveTo(xOf(period), top - 12);
        ctx.lineTo(xOf(period), top - 4);
        ctx.stroke();
        label(ctx, `one period: r = ${period}`, xOf(period) + 8, top - 8, INK.witness);
        label(ctx, String(modulus), left - 6, top, INK.dim, 'right');
        label(ctx, '1', left - 6, yOf(1), INK.yes, 'right');
        label(ctx, `x (the exponent); height is ${verdict.base}^x mod ${modulus}`, left + plotW / 2, height - 10, INK.dim, 'center');
        return;
      }

      // Stage 2 and 3. Top: the comb in the first register.
      const combTop = 26;
      const combBottom = 96;
      const windowSize = Math.min(size, Math.max(48, 10 * period));
      const xComb = (x: number) => left + (x / windowSize) * plotW;
      ctx.strokeStyle = INK.axis;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(left, combBottom);
      ctx.lineTo(left + plotW, combBottom);
      ctx.stroke();
      ctx.strokeStyle = INK.accent;
      ctx.lineWidth = 2;
      for (let x = latest.offset; x < windowSize; x += period) {
        ctx.beginPath();
        ctx.moveTo(xComb(x), combBottom);
        ctx.lineTo(xComb(x), combTop + 8);
        ctx.stroke();
        disc(ctx, xComb(x), combTop + 8, 2.5, INK.accent);
      }
      label(
        ctx,
        `first register: a tooth every r = ${period}, starting at ${latest.offset} (showing ${windowSize} of ${grouped(size)} values)`,
        left,
        11,
        INK.dim,
      );
      label(ctx, '0', left, combBottom + 11, INK.dim, 'center');
      label(ctx, String(windowSize), left + plotW, combBottom + 11, INK.dim, 'right');

      // Bottom: the distribution after the Fourier transform, and what was measured.
      const axis = height - 96;
      const up = axis - 138;
      const down = 54;
      const cols = Math.min(size, Math.floor(plotW));
      const predicted = new Float64Array(cols);
      const seen = new Float64Array(cols);
      for (let y = 0; y < size; y++) predicted[Math.min(cols - 1, Math.floor((y * cols) / size))] += spectrum[y];
      for (const run of runs) seen[Math.min(cols - 1, Math.floor((run.y * cols) / size))] += 1 / runs.length;
      let peak = 0;
      for (let c = 0; c < cols; c++) peak = Math.max(peak, predicted[c]);
      const cw = plotW / cols;
      for (let c = 0; c < cols; c++) {
        const x = left + c * cw;
        const w = Math.max(1, cw - (cw > 3 ? 1 : 0));
        if (predicted[c] > 0) {
          const h = Math.max(predicted[c] > 1e-4 ? 1 : 0, (predicted[c] / peak) * (axis - up));
          ctx.fillStyle = INK.accent;
          ctx.fillRect(x, axis - h, w, h);
        }
        if (seen[c] > 0) {
          const h = Math.max(1.5, Math.min(1, seen[c] / peak) * down);
          ctx.fillStyle = INK.coin;
          ctx.fillRect(x, axis + 1, w, h);
        }
      }
      ctx.strokeStyle = INK.axis;
      ctx.beginPath();
      ctx.moveTo(left, axis);
      ctx.lineTo(left + plotW, axis);
      ctx.stroke();
      const xSpec = (y: number) => left + (y / size) * plotW;
      const everyLabel = Math.ceil(period / Math.max(2, Math.floor(plotW / 38)));
      for (let j = 0; j < period; j++) {
        const x = xSpec((j * size) / period);
        ctx.strokeStyle = INK.open;
        ctx.beginPath();
        ctx.moveTo(x, axis + down + 4);
        ctx.lineTo(x, axis + down + 10);
        ctx.stroke();
        if (j % everyLabel === 0) label(ctx, `${j}/${period}`, x, axis + down + 20, INK.dim, j === 0 ? 'left' : 'center');
      }
      const lx = xSpec(latest.y);
      ctx.fillStyle = INK.coin;
      ctx.beginPath();
      ctx.moveTo(lx, up - 2);
      ctx.lineTo(lx - 6, up - 13);
      ctx.lineTo(lx + 6, up - 13);
      ctx.closePath();
      ctx.fill();
      const flip = lx > left + plotW - 110;
      label(ctx, `measured y = ${grouped(latest.y)}`, lx + (flip ? -10 : 10), up - 9, INK.coin, flip ? 'right' : 'left');
      label(ctx, 'after the Fourier transform: chance of each outcome y', left, up - 28, INK.dim);
      label(ctx, `y / Q, with marks at multiples of 1/${period}`, left + plotW / 2, height - 9, INK.dim, 'center');
      label(ctx, 'runs', left - 6, axis + 14, INK.coin, 'right');
    },
    [stage, sequence, modulus, verdict.base, period, size, spectrum, runs, latest],
  );

  const a = verdict.base;
  const failing = verdict.outcome.kind !== 'factors';

  let finale: React.ReactNode;
  if (reading.period === null) {
    finale = (
      <>
        {latest.y === 0 ? (
          <>The measurement gave y = 0, which is 0/r for every r and says nothing.</>
        ) : (
          <>
            The denominator {reading.candidate} does not work, and neither do its first {MULTIPLES_TRIED} multiples below
            N: this y was not close enough to a peak, or the fraction lost too large a common factor.
          </>
        )}{' '}
        Nothing is lost but one run. Run the quantum part again.
      </>
    );
  } else if (outcome?.kind === 'factors') {
    finale = (
      <>
        The period {reading.period} is even, and {a}
        <sup>{reading.period / 2}</sup> ≡ {outcome.half} (mod {modulus}), which is not −1. So gcd({outcome.half} − 1,{' '}
        {modulus}) = {gcd(outcome.half - 1, modulus)} and gcd({outcome.half} + 1, {modulus}) ={' '}
        {gcd(outcome.half + 1, modulus)}:{' '}
        <strong>
          {modulus} = {outcome.factors[0]} × {outcome.factors[1]}
        </strong>
        .
      </>
    );
  } else if (outcome?.kind === 'odd-period') {
    finale = (
      <>
        The period {reading.period} is odd, so there is no half-way power {a}
        <sup>r/2</sup> to use. This base fails; the algorithm picks another base and starts again.
      </>
    );
  } else if (outcome?.kind === 'minus-one') {
    finale = (
      <>
        The period {reading.period} is even, but {a}
        <sup>{reading.period / 2}</sup> ≡ {outcome.half} ≡ −1 (mod {modulus}). Then gcd({a}
        <sup>r/2</sup> + 1, N) is N itself and the other gcd is 1: no information. This base fails; the algorithm picks
        another base and starts again.
      </>
    );
  } else {
    finale = (
      <>
        The exponent {reading.period} does send {a} to 1, but it is a multiple of the true period, and its half-way power
        is 1, which gives nothing. Run the quantum part again.
      </>
    );
  }

  return (
    <DemoFrame>
      <div style={{ background: INK.background }}>
        <canvas
          ref={canvasRef}
          className="block w-full"
          style={{ height: stage === 1 ? 280 : 400 }}
          role="img"
          aria-label={
            stage === 1
              ? `The powers of ${a} modulo ${modulus} repeat with period ${period}.`
              : `A comb of spacing ${period} in a register of ${size} values, and the probability of each outcome after the Fourier transform: ${period} peaks at multiples of ${size} divided by ${period}. The latest measurement is y = ${latest.y}.`
          }
        />
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <OptionGroup aria-label="Stage of the algorithm" options={STAGES} value={stage} onValueChange={setStage} />
          <ActionButton primary disabled={stage === 3} onClick={() => setStage(stage === 1 ? 2 : 3)}>
            Next stage
          </ActionButton>
        </div>
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs text-muted-foreground">Number to factor, N</span>
            <OptionGroup
              aria-label="Number to factor"
              options={MODULI}
              value={modulus}
              onValueChange={(value) => choose(value, 2)}
            />
          </div>
          <div className="text-xs text-muted-foreground">
            Base a: every number from 2 to N − 1 with no factor in common with N. Green bases lead to the factors; red
            ones do not.
          </div>
          <div className="flex flex-wrap gap-1" role="group" aria-label="Base a">
            {verdicts.map((v) => (
              <button
                key={v.base}
                type="button"
                onClick={() => choose(modulus, v.base)}
                aria-pressed={v.base === a}
                aria-label={`base ${v.base}, period ${v.period}, ${v.outcome.kind === 'factors' ? 'works' : 'fails'}`}
                className={`h-7 min-w-7 rounded border px-1 font-mono text-[11px] tabular-nums ${
                  v.outcome.kind === 'factors' ? 'border-emerald-500/50 bg-emerald-500/15' : 'border-rose-500/50 bg-rose-500/15'
                } ${v.base === a ? 'ring-2 ring-primary ring-offset-1 ring-offset-background' : ''}`}
              >
                {v.base}
              </button>
            ))}
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton tone="emerald" onClick={() => measure(1)}>
            Run the quantum part once
          </ActionButton>
          <ActionButton onClick={() => measure(200)}>Run it 200 times</ActionButton>
          <ActionButton onClick={() => setExtra([])} disabled={extra.length === 0}>
            Clear the tally
          </ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`r = ${period}`} label={`the period of the powers of ${a} modulo ${modulus}`} tone="amber" />
          <DemoStat value={`Q = ${grouped(size)}`} label={`register size: ${registerQubits} qubits, the least power of two that is at least N²`} tone="indigo" />
          <DemoStat
            value={`${grouped(recovered)} of ${grouped(runs.length)}`}
            label={`runs whose measurement gave back r (expected ${percent(exact)} of the time)`}
            tone="emerald"
          />
          <DemoStat value={`${works} of ${verdicts.length}`} label={`bases that lead to the factors of ${modulus}`} tone={failing ? 'rose' : 'emerald'} />
        </div>

        {stage === 1 && (
          <DemoCallout tone="indigo">
            Multiply by {a} over and over, keeping only the remainder on division by {modulus}, and the values come back
            to 1 after r = {period} steps and repeat for ever. Knowing r is enough to factor N, as stage 3 shows. Here r
            was found by walking along the sequence, which for a number of hundreds of digits would take longer than
            the age of the universe. Finding the period is the one job handed to the quantum computer.
          </DemoCallout>
        )}
        {stage === 2 && (
          <DemoCallout tone="indigo">
            The first register holds every x from 0 to Q − 1 at once; the second holds {a}
            <sup>x</sup> mod {modulus}. Measuring the second leaves the first in a comb: only the x that gave that value,
            spaced r = {period} apart. Its starting point is random and useless. The Fourier transform throws the
            starting point away and keeps the spacing: the probability piles up{' '}
            {size % period === 0 ? 'exactly on' : 'next to'} the {period} multiples of Q/r. The lime bars below the axis
            are the measurements so far.
          </DemoCallout>
        )}
        {stage === 3 && (
          <div className="space-y-3">
            <div className="text-sm">
              The latest measurement is y = {grouped(latest.y)}, so y/Q = {latest.y}/{size} ≈ {(latest.y / size).toFixed(5)}.
              This should be close to some j/r with r below {modulus}. The continued fraction of y/Q lists its best
              approximations by fractions with small denominators:
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[320px] border-collapse text-left font-mono text-xs tabular-nums">
                <thead>
                  <tr className="text-muted-foreground">
                    <th className="border-b p-1.5 font-normal">quotient</th>
                    <th className="border-b p-1.5 font-normal">convergent</th>
                    <th className="border-b p-1.5 font-normal">value</th>
                    <th className="border-b p-1.5 font-normal">denominator below N?</th>
                  </tr>
                </thead>
                <tbody>
                  {reading.convergents.map((c, i) => (
                    <tr key={i} className={i === reading.chosen ? 'bg-amber-500/15' : ''}>
                      <td className="border-b p-1.5">{c.quotient}</td>
                      <td className="border-b p-1.5">
                        {c.numerator}/{c.denominator}
                      </td>
                      <td className="border-b p-1.5">{(c.numerator / c.denominator).toFixed(5)}</td>
                      <td className="border-b p-1.5">
                        {c.denominator < modulus ? (i === reading.chosen ? 'yes: the last one, so use it' : 'yes') : 'no'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {reading.candidate !== null && reading.period !== null && (
              <div className="text-sm">
                The denominator is {reading.candidate}.{' '}
                {reading.multiple === 1 ? (
                  <>
                    Check it: {a}
                    <sup>{reading.candidate}</sup> mod {modulus} = 1, so the period is {reading.period}.
                  </>
                ) : (
                  <>
                    {a}
                    <sup>{reading.candidate}</sup> mod {modulus} = {modPow(a, reading.candidate, modulus)}, not 1: the
                    fraction j/r was not in lowest terms and lost a common factor. Trying small multiples, {a}
                    <sup>{reading.period}</sup> mod {modulus} = 1, so the period is {reading.multiple} × {reading.candidate}{' '}
                    = {reading.period}.
                  </>
                )}
              </div>
            )}
            <DemoCallout tone={outcome?.kind === 'factors' ? 'emerald' : 'rose'}>{finale}</DemoCallout>
          </div>
        )}
        <DemoNote>
          Stage 1: amber dots are the first period, green dots the returns to 1. Stage 2: indigo is the simulated quantum
          state (the comb, then the chance of each outcome), lime is what measurements returned. The quantum part is
          simulated by a classical Fourier transform over all Q = {grouped(size)} amplitudes, which is exactly the
          exponential cost a quantum computer avoids. Numbers this small can be factored in your head; the real target
          has hundreds of digits, where the register would need thousands of reliable qubits.
        </DemoNote>
      </DemoControls>
      <ShorScaling />
    </DemoFrame>
  );
}
