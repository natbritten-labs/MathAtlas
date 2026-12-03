'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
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
import { type Formula, mulberry32, plantedKCnf, randomKCnf, subscript } from '@/lib/complexity/cnf';
import {
  FONT,
  INK,
  drawAxes,
  drawCurve,
  disc,
  formatPow2,
  label,
  makePlot,
  pointerPos,
  superscript,
  useCanvas,
} from '../shared/canvas';

/**
 * Brute force made visceral: an odometer of n switches counts through all 2ⁿ
 * settings, checking each against a random 3-CNF. The browser's own checking
 * rate is measured and used to project how long the whole count would take,
 * and a chart shows that each extra variable doubles it.
 */

type Kind = 'unsat' | 'sat';

/** Actually count all the way only up to here; beyond, run a sample and extrapolate. */
const FULL_RUN_MAX_N = 26;
const SAMPLE_CHECKS = 2 ** 23;
const SLICE_MS = 10;
const N_MAX = 100;
const ODOMETER_HEIGHT = 150;
const CHART_HEIGHT = 260;

const SECOND = 1;
const MINUTE = 60;
const HOUR = 3600;
const DAY = 86400;
const YEAR = 365.25 * DAY;
const UNIVERSE = 13.8e9 * YEAR;

/** A human-readable duration: “340 ms”, “2.5 hours”, “41 × age of universe”. */
function formatDuration(seconds: number): string {
  if (!Number.isFinite(seconds)) return '—';
  if (seconds < 1e-3) return `${Math.max(1, Math.round(seconds * 1e6))} µs`;
  if (seconds < 1) return `${Math.round(seconds * 1000)} ms`;
  const fmt = (v: number) => (v < 10 ? v.toFixed(1) : Math.round(v).toLocaleString('en-US'));
  if (seconds < MINUTE) return `${fmt(seconds)} s`;
  if (seconds < HOUR) return `${fmt(seconds / MINUTE)} min`;
  if (seconds < DAY) return `${fmt(seconds / HOUR)} hours`;
  if (seconds < YEAR) return `${fmt(seconds / DAY)} days`;
  if (seconds < 1e6 * YEAR) return `${fmt(seconds / YEAR)} years`;
  if (seconds < 0.1 * UNIVERSE) {
    const y = seconds / YEAR;
    const e = Math.floor(Math.log10(y));
    return `${(y / 10 ** e).toFixed(1)} × 10${superscript(e)} years`;
  }
  const u = seconds / UNIVERSE;
  if (u < 1000) return `${fmt(u)} × age of universe`;
  const e = Math.floor(Math.log10(u));
  return `${(u / 10 ** e).toFixed(1)} × 10${superscript(e)} × age of universe`;
}

function makeFormula(n: number, kind: Kind, seed: number): Formula {
  const k = Math.min(3, n);
  const rng = mulberry32(seed * 104729 + n * 31 + (kind === 'sat' ? 1 : 0));
  if (kind === 'sat') return plantedKCnf(n, Math.max(1, Math.round(4.3 * n)), k, rng).formula;
  return randomKCnf(n, Math.max(1, Math.round(6 * n)), k, rng);
}

/**
 * A resumable brute-force odometer over a fixed-width CNF. `x[v]` is the
 * current value of variable v; x₁ is the most significant bit, as in
 * `forEachAssignment`, so the switches on the right flicker fastest.
 */
class Odometer {
  readonly n: number;
  readonly limit: number;
  readonly x: Uint8Array;
  private readonly lits: Int32Array;
  private readonly width: number;
  private readonly m: number;
  checked = 0;
  found: number | null = null;
  /** Wall-clock milliseconds spent checking. */
  elapsedMs = 0;

  constructor(formula: Formula, limit: number) {
    this.n = formula.n;
    this.limit = limit;
    this.x = new Uint8Array(formula.n + 1);
    this.width = formula.clauses[0]?.length ?? 1;
    this.m = formula.clauses.length;
    this.lits = Int32Array.from(formula.clauses.flat());
  }

  get done(): boolean {
    return this.found !== null || this.checked >= this.limit;
  }

