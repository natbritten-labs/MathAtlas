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
  OptionGroup,
} from '@/components/shared/DemoControls';
import { primesUpTo } from '@/lib/langlands/arith';
import { congruenceRow, formatBig, normalisedTau } from '@/lib/langlands/hecke';
import { sigmaTable } from '@/lib/langlands/qseries';
import {
  INK,
  disc,
  drawAxes,
  drawCurve,
  label,
  makePlot,
  pointerPos,
  useAnimationLoop,
  useCanvas,
} from '../shared/canvas';
import { EMERALD, ROSE, SKY, TAU_MAX, useTau } from './useTau';

/**
 * Ramanujan's third guess, |τ(p)| ≤ 2p^(11/2). View 1: τ(p) divided by the
 * bound, one point per prime, with a histogram growing in the margin. View 2:
 * |τ(p)| itself on logarithmic axes against 2p^(11/2) and p⁶. View 3: the
 * congruence τ(n) ≡ σ₁₁(n) modulo 691.
 */

type View = 'band' | 'log' | '691';

const HEIGHT = 360;
const BINS = 20;
const TABLE_ROWS = 10;
const PLAY_PER_SECOND = 500;
const MIN_LIMIT = 30;

function margins(width: number) {
  const hist = width < 520 ? 64 : 120;
  return { left: 46, right: hist + 14, top: 18, bottom: 38, hist };
}

function fixed(v: number, digits = 4): string {
  return (v < 0 ? '−' : '') + Math.abs(v).toFixed(digits);
}

interface PrimePoint {
  p: number;
  tau: bigint;
  /** τ(p) / 2p^(11/2) */
  x: number;
  logP: number;
  logTau: number;
}

