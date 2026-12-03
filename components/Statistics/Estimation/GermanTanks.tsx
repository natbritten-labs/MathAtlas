'use client';

import React, { useMemo, useState } from 'react';
import {
  ActionButton,
  DemoCallout,
  DemoControls,
  DemoFrame,
  DemoNote,
  DemoStat,
  LabeledSlider,
} from '@/components/shared/DemoControls';
import {
  TANK_ESTIMATORS,
  addMoment,
  createMoments,
  drawSerials,
  summariseMoments,
  tankEstimates,
  tankTheory,
  type RunningMoments,
  type TankEstimator,
} from '@/lib/statistics/estimators';
import { mulberry32, sampleWithoutReplacement, type Rng } from '@/lib/statistics/random';
import { INK, SERIES, disc, label, useCanvas, useChunkedLoop } from '../shared/canvas';
import { count, fixed, signed } from './shared';

/**
 * Tanks carry serial numbers 1 … N. The reader sets N and captures tanks one
 * at a time; three estimators guess N from the serials in hand, and 5,000
 * repeat captures show how each estimator behaves around the truth.
 */

const HEIGHT = 446;
const BINS = 80;
const REPEATS = 5000;
const MAX_CAPTURED = 30;
const START_CAPTURED = 5;

const ESTIMATORS: Record<TankEstimator, { name: string; formula: string; colour: string }> = {
  mean: { name: 'Twice the mean, minus 1', formula: '2x̄ − 1', colour: SERIES[0] },
  max: { name: 'The largest serial', formula: 'm', colour: SERIES[1] },
  corrected: { name: 'Largest plus average gap', formula: 'm + m/k − 1', colour: SERIES[2] },
};

interface Sim {
  rng: Rng;
  moments: Record<TankEstimator, RunningMoments>;
  hist: Record<TankEstimator, Uint32Array>;
  reps: number;
}

function createSim(seed: number): Sim {
  return {
    rng: mulberry32(seed),
    moments: { mean: createMoments(), max: createMoments(), corrected: createMoments() },
    hist: { mean: new Uint32Array(BINS), max: new Uint32Array(BINS), corrected: new Uint32Array(BINS) },
    reps: 0,
  };
}

function withAlpha(hex: string, alpha: number): string {
  const v = parseInt(hex.slice(1), 16);
  return `rgba(${v >> 16}, ${(v >> 8) & 255}, ${v & 255}, ${alpha})`;
}

/** A small side-on tank centred at (x, y). */
function drawTank(ctx: CanvasRenderingContext2D, x: number, y: number, colour: string) {
  ctx.fillStyle = colour;
  ctx.fillRect(x - 7, y - 2, 14, 4);
  ctx.fillRect(x - 3.5, y - 6, 7, 4);
  ctx.fillRect(x + 3, y - 5, 8, 1.5);
  ctx.beginPath();
  ctx.roundRect(x - 8.5, y + 2, 17, 4, 2);
  ctx.fill();
}

