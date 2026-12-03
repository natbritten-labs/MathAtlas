'use client';

import React, { useMemo, useRef, useState } from 'react';
import { makeBoard } from '@/components/Geometry/shared/board';
import { BASIS, INK, drawAxes, drawCurve, label, makePlot, pointerPos, useCanvas } from '@/components/LinearAlgebra/shared/canvas';
import { Key, Legend } from '@/components/LinearAlgebra/shared/ui';
import { MatrixInput, MatrixView } from '@/components/LinearAlgebra/shared/MatrixView';
import { drawGridAfter, drawGridBefore } from '@/components/LinearAlgebra/Transformations/figure';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { fmt, type Matrix } from '@/lib/linear-algebra/dense';
import { charPoly2, eigen2, shift, type Eigen2 } from '@/lib/linear-algebra/eigen-explore';
import { LIMIT, PRESETS, fmtComplex } from './common';

/**
 * The characteristic polynomial. Slide λ and watch two pictures of the same number: the parabola
 * p(λ) = det(A − λI), and the plane under A − λI with the unit square's image, whose signed area is
 * p(λ). At a root the grid collapses onto a line, and the direction that is crushed to zero (the
 * null space of A − λI) is the eigenvector for that λ. When the parabola floats clear of the axis, the
 * roots are a complex pair, shown in a small complex plane beside the readouts.
 */

const VIEW = { xMin: -3.2, xMax: 3.2, yMin: -3.2, yMax: 3.2 };
const STEP = 0.01;

/** Real eigenvalues (one entry for a repeated one). */
function realRoots(e: Eigen2): number[] {
  if (e.kind === 'complex') return [];
  if (e.kind === 'distinct') return [e.values[0].re, e.values[1].re];
  return [e.values[0].re];
}

/** A λ range that shows the roots (or the bottom of the parabola) with room either side. */
function lambdaRange(e: Eigen2): [number, number] {
  const centre = e.trace / 2;
  const spread = Math.sqrt(Math.abs(e.discriminant)) / 2;
  const half = Math.max(2.5, spread + 1.5);
  const lo = Math.max(-10, Math.floor((centre - half) * 2) / 2);
  const hi = Math.min(10, Math.ceil((centre + half) * 2) / 2);
  return [lo, hi];
}