  /** Is the current setting a solution? */
  private check(): boolean {
    const { lits, x, width, m } = this;
    for (let c = 0, p = 0; c < m; c++, p += width) {
      let ok = false;
      for (let j = 0; j < width; j++) {
        const l = lits[p + j];
        if (l > 0 ? x[l] === 1 : x[-l] === 0) {
          ok = true;
          break;
        }
      }
      if (!ok) return false;
    }
    return true;
  }

  /** Check up to `count` settings; returns how many were checked. */
  run(count: number): number {
    const { x, n } = this;
    let k = 0;
    while (k < count && !this.done) {
      if (this.checked > 0) {
        let v = n;
        while (v > 0 && x[v] === 1) x[v--] = 0;
        if (v > 0) x[v] = 1;
      }
      const hit = this.check();
      this.checked++;
      k++;
      if (hit) this.found = this.checked - 1;
    }
    return k;
  }
}

/** Measure checks per second on a throwaway n = 30 instance, about 40 ms in 10 ms slices. */
function calibrate(onDone: (rate: number) => void): () => void {
  const od = new Odometer(makeFormula(30, 'unsat', 0), Infinity);
  let spent = 0;
  let id = 0;
  const slice = () => {
    const t0 = performance.now();
    while (performance.now() - t0 < SLICE_MS) od.run(4096);
    spent += performance.now() - t0;
    if (spent < 40) id = window.setTimeout(slice, 0);
    else onDone((od.checked / spent) * 1000);
  };
  id = window.setTimeout(slice, 50);
  return () => window.clearTimeout(id);
}

