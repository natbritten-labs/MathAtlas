'use client';

import React, { useMemo, useRef, useState } from 'react';
import {
  DemoCallout,
  DemoControls,
  DemoFrame,
  DemoNote,
  DemoStat,
  OptionGroup,
  ToggleButton,
} from '@/components/shared/DemoControls';
import { getCurve, lSeriesCoefficients } from '@/lib/langlands/elliptic';
import { completedPartialSum, signChanges } from '@/lib/langlands/euler-products';
import { analyticRank, completedL, criticalZeros, hardyZ, lDataFor, type LData } from '@/lib/langlands/lfunction';
import {
  INK,
  disc,
  domainColour,
  drawAxes,
  drawCurve,
  label,
  makePlot,
  pointerPos,
  useCanvas,
  useChunkedLoop,
} from '../shared/canvas';
import { formatFixed, formatScientific, symlog } from './shared';

/**
 * The completed L-function Λ(E, s) of an elliptic curve, three ways: along the
 * real axis with a draggable point and its mirror image in s = 1; along the
 * critical line Re s = 1 as a real function Z(t) whose sign changes are
 * zeros; and, optionally, over a strip of the complex plane in colour.
 */

const LABELS = ['11a', '37a', '389a', '5077a', '14a', '32a'];

const S_MIN = -1;
const S_MAX = 3;
const REAL_N = 201;
/** Beyond about t = 20 the values on the critical line drop below what double precision resolves. */
const T_MAX = 18;
const DT = 0.04;
const Z_N = Math.round(T_MAX / DT) + 1;
const COLS = 150;
const ROWS = 34;
const TERMS = [10, 100, 1000];

const REAL_HEIGHT = 250;
const Z_HEIGHT = 210;
const PLANE_HEIGHT = 190;
const REAL_MARGIN = { left: 56, right: 16, top: 16, bottom: 36 };
const T_MARGIN = { left: 56, right: 16, top: 14, bottom: 36 };

interface CurveWork {
  data: LData;
  real: Float64Array;
  realDone: number;
  z: Float64Array;
  zDone: number;
  brackets: number[] | null;
  zeros: number[];
  centralOrder: number | null;
  plane: Uint8ClampedArray;
  planeCols: number;
}

const workCache = new Map<string, CurveWork>();

function workFor(curveLabel: string): CurveWork {
  let work = workCache.get(curveLabel);
  if (!work) {
    work = {
      data: lDataFor(curveLabel),
      real: new Float64Array(REAL_N),
      realDone: 0,
      z: new Float64Array(Z_N),
      zDone: 0,
      brackets: null,
      zeros: [],
      centralOrder: null,
      plane: new Uint8ClampedArray(COLS * ROWS * 4),
      planeCols: 0,
    };
    workCache.set(curveLabel, work);
  }
  return work;
}

const realS = (i: number) => S_MIN + ((S_MAX - S_MIN) * i) / (REAL_N - 1);

function linesDone(work: CurveWork): boolean {
  return work.realDone >= REAL_N && work.zDone >= Z_N && work.brackets !== null && work.zeros.length >= work.brackets.length;
}

function isDone(work: CurveWork, plane: boolean): boolean {
  return linesDone(work) && (!plane || work.planeCols >= COLS);
}

/** Do one small piece of the outstanding work. */
function advance(work: CurveWork, plane: boolean) {
  const { data } = work;
  if (work.realDone < REAL_N) {
    const end = Math.min(REAL_N, work.realDone + 8);
    for (let i = work.realDone; i < end; i++) work.real[i] = completedL(data, realS(i)).re;
    work.realDone = end;
  } else if (work.zDone < Z_N) {
    const end = Math.min(Z_N, work.zDone + 8);
    for (let i = work.zDone; i < end; i++) work.z[i] = hardyZ(data, i * DT);
    work.zDone = end;
  } else if (work.brackets === null) {
    // Skip t = 0, where Z vanishes exactly when the centre is a zero.
    work.brackets = signChanges(work.z.subarray(1)).map((i) => i + 1);
    work.centralOrder = analyticRank(data);
  } else if (work.zeros.length < work.brackets.length) {
    const i = work.brackets[work.zeros.length];
    const found = criticalZeros(data, i * DT, (i + 1) * DT, DT);
    work.zeros.push(found.length ? found[0] : (i + 0.5) * DT);
  } else if (plane && work.planeCols < COLS) {
    const c = work.planeCols;
    const t = ((c + 0.5) / COLS) * T_MAX;
    // Undo the decay of the gamma factor up the strip; a positive factor moves no zero and no colour.
    const boost = Math.exp((Math.PI * t) / 2);
    for (let r = 0; r < ROWS; r++) {
      const sigma = S_MAX - ((r + 0.5) / ROWS) * (S_MAX - S_MIN);
      const v = completedL(data, sigma, t);
      const [red, green, blue] = domainColour(v.re * boost, v.im * boost);
      const o = (r * COLS + c) * 4;
      work.plane[o] = red;
      work.plane[o + 1] = green;
      work.plane[o + 2] = blue;
      work.plane[o + 3] = 255;
    }
    work.planeCols++;
  }
}