function PolyPlot({ A, e, lambda, range, onLambda }: { A: Matrix; e: Eigen2; lambda: number; range: [number, number]; onLambda: (x: number) => void }) {
  const plotRef = useRef<ReturnType<typeof makePlot> | null>(null);
  const ref = useCanvas(
    (ctx, width, height) => {
      const [lo, hi] = range;
      const samples: [number, number][] = [];
      for (let i = 0; i <= 300; i++) {
        const x = lo + ((hi - lo) * i) / 300;
        samples.push([x, charPoly2(A, x)]);
      }
      const ys = samples.map((s) => s[1]);
      let yMin = Math.min(-1, ...ys);
      let yMax = Math.max(1, ...ys);
      // Keep the interesting part (near the axis) readable when the arms shoot up.
      const bottom = Math.min(...ys);
      yMax = Math.min(yMax, Math.max(4, Math.abs(bottom) * 3 + 2));
      yMin = Math.max(yMin, -Math.max(4, yMax));
      const pad = (yMax - yMin) * 0.06;
      const plot = makePlot(width, height, [lo, hi], [yMin - pad, yMax + pad], { left: 46, right: 12, top: 12, bottom: 40 });
      plotRef.current = plot;
      const step = hi - lo > 12 ? 4 : hi - lo > 6 ? 2 : 1;
      const xTicks: number[] = [];
      for (let t = Math.ceil(lo / step) * step; t <= hi + 1e-9; t += step) xTicks.push(Math.round(t * 100) / 100);
      const ySpan = yMax - yMin;
      const yStep = ySpan > 40 ? 20 : ySpan > 16 ? 5 : ySpan > 6 ? 2 : 1;
      const yTicks: number[] = [];
      for (let t = Math.ceil(yMin / yStep) * yStep; t <= yMax + 1e-9; t += yStep) yTicks.push(t);
      const show = (x: number) => fmt(x, 2);
      drawAxes(ctx, plot, xTicks, yTicks, { xLabel: 'λ', fmtX: show, fmtY: show });
      // The λ axis, where the roots are.
      ctx.strokeStyle = 'rgba(226, 232, 240, 0.55)';
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.moveTo(plot.left, plot.y(0));
      ctx.lineTo(plot.left + plot.width, plot.y(0));
      ctx.stroke();
      drawCurve(ctx, plot, samples, INK.area, 2.5);
      label(ctx, 'p(λ) = det(A − λI)', plot.left + 8, plot.top + 12, INK.area);

      for (const root of realRoots(e)) {
        ctx.fillStyle = INK.eigen;
        ctx.beginPath();
        ctx.arc(plot.x(root), plot.y(0), 5.5, 0, 2 * Math.PI);
        ctx.fill();
      }
      // The current λ.
      const x = plot.x(lambda);
      ctx.strokeStyle = 'rgba(226, 232, 240, 0.7)';
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.moveTo(x, plot.top);
      ctx.lineTo(x, plot.top + plot.height);
      ctx.stroke();
      ctx.setLineDash([]);
      const p = charPoly2(A, lambda);
      const py = Math.max(plot.top, Math.min(plot.top + plot.height, plot.y(p)));
      ctx.fillStyle = INK.text;
      ctx.beginPath();
      ctx.arc(x, py, 4.5, 0, 2 * Math.PI);
      ctx.fill();
    },
    [A, e, lambda, range],
  );

  const pick = (ev: React.PointerEvent<HTMLCanvasElement>) => {
    const plot = plotRef.current;
    if (!plot) return;
    const [px] = pointerPos(ev);
    onLambda(plot.xInv(px));
  };

  return (
    <canvas
      ref={ref}
      className="h-[300px] w-full touch-none bg-[#0a0a1a]"
      aria-label="The characteristic polynomial p of lambda, a parabola. Yellow dots mark its real roots, the eigenvalues. Press or drag on the plot to move lambda."
      onPointerDown={(ev) => {
        ev.currentTarget.setPointerCapture(ev.pointerId);
        pick(ev);
      }}
      onPointerMove={(ev) => {
        if (ev.buttons) pick(ev);
      }}
    />
  );
}

/** The plane under A − λI: grid, image of the unit square (area p(λ)), and at a root the crushed direction. */
function ShiftBoard({ A, e, lambda, rootIndex }: { A: Matrix; e: Eigen2; lambda: number; rootIndex: number | null }) {
  const ref = useCanvas(
    (ctx, width, height) => {
      const b = makeBoard(ctx, width, height, VIEW);
      const M = shift(A, lambda);
      const o = { x: 0, y: 0 };
      drawGridBefore(b);
      drawGridAfter(b, M);
      const c1 = { x: M[0][0], y: M[1][0] };
      const c2 = { x: M[0][1], y: M[1][1] };
      const far = { x: c1.x + c2.x, y: c1.y + c2.y };
      const p = charPoly2(A, lambda);
      const flat = rootIndex !== null;
      if (!flat) {
        const flipped = p < 0;
        b.polygon([o, c1, far, c2], { colour: flipped ? INK.flipped : INK.area, fill: flipped ? INK.flippedSoft : INK.areaSoft, width: 2 });
      }
      if (flat) {
        if (e.kind === 'repeated-full') {
          b.text(o, 'A − λI = 0: the whole plane is crushed to the origin', { colour: INK.eigen, dx: 0, dy: -18, align: 'center' });
        } else {
          // The image is a line (the column space); the crushed direction is the eigenvector.
          const col = Math.hypot(c1.x, c1.y) >= Math.hypot(c2.x, c2.y) ? c1 : c2;
          b.line(o, col, { colour: INK.column, width: 3 });
          const v = e.kind === 'distinct' ? e.vectors[rootIndex] : e.vectors[0];
          if (v) {
            const u = { x: v[0], y: v[1] };
            b.line(o, u, { colour: INK.eigen, width: 3, dash: [8, 5] });
            const tip = { x: u.x * 2.2, y: u.y * 2.2 };
            b.text(tip, 'crushed to 0: eigenvector', { colour: INK.eigen, dx: 8, dy: -10 });
          }
        }
      }
      b.arrow(o, c1, INK.e1, 2.5);
      b.arrow(o, c2, INK.e2, 2.5);
      b.point(o, INK.text, 3);
      b.text({ x: VIEW.xMin, y: VIEW.yMax }, flat ? 'det(A − λI) = 0' : `area ${fmt(p, 3)}`, { colour: flat ? INK.eigen : p < 0 ? INK.flipped : INK.area, dx: 8, dy: 14 });
    },
    [A, e, lambda, rootIndex],
  );
  return (
    <canvas
      ref={ref}
      className="h-[300px] w-full bg-[#0a0a1a]"
      aria-label="The plane under A minus lambda I. At an eigenvalue the grid collapses onto a line and the crushed direction, the eigenvector, is drawn dashed in yellow."
    />
  );
}

