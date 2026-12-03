'use client';

import React, { useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, LabeledSlider, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { getEntry } from '@/lib/bsd/catalogue';
import { advanceRun, createRun, FIT_FROM, fitExponent, lastIndexAtMost, logProductAt, type ProductRun } from '@/lib/bsd/experiment';
import { INK, MONO, drawAxes, drawCurve, label, makePlot, useAnimationLoop, useCanvas } from '../shared/canvas';
import { Key, Legend, SimButtons } from '../shared/ui';
import { RANK_COLOUR, RANK_LADDER, fmt, grouped, loglog, powerOfTen, type LadderId } from './shared';

/**
 * The running product ∏_{p ≤ X} N_p/p for the curves of smallest conductor with ranks 0 to 4,
 * counted live over the primes up to X, plotted as log ∏ against log log X beside reference
 * lines of slope 0 to 4, or in the original style: ∏ against log X on log–log axes.
 */

type View = 'loglog' | 'original';
const START_X = 10;
const PRESET_X = 10000;
const DECADES_PER_SECOND = 0.5;
const FRAME_BUDGET_MS = 10;
const X_LEFT = 10;
const Y_RANGE: [number, number] = [-2, 11];

function makeRuns(upTo: number): Record<LadderId, ProductRun> {
  const out = {} as Record<LadderId, ProductRun>;
  for (const id of RANK_LADDER) {
    out[id] = createRun(getEntry(id).curve);
    advanceRun(out[id], upTo);
  }
  return out;
}

export function TheRunningProduct() {
  // The runs are mutable and live in a ref; `tick` re-renders after they advance.
  const runs = useRef<Record<LadderId, ProductRun> | null>(null);
  if (runs.current === null) runs.current = makeRuns(PRESET_X);
  const [target, setTarget] = useState(PRESET_X);
  const [, setTick] = useState(0);
  const [selected, setSelected] = useState<LadderId[]>([...RANK_LADDER]);
  const [maxExp, setMaxExp] = useState(5);
  const [view, setView] = useState<View>('loglog');
  const [running, setRunning] = useState(false);
  const xMax = 10 ** maxExp;
  const all = runs.current;

  const advanceTo = (X: number, budget: number) => {
    let done = true;
    const each = budget / RANK_LADDER.length;
    for (const id of RANK_LADDER) done = advanceRun(all[id], X, each) && done;
    return done;
  };

  useAnimationLoop((dt) => {
    const done = advanceTo(target, FRAME_BUDGET_MS);
    if (done) {
      if (target >= xMax) setRunning(false);
      else setTarget((t) => Math.min(xMax, t * 10 ** (DECADES_PER_SECOND * dt)));
    }
    setTick((t) => (t + 1) % 1_000_000);
  }, running);

  const reached = Math.min(...RANK_LADDER.map((id) => all[id].reached));
  const shownTo = Math.min(reached, xMax);
  const points = RANK_LADDER.reduce((s, id) => s + all[id].counts.reduce((a, b) => a + b, 0), 0);

  const toggle = (id: LadderId) =>
    setSelected((cur) => (cur.includes(id) ? cur.filter((c) => c !== id) : RANK_LADDER.filter((c) => c === id || cur.includes(c))));

  const fits = RANK_LADDER.map((id) => fitExponent(all[id], FIT_FROM, shownTo));

  return (
    <DemoFrame>
      <ProductPlot runs={all} selected={selected} xMax={xMax} shownTo={shownTo} view={view} fits={fits} tickKey={`${reached}`} />
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          {RANK_LADDER.map((id, r) => (
            <ToggleButton key={id} pressed={selected.includes(id)} onPressedChange={() => toggle(id)} aria-label={`Show ${id}, rank ${r}`}>
              <span aria-hidden className="mr-1.5 inline-block h-2.5 w-2.5 rounded-full" style={{ background: RANK_COLOUR[r] }} />
              {id} (rank {r})
            </ToggleButton>
          ))}
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider
            label="Count primes up to X"
            value={maxExp}
            displayValue={`X = ${grouped(xMax)}`}
            min={2}
            max={5}
            step={0.25}
            onValueChange={(v) => setMaxExp(v)}
          />
          <OptionGroup
            aria-label="Plot style"
            options={[
              { value: 'loglog', label: 'log ∏ against log log X' },
              { value: 'original', label: '∏ against log X, log–log axes' },
            ]}
            value={view}
            onValueChange={setView}
          />
        </div>
        <SimButtons
          running={running}
          onToggle={() => {
            if (!running && target >= xMax) {
              // Already there: start again from the beginning.
              runs.current = makeRuns(START_X);
              setTarget(START_X);
            }
            setRunning(!running);
          }}
          onStep={() => {
            const next = Math.min(xMax, Math.max(target, START_X) * 10 ** 0.25);
            advanceTo(next, Infinity);
            setTarget(next);
          }}
          onReset={() => {
            setRunning(false);
            runs.current = makeRuns(START_X);
            setTarget(START_X);
          }}
          resetLabel="Back to X = 10"
        />
        <div className="relative overflow-x-auto">
          <table className="w-full min-w-[420px] text-left font-mono text-xs tabular-nums">
            <thead className="text-muted-foreground">
              <tr>
                <th className="py-1 pr-3 font-normal">curve</th>
                <th className="py-1 pr-3 font-normal">X reached</th>
                <th className="py-1 pr-3 font-normal">
                  ∏ N<sub>p</sub>/p
                </th>
                <th className="py-1 pr-3 font-normal">fitted slope</th>
                <th className="py-1 font-normal">rank</th>
              </tr>
            </thead>
            <tbody>
              {RANK_LADDER.map((id, r) => {
                const run = all[id];
                const product = Math.exp(logProductAt(run, shownTo));
                const fit = fits[r];
                return (
                  <tr key={id} className={selected.includes(id) ? '' : 'opacity-40'}>
                    <td className="py-1 pr-3" style={{ color: RANK_COLOUR[r] }}>
                      {id}
                    </td>
                    <td className="py-1 pr-3">{grouped(Math.min(run.reached, xMax))}</td>
                    <td className="py-1 pr-3">{product >= 1000 ? grouped(product) : fmt(product, 3)}</td>
                    <td className="py-1 pr-3">{fit ? `${fmt(fit.slope)} ± ${fmt(fit.spread)}` : '—'}</td>
                    <td className="py-1">{r}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <div className="flex flex-wrap gap-x-6 gap-y-1 text-xs text-muted-foreground">
          <span>
            primes counted: <span className="font-mono text-foreground">{grouped(all['11a1'].primes.length + all['11a1'].bad.length)}</span> per curve
          </span>
          <span>
            points counted (Σ N<sub>p</sub>, five curves): <span className="font-mono text-foreground">{grouped(points)}</span>
          </span>
          <span>
            largest prime: <span className="font-mono text-foreground">{grouped(all['11a1'].primes[all['11a1'].primes.length - 1] ?? 0)}</span>
          </span>
        </div>
        <Legend>
          <Key colour={INK.dim} dashed>
            reference slopes 0, 1, 2, 3, 4
          </Key>
          <Key colour={INK.measured} dashed>
            least-squares line from X = {FIT_FROM}, in each curve’s colour
          </Key>
        </Legend>
        <DemoCallout tone="fuchsia">
          {shownTo < 4 * FIT_FROM
            ? `Counting has reached X = ${grouped(shownTo)}: too few primes yet to fit a slope. Press Play.`
            : `Up to X = ${grouped(shownTo)} the fitted slopes are ${RANK_LADDER.filter((id) => selected.includes(id))
                .map((id) => `${fmt(fits[RANK_LADDER.indexOf(id)]?.slope)} for rank ${RANK_LADDER.indexOf(id)}`)
                .join(', ') || '(no curve selected)'}. Each settles near its rank, but slowly: the slope is still drifting at X = 10⁵.`}
        </DemoCallout>
        <DemoNote>
          ∏ runs over the primes of good reduction p ≤ X (11, 37, 389, 5077 and 2 are skipped for their curves). The slope is a
          least-squares fit of log ∏ against log log X for X from {FIT_FROM} to the X reached, sampled evenly in log log X; “±” is half
          the gap between the slopes fitted to the first and second halves of that range, a measure of how unsettled it is, not an error
          bar. At X = 10⁵ the rank-3 curve fits about 3.2 and the rank-4 curve about 4.3: near, not equal.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

function ProductPlot({
  runs,
  selected,
  xMax,
  shownTo,
  view,
  fits,
  tickKey,
}: {
  runs: Record<LadderId, ProductRun>;
  selected: LadderId[];
  xMax: number;
  shownTo: number;
  view: View;
  fits: (ReturnType<typeof fitExponent>)[];
  tickKey: string;
}) {
  const ref = useCanvas(
    (ctx, width, height) => {
      // Natural logs in the first view; base-10 logs (the axes of a log–log plot) in the second.
      const original = view === 'original';
      const fx = (X: number) => (original ? Math.log10(Math.log(X)) : loglog(X));
      const fy = (logProd: number) => (original ? logProd / Math.LN10 : logProd);
      const xRange: [number, number] = [fx(X_LEFT), fx(Math.max(xMax, 100))];
      const yRange: [number, number] = original ? [Y_RANGE[0] / Math.LN10, Y_RANGE[1] / Math.LN10] : Y_RANGE;
      const narrow = width < 480;
      const plot = makePlot(width, height, xRange, yRange, { left: narrow ? 44 : 56, right: 14, top: 14, bottom: 44 });
      const xTickValues = [10, 100, 1000, 10000, 100000].filter((X) => X <= Math.max(xMax, 100) * 1.0001);
      if (original) {
        const logXTicks = [2.5, 5, 10].filter((v) => Math.log10(v) >= xRange[0] - 1e-9 && Math.log10(v) <= xRange[1] + 1e-9);
        drawAxes(ctx, plot, logXTicks.map(Math.log10), [0, 1, 2, 3, 4], {
          xLabel: 'log X (log scale)',
          yLabel: narrow ? '∏' : '∏ Nₚ/p (log scale)',
          fmtX: (v) => String(Math.round(10 ** v * 10) / 10),
          fmtY: (v) => powerOfTen(10 ** Math.round(v)),
        });
      } else {
        drawAxes(ctx, plot, xTickValues.map(loglog), [-2, 0, 2, 4, 6, 8, 10], {
          xLabel: 'X, placed at log log X',
          yLabel: narrow ? 'log ∏' : 'log ∏ Nₚ/p',
          fmtX: (v) => powerOfTen(Math.round(Math.exp(Math.exp(v)))),
          fmtY: (v) => (v < 0 ? `−${-v}` : String(v)),
        });
      }
      // Reference lines of slope 0 … 4, from y = 0 at the left edge.
      const x0 = xRange[0];
      for (let r = 0; r <= 4; r++) {
        const y1 = r * (xRange[1] - x0);
        drawCurve(ctx, plot, [[x0, 0], [xRange[1], y1]], INK.dim, 1, [4, 5]);
        const yEnd = Math.min(yRange[1] * 0.97, y1);
        const xEnd = r === 0 ? xRange[1] : Math.min(xRange[1], x0 + yEnd / r);
        label(ctx, `slope ${r}`, plot.x(xEnd) - 4, plot.y(r === 0 ? 0 : yEnd) - 8, INK.dim, 'right');
      }
      // Each curve: its running product, and its fitted line.
      RANK_LADDER.forEach((id, r) => {
        if (!selected.includes(id)) return;
        const run = runs[id];
        const last = lastIndexAtMost(run, shownTo);
        const first = Math.max(0, lastIndexAtMost(run, X_LEFT));
        const pts: [number, number][] = [];
        const stride = Math.max(1, Math.floor((last - first) / 1500));
        for (let i = first; i <= last; i += stride) pts.push([fx(run.primes[i]), fy(run.logProduct[i])]);
        if (last >= first && last >= 0) pts.push([fx(run.primes[last]), fy(run.logProduct[last])]);
        drawCurve(ctx, plot, pts, RANK_COLOUR[r], 2);
        const fit = fits[r];
        if (fit) {
          const xa = loglog(fit.from);
          const xb = loglog(fit.to);
          const conv = (u: number) => (original ? u / Math.LN10 : u);
          // Convert the natural-log fit to the plotted coordinates.
          const toPlot = (u: number): [number, number] => [original ? Math.log10(Math.exp(u)) : u, conv(fit.slope * u + fit.intercept)];
          drawCurve(ctx, plot, [toPlot(xa), toPlot(xb)], RANK_COLOUR[r], 1.2, [6, 4]);
        }
        if (last >= 0) {
          const ex = plot.x(fx(run.primes[last]));
          const ey = plot.y(fy(run.logProduct[last]));
          if (ey > plot.top && ey < plot.top + plot.height) {
            ctx.fillStyle = RANK_COLOUR[r];
            ctx.beginPath();
            ctx.arc(ex, ey, 3.5, 0, 2 * Math.PI);
            ctx.fill();
          }
        }
      });
      label(ctx, `X = ${grouped(shownTo)}`, plot.left + 8, plot.top + 12, INK.accent, 'left', MONO);
    },
    [runs, selected, xMax, shownTo, view, fits, tickKey],
  );
  return (
    <canvas
      ref={ref}
      className="h-[400px] w-full"
      aria-label="The running product of N sub p over p for the selected curves, plotted against log log X, with reference lines of slope 0 to 4 and each curve's fitted line."
    />
  );
}
