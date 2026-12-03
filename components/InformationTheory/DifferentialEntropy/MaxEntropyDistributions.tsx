'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  exponentialEntropy,
  exponentialPdf,
  gaussianEntropy,
  gaussianPdf,
  uniformEntropy,
  uniformPdf,
} from '@/lib/information-theory/continuous';
import { unitLabel, type EntropyUnit } from '@/lib/information-theory/entropy';
import { RangeInput, ToggleButton } from '@/components/shared/DemoControls';

const CANVAS_W = 560;
const CANVAS_H = 220;
const PAD_T = 18;
const PAD_B = 36;
const PAD_L = 40;
const PAD_R = 18;

type ConstraintKey = 'bounded' | 'positive-mean' | 'mean-variance';

interface PanelSpec {
  key: ConstraintKey;
  label: string;
  constraint: string;
  family: string;
  formula: string;
}

const PANELS: PanelSpec[] = [
  {
    key: 'bounded',
    label: 'Bounded support',
    constraint: 'support is [a, b]',
    family: 'Uniform on [a, b]',
    formula: 'h = log(b − a)',
  },
  {
    key: 'positive-mean',
    label: 'Positive with fixed mean',
    constraint: 'X ≥ 0 and E[X] = μ',
    family: 'Exponential, rate 1/μ',
    formula: 'h = 1 + ln μ   (nats)',
  },
  {
    key: 'mean-variance',
    label: 'Mean and variance fixed',
    constraint: 'E[X] = μ, Var(X) = σ²',
    family: 'Gaussian N(μ, σ²)',
    formula: 'h = ½ log(2π e σ²)',
  },
];

interface PanelProps {
  spec: PanelSpec;
  // Shared state and callbacks
  unit: EntropyUnit;
  // Controls
  a: number;
  b: number;
  muPos: number;
  muReal: number;
  sigma: number;
}

// One panel = one canvas + its readout. Sliders live below the row of panels
// so users can adjust the constraints without ever leaving their gaze.
function MaxEntropyPanel({ spec, unit, a, b, muPos, muReal, sigma }: PanelProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // Derive PDF, plotting window, and entropy for whichever panel this is.
  const { pdf, window, yMax, h, color } = useMemo(() => {
    if (spec.key === 'bounded') {
      const pad = Math.max(0.4, 0.25 * (b - a));
      const win: [number, number] = [a - pad, b + pad];
      const yM = Math.max(0.4, 1.4 / Math.max(0.05, b - a));
      return {
        pdf: (x: number) => uniformPdf(x, a, b),
        window: win,
        yMax: yM,
        h: uniformEntropy(a, b, unit),
        color: 'rgb(252,211,77)',
      };
    }
    if (spec.key === 'positive-mean') {
      const rate = 1 / Math.max(0.05, muPos);
      const win: [number, number] = [-0.2, Math.max(2, 6 * muPos)];
      const yM = Math.max(0.5, 1.1 * rate);
      return {
        pdf: (x: number) => exponentialPdf(x, rate),
        window: win,
        yMax: yM,
        h: exponentialEntropy(rate, unit),
        color: 'rgb(251,146,60)',
      };
    }
    const win: [number, number] = [muReal - 4 * sigma, muReal + 4 * sigma];
    const yM = (1 / (sigma * Math.sqrt(2 * Math.PI))) * 1.15;
    return {
      pdf: (x: number) => gaussianPdf(x, muReal, sigma),
      window: win,
      yMax: yM,
      h: gaussianEntropy(sigma, unit),
      color: 'rgb(244,114,182)',
    };
  }, [spec.key, a, b, muPos, muReal, sigma, unit]);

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

    // Light grid
    ctx.strokeStyle = 'rgba(148,163,184,0.08)';
    ctx.lineWidth = 1;
    for (let i = 0; i <= 4; i++) {
      const x = PAD_L + (i / 4) * plotW;
      ctx.beginPath();
      ctx.moveTo(x, PAD_T);
      ctx.lineTo(x, PAD_T + plotH);
      ctx.stroke();
    }
    for (let i = 0; i <= 3; i++) {
      const y = PAD_T + (i / 3) * plotH;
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

    // Tick labels
    ctx.fillStyle = '#94a3b8';
    ctx.font = '10px ui-monospace, monospace';
    for (let i = 0; i <= 4; i++) {
      const xVal = xMin + (i / 4) * (xMax - xMin);
      ctx.fillText(formatTick(xVal), xToScreen(xVal) - 12, PAD_T + plotH + 14);
    }

    // Filled curve
    const N = 240;
    ctx.fillStyle = withAlpha(color, 0.18);
    ctx.beginPath();
    ctx.moveTo(xToScreen(xMin), yToScreen(0));
    for (let i = 0; i <= N; i++) {
      const xv = xMin + (i / N) * (xMax - xMin);
      const fv = pdf(xv);
      ctx.lineTo(xToScreen(xv), yToScreen(Math.min(yMax, fv)));
    }
    ctx.lineTo(xToScreen(xMax), yToScreen(0));
    ctx.closePath();
    ctx.fill();

    // PDF outline
    ctx.strokeStyle = color;
    ctx.lineWidth = 2.25;
    ctx.beginPath();
    for (let i = 0; i <= N; i++) {
      const xv = xMin + (i / N) * (xMax - xMin);
      const fv = pdf(xv);
      const sx = xToScreen(xv);
      const sy = yToScreen(Math.min(yMax, fv));
      if (i === 0) ctx.moveTo(sx, sy);
      else ctx.lineTo(sx, sy);
    }
    ctx.stroke();
  }, [pdf, window, yMax, color]);

  useEffect(() => {
    draw();
  }, [draw]);

  const hStr = isFinite(h) ? h.toFixed(3) : '—';

  return (
    <div className="bg-gray-900 rounded-xl p-3 border border-gray-800">
      <div className="mb-2">
        <div className="text-amber-300 text-sm font-semibold">{spec.family}</div>
        <div className="text-[11px] text-gray-400">
          constraint: <span className="font-mono">{spec.constraint}</span>
        </div>
      </div>
      <canvas
        ref={canvasRef}
        width={CANVAS_W}
        height={CANVAS_H}
        className="w-full rounded-md select-none"
      />
      <div className="mt-2 flex items-baseline justify-between text-xs">
        <span className="font-mono text-gray-400">{spec.formula}</span>
        <span className="font-mono text-amber-300">
          h = {hStr} {unitLabel(unit)}
        </span>
      </div>
    </div>
  );
}

