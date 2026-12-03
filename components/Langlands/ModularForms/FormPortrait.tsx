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
import {
  type Complex,
  type FormName,
  FORM_WEIGHT,
  I,
  RHO,
  automorphyFactor,
  directTermsNeeded,
  evaluateForm,
  evaluateFormDirect,
  evaluateFormInto,
  invariantModulus,
  mobius,
  reduceToFundamentalDomain,
} from '@/lib/langlands/modular';
import { INK, disc, domainColour, label, pointerPos, useCanvas, useChunkedLoop } from '../shared/canvas';
import {
  type Model,
  type Tiling,
  type View,
  buildTiling,
  clipToPlane,
  cuspLabelPosition,
  drawBoundary,
  formatComplex,
  formatReal,
  makeView,
} from './tiling';

/**
 * Domain colouring of E₄, E₆, Δ and j: hue is the argument of f(z), brightness
 * its size. Every pixel is evaluated by reducing z to the fundamental domain
 * and summing a dozen terms there, so the picture is accurate right down to
 * the real axis. Rendering runs coarse to fine in short slices.
 */

const HEIGHT = 440;
const BLOCKS = [16, 8, 4, 2, 1];
const BACKGROUND: [number, number, number] = [10, 10, 26];
/** Direct summation at the probe is attempted only up to this many terms. */
const MAX_DIRECT_TERMS = 2500;

const FORMS: Array<{ value: FormName; label: string }> = [
  { value: 'E4', label: 'E₄' },
  { value: 'E6', label: 'E₆' },
  { value: 'Delta', label: 'Δ' },
  { value: 'j', label: 'j' },
];
const SYMBOL: Record<FormName, string> = { E4: 'E₄', E6: 'E₆', Delta: 'Δ', j: 'j' };

interface Job {
  key: string;
  view: View;
  /** Size in device pixels. */
  w: number;
  h: number;
  dpr: number;
  canvas: HTMLCanvasElement;
  image: ImageData;
  pass: number;
  row: number;
  evaluated: number;
  total: number;
  done: boolean;
}

function Power({ k }: { k: number }) {
  return k === 0 ? null : <sup>{k}</sup>;
}

