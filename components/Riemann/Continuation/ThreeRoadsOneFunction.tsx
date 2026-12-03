'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActionButton,
  DemoCallout,
  DemoControls,
  DemoFrame,
  DemoNote,
  DemoStat,
  LabeledSlider,
  OptionGroup,
  ToggleButton,
} from '@/components/shared/DemoControls';
import { cabs, complex, csub, type Complex } from '@/lib/rh/complex';
import { eta, zeta, zetaZerosUpTo } from '@/lib/rh/zeta';
import {
  ACCELERATED_ETA_LEFT_EDGE,
  log10EtaTermsNeeded,
  roadAlternating,
  roadEulerMaclaurin,
  roadMirror,
  type RoadResult,
} from '@/lib/rh/continuation';
import { fixed, niceTicks, sig } from '@/components/QFT/Vacuum/plot';
import { INK, disc, domainColour, label, pointerPos, useCanvas, useChunkedLoop } from '../shared/canvas';
import { Key, Legend, cleanTicks, formatComplex, formatPoint, grouped } from './shared';

/**
 * A domain colouring of ζ(s) that the reader pans and zooms, computed in
 * passes from coarse to fine, with a probe at which ζ is computed by three
 * independent roads: Euler–Maclaurin summation, the alternating series, and
 * the functional equation from the mirror point.
 */

type View = [number, number, number, number]; // σ₀, σ₁, t₀, t₁
type Mode = 'zeta' | 'eta' | 'reciprocal';

const DEFAULT_VIEW: View = [-12, 6, -6, 40];
const SIGMA_LIMIT: [number, number] = [-40, 30];
const T_LIMIT = 120;
const MIN_SPAN = 0.4;
/** The finest pass computes one value per CELL × CELL CSS pixels. */
const CELL = 2;
/** Block sizes of the passes, in cells: 32 px squares first, 2 px last. */
const PASSES = [16, 8, 4, 2, 1];
const RAW_TERMS = 10_000;
const DARK = '#05050f';

const MODES: { value: Mode; label: string }[] = [
  { value: 'zeta', label: 'ζ(s)' },
  { value: 'eta', label: 'η(s)' },
  { value: 'reciprocal', label: '1/ζ(s)' },
];

const PLACES: { name: string; view: View; probe: [number, number] }[] = [
  { name: 'Whole window', view: DEFAULT_VIEW, probe: [0.5, 18] },
  { name: 'The critical strip', view: [-1.5, 2.5, 8, 34], probe: [0.5, 14.13] },
  { name: 'The trivial zeros', view: [-13, 3, -4, 4], probe: [-3, 0] },
  { name: 'Round the pole', view: [-1, 3, -2, 2], probe: [1.5, 0.5] },
  { name: 'A zero of η', view: [-1, 3, 5, 13], probe: [1, 9.06] },
];

interface Job {
  key: string;
  cols: number;
  rows: number;
  pass: number;
  row: number;
  evaluations: number;
  ms: number;
  image: ImageData;
  buffer: HTMLCanvasElement;
}

function valueFor(mode: Mode, sigma: number, t: number): [number, number] {
  // ζ(s̄) is the conjugate of ζ(s), so only the upper half-plane is ever computed.
  const s = complex(sigma, Math.abs(t));
  const z = mode === 'eta' ? eta(s) : zeta(s);
  const im = t < 0 ? -z.im : z.im;
  if (mode !== 'reciprocal') return [z.re, im];
  const d = z.re * z.re + im * im;
  if (!Number.isFinite(d)) return [0, 0];
  return [z.re / d, -im / d];
}

function clampView(view: View): View {
  let [a, b, c, d] = view;
  const w = Math.min(b - a, SIGMA_LIMIT[1] - SIGMA_LIMIT[0]);
  const h = Math.min(d - c, 2 * T_LIMIT);
  if (a < SIGMA_LIMIT[0]) a = SIGMA_LIMIT[0];
  if (a + w > SIGMA_LIMIT[1]) a = SIGMA_LIMIT[1] - w;
  if (c < -T_LIMIT) c = -T_LIMIT;
  if (c + h > T_LIMIT) c = T_LIMIT - h;
  b = a + w;
  d = c + h;
  return [a, b, c, d];
}

