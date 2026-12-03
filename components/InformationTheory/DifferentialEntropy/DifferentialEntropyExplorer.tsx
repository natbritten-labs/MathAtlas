'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  cauchyEntropy,
  cauchyPdf,
  exponentialEntropy,
  exponentialPdf,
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
const CANVAS_H = 340;
const PAD_T = 24;
const PAD_B = 50;
const PAD_L = 50;
const PAD_R = 30;

type FamilyKey = 'uniform' | 'exponential' | 'gaussian' | 'laplace' | 'cauchy';

interface SliderSpec {
  key: 'a' | 'b' | 'rate' | 'mu' | 'sigma' | 'gamma';
  label: string;
  min: number;
  max: number;
  step: number;
}

interface FamilySpec {
  key: FamilyKey;
  label: string;
  // The default parameter values shown when this family is first selected.
  defaults: Partial<Record<SliderSpec['key'], number>>;
  sliders: SliderSpec[];
  // Default plotting window. Overridden when sliders move.
  windowFor: (params: Record<string, number>) => [number, number];
  // Maximum y on the canvas (PDF axis). Overridden when sliders move.
  yMaxFor: (params: Record<string, number>) => number;
  pdf: (x: number, params: Record<string, number>) => number;
  // Closed-form differential entropy. `null` means "no finite formula" —
  // we fall back to the numerical integrator.
  entropy: (params: Record<string, number>, unit: EntropyUnit) => number | null;
  formula: string;
  note: string;
}

const FAMILIES: FamilySpec[] = [
  {
    key: 'uniform',
    label: 'Uniform [a, b]',
    defaults: { a: 0, b: 1 },
    sliders: [
      { key: 'a', label: 'a', min: -3, max: 0, step: 0.05 },
      { key: 'b', label: 'b', min: 0.1, max: 6, step: 0.05 },
    ],
    windowFor: ({ a, b }) => {
      const pad = Math.max(0.5, 0.25 * (b - a));
      return [a - pad, b + pad];
    },
    yMaxFor: ({ a, b }) => Math.max(0.4, 1.4 / Math.max(0.05, b - a)),
    pdf: (x, { a, b }) => uniformPdf(x, a, b),
    entropy: ({ a, b }, unit) => uniformEntropy(a, b, unit),
    formula: 'h(X) = log(b − a)',
    note: 'Width matters, position does not. Stretch the support to grow entropy; shrink it below 1 to make h negative.',
  },
  {
    key: 'exponential',
    label: 'Exponential (rate λ)',
    defaults: { rate: 1 },
    sliders: [{ key: 'rate', label: 'λ', min: 0.1, max: 5, step: 0.05 }],
    windowFor: ({ rate }) => [-0.2, Math.max(2, 6 / rate)],
    yMaxFor: ({ rate }) => Math.max(0.5, 1.1 * rate),
    pdf: (x, { rate }) => exponentialPdf(x, rate),
    entropy: ({ rate }, unit) => exponentialEntropy(rate, unit),
    formula: 'h(X) = 1 − ln λ   (nats)',
    note: 'Among positive distributions with mean 1/λ, this exponential maximizes h. Larger λ concentrates the mass and lowers entropy.',
  },
  {
    key: 'gaussian',
    label: 'Gaussian N(μ, σ²)',
    defaults: { mu: 0, sigma: 1 },
    sliders: [
      { key: 'mu', label: 'μ', min: -3, max: 3, step: 0.05 },
      { key: 'sigma', label: 'σ', min: 0.1, max: 3, step: 0.02 },
    ],
    windowFor: ({ mu, sigma }) => [mu - 4 * sigma, mu + 4 * sigma],
    yMaxFor: ({ sigma }) => 1 / (sigma * Math.sqrt(2 * Math.PI)) * 1.15,
    pdf: (x, { mu, sigma }) => gaussianPdf(x, mu, sigma),
    entropy: ({ sigma }, unit) => gaussianEntropy(sigma, unit),
    formula: 'h(X) = ½ log(2π e σ²)',
    note: 'The classic max-entropy density on the real line at fixed mean and variance. Push σ below 1/√(2πe) ≈ 0.242 to see h(X) go negative.',
  },
  {
    key: 'laplace',
    label: 'Laplace (μ, b)',
    defaults: { mu: 0, gamma: 1 },
    // For Laplace we re-use the gamma slider as the scale b to keep slider
    // state simple. (b is also a uniform slider key, hence the rename.)
    sliders: [
      { key: 'mu', label: 'μ', min: -3, max: 3, step: 0.05 },
      { key: 'gamma', label: 'b', min: 0.1, max: 3, step: 0.02 },
    ],
    windowFor: ({ mu, gamma }) => [mu - 6 * gamma, mu + 6 * gamma],
    yMaxFor: ({ gamma }) => 1 / (2 * gamma) * 1.15,
    pdf: (x, { mu, gamma }) => laplacePdf(x, mu, gamma),
    entropy: ({ gamma }, unit) => laplaceEntropy(gamma, unit),
    formula: 'h(X) = 1 + ln(2b)   (nats)',
    note: 'Sharp peak, heavy exponential tails. Max-entropy under a fixed mean absolute deviation E|X − μ|.',
  },
  {
    key: 'cauchy',
    label: 'Cauchy (x₀, γ)',
    defaults: { mu: 0, gamma: 1 },
    sliders: [
      { key: 'mu', label: 'x₀', min: -3, max: 3, step: 0.05 },
      { key: 'gamma', label: 'γ', min: 0.1, max: 3, step: 0.02 },
    ],
    windowFor: ({ mu, gamma }) => [mu - 8 * gamma, mu + 8 * gamma],
    yMaxFor: ({ gamma }) => 1 / (Math.PI * gamma) * 1.2,
    pdf: (x, { mu, gamma }) => cauchyPdf(x, mu, gamma),
    entropy: ({ gamma }, unit) => cauchyEntropy(gamma, unit),
    formula: 'h(X) = ln(4π γ)   (nats)',
    note: 'Tails so heavy the variance does not even exist — yet h is finite. A reminder that "spread" and "variance" are different ideas.',
  },
];

