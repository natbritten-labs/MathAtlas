'use client';

import React, { useMemo, useState } from 'react';
import { INK, drawAxes, drawCurve, label, makePlot, useCanvas } from '@/components/LinearAlgebra/shared/canvas';
import { Key, Legend, SimButtons } from '@/components/LinearAlgebra/shared/ui';
import { useStepper } from '@/components/LinearAlgebra/Determinants/stepper';
import { fmtComplex } from '@/components/LinearAlgebra/Eigen/common';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { fmt, type Matrix, type Vec } from '@/lib/linear-algebra/dense';
import type { Complex } from '@/lib/linear-algebra/decompositions';
import { danglingNodes, errorHistory, googleMatrix, iterate, measuredRate, pointMass, spectrum, steadyState, type Spectrum } from '@/lib/linear-algebra/markov';
import { circlePositions, linkArrow, selfLoop } from './draw';
import { SPEED_PRESETS, type SpeedPreset } from './speed';
import { hexAlpha } from './weather';

/**
 * What sets the speed. On a small graph, power iteration runs from all the probability on page 1,
 * with damping (the Google matrix G) and without (the link matrix S, dangling pages jumping
 * uniformly). The chart plots log₁₀ of the distance to the steady state against the step: after a
 * few steps each run is a straight line of slope log₁₀|λ₂|, drawn dashed. The eigenvalues sit in the
 * complex plane inside the unit circle; damping multiplies every one except λ = 1 by d, so they all
 * fall inside the circle of radius d.
 */

const K = 80;
const BEAT = 0.1;
const UNDAMPED = INK.e1;
const DAMPED = INK.image;
const Y_MIN = -15;
const Y_MAX = 1;

type View = 'damped' | 'undamped';

interface Run {
  m: Matrix;
  sp: Spectrum | null;
  pi: Vec | null;
  errors: number[] | null;
  rate: number | null;
  path: Vec[];
}

function makeRun(preset: SpeedPreset, d: number): Run {
  const m = googleMatrix(preset.n, preset.edges, d);
  const sp = spectrum(m);
  const pi = steadyState(m);
  const p0 = pointMass(preset.n, 0);
  const errors = pi ? errorHistory(m, p0, pi, K) : null;
  return { m, sp, pi, errors, rate: errors ? measuredRate(errors) : null, path: iterate(m, p0, K) };
}

/** log₁₀ of an error, or NaN once it is at rounding level (so the curve stops). */
const logErr = (e: number) => (e > 1e-15 ? Math.log10(e) : NaN);

/** The predicted line: through the run at a step late enough for the slow part to dominate, with slope log₁₀|λ₂|. */
function predicted(errors: number[], second: number): [number, number][] | null {
  if (!(second > 1e-9)) return null;
  let lastValid = -1;
  errors.forEach((e, k) => {
    if (e > 1e-13) lastValid = k;
  });
  if (lastValid < 1) return null;
  const j = Math.max(1, lastValid - 10);
  const y0 = Math.log10(errors[j]);
  const slope = Math.log10(second);
  return [
    [0, y0 - j * slope],
    [K, y0 + (K - j) * slope],
  ];
}

function stepsTo(second: number): string {
  if (second >= 1) return 'never';
  if (second < 1e-9) return '1';
  return String(Math.ceil(-10 / Math.log10(second)));
}

function GraphPicture({ preset, path, k, colour }: { preset: SpeedPreset; path: Vec[]; k: number; colour: string }) {
  const dangling = useMemo(() => new Set(danglingNodes(preset.n, preset.edges)), [preset]);
  const ref = useCanvas(
    (ctx, w, h) => {
      const r0 = Math.min(w, h) * 0.34;
      const pos = circlePositions(preset.n, w / 2, h / 2 + 6, r0);
      const p = path[Math.min(k, path.length - 1)];
      const rad = (i: number) => 9 + 22 * Math.sqrt(p[i]);
      for (const e of preset.edges) {
        if (e.from === e.to) {
          const c = pos[e.from];
          const angle = Math.atan2(c.y - h / 2 - 6, c.x - w / 2);
          selfLoop(ctx, c, rad(e.from), angle, 'rgba(129, 140, 248, 0.8)', 1.5, 18);
          continue;
        }
        const mutual = preset.edges.some((f) => f.from === e.to && f.to === e.from);
        linkArrow(ctx, pos[e.from], pos[e.to], rad(e.from) + 2, rad(e.to) + 2, 'rgba(129, 140, 248, 0.8)', 1.5, mutual ? 0.14 : 0.06, 7);
      }
      for (let i = 0; i < preset.n; i++) {
        const c = pos[i];
        ctx.fillStyle = hexAlpha(colour, 0.25 + 0.65 * Math.min(1, p[i] * 2));
        ctx.beginPath();
        ctx.arc(c.x, c.y, rad(i), 0, 2 * Math.PI);
        ctx.fill();
        ctx.save();
        ctx.strokeStyle = colour;
        ctx.lineWidth = 1.5;
        if (dangling.has(i)) ctx.setLineDash([3, 3]);
        ctx.stroke();
        ctx.restore();
        label(ctx, String(i + 1), c.x, c.y, INK.text, 'center', 'bold 12px ui-sans-serif, system-ui, sans-serif');
        const below = c.y > h / 2 + 6;
        label(ctx, fmt(p[i], 3), c.x, c.y + (below ? rad(i) + 11 : -rad(i) - 9), INK.dim, 'center');
      }
      label(ctx, `p after ${Math.min(k, path.length - 1)} steps`, 10, 14, INK.dim);
    },
    [preset, path, k, colour, dangling],
  );
  return (
    <canvas
      ref={ref}
      className="h-[300px] w-full bg-[#0a0a1a]"
      aria-label="The small graph: numbered pages with arrows for links, each sized by its current probability. A dashed outline marks a page with no links out."
    />
  );
}

