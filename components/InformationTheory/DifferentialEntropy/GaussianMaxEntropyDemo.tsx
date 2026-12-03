'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  differentialEntropyNumeric,
  gaussianEntropy,
  gaussianPdf,
  laplaceEntropy,
  laplacePdf,
  uniformEntropy,
  uniformPdf,
} from '@/lib/information-theory/continuous';
import { unitLabel, type EntropyUnit } from '@/lib/information-theory/entropy';
import { RangeInput, ToggleButton } from '@/components/shared/DemoControls';

const CANVAS_W = 560;
const CANVAS_H = 320;
const PAD_T = 24;
const PAD_B = 50;
const PAD_L = 50;
const PAD_R = 30;

// Three distributions, all with mean 0 and variance 1.
//   - Gaussian: σ = 1
//   - Laplace : Var = 2 b² = 1, so b = 1/√2
//   - Uniform : Var = (b − a)² / 12 = 1, symmetric around 0 → [−√3, √3]
const SIGMA = 1;
const LAPLACE_B = 1 / Math.SQRT2;
const UNIFORM_HALF = Math.sqrt(3);

const DISTRIBUTIONS = [
  {
    key: 'gaussian',
    label: 'Gaussian N(0, 1)',
    color: 'rgb(251,191,36)', // amber-400
    pdf: (x: number) => gaussianPdf(x, 0, SIGMA),
    h: (unit: EntropyUnit) => gaussianEntropy(SIGMA, unit),
  },
  {
    key: 'laplace',
    label: 'Laplace (μ=0, b=1/√2)',
    color: 'rgb(244,114,182)', // pink-400
    pdf: (x: number) => laplacePdf(x, 0, LAPLACE_B),
    h: (unit: EntropyUnit) => laplaceEntropy(LAPLACE_B, unit),
  },
  {
    key: 'uniform',
    label: 'Uniform [−√3, √3]',
    color: 'rgb(96,165,250)', // blue-400
    pdf: (x: number) => uniformPdf(x, -UNIFORM_HALF, UNIFORM_HALF),
    h: (unit: EntropyUnit) => uniformEntropy(-UNIFORM_HALF, UNIFORM_HALF, unit),
  },
] as const;

type DistKey = (typeof DISTRIBUTIONS)[number]['key'];