export function DoublingWall() {
  const [n, setN] = useState(20);
  const [kind, setKind] = useState<Kind>('unsat');
  const [seed, setSeed] = useState(1);
  const [running, setRunning] = useState(false);
  const [rate, setRate] = useState<number | null>(null);
  const [, setTick] = useState(0);

  const formula = useMemo(() => makeFormula(n, kind, seed), [n, kind, seed]);
  const full = n <= FULL_RUN_MAX_N;
  const total = 2 ** n;

  const [runId, setRunId] = useState(0);
  // a fresh odometer for every formula and every reset (runId)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const od = useMemo(() => new Odometer(formula, full ? total : SAMPLE_CHECKS), [formula, full, total, runId]);

  useEffect(() => calibrate((r) => setRate((prev) => prev ?? r)), []);

  // stop when the formula changes
  useEffect(() => setRunning(false), [formula]);

  useEffect(() => {
    if (!running) return;
    let id = 0;
    const frame = () => {
      const t0 = performance.now();
      while (!od.done && performance.now() - t0 < SLICE_MS) od.run(2048);
      od.elapsedMs += performance.now() - t0;
      if (od.elapsedMs > 20 && od.checked > 1e4) setRate((od.checked / od.elapsedMs) * 1000);
      setTick((t) => t + 1);
      if (od.done) setRunning(false);
      else id = requestAnimationFrame(frame);
    };
    id = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(id);
  }, [running, od]);

  const reset = useCallback(() => {
    setRunning(false);
    setRunId((k) => k + 1);
  }, []);

  const r = rate ?? 1e7;
  const projected = total / r;
  const checked = od.checked;
  const fraction = checked / total;
  const finishedFull = full && od.done;

  const odometerRef = useCanvas(
    (ctx, width, height) => {
      // wrap the switches onto up to four rows so they stay visible on a phone
      const gap = n > 24 ? 2 : 4;
      const oy = 22;
      const area = 66;
      let rows = 1;
      let perRow = n;
      let size = 0;
      for (rows = 1; rows <= 4; rows++) {
        perRow = Math.ceil(n / rows);
        size = Math.min(40, (width - 24 - gap * (perRow - 1)) / perRow, (area - gap * (rows - 1)) / rows);
        if (size >= 9 || rows === 4) break;
      }
      const rowW = perRow * size + (perRow - 1) * gap;
      const ox = (width - rowW) / 2;
      for (let v = 1; v <= n; v++) {
        const on = od.x[v] === 1;
        const x = ox + ((v - 1) % perRow) * (size + gap);
        const y = oy + Math.floor((v - 1) / perRow) * (size + gap);
        ctx.fillStyle = on ? INK.yes : 'rgba(148, 163, 184, 0.14)';
        if (on) {
          ctx.shadowColor = INK.yes;
          ctx.shadowBlur = 8;
        }
        ctx.fillRect(x, y, size, size);
        ctx.shadowBlur = 0;
        if (size >= 18 && rows === 1) label(ctx, `${v}`, x + size / 2, y - 9, INK.dim, 'center', '10px ui-monospace, monospace');
      }
      if (rowW > 260) {
        const ly = oy + rows * (size + gap) - gap + 13;
        label(ctx, 'x₁ flips least often', ox, ly, INK.dim, 'left');
        label(ctx, `x${subscript(n)} flips every step`, ox + rowW, ly, INK.dim, 'right');
      }
      // progress bar through all 2ⁿ
      const by = height - 26;
      const bw = width - 24;
      ctx.fillStyle = 'rgba(148, 163, 184, 0.14)';
      ctx.fillRect(12, by, bw, 10);
      ctx.fillStyle = od.found !== null ? INK.yes : INK.accent;
      ctx.fillRect(12, by, Math.max(fraction > 0 ? 1 : 0, bw * Math.min(1, fraction)), 10);
      ctx.font = FONT;
      label(
        ctx,
        `${(fraction * 100).toPrecision(fraction < 1e-3 && fraction > 0 ? 2 : 3)}% of all 2${superscript(n)} settings checked`,
        12,
        by - 9,
        INK.dim
      );
    },
    [n, checked, fraction, od]
  );

  const chartRef = useCanvas(
    (ctx, width, height) => {
      const yMin = -6;
      const yMax = 24;
      const plot = makePlot(width, height, [1, N_MAX], [yMin, yMax], { left: 56, right: 104, top: 14, bottom: 38 });
      drawAxes(ctx, plot, [1, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100], [-6, -3, 0, 3, 6, 9, 12, 15, 18, 21, 24], {
        xLabel: 'variables n',
        yLabel: 'time for all 2ⁿ (seconds)',
        fmtY: (v) => (v === 0 ? '1' : `10${superscript(v)}`),
      });
      // reference lines
      const refs: [number, string][] = [
        [SECOND, '1 second'],
        [HOUR, '1 hour'],
        [YEAR, '1 year'],
        [1000 * YEAR, '1000 years'],
        [UNIVERSE, 'age of universe'],
      ];
      for (const [s, name] of refs) {
        const y = Math.log10(s);
        if (y > yMax) continue;
        drawCurve(ctx, plot, [[1, y], [N_MAX, y]], 'rgba(148, 163, 184, 0.35)', 1, [4, 4]);
        label(ctx, name, plot.left + plot.width + 6, plot.y(y), INK.dim);
      }
      const pts: [number, number][] = [];
      for (let k = 1; k <= N_MAX; k++) pts.push([k, Math.log10(2 ** k / r)]);
      drawCurve(ctx, plot, pts, INK.brute, 2);
      // the doubling staircase near the current n
      for (let k = 1; k <= N_MAX; k++) {
        const [, y] = pts[k - 1];
        if (y < yMin || y > yMax) continue;
        disc(ctx, plot.x(k), plot.y(y), k === n ? 0 : 1.5, INK.brute);
      }
      const y = Math.log10(projected);
      if (y >= yMin && y <= yMax) {
        drawCurve(ctx, plot, [[n, yMin], [n, y]], INK.accentSoft, 1.5);
        disc(ctx, plot.x(n), plot.y(y), 6, INK.accent);
        const right = plot.x(n) > plot.left + plot.width * 0.6;
        label(ctx, formatDuration(projected), plot.x(n) + (right ? -10 : 10), plot.y(y) - 12, INK.accent, right ? 'right' : 'left');
      }
      if (n + 10 <= N_MAX) {
        const y10 = Math.log10(projected * 1024);
        if (y10 <= yMax) {
          disc(ctx, plot.x(n + 10), plot.y(y10), 4, INK.warm);
          label(ctx, '+10 variables ≈ ×1000', plot.x(n + 10) - 8, plot.y(y10) - 12, INK.warm, 'right');
        }
      }
    },
    [n, r, projected]
  );

  const onChart = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const [px] = pointerPos(e);
    const w = e.currentTarget.clientWidth;
    const plotW = w - 56 - 104;
    const k = Math.round(1 + ((px - 56) / plotW) * (N_MAX - 1));
    if (k >= 1 && k <= N_MAX && k !== n) setN(k);
  };

  const status = od.found !== null
    ? `Found a satisfying setting after ${(od.found + 1).toLocaleString('en-US')} checks — ${formatPow2(n)} were possible. A lucky early hit; brute force has no way to know where to look.`
    : finishedFull
      ? `All ${total.toLocaleString('en-US')} settings checked: none satisfies every clause, so this formula is unsatisfiable. Brute force can only say “no” by checking everything.`
      : !full && od.done
        ? `Sampled ${checked.toLocaleString('en-US')} settings to measure the rate, then extrapolated: all ${formatPow2(n)} would take ${formatDuration(projected)}.`
        : running
          ? `Counting… ${checked.toLocaleString('en-US')} of ${formatPow2(n)}.`
          : full
            ? `Press Run to count through all ${total.toLocaleString('en-US')} settings.`
            : `Above n = ${FULL_RUN_MAX_N} the demo runs a sample of ${SAMPLE_CHECKS.toLocaleString('en-US')} checks and extrapolates.`;

  return (
    <DemoFrame>
      <canvas
        ref={odometerRef}
        className="block w-full"
        style={{ height: ODOMETER_HEIGHT }}
        aria-label={`Odometer of ${n} switches counting through assignments`}
      />
      <canvas
        ref={chartRef}
        className="block w-full cursor-pointer touch-none"
        style={{ height: CHART_HEIGHT }}
        aria-label="Projected brute-force time against number of variables, log scale; tap to choose n"
        onPointerDown={onChart}
        onPointerMove={(e) => e.buttons && onChart(e)}
      />
      <DemoControls>
        <LabeledSlider label="Variables n" value={n} min={1} max={N_MAX} onValueChange={setN} displayValue={`n = ${n}`} />
        <div className="flex flex-wrap items-center gap-3">
          <ActionButton primary onClick={() => (od.done ? (reset(), setRunning(true)) : setRunning((x) => !x))}>
            {running ? 'Pause' : od.done ? 'Run again' : checked > 0 ? 'Resume' : 'Run'}
          </ActionButton>
          <ActionButton onClick={reset}>Reset</ActionButton>
          <OptionGroup<Kind>
            aria-label="Instance"
            value={kind}
            onValueChange={setKind}
            options={[
              { value: 'unsat', label: 'Unsatisfiable (α = 6)' },
              { value: 'sat', label: 'Satisfiable (planted)' },
            ]}
          />
          <ActionButton onClick={() => setSeed((s) => s + 1)}>New formula</ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={checked.toLocaleString('en-US')} label="settings checked" />
          <DemoStat value={formatPow2(n)} label={`all settings, 2${superscript(n)}`} />
          <DemoStat
            value={rate ? `${(rate / 1e6).toFixed(rate < 1e7 ? 1 : 0)} M/s` : 'measuring…'}
            label="checks per second in your browser"
          />
          <DemoStat value={formatDuration(projected)} label="projected time for all 2ⁿ" alarming={projected > YEAR} />
        </div>
        <DemoCallout tone={od.found !== null || finishedFull ? 'emerald' : undefined}>
          {status} Every new variable doubles the work; ten more variables multiply it by 2¹⁰ = 1024 — at this
          rate n = {n + 10} would take {formatDuration(2 ** (n + 10) / r)}.
        </DemoCallout>
        <DemoNote>
          Each square is a switch (green = true). The odometer counts in binary, checking every setting against a
          random 3-CNF with {formula.clauses.length} clauses — {kind === 'unsat' ? '6n random clauses, which for n ≳ 10 is almost always unsatisfiable' : 'clauses drawn to agree with a hidden solution, so one exists'}.
          The rate is measured live (a short calibration on load, then the real run). Up to n = {FULL_RUN_MAX_N} the
          count really runs to the end; above that it samples and extrapolates. Tap the chart to choose n.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
