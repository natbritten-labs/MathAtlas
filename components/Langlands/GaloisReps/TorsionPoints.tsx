'use client';

import React, { useMemo, useState } from 'react';
import {
  ActionButton,
  DemoCallout,
  DemoControls,
  DemoFrame,
  DemoNote,
  DemoStat,
  OptionGroup,
  ToggleButton,
} from '@/components/shared/DemoControls';
import { getCurve } from '@/lib/langlands/elliptic';
import {
  type Complex,
  type GridPoint,
  type PeriodBasis,
  addGridPoints,
  applyMatrix,
  complexRoots,
  conjugationMatrix,
  gridPointOrder,
  gridToComplex,
  nearestRoot,
  periodBasis,
  threeDivisionPolynomial,
  torsionX,
  twoDivisionPolynomial,
} from '@/lib/langlands/galois-reps';
import { polyToString } from '@/lib/langlands/polymod';
import { INK, disc, label, pointerPos, useCanvas } from '../shared/canvas';
import { MatrixDisplay, formatComplex } from './shared';

/**
 * Two pictures of the same n² points. Left: the torus C/Λ of the curve, drawn
 * as its period parallelogram, with the n × n grid of points of order
 * dividing n. Right: the x-coordinates of those points on the curve, found by
 * pushing each grid point through the Weierstrass ℘-function. For n = 2 and 3
 * the roots of the division polynomial are computed separately and ringed in
 * emerald where the two computations land on the same number.
 */

const HEIGHT = 320;
const CURVE_LABELS = ['37a', '11a', '14a', '32a', '389a'] as const;
const ORDERS = [2, 3, 4, 5] as const;
const PINK = '#f472b6';
const SMALL = '10px ui-sans-serif, system-ui, sans-serif';

const key = (pt: GridPoint) => `${pt[0]},${pt[1]}`;
const same = (a: GridPoint | null, b: GridPoint | null) => !!a && !!b && a[0] === b[0] && a[1] === b[1];

interface TorusLayout {
  toScreen: (z: Complex) => [number, number];
}

function torusLayout(basis: PeriodBasis, width: number, height: number): TorusLayout {
  const margin = { left: 26, right: 26, top: 34, bottom: 26 };
  const bw = basis.omega1.re + basis.omega2.re;
  const bh = basis.omega2.im;
  const s = Math.min((width - margin.left - margin.right) / bw, (height - margin.top - margin.bottom) / bh);
  const ox = margin.left + (width - margin.left - margin.right - s * bw) / 2;
  const oy = margin.top + (height - margin.top - margin.bottom - s * bh) / 2;
  return { toScreen: (z) => [ox + s * z.re, oy + s * (bh - z.im)] };
}

interface PlaneLayout {
  toScreen: (z: Complex) => [number, number];
  reRange: [number, number];
}

function planeLayout(values: readonly Complex[], width: number, height: number): PlaneLayout {
  const margin = { left: 22, right: 22, top: 36, bottom: 22 };
  let lo = Infinity;
  let hi = -Infinity;
  let im = 0;
  for (const v of values) {
    lo = Math.min(lo, v.re);
    hi = Math.max(hi, v.re);
    im = Math.max(im, Math.abs(v.im));
  }
  if (!Number.isFinite(lo)) [lo, hi] = [-1, 1];
  const span = Math.max(hi - lo, 1);
  lo -= 0.12 * span;
  hi += 0.12 * span;
  const w = width - margin.left - margin.right;
  const h = height - margin.top - margin.bottom;
  const half = Math.max(im * 1.2, 0.25 * span);
  const s = Math.min(w / (hi - lo), h / (2 * half));
  const cx = margin.left + w / 2;
  const cy = margin.top + h / 2;
  const mid = (lo + hi) / 2;
  return {
    toScreen: (z) => [cx + s * (z.re - mid), cy - s * z.im],
    reRange: [mid - w / (2 * s), mid + w / (2 * s)],
  };
}