function niceStep(span: number): number {
  const raw = span / 5;
  const power = 10 ** Math.floor(Math.log10(raw));
  const lead = raw / power;
  return (lead < 1.5 ? 1 : lead < 3.5 ? 2 : lead < 7.5 ? 5 : 10) * power;
}

export function MirrorSymmetry() {
  const [curveLabel, setCurveLabel] = useState('11a');
  const [s, setS] = useState(2.3);
  const [showSeries, setShowSeries] = useState(false);
  const [showPlane, setShowPlane] = useState(false);
  const [hoverT, setHoverT] = useState<number | null>(null);
  const [tick, setTick] = useState(0);
  const dragging = useRef(false);
  const offscreen = useRef<HTMLCanvasElement | null>(null);

  const entry = getCurve(curveLabel);
  const work = workFor(curveLabel);
  const w = work.data.rootNumber;
  const running = !isDone(work, showPlane);

  useChunkedLoop(
    (budgetMs) => {
      const start = performance.now();
      while (!isDone(work, showPlane) && performance.now() - start < budgetMs) advance(work, showPlane);
      setTick((t) => t + 1);
      return !isDone(work, showPlane);
    },
    running,
    { budgetMs: 9 },
  );

  // ---- the real axis ----
  const realRange = useMemo<[number, number]>(() => {
    let lo = 0;
    let hi = 0;
    for (let i = 0; i < work.realDone; i++) {
      lo = Math.min(lo, work.real[i]);
      hi = Math.max(hi, work.real[i]);
    }
    if (hi - lo < 1e-9) return [-1, 1];
    const pad = (hi - lo) * 0.12;
    return [lo < 0 ? lo - pad : -pad * 0.6, hi + pad];
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [work, tick]);

  const seriesCurves = useMemo(() => {
    if (!showSeries) return null;
    const coefficients = lSeriesCoefficients(entry.curve, TERMS[TERMS.length - 1]);
    const curves = TERMS.map((terms) => {
      const pts: [number, number][] = [];
      for (let i = 0; i <= 146; i++) {
        const x = 0.08 + (i * (S_MAX - 0.08)) / 146;
        pts.push([x, completedPartialSum(entry.conductor, coefficients, x, terms)]);
      }
      return pts;
    });
    return { coefficients, curves };
  }, [showSeries, entry]);

  const here = useMemo(() => completedL(work.data, s).re, [work, s]);
  const mirror = useMemo(() => completedL(work.data, 2 - s).re, [work, s]);
  const mismatch = here - w * mirror;

  const realPlot = (width: number, height: number) => makePlot(width, height, [S_MIN, S_MAX], realRange, REAL_MARGIN);

  const realRef = useCanvas(
    (ctx, width, height) => {
      const plot = realPlot(width, height);
      const step = niceStep(realRange[1] - realRange[0]);
      const yTicks: number[] = [];
      for (let t = Math.ceil(realRange[0] / step) * step; t <= realRange[1]; t += step) yTicks.push(t);
      const digits = step >= 1 ? 0 : step >= 0.1 ? 1 : 2;

      if (showSeries) {
        ctx.fillStyle = INK.galoisSoft;
        ctx.globalAlpha = 0.35;
        ctx.fillRect(plot.x(1.5), plot.top, plot.x(S_MAX) - plot.x(1.5), plot.height);
        ctx.globalAlpha = 1;
      }
      drawAxes(ctx, plot, [-1, 0, 1, 2, 3], yTicks, {
        xLabel: 'real s',
        yLabel: 'Λ(E, s)',
        fmtX: (v) => (v < 0 ? `−${Math.abs(v)}` : String(v)),
        fmtY: (v) => formatFixed(v, digits),
      });
      drawCurve(ctx, plot, [[S_MIN, 0], [S_MAX, 0]], INK.axis, 1);
      // the mirror
      drawCurve(ctx, plot, [[1, realRange[0]], [1, realRange[1]]], INK.truth, 1.3, [5, 4]);
      label(ctx, 'mirror: s = 1', plot.x(1) + 6, plot.top + 10, INK.truth);

      if (seriesCurves) {
        seriesCurves.curves.forEach((pts, i) => {
          ctx.globalAlpha = 0.45 + 0.25 * i;
          drawCurve(ctx, plot, pts, INK.galois, 1.6, i === 0 ? [2, 4] : i === 1 ? [7, 4] : []);
        });
        ctx.globalAlpha = 1;
        label(ctx, 'the sum converges absolutely only here', plot.x(S_MAX) - 6, plot.top + plot.height - 12, INK.galois, 'right');
      }

      const pts: [number, number][] = [];
      for (let i = 0; i < work.realDone; i++) pts.push([realS(i), work.real[i]]);
      drawCurve(ctx, plot, pts, INK.automorphic, 2.4);

      if (work.realDone >= REAL_N) {
        const xa = plot.x(s);
        const xb = plot.x(2 - s);
        const ya = plot.y(here);
        const yb = plot.y(mirror);
        const ok = Math.abs(mismatch) <= 1e-9 * (Math.abs(here) + 1e-12);
        ctx.strokeStyle = ok ? INK.match : INK.bad;
        ctx.lineWidth = 1.5;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        if (w === 1) {
          ctx.moveTo(xa, ya);
          ctx.lineTo(xb, yb);
        } else {
          // equal and opposite: two stalks from the axis
          ctx.moveTo(xa, plot.y(0));
          ctx.lineTo(xa, ya);
          ctx.moveTo(xb, plot.y(0));
          ctx.lineTo(xb, yb);
        }
        ctx.stroke();
        ctx.setLineDash([]);
        disc(ctx, xb, yb, 6, INK.match);
        disc(ctx, xa, ya, 8, INK.accent);
        ctx.strokeStyle = INK.truth;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(xa, ya, 8, 0, 2 * Math.PI);
        ctx.stroke();
        const up = (y: number) => (y < plot.top + 28 ? 16 : -16);
        label(ctx, 's', xa, ya + up(ya), INK.accent, 'center');
        if (Math.abs(s - 1) > 0.12) label(ctx, '2 − s', xb, yb + up(yb), INK.match, 'center');
      }
    },
    [work, tick, realRange, s, here, mirror, mismatch, w, showSeries, seriesCurves],
  );

  const dragTo = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const [px] = pointerPos(e);
    const plot = realPlot(e.currentTarget.clientWidth, REAL_HEIGHT);
    setS(Math.max(S_MIN, Math.min(S_MAX, Math.round(plot.xInv(px) * 100) / 100)));
  };

  // ---- the critical line ----
  const zRange = useMemo<[number, number]>(() => {
    let m = 1;
    for (let i = 0; i < work.zDone; i++) m = Math.max(m, Math.abs(work.z[i]));
    const top = symlog(m) * 1.08;
    return [-top, top];
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [work, tick]);

  const zPlot = (width: number, height: number) => makePlot(width, height, [0, T_MAX], zRange, T_MARGIN);
  const tTicks = [0, 3, 6, 9, 12, 15, 18];

  const zRef = useCanvas(
    (ctx, width, height) => {
      const plot = zPlot(width, height);
      const limit = Math.expm1(zRange[1]);
      const marks = [1, 3, 10, 30, 100].filter((v) => v <= limit);
      const yTicks = [...marks.map((v) => -v).reverse(), 0, ...marks].map(symlog);
      drawAxes(ctx, plot, tTicks, yTicks, {
        xLabel: 'height t on the critical line s = 1 + it',
        yLabel: 'Z(t)',
        fmtY: (v) => {
          const raw = Math.round(Math.sign(v) * Math.expm1(Math.abs(v)));
          return raw < 0 ? `−${Math.abs(raw)}` : String(raw);
        },
      });
      drawCurve(ctx, plot, [[0, 0], [T_MAX, 0]], INK.axis, 1);
      const pts: [number, number][] = [];
      for (let i = 0; i < work.zDone; i++) pts.push([i * DT, symlog(work.z[i])]);
      drawCurve(ctx, plot, pts, INK.automorphic, 2);
      for (const zero of work.zeros) disc(ctx, plot.x(zero), plot.y(0), 4, INK.match);
      if (work.centralOrder !== null && work.centralOrder > 0) {
        disc(ctx, plot.x(0), plot.y(0), 6, INK.accent);
        label(ctx, `zero of order ${work.centralOrder} at the centre`, plot.x(0) + 10, plot.top + 10, INK.accent);
      }
      if (hoverT !== null && work.zDone >= Z_N) {
        const zv = hardyZ(work.data, hoverT);
        const hx = plot.x(hoverT);
        ctx.strokeStyle = INK.muted;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(hx, plot.top);
        ctx.lineTo(hx, plot.top + plot.height);
        ctx.stroke();
        disc(ctx, hx, plot.y(symlog(zv)), 4, INK.truth);
        const right = hx > plot.left + plot.width - 150;
        label(ctx, `t = ${formatFixed(hoverT, 2)}, Z = ${formatFixed(zv, 3)}`, hx + (right ? -8 : 8), plot.top + plot.height - 10, INK.truth, right ? 'right' : 'left');
      }
      if (work.zDone < Z_N) label(ctx, 'computing…', plot.left + plot.width - 8, plot.top + 10, INK.dim, 'right');
    },
    [work, tick, zRange, hoverT],
  );

  const hover = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const [px] = pointerPos(e);
    const plot = zPlot(e.currentTarget.clientWidth, Z_HEIGHT);
    setHoverT(Math.max(0, Math.min(T_MAX, plot.xInv(px))));
  };

  // ---- the complex plane ----
  const planeRef = useCanvas(
    (ctx, width, height) => {
      if (!showPlane) return;
      const plot = makePlot(width, height, [0, T_MAX], [S_MIN, S_MAX], T_MARGIN);
      if (!offscreen.current) {
        offscreen.current = document.createElement('canvas');
        offscreen.current.width = COLS;
        offscreen.current.height = ROWS;
      }
      const off = offscreen.current.getContext('2d');
      if (off) {
        off.putImageData(new ImageData(new Uint8ClampedArray(work.plane), COLS, ROWS), 0, 0);
        ctx.imageSmoothingEnabled = true;
        ctx.drawImage(offscreen.current, plot.left, plot.top, plot.width, plot.height);
      }
      drawAxes(ctx, plot, tTicks, [-1, 0, 1, 2, 3], {
        xLabel: 'imaginary part t',
        yLabel: 'real part σ',
        fmtY: (v) => (v < 0 ? `−${Math.abs(v)}` : String(v)),
      });
      drawCurve(ctx, plot, [[0, 1], [T_MAX, 1]], INK.truth, 1.2, [5, 4]);
      label(ctx, 'critical line σ = 1', plot.left + plot.width - 8, plot.y(1) - 10, INK.truth, 'right');
      ctx.strokeStyle = INK.truth;
      ctx.lineWidth = 1.2;
      for (const zero of work.zeros) {
        ctx.beginPath();
        ctx.arc(plot.x(zero), plot.y(1), 5, 0, 2 * Math.PI);
        ctx.stroke();
      }
      if (work.planeCols < COLS) {
        label(ctx, `colouring… ${Math.round((100 * work.planeCols) / COLS)}%`, plot.left + plot.width - 8, plot.top + 10, INK.text, 'right');
      }
    },
    [work, tick, showPlane],
  );

  const ready = linesDone(work);
  const seriesHere =
    seriesCurves && s > 0.05
      ? TERMS.map((terms) => completedPartialSum(entry.conductor, seriesCurves.coefficients, s, terms))
      : null;

  return (
    <DemoFrame>
      <canvas
        ref={realRef}
        className="block w-full cursor-ew-resize touch-none"
        style={{ height: REAL_HEIGHT }}
        aria-label={`The completed L-function of the curve ${curveLabel} for real s from minus one to three, with a draggable point at s and its mirror image at two minus s`}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          dragging.current = true;
          dragTo(e);
        }}
        onPointerMove={(e) => {
          if (dragging.current) dragTo(e);
        }}
        onPointerUp={() => {
          dragging.current = false;
        }}
        onPointerCancel={() => {
          dragging.current = false;
        }}
      />
      <canvas
        ref={zRef}
        className="block w-full cursor-crosshair touch-pan-y touch-pinch-zoom border-t"
        style={{ height: Z_HEIGHT }}
        aria-label={`The real function Z of t on the critical line for the curve ${curveLabel}, for t from zero to ${T_MAX}, with its zeros marked`}
        onPointerMove={hover}
        onPointerDown={hover}
        onPointerLeave={() => setHoverT(null)}
      />
      {showPlane && (
        <canvas
          ref={planeRef}
          className="block w-full border-t"
          style={{ height: PLANE_HEIGHT }}
          aria-label={`The completed L-function of ${curveLabel} over a strip of the complex plane, coloured by argument and size, with its zeros on the line real part one`}
        />
      )}
      <DemoControls>
        <OptionGroup<string>
          aria-label="Elliptic curve"
          value={curveLabel}
          onValueChange={(v) => {
            setCurveLabel(v);
            setHoverT(null);
          }}
          options={LABELS.map((l) => ({ value: l, label: `${l} (w = ${getCurve(l).rootNumber === 1 ? '+1' : '−1'})` }))}
        />
        <div className="flex flex-wrap gap-2">
          <ToggleButton pressed={showSeries} onPressedChange={setShowSeries} tone="amber">
            What the Dirichlet series alone knows
          </ToggleButton>
          <ToggleButton pressed={showPlane} onPressedChange={setShowPlane}>
            Show the complex plane
          </ToggleButton>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
          <DemoStat value={w === 1 ? '+1' : '−1'} label="the sign w in Λ(s) = w·Λ(2 − s)" tone="violet" />
          <DemoStat value={formatScientific(here)} label={`Λ at s = ${formatFixed(s, 2)}`} tone="cyan" />
          <DemoStat value={formatScientific(mirror)} label={`Λ at the mirror point 2 − s = ${formatFixed(2 - s, 2)}`} tone="cyan" />
          <DemoStat value={formatScientific(mismatch, 4)} label="Λ(s) − w·Λ(2 − s)" tone="emerald" alarming={Math.abs(mismatch) > 1e-9 * (Math.abs(here) + 1e-12)} />
          <DemoStat value={ready ? work.zeros.length : '…'} label={`sign changes of Z(t) for 0 < t ≤ ${T_MAX}`} tone="emerald" />
        </div>
        <DemoCallout tone={w === 1 ? 'cyan' : 'violet'}>
          <span className="font-mono">{entry.equation}</span>, conductor {entry.conductor}.{' '}
          {w === 1
            ? 'Here w = +1: the graph is its own mirror image in the line s = 1, so the two marked heights are equal.'
            : 'Here w = −1: the mirror image comes back upside down, so the two marked heights are equal and opposite. At s = 1 the point is its own mirror image, and a number equal to its own negative is 0: this L-function is forced to vanish at the centre.'}
          {ready && work.centralOrder !== null && work.centralOrder > 1 && w === 1 && ` Nothing forces a zero at the centre here, and yet Λ vanishes there, to order ${work.centralOrder}.`}
          {ready && work.centralOrder !== null && work.centralOrder > 1 && w === -1 && ` In fact it vanishes there to order ${work.centralOrder}.`}
        </DemoCallout>
        {showSeries && (
          <DemoCallout tone="amber">
            {seriesHere ? (
              <>
                At s = {formatFixed(s, 2)}, the sum over n dressed with the same gamma factor gives{' '}
                <span className="font-mono">{formatScientific(seriesHere[0], 3)}</span> from 10 terms,{' '}
                <span className="font-mono">{formatScientific(seriesHere[1], 3)}</span> from 100 and{' '}
                <span className="font-mono">{formatScientific(seriesHere[2], 3)}</span> from 1,000, against Λ(s) ={' '}
                <span className="font-mono">{formatScientific(here, 3)}</span>.{' '}
                {s > 1.5
                  ? 'To the right of 3/2 the three settle on the sky curve.'
                  : 'To the left of 3/2 nothing guarantees they settle, and the further left the marker goes, the more the three disagree.'}
              </>
            ) : (
              <>At s = {formatFixed(s, 2)} the sum is nowhere near converging and is not drawn; only the sky curve exists this far left.</>
            )}
          </DemoCallout>
        )}
        {ready && (
          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            <span className="text-muted-foreground">Zeros on the line at t ≈</span>
            {work.zeros.map((zero) => (
              <span key={zero} className="rounded border border-emerald-400/40 bg-emerald-400/10 px-1.5 py-0.5 font-mono tabular-nums text-emerald-400">
                {formatFixed(zero, 4)}
              </span>
            ))}
          </div>
        )}
        <DemoNote>
          Top: drag the violet point; the emerald point is its mirror image in s = 1. The sky curve is Λ(E, s), computed
          by Hecke’s integral, which is valid because the curve is modular. Middle: Z(t) is a real function with |Z(t)| = |L(E, 1 + it)|, drawn on a
          compressed vertical scale; each emerald dot is a sign change, hence a zero on the line. Move the pointer along
          it to read values.{' '}
          {showSeries && 'Amber: the sum of the first 10 (dotted), 100 (dashed) and 1,000 (solid) terms a(n)/nˢ, times the gamma factor. '}
          {showPlane &&
            'Bottom: the same function over a strip of the plane, hue for its argument and brightness for its size, with the gamma factor’s decay divided out. Zeros are the points where every colour meets; the circles are the zeros found above. '}
          Heights stop at t = {T_MAX} because beyond about 20 this method runs out of double-precision digits.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
