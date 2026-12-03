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
  ToggleButton,
} from '@/components/shared/DemoControls';
import { cabs, complex, csub, type Complex } from '@/lib/rh/complex';
import {
  ALL_XI_FACTORS,
  riemannIntegral,
  riemannIntegrand,
  xiFactorScale,
  xiFromTheta,
  xiProduct,
  type XiFactors,
} from '@/lib/rh/functional-equation';
import { fixed, niceTicks, sig } from '@/components/QFT/Vacuum/plot';
import {
  INK,
  SERIES,
  disc,
  domainColour,
  drawAxes,
  drawCurve,
  label,
  makePlot,
  pointerPos,
  useAnimationLoop,
  useCanvas,
  useChunkedLoop,
} from '../shared/canvas';
import { Key, Legend, PanelHeading, cleanTicks, formatPoint, grouped } from '../Continuation/shared';
import { clamp, scientificComplex } from './shared';

/**
 * ζ(s) beside ξ(s) = ½ s(s − 1) π^(−s/2) Γ(s/2) ζ(s) as domain colourings,
 * with each factor of ξ on a switch and a fold along the line σ = ½; then
 * Riemann's integral for ξ at a probe, computed by quadrature and compared
 * with the product, at s and at 1 − s.
 */

/** The window: symmetric about σ = ½, so that folding maps columns onto columns. */
const S0 = -5.5;
const S1 = 6.5;
const T0 = -4;
const T1 = 34;
/** The finest pass computes one value per CELL × CELL CSS pixels. */
const CELL = 2;
const PASSES = [16, 8, 4, 2, 1];
const ZETA_ONLY: XiFactors = { zeta: true, gamma: false, piPower: false, polynomial: false };
const IMAGINARY = SERIES[6];

interface Job {
  key: string;
  cols: number;
  rows: number;
  pass: number;
  row: number;
  evaluations: number;
  re: Float64Array;
  im: Float64Array;
  image: ImageData;
  flap: ImageData;
  buffer: HTMLCanvasElement;
  flapBuffer: HTMLCanvasElement;
}

function makeBuffer(cols: number, rows: number): HTMLCanvasElement {
  const buffer = document.createElement('canvas');
  buffer.width = cols;
  buffer.height = rows;
  return buffer;
}

/** The left half mirrored onto the right, with every value conjugated: what s → 1 − s̄ does to the picture. */
function paintFlap(job: Job) {
  const { cols, rows, re, im } = job;
  const data = job.flap.data;
  for (let j = 0; j < rows; j++) {
    for (let i = cols / 2; i < cols; i++) {
      const source = j * cols + (cols - 1 - i);
      const [r, g, b] = domainColour(re[source], -im[source]);
      const o = 4 * (j * cols + i);
      data[o] = r;
      data[o + 1] = g;
      data[o + 2] = b;
      data[o + 3] = 255;
    }
  }
  job.flapBuffer.getContext('2d')?.putImageData(job.flap, 0, 0);
}

/** The typical relative difference between a value on the right and the conjugate of its mirror image. */
function foldMismatch(job: Job): number {
  const { cols, rows, re, im } = job;
  const out: number[] = [];
  for (let j = 0; j < rows; j += 2) {
    for (let i = cols / 2; i < cols; i += 2) {
      const a = j * cols + i;
      const b = j * cols + (cols - 1 - i);
      const size = Math.hypot(re[a], im[a]) + Math.hypot(re[b], im[b]);
      if (!Number.isFinite(size) || size === 0) continue;
      out.push(Math.hypot(re[a] - re[b], im[a] + im[b]) / size);
    }
  }
  out.sort((p, q) => p - q);
  return out.length ? out[out.length >> 1] : NaN;
}

const X = (sigma: number, width: number) => ((sigma - S0) / (S1 - S0)) * width;
const Y = (t: number, height: number) => ((T1 - t) / (T1 - T0)) * height;