export function GaussianMaxEntropyDemo({
  className = '',
}: {
  className?: string;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [unit, setUnit] = useState<EntropyUnit>('bits');
  // Visibility toggles — viewers can isolate distributions to compare tails.
  const [visible, setVisible] = useState<Record<DistKey, boolean>>({
    gaussian: true,
    laplace: true,
    uniform: true,
  });
  // Morph slider: interpolates between Gaussian (t=0) and Laplace (t=1) so the
  // viewer can see how growing tail-heaviness shows up while h drops.
  const [t, setT] = useState(0);

  const morphedPdf = useCallback(
    (x: number) =>
      (1 - t) * gaussianPdf(x, 0, SIGMA) + t * laplacePdf(x, 0, LAPLACE_B),
    [t]
  );

  // Numerical h for the morphed mixture. The closed-form formulas don't apply
  // because the mixture is not in any of the named families.
  const morphH = useMemo(
    () => differentialEntropyNumeric(morphedPdf, -10, 10, unit, 4096),
    [morphedPdf, unit]
  );

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

    const plotW = CANVAS_W - PAD_L - PAD_R;
    const plotH = CANVAS_H - PAD_T - PAD_B;

    // Common window covering ±4 of all three PDFs.
    const xMin = -4;
    const xMax = 4;
    const yMax = 0.75; // Laplace at 0 with b ≈ 0.707 is 1/(2b) ≈ 0.707
    const xToScreen = (x: number) =>
      PAD_L + ((x - xMin) / (xMax - xMin)) * plotW;
    const yToScreen = (y: number) => PAD_T + (1 - y / yMax) * plotH;

    // Grid
    ctx.strokeStyle = 'rgba(148,163,184,0.08)';
    ctx.lineWidth = 1;
    for (let i = 0; i <= 8; i++) {
      const x = PAD_L + (i / 8) * plotW;
      ctx.beginPath();
      ctx.moveTo(x, PAD_T);
      ctx.lineTo(x, PAD_T + plotH);
      ctx.stroke();
    }
    for (let i = 0; i <= 4; i++) {
      const y = PAD_T + (i / 4) * plotH;
      ctx.beginPath();
      ctx.moveTo(PAD_L, y);
      ctx.lineTo(PAD_L + plotW, y);
      ctx.stroke();
    }

    // Axes
    ctx.strokeStyle = 'rgba(148,163,184,0.4)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(PAD_L, PAD_T);
    ctx.lineTo(PAD_L, PAD_T + plotH);
    ctx.lineTo(PAD_L + plotW, PAD_T + plotH);
    ctx.stroke();

    // Axis ticks
    ctx.fillStyle = '#94a3b8';
    ctx.font = '11px ui-monospace, monospace';
    for (let i = 0; i <= 8; i++) {
      const xVal = xMin + (i / 8) * (xMax - xMin);
      ctx.fillText(xVal.toFixed(0), xToScreen(xVal) - 6, PAD_T + plotH + 16);
    }
    for (let i = 0; i <= 4; i++) {
      const yVal = (i / 4) * yMax;
      ctx.fillText(yVal.toFixed(2), 8, yToScreen(yVal) + 4);
    }

    // Axis labels
    ctx.fillStyle = '#cbd5e1';
    ctx.fillText('x', xToScreen(0), PAD_T + plotH + 36);
    ctx.save();
    ctx.translate(14, PAD_T + plotH / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillText('f(x)', -16, 0);
    ctx.restore();

    // Plot each visible distribution.
    const N = 320;
    for (const d of DISTRIBUTIONS) {
      if (!visible[d.key]) continue;
      ctx.strokeStyle = d.color;
      ctx.lineWidth = 2.25;
      ctx.beginPath();
      for (let i = 0; i <= N; i++) {
        const xv = xMin + (i / N) * (xMax - xMin);
        const fv = d.pdf(xv);
        const sx = xToScreen(xv);
        const sy = yToScreen(Math.min(yMax, fv));
        if (i === 0) ctx.moveTo(sx, sy);
        else ctx.lineTo(sx, sy);
      }
      ctx.stroke();
    }

    // Morph curve (dashed, thinner) — a visual reminder that you can drift
    // smoothly from Gaussian to Laplace and watch h shrink.
    if (t > 0.001) {
      ctx.strokeStyle = 'rgba(248,250,252,0.55)';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      for (let i = 0; i <= N; i++) {
        const xv = xMin + (i / N) * (xMax - xMin);
        const fv = morphedPdf(xv);
        const sx = xToScreen(xv);
        const sy = yToScreen(Math.min(yMax, fv));
        if (i === 0) ctx.moveTo(sx, sy);
        else ctx.lineTo(sx, sy);
      }
      ctx.stroke();
      ctx.setLineDash([]);
    }
  }, [visible, t, morphedPdf]);

  useEffect(() => {
    draw();
  }, [draw]);

  const hValues = useMemo(
    () =>
      DISTRIBUTIONS.map((d) => ({
        key: d.key,
        label: d.label,
        color: d.color,
        h: d.h(unit),
      })),
    [unit]
  );

  // Sort the rows by entropy descending so the Gaussian sits on top.
  const sortedHValues = useMemo(
    () => [...hValues].sort((a, b) => b.h - a.h),
    [hValues]
  );

  return (
    <div
      className={`bg-gray-900 rounded-xl p-4 border border-gray-800 ${className}`}
    >
      <div className="flex items-center justify-between mb-3">
        <p className="text-xs text-gray-400 italic">
          All three densities have mean 0 and variance 1. The Gaussian wins —
          on the real line at fixed (μ, σ²), no other density has a higher
          differential entropy.
        </p>
        <div className="flex gap-1 bg-gray-800 rounded-md p-1">
          {(['bits', 'nats'] as EntropyUnit[]).map((u) => (
            <ToggleButton pressed={unit === u} onPressedChange={() => setUnit(u)} key={u}>
              {u}
            </ToggleButton>
          ))}
        </div>
      </div>

      <canvas
        ref={canvasRef}
        width={CANVAS_W}
        height={CANVAS_H}
        className="w-full rounded-md select-none"
      />

      <div className="mt-3 flex flex-wrap items-center gap-2">
        {DISTRIBUTIONS.map((d) => (
          <button
            key={d.key}
            onClick={() =>
              setVisible((prev) => ({ ...prev, [d.key]: !prev[d.key] }))
            }
            className={`px-3 py-1.5 text-xs rounded-md border transition-colors flex items-center gap-2 ${
              visible[d.key]
                ? 'bg-gray-800 border-gray-700 text-gray-100'
                : 'bg-gray-900 border-gray-800 text-gray-500'
            }`}
          >
            <span
              className="inline-block w-3 h-3 rounded-sm"
              style={{ backgroundColor: d.color, opacity: visible[d.key] ? 1 : 0.35 }}
            />
            <span>{d.label}</span>
          </button>
        ))}
      </div>

      <div className="mt-3">
        <label className="flex items-center gap-3 text-xs text-gray-300">
          <span className="font-mono w-32 text-right">
            morph: Gaussian → Laplace
          </span>
          <RangeInput
            min={0}
            max={1}
            step={0.01}
            value={t}
            onChange={(e) => setT(parseFloat(e.target.value))}
            className="flex-1"
          />
          <span className="font-mono w-12 text-right">{t.toFixed(2)}</span>
        </label>
        <p className="mt-1 text-[11px] text-gray-500">
          Mixture (1 − t)·Gaussian + t·Laplace, dashed white. h(X) ={' '}
          <span className="font-mono text-amber-300">
            {morphH.toFixed(4)} {unitLabel(unit)}
          </span>
          . Notice how it stays at or below the pure-Gaussian value.
        </p>
      </div>

      <div className="mt-4 space-y-1.5 text-xs">
        {sortedHValues.map((row, i) => (
          <div
            key={row.key}
            className="flex items-center gap-3 bg-gray-800 rounded-md px-3 py-2"
          >
            <span
              className="inline-block w-3 h-3 rounded-sm"
              style={{ backgroundColor: row.color }}
            />
            <span className="text-gray-300 flex-1">{row.label}</span>
            <span
              className={`font-mono ${
                i === 0 ? 'text-amber-300' : 'text-gray-300'
              }`}
            >
              h = {row.h.toFixed(4)} {unitLabel(unit)}
            </span>
            {i === 0 && (
              <span className="text-[10px] uppercase tracking-wide text-amber-400/80">
                max
              </span>
            )}
          </div>
        ))}
      </div>

      <p className="mt-3 text-xs text-gray-500 leading-relaxed">
        This is the maximum-entropy theorem in concrete form. Constrain the
        first two moments of a real-valued random variable, and the unique
        density that maximizes h(X) is the Gaussian. Anything else with the
        same mean and variance — heavier tails, lighter tails, compact
        support — has strictly less entropy.
      </p>
    </div>
  );
}