function ComplexPlane({ sS, sG, d }: { sS: Spectrum | null; sG: Spectrum | null; d: number }) {
  const ref = useCanvas(
    (ctx, w, h) => {
      const size = Math.min(w - 20, h - 20);
      const cx = w / 2;
      const cy = h / 2;
      const scale = size / 2 / 1.18;
      const X = (re: number) => cx + re * scale;
      const Y = (im: number) => cy - im * scale;
      ctx.strokeStyle = INK.grid;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(X(-1.18), cy);
      ctx.lineTo(X(1.18), cy);
      ctx.moveTo(cx, Y(1.18));
      ctx.lineTo(cx, Y(-1.18));
      ctx.stroke();
      // Unit circle and the circle of radius d.
      ctx.strokeStyle = INK.axis;
      ctx.beginPath();
      ctx.arc(cx, cy, scale, 0, 2 * Math.PI);
      ctx.stroke();
      ctx.save();
      ctx.setLineDash([5, 5]);
      ctx.strokeStyle = hexAlpha(DAMPED, 0.7);
      ctx.beginPath();
      ctx.arc(cx, cy, scale * d, 0, 2 * Math.PI);
      ctx.stroke();
      ctx.restore();
      label(ctx, `radius d = ${fmt(d, 2)}`, X(-d * 0.71) - 4, Y(d * 0.71) - 8, DAMPED, 'right');
      label(ctx, '|λ| = 1', X(0.71) + 6, Y(-0.71) + 10, INK.dim, 'left');
      const ring = (c: Complex, colour: string) => {
        ctx.save();
        ctx.strokeStyle = colour;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(X(c.re), Y(c.im), 11, 0, 2 * Math.PI);
        ctx.stroke();
        ctx.restore();
      };
      const plotSet = (sp: Spectrum | null, colour: string, filled: boolean) => {
        if (!sp) return;
        sp.values.forEach((c, i) => {
          ctx.beginPath();
          ctx.arc(X(c.re), Y(c.im), filled ? 5 : 6.5, 0, 2 * Math.PI);
          if (filled) {
            ctx.fillStyle = colour;
            ctx.fill();
          } else {
            ctx.strokeStyle = colour;
            ctx.lineWidth = 2;
            ctx.stroke();
          }
          // Ring every eigenvalue of size |λ₂| (complex pairs come together).
          if (i > 0 && Math.abs(Math.hypot(c.re, c.im) - sp.second) < 1e-6) ring(c, hexAlpha(colour, 0.8));
        });
      };
      plotSet(sS, UNDAMPED, false);
      plotSet(sG, DAMPED, true);
      label(ctx, 'λ = 1', X(1) + 6, Y(0) - 12, INK.eigen, 'left');
      label(ctx, 'eigenvalues', 10, 14, INK.dim);
    },
    [sS, sG, d],
  );
  return (
    <canvas
      ref={ref}
      className="h-[300px] w-full bg-[#0a0a1a]"
      aria-label="The complex plane with the unit circle and a dashed circle of radius d: hollow dots are the eigenvalues without damping, filled dots with damping."
    />
  );
}