function ColourMap({
  factors,
  title,
  description,
  probe,
  onProbe,
  fold,
  onMismatch,
}: {
  factors: XiFactors;
  title: string;
  description: string;
  probe: [number, number];
  onProbe: (sigma: number, t: number) => void;
  /** 0 = open, 1 = the left half folded over onto the right. */
  fold: number;
  onMismatch: (value: number | null) => void;
}) {
  const [busy, setBusy] = useState(true);
  const [tick, setTick] = useState(0);
  const jobRef = useRef<Job | null>(null);
  const dragging = useRef(false);
  const mismatchRef = useRef(onMismatch);
  mismatchRef.current = onMismatch;
  const factorKey = `${factors.zeta}|${factors.gamma}|${factors.piPower}|${factors.polynomial}`;

  useEffect(() => {
    setBusy(true);
    mismatchRef.current(null);
  }, [factorKey]);

  const canvasRef = useCanvas(
    (ctx, width, height) => {
      const job = jobRef.current;
      const cols = 2 * Math.ceil(width / (2 * CELL));
      const rows = Math.ceil(height / CELL);
      const sx = width / cols;
      const sy = height / rows;
      if (job) {
        ctx.imageSmoothingEnabled = job.pass >= PASSES.length;
        ctx.drawImage(job.buffer, 0, 0, job.cols, job.rows, 0, 0, job.cols * sx, job.rows * sy);
        if (fold > 0) {
          // The flap: the mirrored left half, hinged on the line σ = ½ and coming down over the right half.
          const half = job.cols / 2;
          ctx.drawImage(job.flapBuffer, half, 0, half, job.rows, width / 2, 0, (width / 2) * fold, job.rows * sy);
          if (fold < 1) {
            ctx.strokeStyle = INK.text;
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo((width / 2) * (1 + fold), 0);
            ctx.lineTo((width / 2) * (1 + fold), height);
            ctx.stroke();
          }
        }
      }
      if (!job || job.cols !== cols || job.rows !== rows) setBusy(true);

      // The critical strip, its centre line and the real axis.
      ctx.fillStyle = 'rgba(52, 211, 153, 0.10)';
      ctx.fillRect(X(0, width), 0, X(1, width) - X(0, width), height);
      ctx.strokeStyle = INK.line;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(X(0.5, width), 0);
      ctx.lineTo(X(0.5, width), height);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(226, 232, 240, 0.35)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, Y(0, height));
      ctx.lineTo(width, Y(0, height));
      ctx.stroke();

      for (const v of [-4, -2, 0, 2, 4, 6]) label(ctx, sig(v, 2), X(v, width), height - 9, INK.text, 'center');
      for (const v of [10, 20, 30]) label(ctx, `${v}i`, 5, Y(v, height), INK.text);
      label(ctx, title, 8, 13, INK.text);
      label(ctx, 'σ = ½', X(0.5, width) + 5, 30, INK.line);
      if (fold >= 1) label(ctx, 'left half, folded over', width - 8, 13, INK.text, 'right');

      // The point reached from the probe by the fold, and the probe itself.
      const mx = X(1 - probe[0], width);
      const px = X(probe[0], width);
      const py = Y(probe[1], height);
      ctx.strokeStyle = INK.text;
      ctx.lineWidth = 1.5;
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.arc(mx, py, 7, 0, 2 * Math.PI);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(px, py, 9, 0, 2 * Math.PI);
      ctx.moveTo(px - 15, py);
      ctx.lineTo(px - 4, py);
      ctx.moveTo(px + 4, py);
      ctx.lineTo(px + 15, py);
      ctx.moveTo(px, py - 15);
      ctx.lineTo(px, py - 4);
      ctx.moveTo(px, py + 4);
      ctx.lineTo(px, py + 15);
      ctx.stroke();
      disc(ctx, px, py, 2, INK.text);
      label(ctx, 's', px + 12, py + 13, INK.text);
    },
    [factorKey, probe, fold, tick, title],
  );

  useChunkedLoop(
    (budgetMs) => {
      const canvas = canvasRef.current;
      if (!canvas || !canvas.clientWidth || !canvas.clientHeight) return;
      const cols = 2 * Math.ceil(canvas.clientWidth / (2 * CELL));
      const rows = Math.ceil(canvas.clientHeight / CELL);
      const key = `${cols}|${rows}|${factorKey}`;
      let job = jobRef.current;
      if (!job || job.key !== key) {
        if (!job || job.cols !== cols || job.rows !== rows) {
          job = {
            key,
            cols,
            rows,
            pass: 0,
            row: 0,
            evaluations: 0,
            re: new Float64Array(cols * rows),
            im: new Float64Array(cols * rows),
            image: new ImageData(cols, rows),
            flap: new ImageData(cols, rows),
            buffer: makeBuffer(cols, rows),
            flapBuffer: makeBuffer(cols, rows),
          };
        } else {
          job = { ...job, key, pass: 0, row: 0, evaluations: 0 };
        }
        jobRef.current = job;
      }
      const start = performance.now();
      const data = job.image.data;
      const plain = !factors.gamma && !factors.piPower && !factors.polynomial;
      while (job.pass < PASSES.length && performance.now() - start < budgetMs) {
        const m = PASSES[job.pass];
        const j = job.row;
        const t = T1 - ((j + 0.5) / rows) * (T1 - T0);
        // A positive number for the whole row: it changes brightness, never colour or symmetry.
        const scale = plain ? 1 : xiFactorScale(t, factors);
        for (let i = 0; i < cols; i += m) {
          if (job.pass > 0 && i % (2 * m) === 0 && j % (2 * m) === 0) continue;
          const sigma = S0 + ((i + 0.5) / cols) * (S1 - S0);
          // The value below the real axis is the conjugate of the one above it.
          const value = xiProduct(complex(sigma, Math.abs(t)), factors);
          const re = value.re / scale;
          const im = (t < 0 ? -value.im : value.im) / scale;
          const [r, g, b] = domainColour(re, im);
          job.evaluations++;
          const iEnd = Math.min(cols, i + m);
          const jEnd = Math.min(rows, j + m);
          for (let y = j; y < jEnd; y++) {
            for (let x = i; x < iEnd; x++) {
              const cell = y * cols + x;
              job.re[cell] = re;
              job.im[cell] = im;
              const o = 4 * cell;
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
      job.buffer.getContext('2d')?.putImageData(job.image, 0, 0);
      paintFlap(job);
      setTick((value) => value + 1);
      if (job.pass >= PASSES.length) {
        mismatchRef.current(foldMismatch(job));
        return false;
      }
    },
    busy,
    { budgetMs: 7, onDone: () => setBusy(false) },
  );

  const place = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const [x, y] = pointerPos(e);
    const canvas = e.currentTarget;
    onProbe(S0 + (x / canvas.clientWidth) * (S1 - S0), T1 - (y / canvas.clientHeight) * (T1 - T0));
  };

  return (
    <div style={{ background: INK.background }}>
      <canvas
        ref={canvasRef}
        className="h-[340px] w-full cursor-crosshair touch-none"
        role="img"
        aria-label={description}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          dragging.current = true;
          place(e);
        }}
        onPointerMove={(e) => {
          if (dragging.current) place(e);
        }}
        onPointerUp={() => {
          dragging.current = false;
        }}
        onPointerCancel={() => {
          dragging.current = false;
        }}
      />
    </div>
  );
}