export function MaxEntropyDistributions({
  className = '',
}: {
  className?: string;
}) {
  const [unit, setUnit] = useState<EntropyUnit>('bits');
  // Per-constraint controls — each starts at a clean default.
  const [a, setA] = useState(0);
  const [b, setB] = useState(2);
  const [muPos, setMuPos] = useState(1);
  const [muReal, setMuReal] = useState(0);
  const [sigma, setSigma] = useState(1);

  return (
    <div
      className={`bg-gray-900 rounded-xl p-4 border border-gray-800 space-y-4 ${className}`}
    >
      <div className="flex items-center justify-between">
        <p className="text-xs text-gray-400 italic">
          Three different constraint sets, three different max-entropy
          distributions. Adjust each panel&apos;s constraint and watch its PDF
          (and entropy) change.
        </p>
        <div className="flex gap-1 bg-gray-800 rounded-md p-1">
          {(['bits', 'nats'] as EntropyUnit[]).map((u) => (
            <ToggleButton pressed={unit === u} onPressedChange={() => setUnit(u)} key={u}>
              {u}
            </ToggleButton>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
        {PANELS.map((p) => (
          <MaxEntropyPanel
            key={p.key}
            spec={p}
            unit={unit}
            a={a}
            b={b}
            muPos={muPos}
            muReal={muReal}
            sigma={sigma}
          />
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-3 text-xs text-gray-300">
        {/* Bounded controls */}
        <div className="bg-gray-800 rounded-md p-3 space-y-2">
          <div className="text-[11px] text-gray-400 uppercase">
            bounded support
          </div>
          <label className="flex items-center gap-2">
            <span className="font-mono w-4 text-right">a</span>
            <RangeInput
              min={-3}
              max={Math.max(-2.95, b - 0.1)}
              step={0.05}
              value={a}
              onChange={(e) => setA(parseFloat(e.target.value))}
              className="flex-1"
            />
            <span className="font-mono w-12 text-right">{a.toFixed(2)}</span>
          </label>
          <label className="flex items-center gap-2">
            <span className="font-mono w-4 text-right">b</span>
            <RangeInput
              min={Math.min(a + 0.1, 5.95)}
              max={6}
              step={0.05}
              value={b}
              onChange={(e) => setB(parseFloat(e.target.value))}
              className="flex-1"
            />
            <span className="font-mono w-12 text-right">{b.toFixed(2)}</span>
          </label>
        </div>

        {/* Positive-mean controls */}
        <div className="bg-gray-800 rounded-md p-3 space-y-2">
          <div className="text-[11px] text-gray-400 uppercase">
            positive with mean μ
          </div>
          <label className="flex items-center gap-2">
            <span className="font-mono w-4 text-right">μ</span>
            <RangeInput
              min={0.2}
              max={3}
              step={0.05}
              value={muPos}
              onChange={(e) => setMuPos(parseFloat(e.target.value))}
              className="flex-1"
            />
            <span className="font-mono w-12 text-right">{muPos.toFixed(2)}</span>
          </label>
          <div className="text-[11px] text-gray-500">
            rate λ = 1/μ = {(1 / muPos).toFixed(3)}
          </div>
        </div>

        {/* Mean+variance controls */}
        <div className="bg-gray-800 rounded-md p-3 space-y-2">
          <div className="text-[11px] text-gray-400 uppercase">
            mean μ &amp; variance σ²
          </div>
          <label className="flex items-center gap-2">
            <span className="font-mono w-4 text-right">μ</span>
            <RangeInput
              min={-3}
              max={3}
              step={0.05}
              value={muReal}
              onChange={(e) => setMuReal(parseFloat(e.target.value))}
              className="flex-1"
            />
            <span className="font-mono w-12 text-right">
              {muReal.toFixed(2)}
            </span>
          </label>
          <label className="flex items-center gap-2">
            <span className="font-mono w-4 text-right">σ</span>
            <RangeInput
              min={0.15}
              max={2.5}
              step={0.02}
              value={sigma}
              onChange={(e) => setSigma(parseFloat(e.target.value))}
              className="flex-1"
            />
            <span className="font-mono w-12 text-right">{sigma.toFixed(2)}</span>
          </label>
        </div>
      </div>

      <p className="text-xs text-gray-500 leading-relaxed">
        Each density is the unique max-entropy choice given its constraint.
        Replace any of these distributions with a different shape that meets
        the same constraint, and h(X) will be strictly smaller — that is what
        &quot;maximum entropy&quot; literally means.
      </p>
    </div>
  );
}

function formatTick(v: number): string {
  if (Math.abs(v) >= 100) return v.toFixed(0);
  if (Math.abs(v) >= 10) return v.toFixed(1);
  return v.toFixed(1);
}

function withAlpha(rgb: string, alpha: number): string {
  // Tiny helper: turn `rgb(r,g,b)` into `rgba(r,g,b,alpha)`.
  return rgb.replace(/^rgb\(/, 'rgba(').replace(/\)$/, `,${alpha})`);
}
