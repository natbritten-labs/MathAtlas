'use client';

import React, { useMemo, useRef, useState } from 'react';
import {
  ActionButton,
  DemoCallout,
  DemoControls,
  DemoFrame,
  DemoNote,
  DemoStat,
  LabeledSlider,
  OptionGroup,
} from '@/components/shared/DemoControls';
import { mulberry32 } from '@/lib/complexity/cnf';
import {
  MAX_PRIME_DIGITS,
  MIN_PRIME_DIGITS,
  advancePollardRho,
  advanceTrialDivision,
  createPollardRho,
  createTrialDivision,
  factorByPollardRho,
  factorByTrialDivision,
  longMultiplication,
  multiplyLog10Ops,
  numberFieldSieveLog10Ops,
  pollardRhoLog10Ops,
  randomSemiprime,
  trialDivisionLog10Ops,
  type PollardRho,
  type TrialDivision,
} from '@/lib/pnp/crypto';
import { GROWTH, INK, disc, drawAxes, drawCurve, label, makePlot, useCanvas, useChunkedLoop } from '../shared/canvas';
import { DiscreteLogPanel } from './DiscreteLogPanel';
import { Num, OPS_PER_SECOND, UNIVERSE_LOG10_OPS, count, duration, fromLog10, timeForLog10Ops } from './shared';

/**
 * Panel 1: multiply two primes (easy), then try to get them back from the
 * product alone (hard) by trial division and by Pollard's rho, with honest
 * operation counts and a chart of how each grows. Panel 2 (DiscreteLogPanel)
 * tells the same story for modular exponentiation and discrete logarithms.
 */

/** Each search is cut off after this much computing time. */
const CAP_MS = 3000;
const RSA_DIGITS = 617;
const RHO_COLOR = '#f472b6';
/** Sizes factored before the reader touches anything, so the chart starts with measurements on it. */
const BASELINE_DIGITS = [3, 4, 5];

type Zoom = 'near' | 'far';

interface Instance {
  p: bigint;
  q: bigint;
  n: bigint;
}

interface Point {
  /** log₁₀ N: the number of digits, as a real number. */
  x: number;
  trial: number | null;
  rho: number | null;
}

interface Job {
  instance: Instance;
  trial: TrialDivision;
  rho: PollardRho;
  trialMs: number;
  rhoMs: number;
  multiplyNs: number | null;
  recorded: boolean;
}

const instanceFor = (digits: number, seed: number): Instance => randomSemiprime(digits, mulberry32(seed * 101 + digits));
const digitsOf = (n: bigint) => Math.log10(Number(n));

function newJob(digits: number, seed: number): Job {
  const instance = instanceFor(digits, seed);
  return {
    instance,
    trial: createTrialDivision(instance.n),
    rho: createPollardRho(instance.n),
    trialMs: 0,
    rhoMs: 0,
    multiplyNs: null,
    recorded: false,
  };
}

const viewOf = (job: Job) => ({
  trialOps: job.trial.ops,
  rhoOps: job.rho.ops,
  trialMs: job.trialMs,
  rhoMs: job.rhoMs,
  trialFactor: job.trial.factor,
  rhoFactor: job.rho.factor,
  trialCapped: !job.trial.done && job.trialMs >= CAP_MS,
  rhoCapped: !job.rho.done && job.rhoMs >= CAP_MS,
  multiplyNs: job.multiplyNs,
});

const settled = (job: Job) => (job.trial.done || job.trialMs >= CAP_MS) && (job.rho.done || job.rhoMs >= CAP_MS);

function baselinePoints(): Point[] {
  return BASELINE_DIGITS.map((digits) => {
    const { n } = instanceFor(digits, 1);
    return { x: digitsOf(n), trial: factorByTrialDivision(n).ops, rho: factorByPollardRho(n).ops };
  });
}

const milliseconds = (ms: number) => duration(ms / 1000);