function ErrorChart({ S, G, k }: { S: Run; G: Run; k: number }) {
  const ref = useCanvas(
    (ctx, w, h) => {
      const plot = makePlot(w, h, [0, K], [Y_MIN, Y_MAX], { left: 52, right: 14, top: 14, bottom: 36 });
      drawAxes(ctx, plot, [0, 20, 40, 60, 80], [-15, -12, -9, -6, -3, 0], {
        xLabel: 'step k',
        yLabel: 'log₁₀ error',
        fmtY: (v) => (v < 0 ? `−${-v}` : String(v)),
      });
      for (const [run, colour] of [
        [S, UNDAMPED],
        [G, DAMPED],
      ] as const) {
        if (!run.errors) continue;
        if (run.sp) {
          const line = predicted(run.errors, run.sp.second);
          if (line) drawCurve(ctx, plot, line, hexAlpha(colour, 0.85), 1.25, [6, 5]);
        }
        const all: [number, number][] = run.errors.map((e, i) => [i, logErr(e)]);
        drawCurve(ctx, plot, all, hexAlpha(colour, 0.22), 2);
        drawCurve(ctx, plot, all.slice(0, k + 1), colour, 2.5);
        const here = all[Math.min(k, all.length - 1)];
        if (Number.isFinite(here[1])) {
          ctx.fillStyle = colour;
          ctx.beginPath();
          ctx.arc(plot.x(here[0]), plot.y(here[1]), 4, 0, 2 * Math.PI);
          ctx.fill();
        }
      }
      label(ctx, 'rounding level', plot.left + plot.width - 4, plot.y(-15) - 8, INK.dim, 'right');
    },
    [S, G, k],
  );
  return (
    <canvas
      ref={ref}
      className="h-[290px] w-full bg-[#0a0a1a]"
      aria-label="Chart of log base ten of the error against the step, with and without damping, each with a dashed line of slope log base ten of the size of the second eigenvalue."
    />
  );
}

export function WhatSetsTheSpeed() {
  const [presetId, setPresetId] = useState('clusters');
  const [d, setD] = useState(0.85);
  const [view, setView] = useState<View>('undamped');
  const stepper = useStepper(K, BEAT);
  const preset = SPEED_PRESETS.find((p) => p.id === presetId) ?? SPEED_PRESETS[0];

  const S = useMemo(() => makeRun(preset, 1), [preset]);
  const G = useMemo(() => makeRun(preset, d), [preset, d]);
  const k = stepper.k;

  const rateText = (r: Run) => (r.rate === null ? '—' : fmt(r.rate, 3));
  const sS = S.sp?.second ?? NaN;
  const sG = G.sp?.second ?? NaN;

  return (
    <DemoFrame>
      <div className="grid gap-0 sm:grid-cols-2">
        <GraphPicture preset={preset} path={view === 'damped' ? G.path : S.path} k={k} colour={view === 'damped' ? DAMPED : UNDAMPED} />
        <ComplexPlane sS={S.sp} sG={G.sp} d={d} />
      </div>
      <ErrorChart S={S} G={G} k={k} />
      <DemoControls>
        <SimButtons running={stepper.running} onToggle={stepper.toggle} onStep={stepper.step} onReset={stepper.reset}>
          <span className="mr-1 font-mono text-sm tabular-nums text-slate-300">
            step {k} of {K}
          </span>
        </SimButtons>
        <OptionGroup
          aria-label="Choose a graph"
          options={SPEED_PRESETS.map((p) => ({ value: p.id, label: p.label }))}
          value={presetId}
          onValueChange={(id) => {
            setPresetId(id);
            stepper.reset();
          }}
        />
        <div className="grid items-end gap-4 sm:grid-cols-2">
          <LabeledSlider label="damping d" value={d} displayValue={fmt(d, 2)} min={0.5} max={0.99} step={0.01} onValueChange={setD} />
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs text-muted-foreground">Graph shows:</span>
            <OptionGroup<View>
              aria-label="Which run the graph shows"
              options={[
                { value: 'undamped', label: 'Without damping' },
                { value: 'damped', label: 'With damping' },
              ]}
              value={view}
              onValueChange={setView}
            />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat label="|λ₂| without damping" value={fmt(sS, 3)} tone="cyan" />
          <DemoStat label="error shrinks per step (measured)" value={rateText(S)} tone="cyan" />
          <DemoStat label={`|λ₂| with damping = d × ${fmt(sS, 3)}`} value={fmt(sG, 3)} tone="emerald" />
          <DemoStat label="error shrinks per step (measured)" value={rateText(G)} tone="emerald" />
          <DemoStat label="steps to 10⁻¹⁰, predicted, without damping" value={stepsTo(sS)} tone="cyan" />
          <DemoStat label="steps to 10⁻¹⁰, predicted, with damping" value={stepsTo(sG)} tone="emerald" />
          <DemoStat label="λ₂ without damping" value={S.sp && S.sp.values.length > 1 ? fmtComplex(S.sp.values[1]) : '—'} tone="cyan" />
          <DemoStat label="λ₂ with damping" value={G.sp && G.sp.values.length > 1 ? fmtComplex(G.sp.values[1]) : '—'} tone="emerald" />
        </div>
        <DemoCallout tone={sS >= 1 ? 'rose' : undefined}>{preset.note}</DemoCallout>
        <Legend>
          <Key colour={UNDAMPED}>without damping (hollow dots)</Key>
          <Key colour={DAMPED}>with damping d (filled dots)</Key>
          <Key colour={INK.muted} dashed>
            predicted: slope log₁₀|λ₂|
          </Key>
        </Legend>
        <DemoNote>
          Both runs start with all the probability on page 1, and the error is the distance |pₖ − π|₁ to the exact steady state. Without damping a page with no
          links out sends the surfer anywhere, as in PageRank. A straight line on a log scale means the error is multiplied by the same factor every step; its
          slope is log₁₀ of that factor.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