export function DifferentialEntropyExplorer({
  className = '',
}: {
  className?: string;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [familyKey, setFamilyKey] = useState<FamilyKey>('gaussian');
  const [unit, setUnit] = useState<EntropyUnit>('bits');
  const [params, setParams] = useState<Record<string, number>>({
    mu: 0,
    sigma: 1,
  });

  const family = useMemo(
    () => FAMILIES.find((f) => f.key === familyKey)!,
    [familyKey]
  );

  // When the family changes, snap to its default parameters.
  useEffect(() => {
    setParams({ ...family.defaults } as Record<string, number>);
  }, [family]);

  const h = useMemo(() => family.entropy(params, unit), [family, params, unit]);
  const window = useMemo(() => family.windowFor(params), [family, params]);
  const yMax = useMemo(() => family.yMaxFor(params), [family, params]);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

    const plotW = CANVAS_W - PAD_L - PAD_R;
    const plotH = CANVAS_H - PAD_T - PAD_B;
    const [xMin, xMax] = window;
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

    // x-axis ticks
    ctx.fillStyle = '#94a3b8';
    ctx.font = '11px ui-monospace, monospace';
    for (let i = 0; i <= 4; i++) {
      const xVal = xMin + (i / 4) * (xMax - xMin);
      const sx = xToScreen(xVal);
      ctx.fillText(formatTick(xVal), sx - 14, PAD_T + plotH + 16);
    }
    // y-axis ticks
    for (let i = 0; i <= 4; i++) {
      const yVal = (i / 4) * yMax;
      const sy = yToScreen(yVal);
      ctx.fillText(formatTick(yVal), 8, sy + 4);
    }

    // Axis labels
    ctx.fillStyle = '#cbd5e1';
    ctx.font = '11px ui-monospace, monospace';
    ctx.fillText('x', xToScreen((xMin + xMax) / 2), PAD_T + plotH + 36);
    ctx.save();
    ctx.translate(14, PAD_T + plotH / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillText('f(x)', -16, 0);
    ctx.restore();

    // Filled area under PDF
    const N = 320;
    ctx.fillStyle = 'rgba(251,191,36,0.18)';
    ctx.beginPath();
    ctx.moveTo(xToScreen(xMin), yToScreen(0));
    for (let i = 0; i <= N; i++) {
      const xv = xMin + (i / N) * (xMax - xMin);
      const fv = family.pdf(xv, params);
      ctx.lineTo(xToScreen(xv), yToScreen(Math.min(yMax, fv)));
    }
    ctx.lineTo(xToScreen(xMax), yToScreen(0));
    ctx.closePath();
    ctx.fill();

    // PDF curve
    ctx.strokeStyle = 'rgb(251,191,36)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    for (let i = 0; i <= N; i++) {
      const xv = xMin + (i / N) * (xMax - xMin);
      const fv = family.pdf(xv, params);
      const sx = xToScreen(xv);
      const sy = yToScreen(Math.min(yMax, fv));
      if (i === 0) ctx.moveTo(sx, sy);
      else ctx.lineTo(sx, sy);
    }
    ctx.stroke();

    // h readout
    const hStr = h === null || !isFinite(h) ? '—' : h.toFixed(4);
    const sign = h !== null && isFinite(h) && h < 0 ? '#fda4af' : '#fbbf24';
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(CANVAS_W - PAD_R - 200, PAD_T + 8, 188, 40);
    ctx.fillStyle = sign;
    ctx.font = '13px ui-monospace, monospace';
    ctx.fillText(
      `h(X) = ${hStr} ${unitLabel(unit)}`,
      CANVAS_W - PAD_R - 192,
      PAD_T + 32
    );
  }, [family, params, h, window, yMax, unit]);

  useEffect(() => {
    draw();
  }, [draw]);

  return (
    <div
      className={`bg-gray-900 rounded-xl p-4 border border-gray-800 ${className}`}
    >
      <div className="flex flex-wrap gap-2 mb-3 items-center">
        <span className="text-xs text-gray-400 mr-2">family:</span>
        {FAMILIES.map((f) => (
          <ToggleButton
            pressed={familyKey === f.key}
            onPressedChange={() => setFamilyKey(f.key)}
            key={f.key}
          >
            {f.label}
          </ToggleButton>
        ))}
      </div>

      <canvas
        ref={canvasRef}
        width={CANVAS_W}
        height={CANVAS_H}
        className="w-full rounded-md select-none"
      />

      <div className="mt-3 flex flex-wrap items-center gap-3">
        {family.sliders.map((s) => (
          <label
            key={s.key}
            className="flex items-center gap-2 text-xs text-gray-300"
          >
            <span className="font-mono w-5 text-right">{s.label}</span>
            <RangeInput
              min={s.min}
              max={s.max}
              step={s.step}
              value={params[s.key] ?? 0}
              onChange={(e) =>
                setParams((prev) => ({
                  ...prev,
                  [s.key]: parseFloat(e.target.value),
                }))
              }
              className="w-32"
            />
            <span className="font-mono w-12 text-right">
              {(params[s.key] ?? 0).toFixed(2)}
            </span>
          </label>
        ))}
        <div className="ml-auto flex gap-1 bg-gray-800 rounded-md p-1">
          {(['bits', 'nats'] as EntropyUnit[]).map((u) => (
            <ToggleButton pressed={unit === u} onPressedChange={() => setUnit(u)} key={u}>
              {u}
            </ToggleButton>
          ))}
        </div>
      </div>

      <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
        <div className="bg-gray-800 rounded-md px-3 py-2">
          <div className="text-gray-400 text-[10px] uppercase">closed form</div>
          <div className="font-mono text-amber-300 text-sm">{family.formula}</div>
        </div>
        <div className="bg-gray-800 rounded-md px-3 py-2">
          <div className="text-gray-400 text-[10px] uppercase">h(X)</div>
          <div
            className={`font-mono text-base ${
              h !== null && isFinite(h) && h < 0
                ? 'text-rose-300'
                : 'text-amber-300'
            }`}
          >
            {h === null || !isFinite(h) ? '—' : h.toFixed(4)} {unitLabel(unit)}
          </div>
        </div>
      </div>

      <p className="mt-3 text-xs text-gray-500 leading-relaxed">{family.note}</p>
    </div>
  );
}

function formatTick(v: number): string {
  if (Math.abs(v) >= 100) return v.toFixed(0);
  if (Math.abs(v) >= 10) return v.toFixed(1);
  return v.toFixed(2);
}
