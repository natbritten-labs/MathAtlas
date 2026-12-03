'use client';

import React, { useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { CATALOGUE, equationString, getEntry } from '@/lib/bsd/catalogue';
import type { Curve } from '@/lib/bsd/curve';
import { analyticRank } from '@/lib/langlands/lfunction';
import {
  advanceRun,
  createRun,
  FIT_FROM,
  fitExponent,
  scatterStats,
  twistData,
  type ExponentFit,
  type ProductRun,
} from '@/lib/bsd/experiment';
import { INK, MONO, drawAxes, drawCurve, label, makePlot, pointerPos, useCanvas, useChunkedLoop } from '../shared/canvas';
import { Key, Legend } from '../shared/ui';
import { RANK_COLOUR, fmt, grouped, powerOfTen, sci } from './shared';

/**
 * Slope against rank for many curves at once: every catalogue curve, and optionally quadratic
 * twists of 37a1 and 11a1, each counted live up to X, with the fitted slope of log ∏ N_p/p against
 * log log X plotted over the rank (from the tables, or for a twist the analytic rank of its
 * L-function, whose conductor is found from the functional equation).
 */

type Family = 'catalogue' | '37a1' | '11a1';
const X_CHOICES = [1000, 10000, 100000] as const;
type XChoice = (typeof X_CHOICES)[number];
const TWISTS = [-3, -4, 5, -7, 8, -8, -11, 12, 13, -15, 17, -19, -20, 21];
const FAMILY_MARK: Record<Family, string> = { catalogue: 'disc', '37a1': 'ring', '11a1': 'square' };

interface Item {
  id: string;
  family: Family;
  name: string;
  curve: Curve;
  /** Conductor, once known (for twists: found from the functional equation). */
  conductor: number | null;
  /** Rank from the tables, or the analytic rank for a twist; null until computed. */
  rank: number | null;
  twist?: { base: string; D: number; residual: number; nextResidual: number };
  run: ProductRun;
}

function catalogueItems(): Item[] {
  return CATALOGUE.map((e) => ({
    id: e.label,
    family: 'catalogue',
    name: e.label,
    curve: e.curve,
    conductor: e.conductor,
    rank: e.rank,
    run: createRun(e.curve),
  }));
}

function twistItems(base: '37a1' | '11a1'): Item[] {
  return TWISTS.map((D) => ({
    id: `${base}:${D}`,
    family: base,
    name: `${base} twisted by ${D < 0 ? `−${-D}` : D}`,
    curve: getEntry(base).curve, // replaced by the twist when it is set up
    conductor: null,
    rank: null,
    twist: { base, D, residual: NaN, nextResidual: NaN },
    run: createRun(getEntry(base).curve),
  }));
}

/** Work out a twist's equation, conductor and analytic rank (tens of milliseconds). */
function setUpTwist(item: Item): void {
  if (!item.twist) return;
  const base = getEntry(item.twist.base);
  const data = twistData(base.curve, base.conductor, item.twist.D);
  if (!data) {
    item.rank = -1;
    return;
  }
  const sorted = [...data.trials].sort((a, b) => a.residual - b.residual);
  item.curve = data.curve;
  item.conductor = data.conductor;
  item.rank = analyticRank(data.lData);
  item.twist = { ...item.twist, residual: sorted[0].residual, nextResidual: sorted[1].residual };
  item.run = createRun(data.curve);
}

export function SlopeIsRank() {
  const items = useRef<Item[] | null>(null);
  if (items.current === null) items.current = [...catalogueItems(), ...twistItems('37a1'), ...twistItems('11a1')];
  const [X, setX] = useState<XChoice>(10000);
  const [families, setFamilies] = useState<Record<Family, boolean>>({ catalogue: true, '37a1': false, '11a1': false });
  const [selected, setSelected] = useState<string>('5077a1');
  // Counting starts on mount and resumes whenever the target or the set of curves changes.
  const [running, setRunning] = useState(true);
  const [, setTick] = useState(0);
  const all = items.current;
  const included = all.filter((it) => families[it.family]);

  useChunkedLoop(
    (budget) => {
      const start = Date.now();
      let more = false;
      for (const it of included) {
        if (Date.now() - start >= budget) {
          more = true;
          break;
        }
        if (it.rank === null) setUpTwist(it);
        if (it.rank === -1) continue;
        if (!advanceRun(it.run, X, Math.max(1, budget - (Date.now() - start)))) more = true;
      }
      setTick((t) => (t + 1) % 1_000_000);
      return more;
    },
    running,
    { budgetMs: 12, onDone: () => setRunning(false) },
  );

  const ready = (it: Item, at: number) => it.rank !== null && it.rank >= 0 && it.run.reached >= at;
  const fitsAt = (at: number) =>
    included
      .filter((it) => ready(it, at))
      .map((it) => ({ it, fit: fitExponent(it.run, FIT_FROM, at) }))
      .filter((pt): pt is { it: Item; fit: ExponentFit } => pt.fit !== null);
  const points = fitsAt(X);
  const stats = scatterStats(points.map(({ it, fit }) => ({ rank: it.rank as number, slope: fit.slope })));
  // The same curves at each X (those shown now), so the three numbers compare like with like.
  const shown = new Set(points.map((pt) => pt.it.id));
  const byX = X_CHOICES.map((at) => {
    const pts = fitsAt(at).filter((pt) => shown.has(pt.it.id));
    return { at, count: pts.length, stats: scatterStats(pts.map(({ it, fit }) => ({ rank: it.rank as number, slope: fit.slope }))) };
  });
  const pending = included.length - points.length;
  const chosen = all.find((it) => it.id === selected) ?? null;
  const chosenFit = chosen && ready(chosen, X) ? fitExponent(chosen.run, FIT_FROM, X) : null;

  return (
    <DemoFrame>
      <ScatterCanvas points={points.map(({ it, fit }) => ({ it, slope: fit.slope }))} X={X} selected={selected} meanByRank={stats.meanSlopeByRank} onPick={setSelected} />
      <DemoControls>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <OptionGroup
            aria-label="Count up to X"
            options={X_CHOICES.map((v) => ({ value: v, label: `X = ${powerOfTen(v)}` }))}
            value={X}
            onValueChange={(v) => {
              setX(v);
              setRunning(true);
            }}
          />
          <div className="flex flex-wrap gap-2">
            {(['37a1', '11a1'] as const).map((f) => (
              <ToggleButton key={f} pressed={families[f]} onPressedChange={(on) => {
                  setFamilies((cur) => ({ ...cur, [f]: on }));
                  setRunning(true);
                }}
              >
                Add twists of {f}
              </ToggleButton>
            ))}
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${points.length} / ${included.length}`} label={pending > 0 ? `curves counted to X = ${grouped(X)} (computing…)` : `curves counted to X = ${grouped(X)}`} tone="teal" />
          <DemoStat value={fmt(stats.meanDistance)} label="mean distance |slope − rank|" tone="fuchsia" />
          <DemoStat value={fmt(stats.maxDistance)} label="largest distance" />
          <DemoStat value={fmt(stats.meanSlopeByRank[3])} label="mean slope of the rank-3 curves" />
        </div>
        <div className="relative overflow-x-auto">
          <table className="text-left font-mono text-xs tabular-nums">
            <caption className="mb-1 text-left font-sans text-xs text-muted-foreground">Mean distance from the diagonal at each X, for the same curves</caption>
            <tbody>
              <tr>
                {byX.map(({ at, count, stats: s }) => (
                  <td key={at} className="py-1 pr-6" style={{ color: at === X ? INK.accent : INK.measured }}>
                    X = {powerOfTen(at)}: {count === 0 ? '— not counted yet' : count < points.length ? `${fmt(s.meanDistance)} (${count} of ${points.length} counted so far)` : fmt(s.meanDistance)}
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
        {chosen && (
          <div className="rounded-lg border p-3 text-sm">
            <div className="font-semibold">{chosen.name}</div>
            <div className="break-all text-xs text-muted-foreground">{equationString(chosen.curve)}</div>
            <div className="mt-1 text-xs">
              {chosen.rank === null
                ? 'Computing its conductor and analytic rank…'
                : `Conductor ${chosen.conductor === null ? '—' : grouped(chosen.conductor)}; ${chosen.family === 'catalogue' ? `rank ${chosen.rank} (from the tables)` : `analytic rank ${chosen.rank} (the order of vanishing of its L-function at s = 1, found numerically)`}; fitted slope ${chosenFit ? `${fmt(chosenFit.slope)} ± ${fmt(chosenFit.spread)}` : '— (not counted to this X yet)'}.`}
            </div>
            {chosen.twist && chosen.rank !== null && chosen.rank >= 0 && (
              <div className="mt-1 text-xs text-muted-foreground">
                The functional equation holds at conductor {grouped(chosen.conductor ?? 0)} to {sci(chosen.twist.residual)}; the
                next best guess fails by {sci(chosen.twist.nextResidual)}.
              </div>
            )}
          </div>
        )}
        <Legend>
          <Key colour={INK.dim} dashed>
            slope = rank
          </Key>
          <Key colour={INK.accent}>mean slope for each rank</Key>
          <span>filled: catalogue · ring: twists of 37a1 · square: twists of 11a1 · colour: rank</span>
        </Legend>
        <DemoCallout tone="fuchsia">
          {stats.count === 0
            ? 'Counting…'
            : `At X = ${grouped(X)} the ${stats.count} slopes sit on average ${fmt(stats.meanDistance)} from their ranks. Try X = 10³ and then 10⁵: the cloud tightens, but slowly, because the error shrinks only like 1/log log X. The experiment suggests the rank; it does not compute it.`}
        </DemoCallout>
        <DemoNote>
          Click a point to see its curve. Each slope is fitted from X = {FIT_FROM}, as in the demo above. The three curves of conductor 11
          share their point counts, so they make a single dot. A twist’s rank is the analytic rank, found numerically; for ranks 0 and 1
          that is proved to be the rank (Gross–Zagier and Kolyvagin). Counting every curve to 10⁵ takes several seconds, longer with the
          twists.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

function ScatterCanvas({
  points,
  X,
  selected,
  meanByRank,
  onPick,
}: {
  points: { it: Item; slope: number }[];
  X: number;
  selected: string;
  meanByRank: (number | null)[];
  onPick: (id: string) => void;
}) {
  const placed = useRef<{ id: string; x: number; y: number }[]>([]);
  const ref = useCanvas(
    (ctx, width, height) => {
      const plot = makePlot(width, height, [-0.6, 4.6], [-2.5, 6], { left: 48, right: 14, top: 14, bottom: 40 });
      drawAxes(ctx, plot, [0, 1, 2, 3, 4], [-2, -1, 0, 1, 2, 3, 4, 5, 6], {
        xLabel: 'rank',
        yLabel: 'fitted slope',
        fmtY: (v) => (v < 0 ? `−${-v}` : String(v)),
      });
      drawCurve(ctx, plot, [[-0.6, -0.6], [4.6, 4.6]], INK.dim, 1.2, [5, 5]);
      meanByRank.forEach((m, r) => {
        if (m === null) return;
        drawCurve(ctx, plot, [[r - 0.32, m], [r + 0.32, m]], INK.accent, 2.5);
      });
      const out: { id: string; x: number; y: number }[] = [];
      points.forEach(({ it, slope }, i) => {
        const rank = it.rank as number;
        const jitter = ((((i + 1) * 0.6180339887) % 1) - 0.5) * 0.44;
        const x = plot.x(rank + jitter);
        const clamped = Math.max(-2.4, Math.min(5.9, slope));
        const y = plot.y(clamped);
        const colour = RANK_COLOUR[Math.min(4, rank)];
        ctx.lineWidth = 2;
        ctx.strokeStyle = colour;
        ctx.fillStyle = colour;
        const mark = FAMILY_MARK[it.family];
        ctx.beginPath();
        if (mark === 'square') ctx.rect(x - 4, y - 4, 8, 8);
        else ctx.arc(x, y, mark === 'disc' ? 4.5 : 4, 0, 2 * Math.PI);
        if (mark === 'disc') ctx.fill();
        else ctx.stroke();
        if (it.id === selected) {
          ctx.strokeStyle = INK.text;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(x, y, 9, 0, 2 * Math.PI);
          ctx.stroke();
          label(ctx, it.name, x + 12, y - 10, INK.text);
        }
        out.push({ id: it.id, x, y });
      });
      placed.current = out;
      label(ctx, `X = ${grouped(X)}`, plot.left + 8, plot.top + 12, INK.accent, 'left', MONO);
      if (points.length === 0) label(ctx, 'computing…', plot.left + plot.width / 2, plot.top + plot.height / 2, INK.dim, 'center');
    },
    [points, X, selected, meanByRank],
  );
  return (
    <canvas
      ref={ref}
      onClick={(e) => {
        const [px, py] = pointerPos(e);
        let best: { id: string; d: number } | null = null;
        for (const pt of placed.current) {
          const d = Math.hypot(pt.x - px, pt.y - py);
          if (d < 16 && (!best || d < best.d)) best = { id: pt.id, d };
        }
        if (best) onPick(best.id);
      }}
      className="h-[380px] w-full cursor-pointer"
      aria-label="Scatter plot of the fitted growth slope of each curve's running product against its rank, with the diagonal slope equals rank."
    />
  );
}