/** Where the eigenvalues sit in the complex plane. */
function ComplexInset({ e, lambda }: { e: Eigen2; lambda: number }) {
  const ref = useCanvas(
    (ctx, width, height) => {
      const reach = Math.max(1.5, ...e.values.map((v) => Math.max(Math.abs(v.re), Math.abs(v.im)) * 1.25), Math.min(10, Math.abs(lambda) * 1.1));
      const b = makeBoard(ctx, width, height, { xMin: -reach, xMax: reach, yMin: -reach, yMax: reach });
      b.axes(undefined, 'rgba(148, 163, 184, 0.5)');
      b.text({ x: b.visible.xMax, y: 0 }, 're', { colour: INK.muted, align: 'right', dx: -4, dy: 12 });
      b.text({ x: 0, y: b.visible.yMax }, 'im', { colour: INK.muted, dx: 6, dy: 12 });
      b.point({ x: Math.max(b.visible.xMin, Math.min(b.visible.xMax, lambda)), y: 0 }, 'rgba(226, 232, 240, 0.7)', 3);
      for (const v of e.values) {
        const p = { x: v.re, y: v.im };
        b.point(p, INK.eigen, 5.5);
      }
      if (e.kind === 'complex') {
        const top = e.values[0];
        b.text({ x: top.re, y: top.im }, fmtComplex(top, 3), { colour: INK.eigen, dx: 8, dy: -8 });
        b.text({ x: top.re, y: -top.im }, fmtComplex(e.values[1], 3), { colour: INK.eigen, dx: 8, dy: 14 });
      }
    },
    [e, lambda],
  );
  return (
    <canvas
      ref={ref}
      className="h-[170px] w-full shrink-0 bg-[#0a0a1a] sm:w-[200px]"
      aria-label="The complex plane with the two eigenvalues as yellow dots. Real eigenvalues sit on the horizontal axis; a complex pair sits above and below it."
    />
  );
}