const FACTOR_BUTTONS: { id: keyof XiFactors; label: React.ReactNode; name: string }[] = [
  { id: 'zeta', label: 'ζ(s)', name: 'zeta of s' },
  {
    id: 'piPower',
    label: (
      <>
        π<sup>−s/2</sup>
      </>
    ),
    name: 'pi to the minus s over two',
  },
  { id: 'gamma', label: 'Γ(s/2)', name: 'gamma of s over two' },
  { id: 'polynomial', label: '½ s(s − 1)', name: 'one half s times s minus one' },
];

export function CompletingZeta() {
  const [probe, setProbe] = useState<[number, number]>([2.2, 9]);
  const [factors, setFactors] = useState<XiFactors>(ALL_XI_FACTORS);
  const [folded, setFolded] = useState(false);
  const [fold, setFold] = useState(0);
  const [zetaMismatch, setZetaMismatch] = useState<number | null>(null);
  const [productMismatch, setProductMismatch] = useState<number | null>(null);

  useAnimationLoop((dt) => {
    setFold((value) => (folded ? Math.min(1, value + dt / 0.9) : Math.max(0, value - dt / 0.9)));
  }, fold !== (folded ? 1 : 0));

  const placeProbe = (sigma: number, t: number) =>
    setProbe([Number(clamp(sigma, S0, S1).toFixed(2)), Number(clamp(t, T0, T1).toFixed(2))]);

  const s: Complex = useMemo(() => complex(probe[0], probe[1]), [probe]);
  const mirror: Complex = useMemo(() => complex(1 - probe[0], -probe[1]), [probe]);

  // --- Riemann's integral at the probe ----------------------------------------------------

  const numbers = useMemo(() => {
    const quadrature = riemannIntegral(s);
    const integralHere = xiFromTheta(s);
    const integralThere = xiFromTheta(mirror);
    const productHere = xiProduct(s, ALL_XI_FACTORS);
    const productThere = xiProduct(mirror, ALL_XI_FACTORS);
    const size = cabs(integralHere);
    const differences = [
      cabs(csub(integralHere, integralThere)),
      cabs(csub(integralHere, productHere)),
      cabs(csub(integralHere, productThere)),
    ].filter((d) => Number.isFinite(d));
    // With the oscillation removed the integrand is positive: its integral is the size of what has to cancel.
    const gross = riemannIntegral(complex(s.re, 0)).value.re;
    return {
      quadrature,
      integralHere,
      integralThere,
      productHere,
      productThere,
      worst: differences.length ? Math.max(...differences) / size : NaN,
      digitsLost: Math.max(0, Math.log10(gross / cabs(quadrature.value))),
    };
  }, [s, mirror]);

  const integrandRef = useCanvas(
    (ctx, width, height) => {
      const x1 = 5;
      const real: [number, number][] = [];
      const imaginary: [number, number][] = [];
      const upper: [number, number][] = [];
      const lower: [number, number][] = [];
      let top = 0;
      for (let i = 0; i <= 400; i++) {
        const x = 1 + ((x1 - 1) * i) / 400;
        const value = riemannIntegrand(s, x);
        const size = riemannIntegrand(complex(s.re, 0), x).re;
        real.push([x, value.re]);
        imaginary.push([x, value.im]);
        upper.push([x, size]);
        lower.push([x, -size]);
        top = Math.max(top, size);
      }
      const plot = makePlot(width, height, [1, x1], [-1.1 * top, 1.1 * top], { left: 58, right: 16, top: 16, bottom: 38 });
      drawAxes(ctx, plot, [1, 2, 3, 4, 5], cleanTicks(niceTicks(-top, top, 4)), {
        xLabel: 'x',
        fmtX: (v) => String(v),
        fmtY: (v) => sig(v, 2),
      });
      drawCurve(ctx, plot, upper, INK.open, 1.2, [5, 4]);
      drawCurve(ctx, plot, lower, INK.open, 1.2, [5, 4]);
      drawCurve(ctx, plot, imaginary, IMAGINARY, 1.8);
      drawCurve(ctx, plot, real, INK.computed, 2);
      label(ctx, 'falls off like e^(−πx), whatever s is', plot.left + plot.width - 6, plot.top + 14, INK.text, 'right');
    },
    [s],
  );

  // --- What the switched-on factors make --------------------------------------------------

  const allOn = factors.zeta && factors.gamma && factors.piPower && factors.polynomial;
  const symmetricSet = factors.zeta && factors.gamma && factors.piPower;
  const noneOn = !factors.zeta && !factors.gamma && !factors.piPower && !factors.polynomial;
  const productTitle = allOn
    ? 'ξ(s)'
    : noneOn
      ? '1'
      : [factors.polynomial && '½s(s−1)', factors.piPower && 'π^(−s/2)', factors.gamma && 'Γ(s/2)', factors.zeta && 'ζ(s)']
          .filter(Boolean)
          .join(' · ');
  const seamless = productMismatch !== null && productMismatch < 1e-5;

  return (
    <DemoFrame>
      <PanelHeading step="1" title="Zeta, and zeta completed">
        Left, ζ(s). Right, the product of whichever factors are switched on: all four make ξ(s). Drag the cross in
        either picture.
      </PanelHeading>
      <div className="grid grid-cols-1 gap-px sm:grid-cols-2">
        <ColourMap
          factors={ZETA_ONLY}
          title="ζ(s)"
          description={`Domain colouring of zeta of s for real part ${S0} to ${S1} and imaginary part ${T0} to ${T1}, with a probe at ${formatPoint(s)}`}
          probe={probe}
          onProbe={placeProbe}
          fold={fold}
          onMismatch={setZetaMismatch}
        />
        <ColourMap
          factors={factors}
          title={productTitle}
          description={`Domain colouring of the product of the switched-on factors of xi of s over the same window, with a probe at ${formatPoint(s)}`}
          probe={probe}
          onProbe={placeProbe}
          fold={fold}
          onMismatch={setProductMismatch}
        />
      </div>

      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-muted-foreground">Factors in the right-hand picture:</span>
          {FACTOR_BUTTONS.map((button) => (
            <ToggleButton
              key={button.id}
              pressed={factors[button.id]}
              onPressedChange={(on) => setFactors((f) => ({ ...f, [button.id]: on }))}
              aria-label={`Include the factor ${button.name}`}
            >
              {button.label}
            </ToggleButton>
          ))}
          <ActionButton onClick={() => setFactors(ALL_XI_FACTORS)} disabled={allOn}>
            All four
          </ActionButton>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <ToggleButton pressed={folded} onPressedChange={setFolded} tone="emerald">
            Fold the left half onto the right
          </ToggleButton>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <DemoStat
            value={zetaMismatch === null ? '…' : sig(zetaMismatch, 1)}
            label="ζ(s): typical mismatch across the fold (0 = the halves agree, 1 = unrelated)"
            alarming={zetaMismatch !== null && zetaMismatch > 1e-5}
          />
          <DemoStat
            value={productMismatch === null ? '…' : sig(productMismatch, 1)}
            label="right-hand picture: typical mismatch across the fold"
            tone="emerald"
            alarming={productMismatch !== null && productMismatch > 1e-5}
          />
        </div>

        <DemoCallout tone={seamless ? 'emerald' : undefined}>
          {allOn && (
            <>
              ξ(s) has no pole and no zeros on the real axis, and its two halves are mirror images: the value at the
              dashed ring is the conjugate of the value at the cross. Fold it and nothing changes. Fold ζ and the calm
              right half is replaced by the violent left one. The dark points left on the line σ = ½ are the zeros the
              two functions share.
            </>
          )}
          {!allOn && symmetricSet && (
            <>
              Without ½ s(s − 1) the picture is still symmetric: π<sup>−s/2</sup> Γ(s/2) ζ(s) already satisfies the
              functional equation. The polynomial is only there to remove the two bright poles at s = 0 and s = 1, and
              it is symmetric by itself, because swapping s and 1 − s swaps its two factors.
            </>
          )}
          {!allOn && !symmetricSet && factors.zeta && factors.gamma && (
            <>
              Γ(s/2) has poles at s = 0, −2, −4, …, and the ones at −2 and −4 have landed exactly on the trivial zeros
              of ζ and cancelled them. But without π<sup>−s/2</sup> the two halves differ by the factor π
              <sup>s−½</sup>, which changes both size and colour, and the fold does not close.
            </>
          )}
          {!allOn && !symmetricSet && factors.zeta && !factors.gamma && (
            <>
              With no gamma factor the trivial zeros at −2 and −4 are still there and the left half is far larger than
              the right. Nothing built from ζ and elementary factors alone is symmetric: the fold needs Γ(s/2).
            </>
          )}
          {!factors.zeta && !noneOn && (
            <>
              With ζ switched off you are looking at the completing factors alone
              {factors.gamma ? ': the bright points on the real axis are the poles of Γ(s/2) at 0, −2 and −4' : ''}. Their
              asymmetry is exactly what cancels the asymmetry of ζ, except for ½ s(s − 1), which is symmetric by itself.
            </>
          )}
          {noneOn && <>With every factor off the product is 1 everywhere. Switch ζ(s) back on.</>}
        </DemoCallout>
      </DemoControls>

      <PanelHeading step="2" title="Why: Riemann’s integral, at the cross">
        ξ(s) = ½ + ½ s(s − 1) ∫<sub>1</sub>
        <sup>∞</sup> ω(x) [x<sup>s/2 − 1</sup> + x<sup>(1 − s)/2 − 1</sup>] dx, with ω(x) = (θ(x) − 1)/2. Swapping s
        and 1 − s swaps the two powers and changes nothing.
      </PanelHeading>
      <div style={{ background: INK.background }}>
        <canvas
          ref={integrandRef}
          className="h-[240px] w-full"
          role="img"
          aria-label={`The real and imaginary parts of the integrand of Riemann's integral for s = ${formatPoint(s)}, for x from 1 to 5, inside an envelope that decays like e to the minus pi x`}
        />
      </div>

      <DemoControls>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider
            label="σ, the real part of s"
            value={probe[0]}
            displayValue={`σ = ${fixed(probe[0], 2)}`}
            min={S0}
            max={S1}
            step={0.01}
            onValueChange={(v) => placeProbe(v, probe[1])}
          />
          <LabeledSlider
            label="t, the imaginary part of s"
            value={probe[1]}
            displayValue={`t = ${fixed(probe[1], 2)}`}
            min={T0}
            max={T1}
            step={0.01}
            onValueChange={(v) => placeProbe(probe[0], v)}
          />
        </div>

        <div className="overflow-x-auto rounded-lg border">
          <table className="w-full min-w-[640px] text-left text-sm">
            <caption className="border-b px-3 py-2 text-left text-xs text-muted-foreground">
              ξ at s = <span className="font-mono text-foreground">{formatPoint(s)}</span> and at 1 − s ={' '}
              <span className="font-mono text-foreground">{formatPoint(mirror)}</span>, each computed two ways
            </caption>
            <thead className="text-xs text-muted-foreground">
              <tr className="border-b">
                <th scope="col" className="px-3 py-2 font-medium">
                  Point
                </th>
                <th scope="col" className="px-3 py-2 font-medium">
                  From the integral, by quadrature
                </th>
                <th scope="col" className="px-3 py-2 font-medium">
                  From the product of the four factors
                </th>
              </tr>
            </thead>
            <tbody className="font-mono tabular-nums">
              <tr className="border-b">
                <th scope="row" className="px-3 py-2 font-sans font-normal">
                  ξ(s)
                </th>
                <td className="whitespace-nowrap px-3 py-2" style={{ color: INK.computed }}>
                  {scientificComplex(numbers.integralHere)}
                </td>
                <td className="whitespace-nowrap px-3 py-2">{scientificComplex(numbers.productHere)}</td>
              </tr>
              <tr>
                <th scope="row" className="px-3 py-2 font-sans font-normal">
                  ξ(1 − s)
                </th>
                <td className="whitespace-nowrap px-3 py-2" style={{ color: INK.computed }}>
                  {scientificComplex(numbers.integralThere)}
                </td>
                <td className="whitespace-nowrap px-3 py-2">{scientificComplex(numbers.productThere)}</td>
              </tr>
            </tbody>
          </table>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat
            value={sig(Math.max(numbers.worst, 1e-16), 1)}
            label="largest disagreement among the four, relative to |ξ(s)|"
            alarming={numbers.worst > 1e-4}
          />
          <DemoStat value={grouped(numbers.quadrature.evaluations)} label="values of the integrand used" />
          <DemoStat value={`x = ${numbers.quadrature.cutoff}`} label="where the integral is cut off (integrand below 10^−19)" />
          <DemoStat value={fixed(numbers.digitsLost, 1)} label="digits lost to cancellation in the integral" />
        </div>

        <DemoCallout>
          {numbers.worst < 1e-9 ? (
            <>
              Four numbers from two unrelated computations, at two different points, agree to within{' '}
              {sig(Math.max(numbers.worst, 1e-16), 1)}. The integral converges for every s, because ω(x) falls off like
              e<sup>−πx</sup> and no power of x can stop it: this one formula is an analytic continuation of ζ to the whole
              plane and a proof of its symmetry at once.
            </>
          ) : (
            <>
              The four still agree, but only to within {sig(numbers.worst, 1)}. High up, ξ(s) is tiny (it shrinks like
              e<sup>−πt/4</sup>) while the integrand is not, so the lime and violet waves must cancel almost perfectly and about{' '}
              {fixed(numbers.digitsLost, 0)} of the sixteen digits of the arithmetic are spent on the cancellation. The
              formula is exact; the quadrature in double precision is what gives out.
            </>
          )}
        </DemoCallout>

        <Legend>
          <Key colour={INK.line}>the line σ = ½, in the shaded critical strip</Key>
          <Key colour={INK.computed}>real part of the integrand; values from the integral</Key>
          <Key colour={IMAGINARY}>imaginary part of the integrand</Key>
          <Key colour={INK.open} dashed>
            ± the size of the integrand
          </Key>
        </Legend>
        <DemoNote>
          Hue is the argument of the value (positive real is red) and brightness its size: a zero is a dark point where
          every colour meets, a pole a bright one. The window is −5.5 ≤ σ ≤ 6.5, −4 ≤ t ≤ 34. So that the decay of the
          gamma factor does not blacken the picture, each row of the right-hand picture is divided by the size of the
          switched-on factors other than ζ on the line σ = ½ at that height: a positive number, which changes no colour
          and no symmetry. Every value is computed at its own point by Euler–Maclaurin summation, without the functional
          equation, so the symmetry you see is found and not assumed; left of σ = 0 that sum loses digits, which is why
          the mismatch is about 10<sup>−13</sup> and not 10<sup>−16</sup>. The mirror in the line σ = ½ sends s to 1 − s̄, so the folded
          half is drawn with conjugated values. Double precision arithmetic, not proof.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