function arrowHead(ctx: CanvasRenderingContext2D, x: number, y: number, angle: number, size = 6) {
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x - size * Math.cos(angle - 0.45), y - size * Math.sin(angle - 0.45));
  ctx.lineTo(x - size * Math.cos(angle + 0.45), y - size * Math.sin(angle + 0.45));
  ctx.closePath();
  ctx.fill();
}

/** A bowed double-headed arrow between two screen points, stopping short of both. */
function swapArrow(ctx: CanvasRenderingContext2D, a: [number, number], b: [number, number], colour: string) {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const len = Math.hypot(dx, dy);
  if (len < 1) return;
  const ux = dx / len;
  const uy = dy / len;
  const inset = Math.min(9, len / 3);
  const p0: [number, number] = [a[0] + ux * inset, a[1] + uy * inset];
  const p1: [number, number] = [b[0] - ux * inset, b[1] - uy * inset];
  const bow = Math.min(18, len * 0.16);
  const cx = (p0[0] + p1[0]) / 2 - uy * bow;
  const cy = (p0[1] + p1[1]) / 2 + ux * bow;
  ctx.save();
  ctx.strokeStyle = colour;
  ctx.fillStyle = colour;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(p0[0], p0[1]);
  ctx.quadraticCurveTo(cx, cy, p1[0], p1[1]);
  ctx.stroke();
  arrowHead(ctx, p1[0], p1[1], Math.atan2(p1[1] - cy, p1[0] - cx));
  arrowHead(ctx, p0[0], p0[1], Math.atan2(p0[1] - cy, p0[0] - cx));
  ctx.restore();
}

function ring(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, colour: string, width = 2, dash: number[] = []) {
  ctx.save();
  ctx.strokeStyle = colour;
  ctx.lineWidth = width;
  ctx.setLineDash(dash);
  ctx.beginPath();
  ctx.arc(x, y, r, 0, 2 * Math.PI);
  ctx.stroke();
  ctx.restore();
}

function niceStep(span: number): number {
  const raw = span / 5;
  const pow = 10 ** Math.floor(Math.log10(raw));
  const f = raw / pow;
  return (f < 1.5 ? 1 : f < 3.5 ? 2 : f < 7.5 ? 5 : 10) * pow;
}

