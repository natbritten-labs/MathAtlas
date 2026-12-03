'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActionButton,
  DemoControls,
  DemoFrame,
  DemoNote,
  DemoStat,
} from '@/components/shared/DemoControls';
import type { Vec } from '@/lib/billiards/table';
import { type KitePoint, SCHWARTZ_POINT, kiteStep, kiteToVec, kiteVertices } from '@/lib/billiards/outer';
import { INK, prepareCanvas } from '../shared/canvas';
import { fillMathText } from '@/lib/math-text';

/**
 * The orbit Schwartz proved escapes. Starting from ((3 − √5)/2, −1) next to
 * the Penrose kite, the orbit is computed exactly — coordinates in Z[√5], no
 * rounding — for tens of millions of jumps. It keeps returning close to the
 * kite and keeps setting new distance records.
 */

const HEIGHT = 380;
const CHART = 170;
const STEPS_PER_FRAME = 150_000;
const MAX_STEPS = 40_000_000;
const SAMPLE_EVERY = 97;

interface Run {
  p: KitePoint;
  steps: number;
  samples: Vec[];
  records: { step: number; radius: number }[];
  best: number;
  maxX: number;
  maxY: number;
}

function fresh(): Run {
  return { p: SCHWARTZ_POINT, steps: 0, samples: [kiteToVec(SCHWARTZ_POINT)], records: [], best: 0, maxX: 2, maxY: 2 };
}

const KITE = kiteVertices();
const KITE_FLOAT = KITE.map(kiteToVec);