const difference = (a: RoadResult, b: RoadResult) => (a.value && b.value ? cabs(csub(a.value, b.value)) : NaN);

export function ThreeRoadsOneFunction() {
  const [view, setView] = useState<View>(DEFAULT_VIEW);
  const [mode, setMode] = useState<Mode>('zeta');
  const [probe, setProbe] = useState<[number, number]>([0.5, 18]);
  const [accelerated, setAccelerated] = useState(true);
  const [busy, setBusy] = useState(true);
  const [tick, setTick] = useState(0);
  const jobRef = useRef<Job | null>(null);
  const drag = useRef<{ kind: 'probe' | 'pan'; x: number; y: number; view: View } | null>(null);

  const [s0, s1, t0, t1] = view;
  const viewKey = `${view.join('|')}|${mode}`;

  useEffect(() => {
    setBusy(true);
  }, [viewKey]);

  // The zeros on the critical line that are in view, found by the library's sign-change search.
  const zeroCeiling = Math.min(T_LIMIT, Math.ceil(Math.max(Math.abs(t0), Math.abs(t1)) / 20) * 20);
  const zeros = useMemo(() => zetaZerosUpTo(zeroCeiling), [zeroCeiling]);

  const canvasRef = useCanvas(
    (ctx, width, height) => {
      const job = jobRef.current;
      const cols = Math.ceil(width / CELL);
      const rows = Math.ceil(height / CELL);
      if (job) {
        ctx.imageSmoothingEnabled = job.pass >= PASSES.length;
        ctx.drawImage(job.buffer, 0, 0, job.cols, job.rows, 0, 0, job.cols * CELL, job.rows * CELL);
      }
      if (!job || job.cols !== cols || job.rows !== rows) setBusy(true);

      const X = (sigma: number) => ((sigma - s0) / (s1 - s0)) * width;
      const Y = (t: number) => ((t1 - t) / (t1 - t0)) * height;
      const vertical = (sigma: number, colour: string, lineWidth: number, dash: number[] = []) => {
        ctx.save();
        ctx.strokeStyle = colour;
        ctx.lineWidth = lineWidth;
        ctx.setLineDash(dash);
        ctx.beginPath();
        ctx.moveTo(X(sigma), 0);
        ctx.lineTo(X(sigma), height);
        ctx.stroke();
        ctx.restore();
      };
      const hole = (x: number, y: number, ring: string) => {
        disc(ctx, x, y, 4.5, DARK);
        ctx.strokeStyle = ring;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(x, y, 4.5, 0, 2 * Math.PI);
        ctx.stroke();
      };

      // The critical strip and its centre line; the edge of the original series.
      ctx.fillStyle = 'rgba(52, 211, 153, 0.13)';
      ctx.fillRect(X(0), 0, X(1) - X(0), height);
      vertical(0, INK.lineSoft, 1);
      vertical(0.5, INK.line, 1.8);
      vertical(1, INK.text, 1.5, [6, 4]);
      // The real axis.
      ctx.strokeStyle = 'rgba(226, 232, 240, 0.35)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, Y(0));
      ctx.lineTo(width, Y(0));
      ctx.stroke();

      // Trivial zeros at −2, −4, −6, …
      let labelledTrivial = false;
      for (let n = 1; -2 * n >= s0 && n < 40; n++) {
        if (-2 * n > s1) continue;
        hole(X(-2 * n), Y(0), INK.zero);
        if (!labelledTrivial && X(-2 * n) > 70) {
          label(ctx, 'trivial zeros', X(-2 * n), Y(0) + 16, INK.text, 'center');
          labelledTrivial = true;
        }
      }
      // Zeros on the critical line, and their mirror images below the real axis.
      for (const gamma of zeros) {
        if (gamma <= t1 && gamma >= t0) hole(X(0.5), Y(gamma), INK.zero);
        if (-gamma <= t1 && -gamma >= t0) hole(X(0.5), Y(-gamma), INK.zero);
      }
      // In η: the extra zeros of 1 − 2^(1−s) on σ = 1.
      if (mode === 'eta') {
        const spacing = (2 * Math.PI) / Math.LN2;
        for (let k = Math.ceil(t0 / spacing); k * spacing <= t1; k++) {
          if (k !== 0) hole(X(1), Y(k * spacing), INK.error);
        }
      }
      // The pole at s = 1.
      ctx.strokeStyle = INK.text;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(X(1), Y(0), 7, 0, 2 * Math.PI);
      ctx.stroke();
      label(ctx, mode === 'eta' ? 'no pole: η(1) = ln 2' : 'pole at 1', X(1) + 11, Y(0) - 12, INK.text);

      label(ctx, 'σ = 1', X(1) + 5, 12, INK.text);
      label(ctx, 'series converges →', X(1) + 5, 28, INK.dim);
      label(ctx, 'σ = ½', X(0.5) - 5, 12, INK.line, 'right');

      // Ticks along the bottom and left edges.
      for (const v of cleanTicks(niceTicks(s0, s1, 6))) {
        if (X(v) > 30 && X(v) < width - 12) label(ctx, sig(v, 3), X(v), height - 9, INK.text, 'center');
      }
      for (const v of cleanTicks(niceTicks(t0, t1, 6))) {
        if (Y(v) > 22 && Y(v) < height - 20) label(ctx, `${sig(v, 3)}i`, 5, Y(v), INK.text);
      }

      // The probe.
      const px = X(probe[0]);
      const py = Y(probe[1]);
      ctx.strokeStyle = INK.text;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(px, py, 10, 0, 2 * Math.PI);
      ctx.moveTo(px - 16, py);
      ctx.lineTo(px - 5, py);
      ctx.moveTo(px + 5, py);
      ctx.lineTo(px + 16, py);
      ctx.moveTo(px, py - 16);
      ctx.lineTo(px, py - 5);
      ctx.moveTo(px, py + 5);
      ctx.lineTo(px, py + 16);
      ctx.stroke();
      disc(ctx, px, py, 2.5, INK.text);
      label(ctx, 's', px + 14, py + 14, INK.text);
    },
    [viewKey, probe, zeros, tick],
  );

  useChunkedLoop(
    (budgetMs) => {
      const canvas = canvasRef.current;
      if (!canvas || !canvas.clientWidth || !canvas.clientHeight) return;
      const cols = Math.ceil(canvas.clientWidth / CELL);
      const rows = Math.ceil(canvas.clientHeight / CELL);
      const key = `${cols}|${rows}|${viewKey}`;
      let job = jobRef.current;
      if (!job || job.key !== key) {
        if (!job || job.cols !== cols || job.rows !== rows) {
          const buffer = document.createElement('canvas');
          buffer.width = cols;
          buffer.height = rows;
          job = { key, cols, rows, pass: 0, row: 0, evaluations: 0, ms: 0, image: new ImageData(cols, rows), buffer };
        } else {
          job = { ...job, key, pass: 0, row: 0, evaluations: 0, ms: 0 };
        }
        jobRef.current = job;
      }
      const start = performance.now();
      const data = job.image.data;
      while (job.pass < PASSES.length && performance.now() - start < budgetMs) {
        const m = PASSES[job.pass];
        const j = job.row;
        const t = t1 - ((j + 0.5) / rows) * (t1 - t0);
        for (let i = 0; i < cols; i += m) {
          if (job.pass > 0 && i % (2 * m) === 0 && j % (2 * m) === 0) continue;
          const sigma = s0 + ((i + 0.5) / cols) * (s1 - s0);
          const [re, im] = valueFor(mode, sigma, t);
          const [r, g, b] = domainColour(re, im);
          job.evaluations++;
          const iEnd = Math.min(cols, i + m);
          const jEnd = Math.min(rows, j + m);
          for (let y = j; y < jEnd; y++) {
            for (let x = i; x < iEnd; x++) {
              const o = 4 * (y * cols + x);
              data[o] = r;
              data[o + 1] = g;
              data[o + 2] = b;
              data[o + 3] = 255;
            }
          }
        }
        job.row += m;
        if (job.row >= rows) {
          job.pass++;
          job.row = 0;
        }
      }
      job.ms += performance.now() - start;
      job.buffer.getContext('2d')?.putImageData(job.image, 0, 0);
      setTick((value) => value + 1);
      if (job.pass >= PASSES.length) return false;
    },
    busy,
    { budgetMs: 9, onDone: () => setBusy(false) },
  );

  // --- Pointer: drag the probe, or drag the plane ---------------------------------------

  const toPlane = (canvas: HTMLCanvasElement, x: number, y: number): [number, number] => [
    s0 + (x / canvas.clientWidth) * (s1 - s0),
    t1 - (y / canvas.clientHeight) * (t1 - t0),
  ];
  const placeProbe = (sigma: number, t: number) => {
    const digits = s1 - s0 < 2 ? 3 : 2;
    const round = (v: number) => Number(v.toFixed(digits));
    setProbe([Math.max(SIGMA_LIMIT[0], Math.min(SIGMA_LIMIT[1], round(sigma))), Math.max(-T_LIMIT, Math.min(T_LIMIT, round(t)))]);
  };
  const onPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = e.currentTarget;
    canvas.setPointerCapture(e.pointerId);
    const [x, y] = pointerPos(e);
    const px = ((probe[0] - s0) / (s1 - s0)) * canvas.clientWidth;
    const py = ((t1 - probe[1]) / (t1 - t0)) * canvas.clientHeight;
    drag.current = { kind: Math.hypot(x - px, y - py) < 26 ? 'probe' : 'pan', x, y, view };
  };
  const onPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const d = drag.current;
    if (!d) return;
    const canvas = e.currentTarget;
    const [x, y] = pointerPos(e);
    if (d.kind === 'probe') {
      placeProbe(...toPlane(canvas, x, y));
      return;
    }
    const [a, b, c, dd] = d.view;
    const ds = (-(x - d.x) / canvas.clientWidth) * (b - a);
    const dt = ((y - d.y) / canvas.clientHeight) * (dd - c);
    setView(clampView([a + ds, b + ds, c + dt, dd + dt]));
  };
  const onPointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const d = drag.current;
    drag.current = null;
    if (!d || d.kind !== 'pan') return;
    // A tap that did not move sets the probe down there.
    const [x, y] = pointerPos(e);
    if (Math.hypot(x - d.x, y - d.y) < 4) placeProbe(...toPlane(e.currentTarget, x, y));
  };

  const zoom = (factor: number) => {
    const cs = (s0 + s1) / 2;
    const ct = (t0 + t1) / 2;
    const w = Math.max(MIN_SPAN, (s1 - s0) * factor);
    const h = Math.max(MIN_SPAN, (t1 - t0) * factor);
    setView(clampView([cs - w / 2, cs + w / 2, ct - h / 2, ct + h / 2]));
  };

  // --- The three roads at the probe -----------------------------------------------------

  const s: Complex = useMemo(() => complex(probe[0], probe[1]), [probe]);
  const roads = useMemo(() => {
    // Below the real axis, take each road at the conjugate point and conjugate the answer.
    const up = complex(s.re, Math.abs(s.im));
    const flip = (r: RoadResult): RoadResult => (s.im < 0 && r.value ? { ...r, value: { re: r.value.re, im: -r.value.im } } : r);
    return {
      direct: flip(roadEulerMaclaurin(up)),
      alternating: flip(roadAlternating(up, accelerated, RAW_TERMS)),
      mirror: flip(roadMirror(up)),
    };
  }, [s, accelerated]);

  const digitsNeeded = log10EtaTermsNeeded(s.re, 10);
  const pairs = [
    { name: 'road 1 against road 2', value: difference(roads.direct, roads.alternating) },
    { name: 'road 1 against road 3', value: difference(roads.direct, roads.mirror) },
    { name: 'road 2 against road 3', value: difference(roads.alternating, roads.mirror) },
  ];
  const usable = pairs.filter((p) => Number.isFinite(p.value));
  const worst = usable.length ? Math.max(...usable.map((p) => p.value)) : NaN;
  const working = [roads.direct, roads.alternating, roads.mirror].filter((r) => r.value).length;

  const refusal = (road: 'direct' | 'alternating' | 'mirror', r: RoadResult): React.ReactNode => {
    if (r.status === 'blocked') {
      return (
        <>
          Blocked: 1 − 2<sup>1−s</sup> vanishes at, or right beside, this point. There η is zero and ζ is not, so
          the division is 0/0.
        </>
      );
    }
    if (r.status === 'pole') {
      return road === 'direct' ? (
        <>This is the pole: ζ has no value here.</>
      ) : (
        <>No number: one factor is infinite here and the other is zero, and the product cannot be formed.</>
      );
    }
    if (r.status === 'diverges') {
      return accelerated ? (
        <>
          No number: left of σ = {fixed(ACCELERATED_ETA_LEFT_EDGE, 0)} the weighted sum loses its digits to rounding, and the
          series itself has diverged since σ = 0.
        </>
      ) : (
        <>No number: the alternating series converges only for σ &gt; 0.</>
      );
    }
    return (
      <>
        No number: the formula is valid here, but its terms are far larger than the answer and must cancel. Estimated
        rounding error {sig(r.errorEstimate, 1)}.
      </>
    );
  };

  const rows: { n: string; name: React.ReactNode; road: RoadResult; id: 'direct' | 'alternating' | 'mirror'; how: React.ReactNode }[] = [
    {
      n: '1',
      id: 'direct',
      name: 'Euler–Maclaurin summation at s',
      road: roads.direct,
      how: <>{grouped(roads.direct.terms)} terms of the series, the integral term and 10 Bernoulli corrections</>,
    },
    {
      n: '2',
      id: 'alternating',
      name: accelerated ? (
        <>
          Alternating series with Borwein’s weights, divided by 1 − 2<sup>1−s</sup>
        </>
      ) : (
        <>
          Alternating series, raw, divided by 1 − 2<sup>1−s</sup>
        </>
      ),
      road: roads.alternating,
      how: accelerated ? (
        <>{grouped(roads.alternating.terms)} weighted terms</>
      ) : (
        <>
          {grouped(roads.alternating.terms)} terms, good to about {sig(roads.alternating.errorEstimate, 1)}; ten decimal
          places would take about 10<sup>{Math.round(digitsNeeded)}</sup> terms
        </>
      ),
    },
    {
      n: '3',
      id: 'mirror',
      name: 'The functional equation: χ(s) · ζ(1 − s)',
      road: roads.mirror,
      how: <>{grouped(roads.mirror.terms)} terms at the mirror point 1 − s, times χ(s)</>,
    },
  ];

  const job = jobRef.current;
  const pass = job ? Math.min(job.pass, PASSES.length) : 0;

  return (
    <DemoFrame>
      <div style={{ background: INK.background }}>
        <canvas
          ref={canvasRef}
          className="h-[400px] w-full cursor-grab touch-none sm:h-[480px]"
          role="img"
          aria-label={`Domain colouring of ${mode === 'zeta' ? 'zeta of s' : mode === 'eta' ? 'eta of s' : 'one over zeta of s'} for real part ${fixed(s0, 1)} to ${fixed(s1, 1)} and imaginary part ${fixed(t0, 1)} to ${fixed(t1, 1)}, with the pole, the trivial zeros, the critical strip and the zeros on the critical line marked, and a probe at ${formatPoint(s)}`}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={() => {
            drag.current = null;
          }}
        />
      </div>

      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <OptionGroup options={MODES} value={mode} onValueChange={setMode} aria-label="Which function is coloured" />
          <ActionButton onClick={() => zoom(0.5)} disabled={s1 - s0 <= MIN_SPAN}>
            Zoom in
          </ActionButton>
          <ActionButton onClick={() => zoom(2)}>Zoom out</ActionButton>
          <ToggleButton pressed={accelerated} onPressedChange={setAccelerated}>
            Accelerate the alternating series
          </ToggleButton>
          <span className="font-mono text-xs tabular-nums text-muted-foreground" aria-live="polite">
            {job
              ? pass < PASSES.length
                ? `refining: pass ${pass + 1} of ${PASSES.length}`
                : `${grouped(job.evaluations)} values computed in ${fixed(job.ms / 1000, 2)} s`
              : 'starting'}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-muted-foreground">Go to:</span>
          {PLACES.map((place) => (
            <ActionButton
              key={place.name}
              onClick={() => {
                setView(place.view);
                setProbe(place.probe);
              }}
            >
              {place.name}
            </ActionButton>
          ))}
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider
            label="Probe: σ, the real part of s"
            value={Math.max(s0, Math.min(s1, probe[0]))}
            displayValue={`σ = ${fixed(probe[0], 2)}`}
            min={s0}
            max={s1}
            step={(s1 - s0) / 400}
            onValueChange={(v) => placeProbe(v, probe[1])}
          />
          <LabeledSlider
            label="Probe: t, the imaginary part of s"
            value={Math.max(t0, Math.min(t1, probe[1]))}
            displayValue={`t = ${fixed(probe[1], 2)}`}
            min={t0}
            max={t1}
            step={(t1 - t0) / 400}
            onValueChange={(v) => placeProbe(probe[0], v)}
          />
        </div>

        <div className="overflow-x-auto rounded-lg border">
          <table className="w-full min-w-[620px] text-left text-sm">
            <caption className="border-b px-3 py-2 text-left text-xs text-muted-foreground">
              ζ(s) at the probe, s = <span className="font-mono text-foreground">{formatPoint(s)}</span>, computed three
              ways
            </caption>
            <thead className="text-xs text-muted-foreground">
              <tr className="border-b">
                <th scope="col" className="px-3 py-2 font-medium">
                  Road
                </th>
                <th scope="col" className="px-3 py-2 font-medium">
                  ζ(s)
                </th>
                <th scope="col" className="px-3 py-2 font-medium">
                  What was added up
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.n} className="border-b align-top last:border-b-0">
                  <th scope="row" className="px-3 py-2 font-normal">
                    <span className="mr-2 font-mono text-xs text-muted-foreground">{row.n}</span>
                    {row.name}
                  </th>
                  {row.road.value ? (
                    <>
                      <td className="whitespace-nowrap px-3 py-2 font-mono tabular-nums">{formatComplex(row.road.value, 10)}</td>
                      <td className="px-3 py-2 text-xs text-muted-foreground">{row.how}</td>
                    </>
                  ) : (
                    <td colSpan={2} className="px-3 py-2 text-xs text-rose-600 dark:text-rose-300">
                      {refusal(row.id, row.road)}
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {pairs.map((pair) => (
            <DemoStat
              key={pair.name}
              value={Number.isFinite(pair.value) ? sig(pair.value, 2) : '—'}
              label={`difference, ${pair.name}`}
              alarming={pair.value > 1e-6}
            />
          ))}
        </div>

        <DemoCallout>
          {working === 3 && worst < 1e-8 && (
            <>
              Three computations that share almost nothing agree to within {sig(worst, 1)} at this point. None of them
              was told the answer: there is only one function to find.
            </>
          )}
          {working === 3 && worst >= 1e-8 && !accelerated && (
            <>
              The raw alternating series is the odd one out. It does converge here, but after {grouped(RAW_TERMS)}{' '}
              terms it is still {sig(difference(roads.direct, roads.alternating), 1)} from the other two. Switch the
              acceleration on.
            </>
          )}
          {working === 3 && worst >= 1e-8 && accelerated && (
            <>The three roads agree to within {sig(worst, 1)} here, which is as far as double precision carries them.</>
          )}
          {working === 2 && (
            <>
              Two roads reach this point and agree to within {sig(worst, 1)}; the third says why it cannot. Every road
              has a region where it fails, and no two fail in the same way.
            </>
          )}
          {working < 2 && <>Fewer than two roads reach this point, so there is nothing to compare. Move the probe.</>}
        </DemoCallout>

        <Legend>
          <Key colour={INK.line}>the critical line σ = ½, in the shaded critical strip</Key>
          <Key colour={INK.text} dashed>
            σ = 1, where the original series stops
          </Key>
          <Key colour={INK.zero}>a zero (dark point, ringed)</Key>
          {mode === 'eta' && <Key colour={INK.error}>a zero of η that is not a zero of ζ</Key>}
        </Legend>
        <DemoNote>
          Drag the plane to pan; drag the white cross, or tap, to move the probe. Hue is the argument of the value
          (positive real is red), brightness its size: a zero is a dark point where every colour meets, a pole a bright
          one. Each pan or zoom recomputes the picture, in 32-pixel squares first and 2-pixel squares last. The ringed
          zeros on the critical line were located by your browser from sign changes, not read from a table. Heights
          are capped at |t| = {T_LIMIT}, because one value of ζ costs about |t| operations. All of this is double
          precision arithmetic, not proof: a rigorous value needs explicit error bounds carried through every step.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
