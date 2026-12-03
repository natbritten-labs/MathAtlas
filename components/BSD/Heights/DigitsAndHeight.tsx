'use client';

import React, { useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { getEntry } from '@/lib/bsd/catalogue';
import { canonicalHeight } from '@/lib/bsd/heights';
import { doublingSequence, heightGrowth, type DoublingRow, type GrowthRow } from '@/lib/bsd/lattice';
import { INK, MONO, drawAxes, drawCurve, disc, label, makePlot, useAnimationLoop, useCanvas } from '../shared/canvas';
import { Key, Legend, SimButtons } from '../shared/ui';
import { agreement, fixed, num, pointText, powerOfTen, useAfterMount, xText } from './shared';

/**
 * Digits and height: the multiples nP of a generator, written out exactly, with the naive
 * height h(nP) (the log of the size of x(nP)) growing like n²ĥ(P); h(nP)/n² settling onto the
 * canonical height ĥ(P) inside a band that shrinks like 1/n²; and the doubling route
 * h(2ᵏP)/4ᵏ, which reaches 128P in seven steps. ĥ(P) from local heights, from doubling and,
 * for 37a1, from the LMFDB, side by side.
 */

const CURVES = ['37a1', '43a1', '53a1', '65a1'] as const;
type CurveId = (typeof CURVES)[number];
const N_MAX = 30;
const K_MAX = 7;

interface Run {
  rows: GrowthRow[];
  doubling: DoublingRow[];
  hhat: number;
}

function compute(id: CurveId): Run {
  const e = getEntry(id);
  const P = e.generators[0];
  return { rows: heightGrowth(e.curve, P, N_MAX), doubling: doublingSequence(e.curve, P, K_MAX), hhat: canonicalHeight(e.curve, P) };
}

type View = 'multiples' | 'doubling';

export function DigitsAndHeight() {
  const [id, setId] = useState<CurveId>('37a1');
  const [view, setView] = useState<View>('multiples');
  const run = useAfterMount(() => compute(id), id);
  const entry = getEntry(id);

  return (
    <DemoFrame>
      <DemoControls className="border-b border-t-0">
        <div className="flex flex-wrap items-center gap-2">
          <OptionGroup aria-label="Curve" options={CURVES.map((c) => ({ value: c, label: c }))} value={id} onValueChange={setId} />
          <OptionGroup
            aria-label="Route to the canonical height"
            options={[
              { value: 'multiples', label: 'Multiples nP' },
              { value: 'doubling', label: 'Doubling 2ᵏP' },
            ]}
            value={view}
            onValueChange={setView}
          />
        </div>
        <div className="text-xs text-muted-foreground">
          {entry.equation}, with generator P = {pointText(entry.generators[0])}.
        </div>
      </DemoControls>
      {run === null ? (
        <div className="p-4 text-sm text-muted-foreground">computing the multiples of P…</div>
      ) : view === 'multiples' ? (
        <MultiplesPanel key={id} id={id} run={run} />
      ) : (
        <DoublingPanel key={id} id={id} run={run} />
      )}
      {run !== null && <TwoRoutes id={id} run={run} />}
    </DemoFrame>
  );
}

// ---------------------------------------------------------------------------
// Multiples
// ---------------------------------------------------------------------------

function MultiplesPanel({ id, run }: { id: CurveId; run: Run }) {
  const [shown, setShown] = useState(N_MAX);
  const [running, setRunning] = useState(false);
  const [clock, setClock] = useState(0);

  useAnimationLoop((dt) => {
    const next = clock + dt * 4;
    const whole = Math.floor(next);
    if (whole > 0) {
      const target = Math.min(N_MAX, shown + whole);
      setShown(target);
      if (target >= N_MAX) setRunning(false);
    }
    setClock(next - whole);
  }, running);

  const row = run.rows[shown - 1];
  const band = bandConstant(run.rows);

  return (
    <>
      <div className="grid gap-3 p-4 lg:grid-cols-2">
        <HeightBars id={id} run={run} shown={shown} />
        <RatioPlot run={run} shown={shown} band={band} />
      </div>
      <div className="px-4 pb-4">
        <MultiplesTable rows={run.rows} shown={shown} />
      </div>
      <DemoControls>
        <SimButtons
          running={running}
          onToggle={() => {
            if (shown >= N_MAX) setShown(1);
            setRunning((r) => !r);
          }}
          onStep={() => setShown((s) => Math.min(N_MAX, s + 1))}
          onReset={() => {
            setRunning(false);
            setShown(1);
            setClock(0);
          }}
          resetLabel="Back to P"
        />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${shown}P`} label="the multiple shown last" tone="cyan" />
          <DemoStat value={row.digits} label={`digits in x(${shown}P), top and bottom`} tone="cyan" />
          <DemoStat value={fixed(row.naive, 4)} label={`h(${shown}P) = log max(|top|, bottom)`} tone="cyan" />
          <DemoStat value={fixed(row.naive / (shown * shown), 6)} label={`h(${shown}P)/${shown}², heading for ĥ(P)`} tone="emerald" />
        </div>
        <DemoCallout tone="cyan">
          {`The digits grow like n²: x(${shown}P) takes ${row.digits} digits, and h(${shown}P) = ${fixed(row.naive, 3)} sits within ${fixed(Math.abs(row.difference), 3)} of ${shown}²ĥ(P) = ${fixed(row.canonical, 3)}. Over all 30 multiples, h(nP) − n²ĥ(P) stays between ${fixed(Math.min(...run.rows.map((r) => r.difference)), 3)} and ${fixed(Math.max(...run.rows.map((r) => r.difference)), 3)}: bounded, while h(nP) itself grows past ${fixed(run.rows[N_MAX - 1].naive, 0)}.`}
        </DemoCallout>
        <Legend>
          <Key colour={INK.point}>naive height h(nP), and h(nP)/n²</Key>
          <Key colour={INK.generator} dashed>
            n²ĥ(P), and ĥ(P)
          </Key>
          <Key colour={INK.generatorSoft}>the band ĥ(P) ± c/n²</Key>
        </Legend>
        <DemoNote>
          Every multiple is computed by exact addition of fractions; h is the natural log of the larger of |numerator| and denominator of x(nP). ĥ(P) is the canonical height
          in the LMFDB normalisation, computed from local heights (not from these bars). The band uses c = the largest |h(nP) − n²ĥ(P)| seen here ({fixed(band, 3)}).
        </DemoNote>
      </DemoControls>
    </>
  );
}

/** A round tick spacing near `raw`: 1, 2 or 5 times a power of ten. */
function niceStep(raw: number): number {
  const p = 10 ** Math.floor(Math.log10(Math.max(raw, 1e-9)));
  const m = raw / p;
  return (m < 1.5 ? 1 : m < 3.5 ? 2 : m < 7.5 ? 5 : 10) * p;
}

/** The largest |h(nP) − n²ĥ(P)| over the rows: the constant of the 1/n² band. */
function bandConstant(rows: readonly GrowthRow[]): number {
  return rows.reduce((m, r) => Math.max(m, Math.abs(r.difference)), 0);
}

function HeightBars({ id, run, shown }: { id: CurveId; run: Run; shown: number }) {
  const ref = useCanvas(
    (ctx, width, height) => {
      const yMax = Math.max(1, run.rows[N_MAX - 1].canonical, run.rows[N_MAX - 1].naive) * 1.08;
      const plot = makePlot(width, height, [0, N_MAX + 1], [0, yMax], { left: 46, right: 12, top: 26, bottom: 40 });
      const step = niceStep(yMax / 5);
      const yTicks: number[] = [];
      for (let t = 0; t <= yMax; t += step) yTicks.push(t);
      drawAxes(ctx, plot, [1, 5, 10, 15, 20, 25, 30], yTicks, { xLabel: 'n', fmtY: (v) => String(Number(v.toFixed(2))) });
      const w = Math.max(2, (plot.width / (N_MAX + 1)) * 0.7);
      for (let i = 0; i < shown; i++) {
        const r = run.rows[i];
        const x = plot.x(r.n);
        const y = plot.y(r.naive);
        ctx.fillStyle = i === shown - 1 ? INK.sum : INK.point;
        ctx.fillRect(x - w / 2, y, w, plot.y(0) - y);
      }
      const curve: [number, number][] = [];
      for (let t = 0; t <= N_MAX + 1; t += 0.25) curve.push([t, t * t * run.hhat]);
      drawCurve(ctx, plot, curve, INK.generator, 2, [6, 4]);
      label(ctx, `${id}: h(nP) beside n²ĥ(P)`, plot.left + 6, 14, INK.dim);
      const last = run.rows[shown - 1];
      label(ctx, `${last.digits} digits`, Math.min(plot.x(last.n), plot.left + plot.width - 60), Math.max(plot.top + 12, plot.y(last.naive) - 8), INK.sum, 'center', MONO);
    },
    [id, run, shown],
  );
  return <canvas ref={ref} className="h-[260px] w-full rounded-lg" aria-label="Bars of the naive height of each multiple nP, with the parabola n² times the canonical height dashed over them." />;
}

function RatioPlot({ run, shown, band }: { run: Run; shown: number; band: number }) {
  const ref = useCanvas(
    (ctx, width, height) => {
      const values = run.rows.map((r) => r.naive / (r.n * r.n));
      // Frame the later values, where the convergence is visible; the first few may sit off the top or bottom.
      const later = values.slice(2);
      const spread = Math.max(...later.map((v) => Math.abs(v - run.hhat)), run.hhat * 0.05, 1e-6) * 1.4;
      const y0 = run.hhat - spread;
      const y1 = run.hhat + spread;
      const plot = makePlot(width, height, [0, N_MAX + 1], [y0, y1], { left: 58, right: 12, top: 26, bottom: 40 });
      drawAxes(ctx, plot, [1, 5, 10, 15, 20, 25, 30], [y0, run.hhat, y1], { xLabel: 'n', fmtY: (v) => fixed(v, 3) });
      // The band ĥ ± c/n².
      ctx.save();
      ctx.beginPath();
      ctx.rect(plot.left, plot.top, plot.width, plot.height);
      ctx.clip();
      ctx.fillStyle = INK.generatorSoft;
      ctx.beginPath();
      const ns: number[] = [];
      for (let t = 1; t <= N_MAX + 1; t += 0.1) ns.push(t);
      ns.forEach((t, i) => (i ? ctx.lineTo(plot.x(t), plot.y(run.hhat + band / (t * t))) : ctx.moveTo(plot.x(t), plot.y(run.hhat + band / (t * t)))));
      for (let i = ns.length - 1; i >= 0; i--) ctx.lineTo(plot.x(ns[i]), plot.y(run.hhat - band / (ns[i] * ns[i])));
      ctx.closePath();
      ctx.fill();
      ctx.restore();
      drawCurve(ctx, plot, [[0, run.hhat], [N_MAX + 1, run.hhat]], INK.generator, 2, [6, 4]);
      const pts: [number, number][] = values.slice(0, shown).map((v, i) => [i + 1, v]);
      drawCurve(ctx, plot, pts, INK.point, 1.5);
      pts.forEach(([n, v], i) => {
        if (v < y0 || v > y1) return;
        disc(ctx, plot.x(n), plot.y(v), i === shown - 1 ? 4.5 : 3, i === shown - 1 ? INK.sum : INK.point);
      });
      label(ctx, 'h(nP)/n² closing in on ĥ(P)', plot.left + 6, 14, INK.dim);
      label(ctx, `ĥ(P) = ${fixed(run.hhat, 6)}`, plot.left + plot.width - 4, plot.y(run.hhat) - 6, INK.generator, 'right', MONO);
    },
    [run, shown, band],
  );
  return <canvas ref={ref} className="h-[260px] w-full rounded-lg" aria-label="The ratio of the naive height of nP to n squared, plotted against n, converging to the canonical height inside a shrinking band." />;
}

function MultiplesTable({ rows, shown }: { rows: readonly GrowthRow[]; shown: number }) {
  return (
    <div className="relative max-h-[240px] overflow-auto rounded-lg border border-border">
      <table className="w-full font-mono text-xs tabular-nums">
        <thead className="sticky top-0 bg-background text-muted-foreground">
          <tr>
            <th className="px-2 py-1 text-right font-normal">n</th>
            <th className="px-2 py-1 text-left font-normal">x(nP), exactly</th>
            <th className="px-2 py-1 text-right font-normal">digits</th>
            <th className="px-2 py-1 text-right font-normal">h(nP)</th>
            <th className="px-2 py-1 text-right font-normal">n²ĥ(P)</th>
            <th className="px-2 py-1 text-right font-normal">difference</th>
          </tr>
        </thead>
        <tbody>
          {rows.slice(0, shown).map((r) => (
            <tr key={r.n} style={{ color: r.n === shown ? INK.sum : undefined }}>
              <td className="px-2 py-0.5 text-right">{r.n}</td>
              <td className="min-w-[12rem] break-all px-2 py-0.5" style={{ color: r.n === shown ? INK.sum : INK.point }}>
                {xText(r.point, 18)}
              </td>
              <td className="px-2 py-0.5 text-right">{r.digits}</td>
              <td className="px-2 py-0.5 text-right">{fixed(r.naive, 3)}</td>
              <td className="px-2 py-0.5 text-right" style={{ color: INK.generator }}>
                {fixed(r.canonical, 3)}
              </td>
              <td className="px-2 py-0.5 text-right">{fixed(r.difference, 3)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Doubling
// ---------------------------------------------------------------------------

function DoublingPanel({ id, run }: { id: CurveId; run: Run }) {
  const [k, setK] = useState(K_MAX);
  const row = run.doubling[k];
  const error = Math.abs(row.value - run.hhat);
  return (
    <>
      <div className="grid gap-3 p-4 lg:grid-cols-2">
        <DoublingValues id={id} run={run} k={k} />
        <DoublingErrors run={run} k={k} />
      </div>
      <div className="px-4 pb-4">
        <div className="relative overflow-x-auto rounded-lg border border-border">
          <table className="w-full font-mono text-xs tabular-nums">
            <thead className="text-muted-foreground">
              <tr>
                <th className="px-2 py-1 text-right font-normal">k</th>
                <th className="px-2 py-1 text-right font-normal">point</th>
                <th className="px-2 py-1 text-right font-normal">digits in x</th>
                <th className="px-2 py-1 text-right font-normal">h(2ᵏP)/4ᵏ</th>
                <th className="px-2 py-1 text-right font-normal">error</th>
              </tr>
            </thead>
            <tbody>
              {run.doubling.slice(0, k + 1).map((r) => (
                <tr key={r.k} style={{ color: r.k === k ? INK.sum : undefined }}>
                  <td className="px-2 py-0.5 text-right">{r.k}</td>
                  <td className="px-2 py-0.5 text-right">{2 ** r.k}P</td>
                  <td className="px-2 py-0.5 text-right">{r.digits}</td>
                  <td className="px-2 py-0.5 text-right">{fixed(r.value, 10)}</td>
                  <td className="px-2 py-0.5 text-right">{num(Math.abs(r.value - run.hhat), 2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton onClick={() => setK((v) => Math.min(K_MAX, v + 1))} primary={k < K_MAX} disabled={k >= K_MAX}>
            Double once more
          </ActionButton>
          <ActionButton onClick={() => setK(0)}>Back to P</ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${2 ** k}P`} label={`after ${k} doubling${k === 1 ? '' : 's'}`} tone="cyan" />
          <DemoStat value={row.digits} label={`digits in x(${2 ** k}P)`} tone="cyan" />
          <DemoStat value={fixed(row.value, 8)} label={`h(${2 ** k}P)/${4 ** k}`} tone="emerald" />
          <DemoStat value={num(error, 2)} label="distance from ĥ(P) by local heights" />
        </div>
        <DemoCallout tone="emerald">
          {k === 0
            ? 'Start at P itself: h(P)/1 is the naive height, a rough first guess. Each doubling multiplies the digits by about four and divides the error by about four.'
            : `${k} doubling${k === 1 ? '' : 's'} reach ${2 ** k}P, a point whose x-coordinate has ${row.digits} digits. Repeated addition would need ${2 ** k - 1} steps to get there. The error has fallen to ${num(error, 2)}, roughly a factor of four per doubling.`}
        </DemoCallout>
        <Legend>
          <Key colour={INK.point}>h(2ᵏP)/4ᵏ</Key>
          <Key colour={INK.generator} dashed>
            ĥ(P) from local heights
          </Key>
          <Key colour={INK.measured} dashed>
            a slope of 4⁻ᵏ, for comparison
          </Key>
        </Legend>
        <DemoNote>
          This is the definition of the canonical height: ĥ(P) = lim h(2ᵏP)/4ᵏ. The error after k doublings is at most a constant over 4ᵏ, but the digits grow by four times per
          step, so the limit is never used in practice beyond a check.
        </DemoNote>
      </DemoControls>
    </>
  );
}