export function TorsionPoints() {
  const [curveLabel, setCurveLabel] = useState<string>('37a');
  const [n, setN] = useState<number>(3);
  const [picked, setPicked] = useState<GridPoint[]>([
    [1, 0],
    [1, 1],
  ]);
  const [conjugate, setConjugate] = useState(true);
  const [hot, setHot] = useState<GridPoint | null>(null);

  const entry = getCurve(curveLabel);
  const E = entry.curve;
  const basis = useMemo(() => periodBasis(E), [E]);

  /** Every point of the grid with its x-coordinate (null at the origin). */
  const points = useMemo(() => {
    const out: Array<{ pt: GridPoint; x: Complex | null }> = [];
    for (let j = 0; j < n; j++) {
      for (let i = 0; i < n; i++) out.push({ pt: [i, j], x: torsionX(E, basis, n, [i, j]) });
    }
    return out;
  }, [E, basis, n]);
  const xOf = useMemo(() => new Map(points.map((p) => [key(p.pt), p.x])), [points]);

  /** Distinct x-coordinates (P and −P share one), each with the grid points above it. */
  const xValues = useMemo(() => {
    const out: Array<{ x: Complex; above: GridPoint[] }> = [];
    for (const { pt, x } of points) {
      if (!x) continue;
      const found = out.find((v) => Math.hypot(v.x.re - x.re, v.x.im - x.im) < 1e-7 * (1 + Math.hypot(x.re, x.im)));
      if (found) found.above.push(pt);
      else out.push({ x, above: [pt] });
    }
    return out;
  }, [points]);

  /** For n = 2 and 3: the division polynomial and its roots, computed without the lattice. */
  const division = useMemo(() => {
    if (n !== 2 && n !== 3) return null;
    const poly = n === 2 ? twoDivisionPolynomial(E) : threeDivisionPolynomial(E);
    const roots = complexRoots(poly);
    let worst = 0;
    for (const v of xValues) worst = Math.max(worst, nearestRoot(v.x, roots).distance);
    return { poly, roots, worst, name: n === 2 ? 'ψ₂²' : 'ψ₃' };
  }, [E, n, xValues]);

  const matrix = useMemo(() => conjugationMatrix(basis.shape, n), [basis.shape, n]);
  const fixedPoints = points.filter(({ pt }) => same(applyMatrix(matrix, pt, n), pt)).length;
  const realX = xValues.filter((v) => v.x.im === 0).length;
  const swappedPairs = (xValues.length - realX) / 2;

  const P = picked[0] ?? null;
  const Q = picked[1] ?? null;
  const sum = P && Q ? addGridPoints(P, Q, n) : null;
  const neg = (pt: GridPoint): GridPoint => [(n - pt[0]) % n, (n - pt[1]) % n];

  const roleColour = (pt: GridPoint): string | null =>
    same(pt, sum) ? INK.truth : same(pt, P) ? INK.accent : same(pt, Q) ? PINK : null;

  const torusRef = useCanvas(
    (ctx, width, height) => {
      const { toScreen } = torusLayout(basis, width, height);
      const corner = (i: number, j: number) => toScreen(gridToComplex(basis, 1, [i, j]));
      const [a, b, cc, d] = [corner(0, 0), corner(1, 0), corner(1, 1), corner(0, 1)];
      ctx.fillStyle = INK.panel;
      ctx.beginPath();
      ctx.moveTo(a[0], a[1]);
      for (const v of [b, cc, d]) ctx.lineTo(v[0], v[1]);
      ctx.closePath();
      ctx.fill();
      // grid lines
      ctx.strokeStyle = INK.grid;
      ctx.lineWidth = 1;
      for (let k = 1; k < n; k++) {
        const [p0, p1] = [toScreen(gridToComplex(basis, n, [k, 0])), toScreen(gridToComplex(basis, n, [k, n]))];
        const [q0, q1] = [toScreen(gridToComplex(basis, n, [0, k])), toScreen(gridToComplex(basis, n, [n, k]))];
        ctx.beginPath();
        ctx.moveTo(p0[0], p0[1]);
        ctx.lineTo(p1[0], p1[1]);
        ctx.moveTo(q0[0], q0[1]);
        ctx.lineTo(q1[0], q1[1]);
        ctx.stroke();
      }
      ctx.strokeStyle = INK.axis;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(a[0], a[1]);
      for (const v of [b, cc, d]) ctx.lineTo(v[0], v[1]);
      ctx.closePath();
      ctx.stroke();
      label(ctx, 'ω₁', b[0] + 5, b[1] + 11, INK.dim);
      label(ctx, 'ω₂', d[0] - 6, d[1] - 10, INK.dim, 'right');
      label(ctx, `The torus: ${n} × ${n} points of order dividing ${n}`, 10, 14, INK.galois);

      const at = (pt: GridPoint) => toScreen(gridToComplex(basis, n, pt));
      // copies on the far edges, which are glued to the near ones
      const copies: GridPoint[] = [];
      for (let k = 0; k <= n; k++) copies.push([n, k]);
      for (let k = 0; k < n; k++) copies.push([k, n]);
      for (const pt of copies) {
        const [x, y] = at(pt);
        ring(ctx, x, y, 3.5, 'rgba(251, 191, 36, 0.35)', 1);
      }
      // complex conjugation
      if (conjugate) {
        const done = new Set<string>();
        for (const { pt } of points) {
          const image = applyMatrix(matrix, pt, n);
          if (same(image, pt)) {
            const [x, y] = at(pt);
            ring(ctx, x, y, 9.5, INK.galois, 1.5);
            continue;
          }
          if (done.has(key(pt))) continue;
          done.add(key(pt));
          done.add(key(image));
          swapArrow(ctx, at(pt), at(image), 'rgba(251, 191, 36, 0.75)');
        }
      }
      for (const { pt } of points) {
        const [x, y] = at(pt);
        const origin = pt[0] === 0 && pt[1] === 0;
        const role = roleColour(pt);
        disc(ctx, x, y, role ? 7 : 5, role ?? (origin ? INK.muted : INK.galois));
        if (hot && (same(pt, hot) || same(pt, neg(hot)))) ring(ctx, x, y, 12, '#ffffff', 1.5, same(pt, hot) ? [] : [3, 3]);
        if (origin) label(ctx, 'O', x - 9, y + 11, INK.dim, 'right', SMALL);
      }
      if (P) label(ctx, same(P, Q) ? 'P = Q' : 'P', at(P)[0] + 10, at(P)[1] - 10, INK.accent);
      if (Q && !same(P, Q)) label(ctx, 'Q', at(Q)[0] + 10, at(Q)[1] - 10, PINK);
      if (sum && !same(sum, P) && !same(sum, Q)) label(ctx, 'P + Q', at(sum)[0] + 10, at(sum)[1] - 10, INK.truth);
    },
    [basis, n, points, matrix, conjugate, hot, picked],
  );

  const planeRef = useCanvas(
    (ctx, width, height) => {
      const values = [...xValues.map((v) => v.x), ...(division ? division.roots : [])];
      const { toScreen, reRange } = planeLayout(values, width, height);
      // real axis with a few ticks
      const [, y0] = toScreen({ re: 0, im: 0 });
      ctx.strokeStyle = INK.axis;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(8, y0);
      ctx.lineTo(width - 8, y0);
      ctx.stroke();
      const step = niceStep(reRange[1] - reRange[0]);
      for (let t = Math.ceil(reRange[0] / step) * step; t <= reRange[1]; t += step) {
        const [x] = toScreen({ re: t, im: 0 });
        if (x < 14 || x > width - 14) continue;
        ctx.beginPath();
        ctx.moveTo(x, y0 - 3);
        ctx.lineTo(x, y0 + 3);
        ctx.stroke();
        const text = Math.abs(t) < step / 1000 ? '0' : (t < 0 ? '−' : '') + String(Number(Math.abs(t).toPrecision(6)));
        label(ctx, text, x, y0 + 13, INK.muted, 'center', SMALL);
      }
      label(ctx, 'real axis', width - 10, y0 - 10, INK.muted, 'right', SMALL);
      label(ctx, 'Their x-coordinates, in the complex plane', 10, 14, INK.galois);

      if (conjugate) {
        for (const v of xValues) {
          const [x, y] = toScreen(v.x);
          if (v.x.im === 0) ring(ctx, x, y, 9.5, INK.galois, 1.5);
          else if (v.x.im > 0) swapArrow(ctx, [x, y], toScreen({ re: v.x.re, im: -v.x.im }), 'rgba(251, 191, 36, 0.75)');
        }
      }
      if (division) {
        for (const r of division.roots) {
          const [x, y] = toScreen(r);
          ring(ctx, x, y, 13, INK.match, 2);
        }
      }
      for (const v of xValues) {
        const [x, y] = toScreen(v.x);
        const role = v.above.map(roleColour).find((r) => r !== null) ?? null;
        disc(ctx, x, y, role ? 7 : 5, role ?? INK.galois);
        if (hot && v.above.some((pt) => same(pt, hot))) ring(ctx, x, y, 16, '#ffffff', 1.5);
      }
      const tag = (pt: GridPoint | null, text: string, colour: string) => {
        const x = pt && xOf.get(key(pt));
        if (!x) return;
        const [sx, sy] = toScreen(x);
        label(ctx, text, sx + 10, sy - 12, colour);
      };
      tag(P, same(P, Q) ? 'x(P) = x(Q)' : 'x(P)', INK.accent);
      if (!same(P, Q)) tag(Q, 'x(Q)', PINK);
      if (!same(sum, P) && !same(sum, Q)) tag(sum, 'x(P + Q)', INK.truth);
    },
    [xValues, division, conjugate, hot, picked, xOf],
  );

  const nearestGrid = (e: React.PointerEvent<HTMLCanvasElement>): GridPoint | null => {
    const [px, py] = pointerPos(e);
    const { toScreen } = torusLayout(basis, e.currentTarget.clientWidth, e.currentTarget.clientHeight);
    let best: GridPoint | null = null;
    let bestD = 30;
    for (let i = 0; i <= n; i++) {
      for (let j = 0; j <= n; j++) {
        const [x, y] = toScreen(gridToComplex(basis, n, [i, j]));
        const d = Math.hypot(px - x, py - y);
        if (d < bestD) {
          bestD = d;
          best = [i % n, j % n];
        }
      }
    }
    return best;
  };

  const nearestX = (e: React.PointerEvent<HTMLCanvasElement>): GridPoint | null => {
    const [px, py] = pointerPos(e);
    const values = [...xValues.map((v) => v.x), ...(division ? division.roots : [])];
    const { toScreen } = planeLayout(values, e.currentTarget.clientWidth, e.currentTarget.clientHeight);
    let best: GridPoint | null = null;
    let bestD = 30;
    for (const v of xValues) {
      const [x, y] = toScreen(v.x);
      const d = Math.hypot(px - x, py - y);
      if (d < bestD) {
        bestD = d;
        best = v.above[0];
      }
    }
    return best;
  };

  const hover = (pt: GridPoint | null) => {
    if (!same(pt, hot) && (pt || hot)) setHot(pt);
  };

  const pick = (pt: GridPoint | null) => {
    if (!pt) return;
    setHot(pt);
    setPicked((current) => (current.length >= 2 ? [pt] : [...current, pt]));
  };

  const changeOrder = (next: number) => {
    setN(next);
    setHot(null);
    setPicked([
      [1, 0],
      [next > 2 ? 1 : 0, 1],
    ]);
  };

  const coords = (pt: GridPoint) => `(${pt[0]}, ${pt[1]})`;
  const xText = (pt: GridPoint) => {
    const x = xOf.get(key(pt));
    return x ? formatComplex(x) : '∞ (the point O)';
  };
  const hotImage = hot ? applyMatrix(matrix, hot, n) : null;
  const minus = (v: number) => (v === n - 1 && n > 2 ? '−1' : String(v));

  return (
    <DemoFrame>
      <div className="grid grid-cols-1 md:grid-cols-2" style={{ background: INK.background }}>
        <canvas
          ref={torusRef}
          className="block w-full cursor-pointer"
          style={{ height: HEIGHT }}
          aria-label={`The period parallelogram of the curve ${curveLabel} with the ${n} by ${n} grid of points of order dividing ${n}. Tap two points to add them.`}
          onPointerMove={(e) => hover(nearestGrid(e))}
          onPointerLeave={(e) => e.pointerType === 'mouse' && hover(null)}
          onPointerDown={(e) => pick(nearestGrid(e))}
        />
        <canvas
          ref={planeRef}
          className="block w-full cursor-pointer border-t border-white/10 md:border-l md:border-t-0"
          style={{ height: HEIGHT }}
          aria-label={`The ${xValues.length} x-coordinates of those points in the complex plane; ${realX} are real.`}
          onPointerMove={(e) => hover(nearestX(e))}
          onPointerLeave={(e) => e.pointerType === 'mouse' && hover(null)}
          onPointerDown={(e) => hover(nearestX(e))}
        />
      </div>

      <DemoControls>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
          <div className="flex items-center gap-2">
            <span className="text-xs text-muted-foreground">Curve</span>
            <OptionGroup
              aria-label="Elliptic curve"
              options={CURVE_LABELS.map((value) => ({ value, label: value }))}
              value={curveLabel}
              onValueChange={(value) => {
                setCurveLabel(value);
                setHot(null);
              }}
            />
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs text-muted-foreground">Points of order dividing n =</span>
            <OptionGroup
              aria-label="The order n"
              options={ORDERS.map((value) => ({ value, label: String(value) }))}
              value={n}
              onValueChange={changeOrder}
            />
          </div>
          <ToggleButton pressed={conjugate} onPressedChange={setConjugate} tone="amber">
            Apply complex conjugation
          </ToggleButton>
          <ActionButton onClick={() => setPicked([])} disabled={picked.length === 0}>
            Clear P and Q
          </ActionButton>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${n}² = ${n * n}`} label={`points P with ${n}P = O, including O itself`} tone="amber" />
          <DemoStat
            value={`${xValues.length}`}
            label={`distinct x-coordinates (P and −P share one); ${realX} real`}
            tone="amber"
          />
          <DemoStat
            value={`${fixedPoints} fixed`}
            label={`grid points fixed by conjugation; the other ${n * n - fixedPoints} swap in pairs`}
            tone="amber"
          />
          <div>
            <MatrixDisplay
              colour={INK.galois}
              m={[
                [minus(matrix[0][0]), minus(matrix[0][1])],
                [minus(matrix[1][0]), minus(matrix[1][1])],
              ]}
            />
            <div className="mt-1 text-[10px] leading-tight text-muted-foreground">
              complex conjugation as a matrix modulo {n}, in the basis ω₁/{n}, ω₂/{n}
            </div>
          </div>
        </div>

        <div className="text-xs text-muted-foreground">
          {entry.equation} ({curveLabel}). The lattice is {basis.shape === 'rectangular' ? 'rectangular' : 'rhombic'}:
          ω₁ = {formatComplex(basis.omega1, 4)}, ω₂ = {formatComplex(basis.omega2, 4)}.
        </div>

        <DemoCallout tone="violet">
          {!P && <>Tap a point of the grid to call it P, then a second to call it Q.</>}
          {P && !Q && (
            <>
              P = {coords(P)} has order {gridPointOrder(P, n)} and x-coordinate {xText(P)}. Tap a second point to
              add it to P.
            </>
          )}
          {P && Q && sum && (
            <>
              P = {coords(P)}, Q = {coords(Q)}. Adding the two arrows and wrapping around the torus gives P + Q ={' '}
              {coords(sum)}: the coordinates simply add modulo {n}. On the curve, x(P) = {xText(P)}, x(Q) ={' '}
              {xText(Q)} and x(P + Q) = {xText(sum)}.
            </>
          )}
          {hot && hotImage && (
            <>
              {' '}
              Under the pointer: {coords(hot)}, with x = {xText(hot)}; conjugation sends it to {coords(hotImage)}
              {same(hot, hotImage) ? ', itself' : ''}.
            </>
          )}
        </DemoCallout>

        <DemoCallout tone={division ? 'emerald' : 'amber'}>
          {division ? (
            <>
              The emerald rings are the {division.roots.length} roots of {division.name} = {polyToString(division.poly)},
              found from the polynomial alone. Every x-coordinate computed from the torus lands inside a ring: the
              largest miss is {division.worst < 1e-12 ? 'below 10⁻¹²' : division.worst.toExponential(1)}. Conjugation
              fixes the {realX} real {realX === 1 ? 'root' : 'roots'} and swaps {swappedPairs}{' '}
              {swappedPairs === 1 ? 'pair' : 'pairs'}.
            </>
          ) : (
            <>
              For n = {n} the {xValues.length} x-coordinates are again the roots of a polynomial with whole-number
              coefficients, of degree {xValues.length}; here they are computed from the torus only. Conjugation
              fixes the {realX} real ones and swaps {swappedPairs} {swappedPairs === 1 ? 'pair' : 'pairs'}.
            </>
          )}
        </DemoCallout>

        <DemoNote>
          Left: the curve over the complex numbers is a torus, the parallelogram with opposite edges glued (faint
          circles on the far edges are the same points again). A point (i, j) of the grid stands for (i·ω₁ + j·ω₂)/n.
          Right: each amber dot is the x-coordinate of a grid point, computed with the Weierstrass ℘-function; hover
          or tap a dot on either side to ring its partner. Violet is P, pink is Q, white is P + Q. Amber arrows and
          rings show complex conjugation, which is one element of the Galois group; the other elements permute the
          same points but cannot be drawn so simply.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