/** The working of a school multiplication, right-aligned. */
function MultiplicationGrid({ p, q }: { p: bigint; q: bigint }) {
  const work = longMultiplication(p, q);
  const width = work.product.toString().length + 2;
  const line = (text: string) => text.padStart(width, ' ');
  const rule = '─'.repeat(width);
  return (
    <div className="overflow-x-auto">
      <div className="inline-block whitespace-pre font-mono text-xs leading-5 tabular-nums" style={{ color: INK.dim }}>
        <div style={{ color: INK.witness }}>{line(p.toString())}</div>
        <div style={{ color: INK.witness }}>{line(`× ${q}`)}</div>
        <div>{rule}</div>
        {work.rows.map((row) => (
          <div key={row.shift}>{line(row.partial.toString() + ' '.repeat(row.shift))}</div>
        ))}
        <div>{rule}</div>
        <div style={{ color: INK.easy }}>{line(work.product.toString())}</div>
      </div>
    </div>
  );
}

export function OneWayStreet() {
  const [digits, setDigits] = useState(6);
  const [seed, setSeed] = useState(1);
  const [zoom, setZoom] = useState<Zoom>('near');

  const jobRef = useRef<Job | null>(null);
  if (jobRef.current === null) jobRef.current = newJob(digits, seed);
  const [view, setView] = useState(() => viewOf(newJob(digits, seed)));
  const [running, setRunning] = useState(true);
  const [finished, setFinished] = useState(false);
  const baseline = useMemo(baselinePoints, []);
  const [measured, setMeasured] = useState<Point[]>([]);

  const start = (nextDigits: number, nextSeed: number) => {
    const job = newJob(nextDigits, nextSeed);
    jobRef.current = job;
    setView(viewOf(job));
    setFinished(false);
    setRunning(true);
  };

  useChunkedLoop(
    (budgetMs) => {
      const job = jobRef.current;
      if (!job) return false;
      if (job.multiplyNs === null) {
        // One multiplication is too quick to time, so time twenty thousand.
        const { p, q } = job.instance;
        const repeats = 20000;
        const began = performance.now();
        let sink = BigInt(0);
        for (let i = 0; i < repeats; i++) sink = p * q;
        job.multiplyNs = sink === job.instance.n ? ((performance.now() - began) * 1e6) / repeats : 0;
      }
      const trialActive = !job.trial.done && job.trialMs < CAP_MS;
      const rhoActive = !job.rho.done && job.rhoMs < CAP_MS;
      const share = trialActive && rhoActive ? budgetMs / 2 : budgetMs;
      if (trialActive) {
        const began = performance.now();
        while (performance.now() - began < share && advanceTrialDivision(job.trial, 20000));
        job.trialMs += performance.now() - began;
      }
      if (rhoActive) {
        const began = performance.now();
        while (performance.now() - began < share && advancePollardRho(job.rho, 2048));
        job.rhoMs += performance.now() - began;
      }
      setView(viewOf(job));
      if (!settled(job)) return true;
      if (!job.recorded) {
        job.recorded = true;
        const point: Point = {
          x: digitsOf(job.instance.n),
          trial: job.trial.done ? job.trial.ops : null,
          rho: job.rho.done ? job.rho.ops : null,
        };
        setMeasured((points) => [...points.filter((other) => other.x !== point.x), point]);
      }
      return false;
    },
    running,
    {
      budgetMs: 12,
      onDone: () => {
        setRunning(false);
        setFinished(true);
      },
    },
  );

  const { p, q, n } = jobRef.current.instance;
  const x = digitsOf(n);
  const nDigits = n.toString().length;
  const points = useMemo(() => [...baseline, ...measured], [baseline, measured]);
  const reach = Math.max(...points.map((point) => point.x));
  const digitProducts = digits * digits;

  // What each search still needs. Trial division stops exactly at the smaller prime, which the demo knows.
  const trialTotal = (Number(p) - 1) / 2 + 1;
  const rhoTypical = 10 ** pollardRhoLog10Ops(x);
  const trialRate = view.trialMs > 0 ? (view.trialOps / view.trialMs) * 1000 : OPS_PER_SECOND;
  const rhoRate = view.rhoMs > 0 ? (view.rhoOps / view.rhoMs) * 1000 : OPS_PER_SECOND;

  const canvasRef = useCanvas(
    (ctx, width, height) => {
      const far = zoom === 'far';
      const xRange: [number, number] = far ? [0, 640] : [4, 42];
      const yMax = far ? 330 : 22;
      const plot = makePlot(width, height, xRange, [0, yMax], { left: 56, right: 14, top: 14, bottom: 40 });
      const narrow = width < 500;
      drawAxes(
        ctx,
        plot,
        far ? (narrow ? [0, 200, 400, 617] : [0, 100, 200, 300, 400, 500, 617]) : narrow ? [10, 20, 30, 40] : [5, 10, 15, 20, 25, 30, 35, 40],
        far ? [0, 100, 200, 300] : [0, 5, 10, 15, 20],
        {
          fmtY: (v) => (v === 0 ? '1' : `10^${v}`),
          xLabel: 'digits of N',
          yLabel: 'operations',
        },
      );

      const reference = (level: number, text: string) => {
        if (level > yMax) return;
        ctx.strokeStyle = INK.open;
        ctx.setLineDash([2, 4]);
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(plot.left, plot.y(level));
        ctx.lineTo(plot.left + plot.width, plot.y(level));
        ctx.stroke();
        ctx.setLineDash([]);
        label(ctx, text, plot.left + 6, plot.y(level) - 8, INK.dim);
      };
      if (far) reference(UNIVERSE_LOG10_OPS, 'age of the universe at a billion operations a second');
      else {
        reference(Math.log10(OPS_PER_SECOND), 'one second at a billion operations a second');
        reference(Math.log10(OPS_PER_SECOND * 365.25 * 86400), 'one year');
      }

      const sample = (f: (d: number) => number, from: number, to: number): [number, number][] => {
        const out: [number, number][] = [];
        for (let i = 0; i <= 160; i++) {
          const d = from + ((to - from) * i) / 160;
          out.push([d, f(d)]);
        }
        return out;
      };
      const split = Math.min(Math.max(reach, xRange[0]), xRange[1]);
      const series: Array<{ f: (d: number) => number; color: string; name: string; measuredTo: number }> = [
        { f: multiplyLog10Ops, color: INK.easy, name: 'multiplying', measuredTo: xRange[1] },
        { f: pollardRhoLog10Ops, color: RHO_COLOR, name: 'Pollard’s rho', measuredTo: split },
        { f: trialDivisionLog10Ops, color: INK.hard, name: 'trial division', measuredTo: split },
      ];
      if (far) {
        drawCurve(ctx, plot, sample(numberFieldSieveLog10Ops, 20, xRange[1]), GROWTH.subExponential, 1.5, [3, 3]);
        label(ctx, 'number field sieve (formula)', plot.x(600), plot.y(numberFieldSieveLog10Ops(600)) - 10, GROWTH.subExponential, 'right');
      }
      for (const s of series) {
        if (s.measuredTo > xRange[0]) drawCurve(ctx, plot, sample(s.f, Math.max(xRange[0], 2), s.measuredTo), s.color, 2.5);
        if (s.measuredTo < xRange[1]) drawCurve(ctx, plot, sample(s.f, s.measuredTo, xRange[1]), s.color, 2, [7, 5]);
        // Label each curve where it is still on the chart.
        let at = xRange[1];
        while (at > xRange[0] && s.f(at) > yMax * 0.94) at -= (xRange[1] - xRange[0]) / 200;
        const onRight = at > xRange[1] - (xRange[1] - xRange[0]) * 0.05;
        label(ctx, s.name, plot.x(at) - 6, plot.y(s.f(at)) - 10, s.color, 'right');
        if (!onRight && !far) label(ctx, 'leaves the chart', plot.x(at) + 6, plot.y(s.f(at)) + 4, INK.dim);
      }
      if (far) {
        const px = plot.x(RSA_DIGITS);
        ctx.strokeStyle = INK.accent;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(px, plot.top);
        ctx.lineTo(px, plot.top + plot.height);
        ctx.stroke();
        label(ctx, 'RSA-2048', px - 6, plot.top + 10, INK.text, 'right');
        label(ctx, 'dashed: extrapolation', plot.left + 8, plot.top + 10, INK.dim);
      } else {
        label(ctx, 'solid: measured range · dashed: extrapolation', plot.left + 8, plot.top + 10, INK.dim);
      }

      for (const point of points) {
        if (point.x < xRange[0] || point.x > xRange[1]) continue;
        if (point.trial) disc(ctx, plot.x(point.x), plot.y(Math.log10(point.trial)), far ? 2 : 3.5, INK.hard);
        if (point.rho) disc(ctx, plot.x(point.x), plot.y(Math.log10(point.rho)), far ? 2 : 3.5, RHO_COLOR);
      }
      // The instance on the bench: a marker, and its two counters climbing.
      const cx = plot.x(x);
      ctx.strokeStyle = INK.accentSoft;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(cx, plot.top);
      ctx.lineTo(cx, plot.top + plot.height);
      ctx.stroke();
      const ring = (ops: number, color: string) => {
        if (ops < 1) return;
        const cy = plot.y(Math.min(yMax, Math.log10(ops)));
        ctx.strokeStyle = color;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(cx, cy, far ? 3 : 6, 0, 2 * Math.PI);
        ctx.stroke();
      };
      ring(view.trialOps, INK.hard);
      ring(view.rhoOps, RHO_COLOR);
      disc(ctx, cx, plot.y(Math.log10(digitProducts)), far ? 2 : 4, INK.easy);
    },
    [zoom, points, reach, x, view.trialOps, view.rhoOps, digitProducts],
  );

  const searchStatus = (
    name: string,
    unit: string,
    ops: number,
    ms: number,
    factor: bigint | null,
    capped: boolean,
    total: number,
    totalWord: string,
    rate: number,
  ) => {
    if (factor !== null) {
      return (
        <>
          {name} found <Num value={factor} color={INK.witness} /> after {count(ops)} {unit} ({milliseconds(ms)}).
        </>
      );
    }
    if (capped) {
      return (
        <>
          {name} was stopped at the {CAP_MS / 1000}-second cap after {count(ops)} {unit}. {totalWord} about {count(total)}:{' '}
          {duration(total / rate)} at the speed measured here.
        </>
      );
    }
    return (
      <>
        {name}: {count(ops)} {unit} so far{running ? '…' : ' (paused).'}
      </>
    );
  };

  const rsaTrial = trialDivisionLog10Ops(RSA_DIGITS);
  const rsaRho = pollardRhoLog10Ops(RSA_DIGITS);
  const rsaSieve = numberFieldSieveLog10Ops(RSA_DIGITS);

  return (
    <DemoFrame>
      <div className="grid gap-4 p-4 md:grid-cols-2" style={{ background: INK.background, color: INK.text }}>
        <div>
          <div className="mb-2 text-xs font-semibold uppercase tracking-wide" style={{ color: INK.easy }}>
            Forwards: multiply
          </div>
          {digits <= 6 ? (
            <MultiplicationGrid p={p} q={q} />
          ) : (
            <div className="text-xs leading-5">
              <Num value={p} color={INK.witness} /> × <Num value={q} color={INK.witness} /> = <Num value={n} color={INK.easy} />
            </div>
          )}
          <div className="mt-2 text-xs" style={{ color: INK.dim }}>
            {digitProducts} single-digit multiplications by the school method
            {view.multiplyNs !== null && view.multiplyNs > 0 && <>; this machine took about {Math.max(1, Math.round(view.multiplyNs))} nanoseconds</>}
            .
          </div>
        </div>
        <div>
          <div className="mb-2 text-xs font-semibold uppercase tracking-wide" style={{ color: INK.hard }}>
            Backwards: factor
          </div>
          <div className="text-xs leading-5">
            N = <Num value={n} color={INK.easy} /> ({nDigits} digits) = <span style={{ color: INK.witness }}>?</span> ×{' '}
            <span style={{ color: INK.witness }}>?</span>
          </div>
          <div className="mt-2 space-y-2 text-xs leading-5" aria-live="polite">
            <div style={{ color: INK.hard }}>
              {searchStatus('Trial division', 'divisions', view.trialOps, view.trialMs, view.trialFactor, view.trialCapped, trialTotal, 'This N needs', trialRate)}
            </div>
            <div style={{ color: RHO_COLOR }}>
              {searchStatus('Pollard’s rho', 'operations', view.rhoOps, view.rhoMs, view.rhoFactor, view.rhoCapped, rhoTypical, 'A number this size typically needs', rhoRate)}
            </div>
          </div>
        </div>
      </div>
      <div style={{ background: INK.background }}>
        <canvas
          ref={canvasRef}
          className="block w-full"
          style={{ height: 320 }}
          role="img"
          aria-label={`Operations against the number of digits of N, on a log scale. Multiplying two primes grows slowly along the bottom; trial division grows like the square root of N and Pollard's rho like its fourth root, both straight lines climbing steeply. The current N has ${nDigits} digits.`}
        />
      </div>
      <DemoControls>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider
            label="Digits in each prime"
            value={digits}
            displayValue={`${digits} (N has ${nDigits})`}
            min={MIN_PRIME_DIGITS}
            max={MAX_PRIME_DIGITS}
            onValueChange={(value) => {
              setDigits(value);
              start(value, seed);
            }}
          />
          <div className="flex flex-wrap items-center gap-2">
            <ActionButton
              primary
              onClick={() => {
                setSeed(seed + 1);
                start(digits, seed + 1);
              }}
            >
              New primes
            </ActionButton>
            {running ? (
              <ActionButton onClick={() => setRunning(false)}>Stop</ActionButton>
            ) : (
              <ActionButton onClick={() => setRunning(true)} disabled={finished}>
                Resume
              </ActionButton>
            )}
          </div>
        </div>
        <OptionGroup<Zoom>
          aria-label="Range of the chart"
          value={zoom}
          onValueChange={setZoom}
          options={[
            { value: 'near', label: 'Up to 40 digits' },
            { value: 'far', label: `Out to RSA-2048 (${RSA_DIGITS} digits)` },
          ]}
        />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={count(digitProducts)} label="digit multiplications to compute N" tone="cyan" />
          <DemoStat
            value={view.trialFactor !== null ? count(view.trialOps) : `${count(view.trialOps)}…`}
            label={view.trialFactor !== null ? 'divisions for trial division to undo it' : 'divisions by trial division, not finished'}
            tone="rose"
          />
          <DemoStat
            value={view.rhoFactor !== null ? count(view.rhoOps) : `${count(view.rhoOps)}…`}
            label={view.rhoFactor !== null ? 'operations for Pollard’s rho to undo it' : 'operations by Pollard’s rho, not finished'}
            tone="rose"
          />
          <DemoStat value={fromLog10(rsaRho)} label={`operations rho would need at ${RSA_DIGITS} digits (extrapolated)`} tone="rose" />
        </div>
        <DemoCallout tone="indigo">
          Add one digit to each prime and multiplying costs a few more digit products, while trial division takes ten
          times as long and Pollard’s rho about three times as long. Extrapolating these two algorithms to a{' '}
          {RSA_DIGITS}-digit N gives {fromLog10(rsaTrial)} and {fromLog10(rsaRho)} operations: {timeForLog10Ops(rsaTrial)}{' '}
          and {timeForLog10Ops(rsaRho)} at a billion operations a second. The best algorithm known does far better,
          roughly {fromLog10(rsaSieve)} by its heuristic formula, which is still {timeForLog10Ops(rsaSieve)}. None of
          this proves that factoring is hard. It shows how these particular algorithms behave.
        </DemoCallout>
        <DemoNote>
          Sky: multiplying. Rose: trial division, which tries 2 and then every odd number, so it needs about √N / 2
          divisions. Pink: Pollard’s rho, about 2.5 × N<sup>1/4</sup> operations (three modular multiplications and a gcd per
          step). Dots are measured runs; amber marks the secret primes. The primes are random and pass a Miller–Rabin
          test. Each search is cut off after {CAP_MS / 1000} seconds of computing, which trial division reaches at
          around 9 digits per prime and Pollard’s rho at around 14.
        </DemoNote>
      </DemoControls>

      <DiscreteLogPanel />
    </DemoFrame>
  );
}