export function SchwartzKite() {
  const [running, setRunning] = useState(true);
  const [, setTick] = useState(0);
  const runRef = useRef<Run>(fresh());
  const plotRef = useRef<HTMLCanvasElement>(null);
  const chartRef = useRef<HTMLCanvasElement>(null);

  const draw = useCallback(() => {
    const run = runRef.current;
    const pc = plotRef.current && prepareCanvas(plotRef.current);
    if (pc) {
      const { ctx, width, height } = pc;
      ctx.fillStyle = INK.background;
      ctx.fillRect(0, 0, width, height);
      // x and y are scaled separately so the whole orbit fills the frame
      const sx = (width - 16) / (2 * run.maxX * 1.05);
      const sy = (height - 28) / (2 * run.maxY * 1.05);
      const X = (x: number) => width / 2 + x * sx;
      const Y = (y: number) => (height - 12) / 2 - y * sy;
      ctx.fillStyle = 'rgba(52, 211, 153, 0.5)';
      const n = run.samples.length;
      for (let i = 0; i < n; i++) {
        const p = run.samples[i];
        ctx.fillStyle = i > n - 400 ? 'rgba(251, 191, 36, 0.9)' : 'rgba(52, 211, 153, 0.45)';
        ctx.fillRect(X(p.x) - 0.75, Y(p.y) - 0.75, 1.5, 1.5);
      }
      ctx.beginPath();
      KITE_FLOAT.forEach((v, i) => (i ? ctx.lineTo(X(v.x), Y(v.y)) : ctx.moveTo(X(v.x), Y(v.y))));
      ctx.closePath();
      ctx.fillStyle = '#e2e8f0';
      ctx.fill();
      ctx.fillStyle = INK.muted;
      ctx.font = '10px ui-sans-serif, system-ui';
      ctx.fillText(`x within ±${run.maxX.toFixed(0)}, y within ±${run.maxY.toFixed(0)} (axes scaled separately)`, 8, height - 6);
    }
    const cc = chartRef.current && prepareCanvas(chartRef.current);
    if (cc) {
      const { ctx, width, height } = cc;
      ctx.fillStyle = INK.background;
      ctx.fillRect(0, 0, width, height);
      const pad = { l: 44, r: 12, t: 10, b: 22 };
      const W = width - pad.l - pad.r;
      const H = height - pad.t - pad.b;
      const lx = (s: number) => pad.l + (Math.log10(Math.max(1, s)) / Math.log10(MAX_STEPS)) * W;
      const ly = (r: number) => pad.t + H - (Math.log10(Math.max(1, r)) / 4) * H;
      ctx.strokeStyle = INK.grid;
      ctx.fillStyle = INK.muted;
      ctx.font = '10px ui-sans-serif, system-ui';
      for (let e = 0; e <= 7; e++) {
        ctx.beginPath();
        ctx.moveTo(lx(10 ** e), pad.t);
        ctx.lineTo(lx(10 ** e), pad.t + H);
        ctx.stroke();
        fillMathText(ctx, `10^${e}`, lx(10 ** e) - 8, height - 6);
      }
      for (let e = 0; e <= 4; e++) {
        ctx.beginPath();
        ctx.moveTo(pad.l, ly(10 ** e));
        ctx.lineTo(pad.l + W, ly(10 ** e));
        ctx.stroke();
        ctx.fillText(`${10 ** e}`, 6, ly(10 ** e) + 3);
      }
      ctx.strokeStyle = INK.warm;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      let prev: { step: number; radius: number } | null = null;
      for (const r of run.records) {
        if (!prev) ctx.moveTo(lx(r.step), ly(r.radius));
        else {
          ctx.lineTo(lx(r.step), ly(prev.radius));
          ctx.lineTo(lx(r.step), ly(r.radius));
        }
        prev = r;
      }
      if (prev) ctx.lineTo(lx(run.steps), ly(prev.radius));
      ctx.stroke();
      ctx.fillStyle = INK.muted;
      ctx.fillText('jumps →', pad.l + W - 40, pad.t + H - 4);
      ctx.fillText('record distance', pad.l + 4, pad.t + 10);
    }
  }, []);

  useEffect(() => {
    if (!running) return;
    let id = 0;
    const tick = () => {
      const run = runRef.current;
      let p = run.p;
      const end = Math.min(MAX_STEPS, run.steps + STEPS_PER_FRAME);
      for (let k = run.steps + 1; k <= end; k++) {
        const next = kiteStep(KITE, p);
        if (!next) break;
        p = next;
        const v = kiteToVec(p);
        if (k % SAMPLE_EVERY === 0) run.samples.push(v);
        const ax = Math.abs(v.x);
        const ay = Math.abs(v.y);
        if (ax > run.maxX) run.maxX = ax;
        if (ay > run.maxY) run.maxY = ay;
        const r = Math.max(ax, ay);
        if (r > run.best) {
          run.best = r;
          run.records.push({ step: k, radius: r });
        }
      }
      run.p = p;
      run.steps = end;
      draw();
      setTick((n) => n + 1);
      if (run.steps < MAX_STEPS) id = requestAnimationFrame(tick);
      else setRunning(false);
    };
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }, [draw, running]);

  useEffect(() => {
    draw();
    const ro = new ResizeObserver(draw);
    if (plotRef.current) ro.observe(plotRef.current);
    return () => ro.disconnect();
  }, [draw]);

  const run = runRef.current;
  return (
    <DemoFrame>
      <canvas ref={plotRef} className="block w-full" style={{ height: HEIGHT }} aria-label="The orbit of Schwartz's point around the Penrose kite" />
      <canvas ref={chartRef} className="block w-full border-t" style={{ height: CHART }} aria-label="Record distance from the kite against number of jumps, log-log" />
      <DemoControls>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={run.steps.toLocaleString()} label="exact jumps" />
          <DemoStat value={run.best.toFixed(0)} label="farthest so far" />
          <DemoStat value={run.records.length} label="new records set" />
        </div>
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => setRunning((r) => !r)} disabled={run.steps >= MAX_STEPS}>
            {running ? 'Pause' : run.steps >= MAX_STEPS ? 'Done' : 'Continue'}
          </ActionButton>
          <ActionButton
            onClick={() => {
              runRef.current = fresh();
              setRunning(true);
              draw();
            }}
          >
            Start again
          </ActionButton>
        </div>
        <DemoNote>
          The kite is drawn in the middle with vertices (−1, 0), (0, −1), (√5 − 2, 0), (0, 1); the
          orbit stays on the horizontal lines at odd heights. Coordinates are stored as (m + n√5)/2 with
          whole numbers m and n, and every left-or-right decision is made exactly, so the orbit shown is
          the true one. The computer can only ever show records growing for a finite time; that they
          grow forever is Schwartz’s theorem.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