export function RamanujanBound() {
  const { tau, progress } = useTau();
  const [view, setView] = useState<View>('band');
  const [limit, setLimit] = useState(1000);
  const [playing, setPlaying] = useState(false);
  const [picked, setPicked] = useState<number | null>(null);
  const [start, setStart] = useState(1);

  const points = useMemo<PrimePoint[]>(() => {
    if (!tau) return [];
    return primesUpTo(TAU_MAX).map((p) => ({
      p,
      tau: tau[p],
      x: normalisedTau(tau[p], p),
      logP: Math.log10(p),
      logTau: Math.log10(Math.abs(Number(tau[p]))),
    }));
  }, [tau]);

  const shown = useMemo(() => points.filter((pt) => pt.p <= limit), [points, limit]);

  const summary = useMemo(() => {
    const bins = new Array<number>(BINS).fill(0);
    let record: PrimePoint | null = null;
    let inside = 0;
    for (const pt of shown) {
      const b = Math.max(0, Math.min(BINS - 1, Math.floor(((pt.x + 1) / 2) * BINS)));
      bins[b]++;
      if (Math.abs(pt.x) <= 1) inside++;
      if (!record || Math.abs(pt.x) > Math.abs(record.x)) record = pt;
    }
    return { bins, record, inside };
  }, [shown]);

  const sigma = useMemo(() => (view === '691' ? sigmaTable(11, TAU_MAX) : null), [view]);
  const congruence = useMemo(() => {
    if (!sigma || !tau) return null;
    let agreeing = 0;
    for (let n = 1; n <= TAU_MAX; n++) {
      if (congruenceRow(n, tau[n], sigma[n]).quotient !== null) agreeing++;
    }
    return agreeing;
  }, [sigma, tau]);

  useAnimationLoop((dt) => {
    const next = Math.min(TAU_MAX, limit + Math.max(1, Math.round(dt * PLAY_PER_SECOND)));
    setLimit(next);
    if (next >= TAU_MAX) setPlaying(false);
  }, playing && tau !== null && view !== '691');

  const selected = picked !== null ? shown.find((pt) => pt.p === picked) ?? summary.record : summary.record;

  const bandPlot = (width: number, height: number) => {
    const m = margins(width);
    return { plot: makePlot(width, height, [0, limit * 1.02], [-1.18, 1.18], m), m };
  };
  const logRange = (): [[number, number], [number, number]] => [
    [Math.log10(2) - 0.05, Math.log10(Math.max(limit, MIN_LIMIT)) + 0.05],
    [0.5, 6 * Math.log10(Math.max(limit, MIN_LIMIT)) + 0.6],
  ];

  const canvasRef = useCanvas(
    (ctx, width, height) => {
      if (!tau) {
        label(ctx, `Multiplying out q ∏ (1 − qⁿ)²⁴ … ${Math.round(progress * 100)}%`, width / 2, height / 2, INK.dim, 'center');
        return;
      }
      if (view === 'band') {
        const { plot, m } = bandPlot(width, height);
        const step = limit <= 200 ? 50 : limit <= 800 ? 200 : limit <= 2000 ? 500 : 1000;
        const xTicks: number[] = [];
        for (let t = 0; t <= limit; t += step) xTicks.push(t);
        // the allowed band
        ctx.fillStyle = 'rgba(56, 189, 248, 0.07)';
        ctx.fillRect(plot.left, plot.y(1), plot.width, plot.y(-1) - plot.y(1));
        drawAxes(ctx, plot, xTicks, [-1, -0.5, 0, 0.5, 1], {
          xLabel: 'prime p',
          yLabel: 'τ(p) / 2p^(11/2)',
          fmtY: (v) => (v < 0 ? `−${Math.abs(v)}` : String(v)),
        });
        for (const edge of [1, -1]) {
          drawCurve(ctx, plot, [[0, edge], [limit * 1.02, edge]], INK.truth, 1.5, [6, 4]);
        }
        label(ctx, 'τ(p) = +2p^(11/2)', plot.left + 8, plot.y(1) - 9, INK.truth);
        label(ctx, 'τ(p) = −2p^(11/2)', plot.left + 8, plot.y(-1) + 10, INK.truth);
        const r = shown.length > 250 ? 1.9 : 2.6;
        for (const pt of shown) disc(ctx, plot.x(pt.p), plot.y(pt.x), r, Math.abs(pt.x) <= 1 ? INK.automorphic : INK.bad);

        // histogram in the right margin, sharing the vertical axis
        const hx = plot.left + plot.width + 10;
        const peak = Math.max(1, ...summary.bins);
        // the semicircle (2/π)√(1 − x²), scaled to the same area as the bars
        const binWidth = 2 / BINS;
        const semiPeak = (2 / Math.PI) * shown.length * binWidth;
        const scale = (m.hist - 6) / Math.max(peak, semiPeak);
        summary.bins.forEach((count, b) => {
          const y0 = plot.y(-1 + (b + 1) * binWidth);
          const y1 = plot.y(-1 + b * binWidth);
          ctx.fillStyle = 'rgba(56, 189, 248, 0.55)';
          ctx.fillRect(hx, y0 + 1, count * scale, y1 - y0 - 2);
        });
        ctx.strokeStyle = INK.truth;
        ctx.setLineDash([4, 4]);
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        for (let i = 0; i <= 80; i++) {
          const x = -1 + (2 * i) / 80;
          const density = (2 / Math.PI) * Math.sqrt(Math.max(0, 1 - x * x)) * shown.length * binWidth;
          const px = hx + density * scale;
          if (i === 0) ctx.moveTo(px, plot.y(x));
          else ctx.lineTo(px, plot.y(x));
        }
        ctx.stroke();
        ctx.setLineDash([]);
        label(ctx, 'how often', hx, plot.top + plot.height + 14, INK.dim);

        if (summary.record) {
          const rx = plot.x(summary.record.p);
          const ry = plot.y(summary.record.x);
          ctx.strokeStyle = INK.galois;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(rx, ry, 7, 0, 2 * Math.PI);
          ctx.stroke();
        }
        if (selected) {
          const sx = plot.x(selected.p);
          const sy = plot.y(selected.x);
          ctx.strokeStyle = INK.accent;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(sx, sy, 5, 0, 2 * Math.PI);
          ctx.stroke();
          const right = sx > plot.left + plot.width - 90;
          label(ctx, `p = ${selected.p}`, sx + (right ? -10 : 10), sy + (selected.x > 0 ? 14 : -14), INK.accent, right ? 'right' : 'left');
        }
        return;
      }
      if (view === 'log') {
        const [xr, yr] = logRange();
        const plot = makePlot(width, height, xr, yr, { left: 52, right: 16, top: 18, bottom: 38 });
        const xTicks = [2, 5, 10, 30, 100, 300, 1000, 3000].filter((v) => v <= Math.max(limit, MIN_LIMIT)).map(Math.log10);
        const yTicks: number[] = [];
        for (let e = 2; e <= yr[1]; e += yr[1] > 14 ? 4 : 2) yTicks.push(e);
        drawAxes(ctx, plot, xTicks, yTicks, {
          xLabel: 'prime p (logarithmic scale)',
          yLabel: '|τ(p)| (logarithmic scale)',
          fmtX: (v) => String(Math.round(10 ** v)),
          fmtY: (v) => `10^${v}`,
        });
        const line = (slope: number, shift: number): [number, number][] => [
          [xr[0], shift + slope * xr[0]],
          [xr[1], shift + slope * xr[1]],
        ];
        drawCurve(ctx, plot, line(6, 0), INK.open, 1.5, [3, 5]);
        drawCurve(ctx, plot, line(5.5, Math.log10(2)), INK.truth, 1.5, [6, 4]);
        for (const pt of shown) disc(ctx, plot.x(pt.logP), plot.y(pt.logTau), shown.length > 250 ? 1.9 : 2.6, INK.automorphic);
        const xe = xr[1] - 0.04;
        label(ctx, 'p⁶', plot.x(xe), plot.y(6 * xe) - 12, INK.open, 'right');
        label(ctx, '2p^(11/2)', plot.x(xe) - 30, plot.y(Math.log10(2) + 5.5 * xe) + 22, INK.truth, 'right');
        if (selected) {
          const sx = plot.x(selected.logP);
          const sy = plot.y(selected.logTau);
          ctx.strokeStyle = INK.accent;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(sx, sy, 5, 0, 2 * Math.PI);
          ctx.stroke();
          label(ctx, `p = ${selected.p}`, sx - 10, sy - 12, INK.accent, 'right');
        }
      }
    },
    [tau, progress, view, limit, shown, summary, selected],
  );

  const pick = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!shown.length || view === '691') return;
    const [px, py] = pointerPos(e);
    const width = e.currentTarget.clientWidth;
    let best: PrimePoint | null = null;
    let bestDist = Infinity;
    if (view === 'band') {
      const { plot } = bandPlot(width, HEIGHT);
      for (const pt of shown) {
        const d = Math.hypot(plot.x(pt.p) - px, plot.y(pt.x) - py);
        if (d < bestDist) {
          bestDist = d;
          best = pt;
        }
      }
    } else {
      const [xr, yr] = logRange();
      const plot = makePlot(width, HEIGHT, xr, yr, { left: 52, right: 16, top: 18, bottom: 38 });
      for (const pt of shown) {
        const d = Math.hypot(plot.x(pt.logP) - px, plot.y(pt.logTau) - py);
        if (d < bestDist) {
          bestDist = d;
          best = pt;
        }
      }
    }
    if (best) setPicked(best.p);
  };

  const rows = useMemo(() => {
    if (!sigma || !tau) return [];
    const first = Math.max(1, Math.min(TAU_MAX - TABLE_ROWS + 1, start));
    return Array.from({ length: TABLE_ROWS }, (_, i) => congruenceRow(first + i, tau[first + i], sigma[first + i]));
  }, [sigma, tau, start]);

  return (
    <DemoFrame>
      {view !== '691' ? (
        <canvas
          ref={canvasRef}
          className="block w-full cursor-crosshair touch-none"
          style={{ height: HEIGHT }}
          aria-label={
            view === 'band'
              ? 'Tau of p divided by twice p to the eleven halves for each prime p, all between minus one and one, with a histogram of the values'
              : 'The size of tau of p against p on logarithmic axes, below the lines two p to the eleven halves and p to the sixth'
          }
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            pick(e);
          }}
          onPointerMove={(e) => {
            if (e.buttons > 0 || e.pointerType === 'mouse') pick(e);
          }}
        />
      ) : (
        <div className="space-y-3 p-4" style={{ minHeight: HEIGHT }}>
          {tau && sigma ? (
            <div className="overflow-x-auto rounded-lg border">
              <table className="w-full whitespace-nowrap text-right font-mono text-xs tabular-nums">
                <thead className="text-muted-foreground">
                  <tr className="border-b">
                    <th className="px-3 py-1.5 text-left font-medium">n</th>
                    <th className="px-3 py-1.5 font-medium">τ(n)</th>
                    <th className="px-3 py-1.5 font-medium">
                      σ<sub>11</sub>(n)
                    </th>
                    <th className="px-3 py-1.5 font-medium">τ(n) mod 691</th>
                    <th className="px-3 py-1.5 font-medium">
                      σ<sub>11</sub>(n) mod 691
                    </th>
                    <th className="px-3 py-1.5 font-medium">
                      (σ<sub>11</sub>(n) − τ(n)) ÷ 691
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row) => {
                    const same = row.tauMod === row.sigmaMod;
                    return (
                      <tr key={row.n} className="border-b last:border-b-0">
                        <td className="px-3 py-1 text-left text-muted-foreground">{row.n}</td>
                        <td className={`px-3 py-1 ${SKY}`}>{formatBig(row.tau)}</td>
                        <td className="px-3 py-1 text-amber-400">{formatBig(row.sigma11)}</td>
                        <td className={`px-3 py-1 font-bold ${same ? EMERALD : ROSE}`}>{row.tauMod}</td>
                        <td className={`px-3 py-1 font-bold ${same ? EMERALD : ROSE}`}>{row.sigmaMod}</td>
                        <td className="px-3 py-1 text-foreground">
                          {row.quotient === null ? 'not a whole number' : formatBig(row.quotient)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="text-sm text-muted-foreground">Computing the coefficients… {Math.round(progress * 100)}%</div>
          )}
        </div>
      )}
      <DemoControls>
        <OptionGroup<View>
          aria-label="View"
          value={view}
          onValueChange={(v) => {
            setView(v);
            setPlaying(false);
          }}
          options={[
            { value: 'band', label: 'τ(p) against the bound' },
            { value: 'log', label: 'Raw size, log axes' },
            { value: '691', label: 'The 691 congruence' },
          ]}
        />
        {view !== '691' ? (
          <>
            <div className="grid gap-4 sm:grid-cols-[1fr_auto] sm:items-end">
              <LabeledSlider
                label="Primes up to"
                value={limit}
                min={MIN_LIMIT}
                max={TAU_MAX}
                step={10}
                onValueChange={(v) => {
                  setPlaying(false);
                  setLimit(v);
                }}
              />
              <div className="flex flex-wrap gap-2">
                <ActionButton
                  primary
                  disabled={!tau}
                  onClick={() => {
                    if (!playing && limit >= TAU_MAX) setLimit(MIN_LIMIT);
                    setPicked(null);
                    setPlaying(!playing);
                  }}
                >
                  {playing ? 'Pause' : 'Play'}
                </ActionButton>
                <ActionButton
                  onClick={() => {
                    setPlaying(false);
                    setPicked(null);
                    setLimit(MIN_LIMIT);
                  }}
                >
                  Reset
                </ActionButton>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <DemoStat value={shown.length || '—'} label={`primes up to ${limit.toLocaleString('en-US')}`} tone="cyan" />
              <DemoStat
                value={shown.length ? `${summary.inside} / ${shown.length}` : '—'}
                label="inside the band −1 … 1"
                tone="emerald"
                alarming={summary.inside < shown.length}
              />
              <DemoStat
                value={summary.record ? fixed(summary.record.x) : '—'}
                label={summary.record ? `closest approach to the edge so far, at p = ${summary.record.p} (amber ring)` : 'closest approach to the edge'}
                tone="amber"
              />
              <DemoStat
                value={selected ? fixed(selected.x) : '—'}
                label={selected ? `τ(${selected.p}) / 2·${selected.p}^(11/2), the selected prime` : 'selected prime'}
                tone="violet"
              />
            </div>
            {selected && (
              <DemoCallout tone="cyan">
                <span className="font-mono">
                  τ({selected.p}) = {formatBig(selected.tau)}
                </span>
                , while the bound 2 · {selected.p}
                <sup>11/2</sup> is about{' '}
                <span className="font-mono">{Math.round(2 * Math.pow(selected.p, 5.5)).toLocaleString('en-US')}</span>. The
                coefficient uses {Math.round(Math.abs(selected.x) * 100)}% of the room it is allowed.
              </DemoCallout>
            )}
            <DemoNote>
              {view === 'band' ? (
                <>
                  One sky dot per prime: the coefficient τ(p) of Δ divided by 2p<sup>11/2</sup>. Ramanujan’s guess is
                  that no dot leaves the band between the dashed lines. The bars on the right count how often each
                  height occurs; the dashed outline is a semicircle, which the bars seem to be settling towards. See
                  also The Sato–Tate Law.
                </>
              ) : (
                <>
                  The same primes without the rescaling. The dashed white line is 2p<sup>11/2</sup>, which Ramanujan
                  guessed and Deligne proved. The dotted grey line is p⁶: elementary estimates give a bound that grows
                  at that rate, half a power of p worse, and that half power is the hard part.
                </>
              )}{' '}
              Move the pointer over the chart to select a prime.
            </DemoNote>
          </>
        ) : (
          <>
            <LabeledSlider
              label="First row: n"
              value={start}
              min={1}
              max={TAU_MAX - TABLE_ROWS + 1}
              onValueChange={setStart}
            />
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              <DemoStat
                value={congruence === null ? '—' : `${congruence.toLocaleString('en-US')} / ${TAU_MAX.toLocaleString('en-US')}`}
                label={`values of n up to ${TAU_MAX.toLocaleString('en-US')} where 691 divides σ_11(n) − τ(n)`}
                tone="emerald"
                alarming={congruence !== null && congruence < TAU_MAX}
              />
              <DemoStat value="691" label="a prime; it divides the numerator of the Bernoulli number B_12" tone="amber" />
              <DemoStat value="1 in 691" label="the chance of one such agreement between unrelated numbers" tone="cyan" />
            </div>
            <DemoNote>
              Sky: τ(n), from the product. Amber: σ<sub>11</sub>(n), the sum of the eleventh powers of the divisors of
              n, which is pure arithmetic. The two numbers are wildly different in size, yet they leave the same
              remainder on division by 691 for every n (Ramanujan, 1916). The last column is the exact quotient.
            </DemoNote>
          </>
        )}
      </DemoControls>
    </DemoFrame>
  );
}