function DoublingValues({ id, run, k }: { id: CurveId; run: Run; k: number }) {
  const ref = useCanvas(
    (ctx, width, height) => {
      const vals = run.doubling.map((r) => r.value);
      const lo = Math.min(...vals, run.hhat);
      const hi = Math.max(...vals, run.hhat);
      const pad = Math.max((hi - lo) * 0.15, 1e-3);
      const plot = makePlot(width, height, [-0.5, K_MAX + 0.5], [lo - pad, hi + pad], { left: 58, right: 12, top: 26, bottom: 40 });
      drawAxes(ctx, plot, [0, 1, 2, 3, 4, 5, 6, 7], [lo, run.hhat, hi].filter((v, i, a) => a.findIndex((u) => Math.abs(u - v) < (hi - lo) * 0.08) === i), {
        xLabel: 'k (doublings)',
        fmtY: (v) => fixed(v, 3),
      });
      drawCurve(ctx, plot, [[-0.5, run.hhat], [K_MAX + 0.5, run.hhat]], INK.generator, 2, [6, 4]);
      const pts: [number, number][] = vals.slice(0, k + 1).map((v, i) => [i, v]);
      drawCurve(ctx, plot, pts, INK.point, 1.5);
      pts.forEach(([i, v]) => disc(ctx, plot.x(i), plot.y(v), i === k ? 5 : 3.5, i === k ? INK.sum : INK.point));
      label(ctx, `${id}: h(2ᵏP)/4ᵏ`, plot.left + 6, 14, INK.dim);
    },
    [id, run, k],
  );
  return <canvas ref={ref} className="h-[240px] w-full rounded-lg" aria-label="The values of the naive height of 2 to the k times P divided by 4 to the k, for k from 0 to 7, approaching the canonical height." />;
}

