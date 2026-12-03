'use client';

import React, { useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { ATTACK_DELTA, ATTACK_Q, LllRun, attackEquations, embeddingBasis, fitPowerLaw, makeLweInstance, recoverSecret, type LweInstance } from '@/lib/crypto/lattices';
import { freshSeed, seededRng } from '@/lib/crypto/random';
import { INK, drawAxes, drawCurve, label, makePlot, useCanvas, useChunkedLoop } from '../shared/canvas';
import { Key, Legend } from '../shared/ui';
import { Dark, SMALL, formatMs } from './shared';

/**
 * Demo 3, second tab: how far the browser gets. On demand, run the whole attack for n = 4, 8, …, 44,
 * spread over animation frames, timing each LLL run and noting whether it found the secret. The plot
 * is log–log, with a crude power-law fit of the times extended to ML-KEM-512's n·k = 512.
 */

const NS = [4, 8, 12, 16, 20, 24, 28, 32, 36, 40, 44];
const ML_KEM_512 = 512;
const X_MAX = 900;

interface Result {
  n: number;
  ms: number;
  ok: boolean;
}

interface Job {
  index: number;
  inst: LweInstance;
  run: LllRun;
  ms: number;
}

const superscriptDigits = (k: number) => String(k).replace(/-/g, '−');

export function ScalingPanel() {
  const [results, setResults] = useState<Result[]>([]);
  const [running, setRunning] = useState(false);
  const [seed, setSeed] = useState(0);
  const job = useRef<Job | null>(null);
  const [, setTick] = useState(0);

  const startJob = (index: number, s: number) => {
    const n = NS[index];
    const inst = makeLweInstance(seededRng(s + n), n, attackEquations(n), ATTACK_Q);
    job.current = { index, inst, run: new LllRun(embeddingBasis(inst), ATTACK_DELTA), ms: 0 };
  };

  useChunkedLoop(
    (budget) => {
      const j = job.current;
      if (!j) return false;
      const t0 = performance.now();
      while (!j.run.done && performance.now() - t0 < budget) j.run.step();
      j.ms += performance.now() - t0;
      if (j.run.done) {
        const rec = j.run.dependent ? null : recoverSecret(j.inst, j.run.basis, j.inst.eta);
        const ok = !!rec && rec.s.every((x, i) => x === j.inst.s[i]);
        setResults((r) => [...r, { n: NS[j.index], ms: j.ms, ok }]);
        if (j.index + 1 < NS.length) startJob(j.index + 1, seed);
        else {
          job.current = null;
          setRunning(false);
          return false;
        }
      }
      setTick((t) => t + 1);
      return true;
    },
    running,
    { budgetMs: 14 },
  );

  const measure = () => {
    const s = freshSeed();
    setSeed(s);
    setResults([]);
    startJob(0, s);
    setRunning(true);
  };

  const fit = fitPowerLaw(results.filter((r) => r.ms >= 1).map((r) => [r.n, r.ms] as [number, number]));
  const at512 = fit ? fit.predict(ML_KEM_512) : null;
  const largestBroken = results.filter((r) => r.ok).reduce((a, r) => Math.max(a, r.n), 0);
  const firstFail = results.find((r) => !r.ok)?.n ?? null;

  const ref = useCanvas(
    (ctx, w, h) => {
      const yMin = -1;
      const yMax = Math.max(8, at512 ? Math.ceil(Math.log10(at512)) + 1 : 8);
      const plot = makePlot(w, h, [Math.log10(3), Math.log10(X_MAX)], [yMin, yMax], { left: 54, right: 14, top: 16, bottom: 38 });
      const xTicks = [4, 10, 40, 100, 512].map(Math.log10);
      const yTicks: number[] = [];
      for (let t = 0; t <= yMax; t += yMax > 10 ? 4 : 2) yTicks.push(t);
      drawAxes(ctx, plot, xTicks, yTicks, {
        xLabel: 'unknowns n (log scale)',
        fmtX: (v) => `${Math.round(10 ** v)}`,
        fmtY: (v) => (v === 0 ? '1 ms' : v === 3 ? '1 s' : `10^${superscriptDigits(v)} ms`),
      });
      // ML-KEM-512's dimension.
      const x512 = plot.x(Math.log10(ML_KEM_512));
      ctx.save();
      ctx.strokeStyle = INK.public;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.moveTo(x512, plot.top);
      ctx.lineTo(x512, plot.top + plot.height);
      ctx.stroke();
      ctx.restore();
      label(ctx, 'ML-KEM-512: n·k = 512', x512 - 4, plot.top + 10, INK.public, 'right', SMALL);
      // One year, for scale.
      const year = Math.log10(365.25 * 24 * 3600 * 1000);
      if (year < yMax) {
        ctx.save();
        ctx.strokeStyle = INK.grid;
        ctx.setLineDash([2, 4]);
        ctx.beginPath();
        ctx.moveTo(plot.left, plot.y(year));
        ctx.lineTo(plot.left + plot.width, plot.y(year));
        ctx.stroke();
        ctx.restore();
        label(ctx, 'one year', plot.left + 4, plot.y(year) - 8, INK.dim, 'left', SMALL);
      }
      if (fit) {
        const pts: [number, number][] = [];
        for (let lx = Math.log10(4); lx <= Math.log10(ML_KEM_512) + 1e-9; lx += 0.02) pts.push([lx, Math.log10(fit.predict(10 ** lx))]);
        drawCurve(ctx, plot, pts, INK.measured, 1.5, [6, 5]);
        if (at512) {
          ctx.fillStyle = INK.measured;
          ctx.beginPath();
          ctx.arc(x512, plot.y(Math.log10(at512)), 4, 0, 2 * Math.PI);
          ctx.fill();
          label(ctx, 'crude fit: LLL time only', x512 - 8, plot.y(Math.log10(at512)) + 14, INK.measured, 'right', SMALL);
        }
      }
      for (const r of results) {
        const x = plot.x(Math.log10(r.n));
        const y = plot.y(Math.log10(Math.max(0.1, r.ms)));
        if (r.ok) {
          ctx.fillStyle = INK.lattice;
          ctx.beginPath();
          ctx.arc(x, y, 4.5, 0, 2 * Math.PI);
          ctx.fill();
        } else {
          ctx.strokeStyle = INK.attack;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(x - 4.5, y - 4.5);
          ctx.lineTo(x + 4.5, y + 4.5);
          ctx.moveTo(x + 4.5, y - 4.5);
          ctx.lineTo(x - 4.5, y + 4.5);
          ctx.stroke();
        }
      }
      if (results.length === 0 && !running) label(ctx, 'press Measure to time the attack in this browser', plot.left + plot.width / 2, plot.y((yMin + yMax) / 2), INK.dim, 'center', SMALL);
    },
    [results, fit?.exponent, at512, running],
  );

  const current = job.current;
  return (
    <>
      <Dark>
        <canvas ref={ref} className="h-[300px] w-full rounded-md" aria-label="Time taken by the attack against the number of unknowns, on log scales" />
        <Legend>
          <Key colour={INK.lattice}>secret recovered</Key>
          <Key colour={INK.attack}>LLL finished but the attack failed</Key>
          <Key colour={INK.measured} dashed>
            crude power-law fit of the times
          </Key>
          <Key colour={INK.public} dashed>
            ML-KEM-512
          </Key>
        </Legend>
      </Dark>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton primary onClick={measure} disabled={running}>
            {results.length ? 'Measure again (new instances)' : 'Measure'}
          </ActionButton>
          {running && current && <span className="text-xs text-muted-foreground">working… n = {NS[current.index]}</span>}
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={largestBroken ? `n = ${largestBroken}` : '—'} label="largest n broken here" tone="teal" />
          <DemoStat value={firstFail ? `n = ${firstFail}` : '—'} label="first n where LLL failed" tone="rose" />
          <DemoStat value={fit ? `n^${fit.exponent.toFixed(1)}` : '—'} label="time grows roughly like (crude fit)" />
          <DemoStat value={formatMs(at512)} label="LLL at n = 512, by the crude fit" />
        </div>
        <DemoCallout>
          {results.length < NS.length
            ? 'Measure runs the attack eleven times, from n = 4 to 44, one new instance each, spread over animation frames so the page stays responsive.'
            : `The time grows only polynomially: LLL itself would finish at n = 512 in about ${formatMs(at512)} by this rough fit. Time is not what stops it. From n = ${firstFail ?? 40} on it finishes without finding the secret, because its short vectors are not short enough. Stronger reductions cost exponentially more as the dimension grows: the best known attacks on ML-KEM-512 are estimated to take more than 2¹⁰⁰ operations.`}
        </DemoCallout>
        <DemoNote>
          Times are measured in this browser and include only the reduction. The fit is a straight line through the points on log scales: a crude summary for scale,
          not a security estimate. NIST puts ML-KEM-512 in security category 1, as hard to break as finding an AES-128 key by search.
        </DemoNote>
      </DemoControls>
    </>
  );
}