export function CharPolynomial() {
  const [preset, setPreset] = useState('stretch');
  const [A, setA] = useState<Matrix>(PRESETS[0].matrix);
  const [lambda, setLambdaRaw] = useState(1.2);

  const e = useMemo(() => eigen2(A), [A]);
  const range = useMemo(() => lambdaRange(e), [e]);
  const roots = realRoots(e);
  const clampL = (x: number) => Math.max(range[0], Math.min(range[1], x));
  const shown = clampL(lambda);
  const rootIndex = (() => {
    const i = roots.findIndex((r) => Math.abs(r - shown) < 1e-9);
    return i >= 0 ? i : null;
  })();

  /** Set λ, snapping onto a root when it comes close. */
  const setLambda = (x: number) => {
    const reach = Math.max(0.04, (range[1] - range[0]) / 120);
    const near = roots.find((r) => Math.abs(r - x) < reach);
    setLambdaRaw(near !== undefined ? near : Math.round(clampL(x) / STEP) * STEP);
  };

  const choose = (id: string) => {
    const p = PRESETS.find((q) => q.id === id);
    if (!p) return;
    setPreset(id);
    setA(p.matrix);
  };
  const onMatrix = (next: number[][]) => {
    setPreset('');
    setA(next);
  };

  const [l1, l2] = e.values;
  const sum = { re: l1.re + l2.re, im: 0 };
  const product = l1.re * l2.re - l1.im * l2.im;
  const p = charPoly2(A, shown);
  const M = shift(A, shown);

  const callout = (() => {
    if (e.kind === 'complex')
      return {
        tone: 'rose' as const,
        text: `The parabola never meets the axis (discriminant ${fmt(e.discriminant, 3)} < 0), so no real λ makes A − λI crush a direction: no real eigenvector. The roots are the complex pair ${fmtComplex(l1)} and ${fmtComplex(l2)}.`,
      };
    if (rootIndex !== null) {
      if (e.kind === 'repeated-full')
        return {
          tone: 'amber' as const,
          text: `At λ = ${fmt(shown, 3)}, A − λI is the zero matrix: every vector is crushed, so every vector is an eigenvector.`,
        };
      return {
        tone: 'amber' as const,
        text: `At λ = ${fmt(shown, 3)}, det(A − λI) = 0: the grid collapses onto a line, and the yellow direction is sent to 0. Those vectors satisfy (A − λI)v = 0, that is, Av = ${fmt(shown, 3)}v.${e.kind === 'repeated-defective' ? ' The root is a double one, yet only one direction is crushed.' : ''}`,
      };
    }
    return null;
  })();

  return (
    <DemoFrame>
      <div className="grid gap-px bg-slate-800 sm:grid-cols-2">
        <PolyPlot A={A} e={e} lambda={shown} range={range} onLambda={setLambda} />
        <ShiftBoard A={A} e={e} lambda={shown} rootIndex={rootIndex} />
      </div>
      <DemoControls>
        <LabeledSlider
          label="λ"
          value={shown}
          displayValue={fmt(shown, 3)}
          min={range[0]}
          max={range[1]}
          step={STEP}
          onValueChange={setLambda}
          aria-label="lambda"
        />
        <div className="flex flex-wrap items-center gap-2">
          {roots.map((r, i) => (
            <ActionButton key={i} onClick={() => setLambdaRaw(r)} tone="amber">
              {roots.length === 1 ? `Jump to λ = ${fmt(r, 3)}` : `Jump to λ${i === 0 ? '₁' : '₂'} = ${fmt(r, 3)}`}
            </ActionButton>
          ))}
        </div>
        <OptionGroup aria-label="Choose a matrix" options={PRESETS.map((q) => ({ value: q.id, label: q.label }))} value={preset} onValueChange={choose} />
        <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
          <MatrixInput label="A =" value={A} onChange={onMatrix} columnColours={BASIS} min={-LIMIT} max={LIMIT} step={0.1} ariaLabel="The matrix A" />
          <MatrixView label="A − λI =" entries={M} columnColours={BASIS} digits={2} />
        </div>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
          <ComplexInset e={e} lambda={shown} />
          <div className="grid flex-1 grid-cols-2 gap-3 sm:grid-cols-3">
            <DemoStat label="trace = a + d" value={fmt(e.trace, 3)} />
            <DemoStat label="det = ad − bc" value={fmt(e.det, 3)} />
            <DemoStat label="discriminant = trace² − 4 det" value={fmt(e.discriminant, 3)} alarming={e.discriminant < 0} />
            <DemoStat label="λ₁" value={fmtComplex(l1)} tone="amber" />
            <DemoStat label="λ₂" value={fmtComplex(l2)} tone="amber" />
            <DemoStat label="p(λ) at the slider" value={fmt(rootIndex !== null ? 0 : p, 3)} />
            <DemoStat label="λ₁ + λ₂ (= trace)" value={fmtComplex(sum)} />
            <DemoStat label="λ₁ × λ₂ (= det)" value={fmt(product, 3)} />
          </div>
        </div>
        {callout && <DemoCallout tone={callout.tone}>{callout.text}</DemoCallout>}
        <Legend>
          <Key colour={INK.area}>p(λ), and the image of the unit square</Key>
          <Key colour={INK.flipped}>negative area</Key>
          <Key colour={INK.eigen}>eigenvalues, eigenvector</Key>
          <Key colour={INK.column}>the line everything lands on</Key>
          <Key colour={INK.e1}>first column of A − λI</Key>
          <Key colour={INK.e2}>second column</Key>
        </Legend>
        <DemoNote>
          The shaded parallelogram is where A − λI sends the unit square; its signed area is det(A − λI), the height of the parabola at the slider. The slider
          clicks onto a root when it comes close. For a 2 × 2 matrix p(λ) = λ² − (trace)λ + det, which is why the two eigenvalues add up to the trace and
          multiply to the determinant.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