export function FormPortrait() {
  const [form, setForm] = useState<FormName>('E4');
  const [model, setModel] = useState<Model>('half-plane');
  const [balanced, setBalanced] = useState(false);
  const [showTiling, setShowTiling] = useState(true);
  const [showZeros, setShowZeros] = useState(true);
  const [probe, setProbe] = useState<Complex>({ re: 0.31, im: 0.42 });
  const [running, setRunning] = useState(false);
  const [version, setVersion] = useState(0);
  const jobRef = useRef<Job | null>(null);
  const tilingRef = useRef<{ key: string; tiling: Tiling } | null>(null);
  const draggingRef = useRef(false);

  const k = FORM_WEIGHT[form];
  const useBalance = balanced && k > 0;

  // paint as many rows as fit in the time budget, coarse passes first
  useChunkedLoop(
    (budgetMs) => {
      const job = jobRef.current;
      if (!job || job.done) return false;
      const started = performance.now();
      const { w, h, dpr, view, image } = job;
      const data = image.data;
      const out = [0, 0];
      const half = k / 2;
      const isDisc = view.model === 'disc';
      const base = view.toScreen(0, 0)[1];
      const cx = view.width / 2;
      const cy = view.height / 2;
      while (performance.now() - started < budgetMs) {
        const s = BLOCKS[job.pass];
        const y = job.row;
        const py = (y + 0.5) / dpr;
        for (let x = 0; x < w; x += s) {
          // pixels on the coarser grid were computed in an earlier pass
          if (job.pass > 0 && x % (2 * s) === 0 && y % (2 * s) === 0) continue;
          const px = (x + 0.5) / dpr;
          let zx = 0;
          let zy = -1;
          if (isDisc) {
            const wr = -(py - cy) / view.scale;
            const wi = -(px - cx) / view.scale;
            if (wr * wr + wi * wi < 1) {
              // i(1 + w)/(1 − w)
              const dr = 1 - wr;
              const den = dr * dr + wi * wi;
              zx = (-wi * dr - (1 + wr) * wi) / den;
              zy = ((1 + wr) * dr - wi * wi) / den;
            }
          } else {
            zx = view.xMin + px / view.scale;
            zy = (base - py) / view.scale;
          }
          let colour = BACKGROUND;
          if (zy > 0) {
            evaluateFormInto(form, zx, zy, out);
            if (useBalance) {
              const scale = zy ** half;
              out[0] *= scale;
              out[1] *= scale;
            }
            colour = domainColour(out[0], out[1]);
            job.evaluated++;
          }
          const x1 = Math.min(w, x + s);
          const y1 = Math.min(h, y + s);
          for (let yy = y; yy < y1; yy++) {
            let o = 4 * (yy * w + x);
            for (let xx = x; xx < x1; xx++) {
              data[o] = colour[0];
              data[o + 1] = colour[1];
              data[o + 2] = colour[2];
              data[o + 3] = 255;
              o += 4;
            }
          }
        }
        job.row += s;
        if (job.row >= h) {
          job.row = 0;
          job.pass++;
          if (job.pass >= BLOCKS.length) {
            job.done = true;
            break;
          }
        }
      }
      job.canvas.getContext('2d')?.putImageData(image, 0, 0);
      setVersion((v) => v + 1);
      return !job.done;
    },
    running,
    { budgetMs: 9, onDone: () => setRunning(false) },
  );

  const canvasRef = useCanvas(
    (ctx, width, height) => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const key = `${form}|${model}|${useBalance}|${width}|${height}|${dpr}`;
      if (!jobRef.current || jobRef.current.key !== key) {
        const w = Math.round(width * dpr);
        const h = Math.round(height * dpr);
        const canvas = jobRef.current?.canvas ?? document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const view = makeView(model, width, height);
        const image = new ImageData(w, h);
        jobRef.current = { key, view, w, h, dpr, canvas, image, pass: 0, row: 0, evaluated: 0, total: 0, done: false };
        // every pixel in the picture is evaluated exactly once over the passes
        const base = view.toScreen(0, 0)[1];
        jobRef.current.total =
          model === 'disc' ? Math.round(Math.PI * (view.scale * dpr) ** 2) : Math.round(w * base * dpr);
        setRunning(true);
      }
      const job = jobRef.current;
      const view = job.view;
      const tilingKey = `${model}|${width}|${height}`;
      if (!tilingRef.current || tilingRef.current.key !== tilingKey) {
        tilingRef.current = { key: tilingKey, tiling: buildTiling(view, model === 'disc' ? 5 : 7, 1200) };
      }
      const tiling = tilingRef.current.tiling;

      ctx.drawImage(job.canvas, 0, 0, width, height);

      ctx.save();
      clipToPlane(ctx, view);
      if (showTiling) {
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.4)';
        ctx.lineWidth = 1;
        ctx.stroke(tiling.edges);
      }
      if (showZeros && form !== 'Delta') {
        // images of ρ and of i, once each
        const seen = new Set<string>();
        const mark = (p: Complex, kind: 'rho' | 'i') => {
          const [px, py] = view.toScreen(p.re, p.im);
          const id = `${kind}${Math.round(px)}:${Math.round(py)}`;
          if (seen.has(id)) return;
          seen.add(id);
          ctx.lineWidth = 3;
          ctx.strokeStyle = 'rgba(0, 0, 0, 0.75)';
          ctx.beginPath();
          if (kind === 'rho') ctx.arc(px, py, 4.5, 0, 2 * Math.PI);
          else ctx.rect(px - 4, py - 4, 8, 8);
          ctx.stroke();
          ctx.lineWidth = 1.5;
          ctx.strokeStyle = '#ffffff';
          ctx.stroke();
        };
        for (const tile of tiling.tiles) {
          if (form === 'E4' || form === 'j') mark(mobius(tile.matrix, RHO), 'rho');
          if (form === 'E6' || form === 'j') mark(mobius(tile.matrix, I), 'i');
        }
      }
      // the probe and its twin in the fundamental domain
      const twin = reduceToFundamentalDomain(probe).end;
      const [tx, ty] = view.toScreen(twin.re, twin.im);
      const [zx, zy] = view.toScreen(probe.re, probe.im);
      disc(ctx, tx, ty, 6, 'rgba(0, 0, 0, 0.8)');
      disc(ctx, tx, ty, 4, INK.truth);
      disc(ctx, zx, zy, 7.5, 'rgba(0, 0, 0, 0.8)');
      disc(ctx, zx, zy, 5.5, INK.accent);
      disc(ctx, zx, zy, 2, '#ffffff');
      ctx.restore();

      drawBoundary(ctx, view, INK.axis);
      for (const cusp of tiling.cusps) {
        const [lx, ly] = cuspLabelPosition(view, cusp);
        label(ctx, cusp.text, lx, ly, INK.dim, 'center');
      }
    },
    [form, model, useBalance, showTiling, showZeros, probe, version],
  );

  const moveProbe = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const view = jobRef.current?.view;
    if (!view) return;
    const [px, py] = pointerPos(e);
    setProbe(view.fromScreen(px, py));
  };

  const reading = useMemo(() => {
    const reduction = reduceToFundamentalDomain(probe);
    const value = evaluateForm(form, probe);
    const twinValue = evaluateForm(form, reduction.end);
    const factor = automorphyFactor(reduction.matrix, probe, k);
    const terms = directTermsNeeded(probe.im);
    const direct = terms <= MAX_DIRECT_TERMS ? evaluateFormDirect(form, probe, terms) : null;
    let digits: number | null = null;
    if (direct) {
      const size = Math.max(Math.hypot(value.re, value.im), 1e-300);
      const err = Math.hypot(value.re - direct.re, value.im - direct.im) / (form === 'j' ? size + 1 : size);
      digits = err === 0 ? 15 : Math.max(0, Math.min(15, Math.floor(-Math.log10(err))));
    }
    return {
      reduction,
      value,
      twinValue,
      factor,
      terms,
      direct,
      digits,
      sizeHere: invariantModulus(form, probe),
      sizeThere: invariantModulus(form, reduction.end),
    };
  }, [probe, form, k]);

  const job = jobRef.current;
  const percent = job && job.total > 0 ? Math.min(100, Math.round((job.evaluated / job.total) * 100)) : 0;
  const { reduction, value, twinValue, factor, terms, direct, digits } = reading;
  const m = reduction.matrix;
  const agrees = digits !== null && digits >= 5;
  const name = SYMBOL[form];
  // the factor cz + d, written out with this matrix's entries
  const cz =
    m.c === 0
      ? String(m.d)
      : `${m.c === 1 ? '' : m.c}z${m.d === 0 ? '' : ` ${m.d < 0 ? '−' : '+'} ${Math.abs(m.d)}`}`;

  return (
    <DemoFrame>
      <canvas
        ref={canvasRef}
        className="block w-full cursor-crosshair touch-none"
        style={{ height: HEIGHT }}
        aria-label={`Domain colouring of ${name} on the upper half-plane`}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          draggingRef.current = true;
          moveProbe(e);
        }}
        onPointerMove={(e) => {
          if (draggingRef.current || e.pointerType === 'mouse') moveProbe(e);
        }}
        onPointerUp={() => {
          draggingRef.current = false;
        }}
        onPointerCancel={() => {
          draggingRef.current = false;
        }}
      />
      <DemoControls>
        <div className="flex flex-wrap items-center gap-3">
          <OptionGroup<FormName> aria-label="Function to draw" value={form} onValueChange={setForm} options={FORMS} />
          <OptionGroup<Model>
            aria-label="Picture of the hyperbolic plane"
            value={model}
            onValueChange={setModel}
            options={[
              { value: 'half-plane', label: 'Half-plane' },
              { value: 'disc', label: 'Poincaré disc' },
            ]}
          />
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <ToggleButton
            pressed={useBalance}
            onPressedChange={setBalanced}
            disabled={k === 0}
            title="Multiply f(z) by a power of Im z that cancels the weight factor"
          >
            Balance the weight: × (Im z)<sup>k/2</sup>
          </ToggleButton>
          <ToggleButton pressed={showTiling} onPressedChange={setShowTiling}>
            Tiling
          </ToggleButton>
          <ToggleButton pressed={showZeros} onPressedChange={setShowZeros}>
            Zeros
          </ToggleButton>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat
            tone="cyan"
            value={formatComplex(value, 4)}
            label={`${name}(z), carried back from the fundamental domain (12 terms)`}
          />
          <DemoStat
            tone="cyan"
            value={direct ? formatComplex(direct, 4) : 'skipped'}
            label={
              direct
                ? `${name}(z), summing ${terms.toLocaleString('en-US')} terms of the q-series at z itself`
                : `direct sum at z would need ${terms.toLocaleString('en-US')} terms`
            }
          />
          <DemoStat
            tone={agrees ? 'emerald' : undefined}
            value={digits === null ? '—' : `${digits} digits`}
            label={
              digits === null || agrees
                ? 'agreement between the two computations'
                : 'agreement: this close to the axis the direct sum loses digits to cancellation'
            }
          />
          <DemoStat
            value={running ? `${percent}%` : 'done'}
            label={running ? 'rendering, coarse to fine' : 'picture rendered at full resolution'}
          />
        </div>
        <DemoCallout>
          The violet point is z = {formatComplex(probe, 4)}. Its twin in the fundamental domain (white) is γz ={' '}
          {formatComplex(reduction.end, 4)}.{' '}
          {k === 0 ? (
            <>
              j has weight 0, so it takes exactly the same value at both: j(z) = j(γz) = {formatComplex(twinValue, 5)}.
              That is why the picture of j is identical in every tile.
            </>
          ) : (
            <>
              {name}(γz) = {formatComplex(twinValue, 4)}, and {name}(z) is that divided by ({cz})
              <Power k={k} /> = {formatComplex(factor, 4)}. So the colours do not repeat from tile to tile, but{' '}
              |{name}(z)| (Im z)
              <sup>{k / 2}</sup> does: it is {formatReal(reading.sizeHere, 6)} at z and{' '}
              {formatReal(reading.sizeThere, 6)} at its twin.{' '}
              {useBalance
                ? 'With the weight balanced, brightness now repeats exactly in every tile.'
                : 'Switch on “Balance the weight” to see that in the brightness.'}
            </>
          )}
        </DemoCallout>
        <DemoNote>
          Hue is the argument of the value (red for positive real numbers, cyan for negative); brightness climbs with
          the size, with a step at every doubling. Around a zero the colours run once round the wheel, or three times
          at a triple zero. Circles mark the images of ρ, where E₄ and j vanish; squares mark the images of i, where E₆
          vanishes and j = 1728. Δ has no zeros at all. Move the pointer, or drag on a touch screen, to read values.
          {form === 'j' ? ' Near each cusp j grows without bound, like 1/q.' : ''}
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