export function GermanTanks() {
  const [N, setN] = useState(300);
  const [k, setK] = useState(START_CAPTURED);
  const [seed, setSeed] = useState(1);
  const [, setTick] = useState(0);

  // The order in which tanks fall into the reader's hands: a random ordering of 1 … N.
  const order = useMemo(() => {
    const all = Array.from({ length: N }, (_, i) => i + 1);
    return sampleWithoutReplacement(mulberry32(seed * 104729 + N), all, MAX_CAPTURED);
  }, [N, seed]);
  const captured = useMemo(() => order.slice(0, k), [order, k]);
  const estimates = useMemo(() => tankEstimates(captured), [captured]);
  const theory = useMemo(() => tankTheory(N, k), [N, k]);

  // Repeat captures of the same size from the same N; restarts when either changes.
  const sim = useMemo(() => createSim(seed * 7919 + 31 * k + N), [N, k, seed]);

  useChunkedLoop(
    (budgetMs) => {
      const start = performance.now();
      const stopAt = Math.min(REPEATS, sim.reps + 200);
      while (sim.reps < stopAt && performance.now() - start < budgetMs) {
        const est = tankEstimates(drawSerials(sim.rng, N, k));
        for (const key of TANK_ESTIMATORS) {
          addMoment(sim.moments[key], est[key]);
          const bin = Math.floor((est[key] / (2 * N)) * BINS);
          if (bin >= 0 && bin < BINS) sim.hist[key][bin]++;
        }
        sim.reps++;
      }
      setTick((t) => t + 1);
      return sim.reps < REPEATS;
    },
    sim.reps < REPEATS,
    { budgetMs: 8 },
  );

  const m = estimates.max;
  const newest = captured[captured.length - 1];

  const canvasRef = useCanvas(
    (ctx, width) => {
      const left = 12;
      const right = width - 12;
      const x = (v: number) => left + (v / (2 * N)) * (right - left);
      const histTop = (j: number) => 172 + j * 80;
      const histBase = (j: number) => histTop(j) + 68;

      // --- the production run: every serial from 1 to N ---
      const lineY = 66;
      label(ctx, `Every tank made: serials 1 … ${count(N)}`, left, 12, INK.text);
      ctx.fillStyle = 'rgba(148, 163, 184, 0.16)';
      ctx.fillRect(x(0.5), lineY - 6, x(N + 0.5) - x(0.5), 12);
      const spacing = (right - left) / (2 * N);
      if (spacing >= 2.5) {
        ctx.fillStyle = 'rgba(148, 163, 184, 0.35)';
        for (let s = 1; s <= N; s++) ctx.fillRect(x(s) - 0.5, lineY - 6, 1, 12);
      }
      ctx.strokeStyle = INK.axis;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(left, lineY + 6.5);
      ctx.lineTo(right, lineY + 6.5);
      ctx.stroke();
      for (const s of captured) {
        const px = x(s);
        const isNewest = s === newest;
        ctx.fillStyle = INK.data;
        ctx.fillRect(px - 1, lineY - 6, 2, 12);
        drawTank(ctx, px, lineY - 16, isNewest ? INK.data : withAlpha(INK.data, 0.7));
      }
      label(ctx, `m = ${m}`, x(m), lineY + 18, INK.data, 'center');

      // --- three guesses from the serials in hand ---
      TANK_ESTIMATORS.forEach((key, j) => {
        const value = estimates[key];
        const px = Math.min(right, x(value));
        const py = 100 + j * 20;
        ctx.strokeStyle = INK.estimateSoft;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(px, lineY + 7);
        ctx.lineTo(px, py);
        ctx.stroke();
        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(Math.PI / 4);
        ctx.fillStyle = INK.estimate;
        ctx.fillRect(-4, -4, 8, 8);
        ctx.restore();
        const text = `${ESTIMATORS[key].formula} = ${fixed(value, value % 1 === 0 ? 0 : 1)}`;
        const onRight = px < (left + right) * 0.62;
        label(ctx, text, px + (onRight ? 10 : -10), py, INK.estimate, onRight ? 'left' : 'right');
      });

      // --- sampling distribution of each estimator over the repeat captures ---
      let tallest = 1;
      for (const key of TANK_ESTIMATORS) for (let b = 0; b < BINS; b++) tallest = Math.max(tallest, sim.hist[key][b]);
      const binWidth = (right - left) / BINS;
      TANK_ESTIMATORS.forEach((key, j) => {
        const info = ESTIMATORS[key];
        const base = histBase(j);
        ctx.fillStyle = withAlpha(info.colour, 0.5);
        for (let b = 0; b < BINS; b++) {
          const c = sim.hist[key][b];
          if (c === 0) continue;
          const h = (c / tallest) * 50;
          ctx.fillRect(left + b * binWidth + 0.5, base - h, Math.max(1, binWidth - 1), h);
        }
        ctx.strokeStyle = INK.axis;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(left, base);
        ctx.lineTo(right, base);
        ctx.stroke();
        label(ctx, `${info.name}: ${info.formula}`, left + 2, histTop(j) + 8, info.colour);
        if (sim.reps > 0) {
          const avg = sim.moments[key].sum / sim.moments[key].count;
          const ax = x(avg);
          ctx.strokeStyle = info.colour;
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.moveTo(x(N), base + 3);
          ctx.lineTo(ax, base + 3);
          ctx.stroke();
          ctx.fillStyle = info.colour;
          ctx.beginPath();
          ctx.moveTo(ax, base + 1);
          ctx.lineTo(ax - 6, base + 12);
          ctx.lineTo(ax + 6, base + 12);
          ctx.closePath();
          ctx.fill();
        }
        disc(ctx, Math.min(right, x(estimates[key])), base - 5, 4.5, INK.estimate);
      });

      // --- the truth, dashed through everything ---
      ctx.save();
      ctx.strokeStyle = INK.truth;
      ctx.setLineDash([5, 4]);
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(x(N), 26);
      ctx.lineTo(x(N), histBase(2) + 3);
      ctx.stroke();
      ctx.restore();
      label(ctx, `true N = ${count(N)}`, x(N) + 6, 30, INK.truth);
      for (const f of [0, 0.5, 1, 1.5, 2]) {
        label(ctx, count(f * N), x(f * N), histBase(2) + 22, INK.dim, f === 0 ? 'left' : f === 2 ? 'right' : 'center');
      }
      label(ctx, 'estimate of N', (left + right) / 2, HEIGHT - 10, INK.text, 'center');
    },
    // the simulation mutates in place; every render follows a tick or a control
    [sim, sim.reps, N, k, captured],
  );

  const simulated = TANK_ESTIMATORS.map((key) => summariseMoments(sim.moments[key], N));
  const shortfall = N - theory.max.mean;
  const tighter = Math.sqrt(theory.mean.variance / theory.corrected.variance);

  return (
    <DemoFrame>
      <canvas
        ref={canvasRef}
        className="block w-full"
        style={{ height: HEIGHT }}
        role="img"
        aria-label={`${k} captured serial numbers out of ${N} tanks, three estimates of the total, and the distribution of each estimate over repeated captures`}
      />
      <DemoControls>
        <LabeledSlider
          label="Tanks actually made, N (hidden from the estimators)"
          value={N}
          min={50}
          max={1000}
          step={10}
          onValueChange={setN}
        />

        <div className="flex flex-wrap items-center gap-2">
          <ActionButton primary onClick={() => setK((v) => Math.min(MAX_CAPTURED, v + 1))} disabled={k >= MAX_CAPTURED}>
            Capture one more
          </ActionButton>
          <ActionButton onClick={() => setK(1)} disabled={k === 1}>
            Start again with one tank
          </ActionButton>
          <ActionButton onClick={() => setSeed((s) => s + 1)}>New capture</ActionButton>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={k} label="tanks captured, k" />
          <DemoStat value={m} label="largest serial seen, m" />
          <DemoStat value={fixed(m / k - 1, 1)} label="average gap between captured serials, m/k − 1" />
          <DemoStat
            value={`${count(sim.reps)} / ${count(REPEATS)}`}
            label={`repeat captures of ${k} from ${count(N)}`}
            tone="amber"
          />
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[560px] text-right text-xs">
            <thead className="text-muted-foreground">
              <tr className="border-b">
                <th className="py-1.5 text-left font-medium">Estimator</th>
                <th className="px-2 font-medium">This capture</th>
                <th className="px-2 font-medium">Average over repeats</th>
                <th className="px-2 font-medium">Bias</th>
                <th className="px-2 font-medium">Standard deviation</th>
                <th className="px-2 font-medium">Bias in theory</th>
                <th className="pl-2 font-medium">SD in theory</th>
              </tr>
            </thead>
            <tbody className="font-mono tabular-nums">
              {TANK_ESTIMATORS.map((key, j) => (
                <tr key={key} className="border-b last:border-0">
                  <td className="py-1.5 text-left font-sans">
                    <span
                      className="mr-2 inline-block h-2.5 w-2.5 rounded-full align-middle"
                      style={{ background: ESTIMATORS[key].colour }}
                    />
                    {ESTIMATORS[key].name}
                  </td>
                  <td className="px-2">{fixed(estimates[key], 1)}</td>
                  <td className="px-2">{fixed(simulated[j].mean, 1)}</td>
                  <td className="px-2">{signed(simulated[j].bias, 1)}</td>
                  <td className="px-2">{fixed(Math.sqrt(simulated[j].variance), 1)}</td>
                  <td className="px-2">{signed(theory[key].mean - N, 1)}</td>
                  <td className="pl-2">{fixed(Math.sqrt(theory[key].variance), 1)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <DemoCallout tone="amber">
          {k === 1 ? (
            <>
              With a single tank the two unbiased recipes are the same thing, 2m − 1, and both are wild. Capture a few
              more and watch them part company.
            </>
          ) : (
            <>
              With {k} tanks out of {count(N)}, the largest serial falls short of N by {fixed(shortfall, 1)} on
              average. Adding the average gap removes that bias, and the result has a standard deviation{' '}
              {fixed(tighter, 2)} times smaller than twice-the-mean, which wastes what the largest serial knows.
            </>
          )}
        </DemoCallout>

        <DemoNote>
          Teal tanks are the serial numbers captured so far, on a line of every tank made; the dashed white line is
          the true N. Amber diamonds are the three estimates from this one capture. Each histogram shows where that
          estimator lands over {count(REPEATS)} fresh captures of the same size, with a triangle at its average and a
          thick bar for its bias.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