function DoublingErrors({ run, k }: { run: Run; k: number }) {
  const ref = useCanvas(
    (ctx, width, height) => {
      const logs = run.doubling.map((r) => Math.log10(Math.max(1e-16, Math.abs(r.value - run.hhat))));
      const top = Math.ceil(Math.max(...logs, -1)) + 0.3;
      const bottom = Math.floor(Math.min(...logs, -6)) - 0.3;
      const plot = makePlot(width, height, [-0.5, K_MAX + 0.5], [bottom, top], { left: 58, right: 12, top: 26, bottom: 40 });
      const yTicks: number[] = [];
      for (let t = Math.ceil(bottom); t <= top; t += 2) yTicks.push(t);
      drawAxes(ctx, plot, [0, 1, 2, 3, 4, 5, 6, 7], yTicks, { xLabel: 'k (doublings)', fmtY: (v) => powerOfTen(v) });
      // Reference slope: 4⁻ᵏ through the first point.
      const start = logs[0];
      drawCurve(ctx, plot, [[0, start], [K_MAX, start - K_MAX * Math.log10(4)]], INK.measured, 1.2, [4, 4]);
      const pts: [number, number][] = logs.slice(0, k + 1).map((v, i) => [i, v]);
      drawCurve(ctx, plot, pts, INK.point, 1.5);
      pts.forEach(([i, v]) => disc(ctx, plot.x(i), plot.y(v), i === k ? 5 : 3.5, i === k ? INK.sum : INK.point));
      label(ctx, 'error |h(2ᵏP)/4ᵏ − ĥ(P)|, log scale', plot.left + 6, 14, INK.dim);
    },
    [run, k],
  );
  return <canvas ref={ref} className="h-[240px] w-full rounded-lg" aria-label="The error of each doubling estimate on a log scale, falling about as fast as 4 to the minus k." />;
}

// ---------------------------------------------------------------------------
// Two routes, one number
// ---------------------------------------------------------------------------

function TwoRoutes({ id, run }: { id: CurveId; run: Run }) {
  const entry = getEntry(id);
  const ref = entry.ref?.regulator;
  const doubled = run.doubling[K_MAX].value;
  const agreeDoubling = agreement(run.hhat, doubled);
  const agreeRef = ref === undefined ? null : agreement(run.hhat, ref);
  return (
    <DemoControls>
      <div className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Two routes, one number: ĥ(P) for {id}</div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <DemoStat value={fixed(run.hhat, 12)} label="from local heights (Tate’s series at ∞ plus the denominator)" tone="emerald" />
        <DemoStat value={fixed(doubled, 12)} label={`from the limit, after ${K_MAX} doublings (agrees to ${agreeDoubling ?? '—'} decimals)`} tone="cyan" />
        <DemoStat
          value={ref === undefined ? '—' : fixed(ref, 12)}
          label={ref === undefined ? 'no LMFDB value stored for this curve' : `LMFDB regulator of ${id}, which is ĥ(P) for rank 1 (agrees to ${agreeRef ?? '—'} decimals)`}
        />
      </div>
    </DemoControls>
  );
}
