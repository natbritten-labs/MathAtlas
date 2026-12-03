'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  betaPdf,
  betaMean,
  betaMode,
  betaVariance,
  updateBeta,
  type BetaParams,
} from '@/lib/machine-learning/bayesian';
import { ActionButton, RangeInput, ToggleButton } from '@/components/shared/DemoControls';

const CANVAS_W = 560;
const CANVAS_H = 340;
const PAD_L = 44;
const PAD_R = 16;
const PAD_T = 16;
const PAD_B = 36;

interface PriorPreset {
  key: string;
  label: string;
  alpha: number;
  beta: number;
}

const PRESETS: PriorPreset[] = [
  { key: 'uniform', label: 'Uniform Beta(1,1)', alpha: 1, beta: 1 },
  { key: 'jeffreys', label: 'Jeffreys Beta(½,½)', alpha: 0.5, beta: 0.5 },
  { key: 'fair', label: 'Believes fair Beta(8,8)', alpha: 8, beta: 8 },
  { key: 'biased', label: 'Believes heads Beta(8,2)', alpha: 8, beta: 2 },
];

function plotX(theta: number): number {
  return PAD_L + theta * (CANVAS_W - PAD_L - PAD_R);
}

function plotY(y: number, yMax: number): number {
  return CANVAS_H - PAD_B - (y / yMax) * (CANVAS_H - PAD_T - PAD_B);
}

function drawCurve(
  ctx: CanvasRenderingContext2D,
  pdf: (theta: number) => number,
  yMax: number,
  color: string,
  fillAlpha = 0.15,
  lineWidth = 2
): void {
  const N = 320;
  ctx.beginPath();
  ctx.moveTo(plotX(0), plotY(0, yMax));
  for (let i = 0; i <= N; i++) {
    const theta = i / N;
    const y = pdf(theta);
    ctx.lineTo(plotX(theta), plotY(Math.min(y, yMax * 1.05), yMax));
  }
  ctx.lineTo(plotX(1), plotY(0, yMax));
  ctx.closePath();
  ctx.fillStyle = color
    .replace('rgb(', 'rgba(')
    .replace(')', `,${fillAlpha})`);
  ctx.fill();
  ctx.strokeStyle = color;
  ctx.lineWidth = lineWidth;
  ctx.beginPath();
  for (let i = 0; i <= N; i++) {
    const theta = i / N;
    const y = pdf(theta);
    const px = plotX(theta);
    const py = plotY(Math.min(y, yMax * 1.05), yMax);
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.stroke();
}

function drawAxes(ctx: CanvasRenderingContext2D): void {
  ctx.strokeStyle = 'rgba(148,163,184,0.45)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(PAD_L, PAD_T);
  ctx.lineTo(PAD_L, CANVAS_H - PAD_B);
  ctx.lineTo(CANVAS_W - PAD_R, CANVAS_H - PAD_B);
  ctx.stroke();

  ctx.fillStyle = '#94a3b8';
  ctx.font = '11px ui-monospace, monospace';
  ctx.textAlign = 'center';
  for (let i = 0; i <= 10; i++) {
    const t = i / 10;
    const x = plotX(t);
    ctx.fillText(t.toFixed(1), x, CANVAS_H - PAD_B + 16);
    ctx.strokeStyle = 'rgba(148,163,184,0.18)';
    ctx.beginPath();
    ctx.moveTo(x, CANVAS_H - PAD_B);
    ctx.lineTo(x, CANVAS_H - PAD_B + 3);
    ctx.stroke();
  }
  ctx.textAlign = 'left';
  ctx.fillText('θ = P(heads)', PAD_L + 4, PAD_T + 12);
}

function findYMax(...pdfs: ((t: number) => number)[]): number {
  let m = 0.5;
  const N = 200;
  for (const p of pdfs) {
    for (let i = 0; i <= N; i++) {
      const v = p(i / N);
      if (Number.isFinite(v) && v > m) m = v;
    }
  }
  return Math.min(m * 1.1, 80);
}

export function BetaBinomialUpdater({ className = '' }: { className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const [presetKey, setPresetKey] = useState<string>('uniform');
  const [priorAlpha, setPriorAlpha] = useState(1);
  const [priorBeta, setPriorBeta] = useState(1);
  const [heads, setHeads] = useState(0);
  const [tails, setTails] = useState(0);

  // Keep slider state in sync when a preset is picked
  const onPickPreset = (p: PriorPreset) => {
    setPresetKey(p.key);
    setPriorAlpha(p.alpha);
    setPriorBeta(p.beta);
  };

  const prior: BetaParams = useMemo(
    () => ({ alpha: priorAlpha, beta: priorBeta }),
    [priorAlpha, priorBeta]
  );
  const posterior = useMemo(
    () => updateBeta(prior, heads, tails),
    [prior, heads, tails]
  );

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

    const priorPdf = (t: number) => betaPdf(t, prior.alpha, prior.beta);
    const postPdf = (t: number) => betaPdf(t, posterior.alpha, posterior.beta);

    const yMax = findYMax(priorPdf, postPdf);

    drawAxes(ctx);

    drawCurve(ctx, priorPdf, yMax, 'rgb(148,163,184)', 0.10, 1.5);
    drawCurve(ctx, postPdf, yMax, 'rgb(45,212,191)', 0.22, 2.5);

    // Mark posterior mean
    const m = betaMean(posterior);
    ctx.strokeStyle = 'rgba(45,212,191,0.85)';
    ctx.setLineDash([4, 3]);
    ctx.beginPath();
    ctx.moveTo(plotX(m), PAD_T);
    ctx.lineTo(plotX(m), CANVAS_H - PAD_B);
    ctx.stroke();
    ctx.setLineDash([]);

    // Legend
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(CANVAS_W - PAD_R - 200, PAD_T + 6, 188, 50);
    ctx.font = '12px ui-monospace, monospace';
    ctx.fillStyle = '#cbd5e1';
    ctx.fillText('— prior  Beta(' + prior.alpha.toFixed(1) + ', ' + prior.beta.toFixed(1) + ')',
      CANVAS_W - PAD_R - 192, PAD_T + 22);
    ctx.fillStyle = '#5eead4';
    ctx.fillText('— posterior  Beta(' + posterior.alpha.toFixed(1) + ', ' + posterior.beta.toFixed(1) + ')',
      CANVAS_W - PAD_R - 192, PAD_T + 42);
  }, [prior, posterior]);

  useEffect(() => {
    draw();
  }, [draw]);

  const flip = (h: boolean) => {
    if (h) setHeads((x) => x + 1);
    else setTails((x) => x + 1);
  };

  const flipMany = (n: number) => {
    let h = 0;
    const trueP = 0.62; // arbitrary "world" probability for the bulk-add demo
    for (let i = 0; i < n; i++) if (Math.random() < trueP) h++;
    setHeads((x) => x + h);
    setTails((x) => x + (n - h));
  };

  const reset = () => {
    setHeads(0);
    setTails(0);
  };

  const mode = betaMode(posterior);
  const variance = betaVariance(posterior);
  const stddev = Math.sqrt(variance);

  return (
    <div className={`bg-gray-900 rounded-xl p-4 border border-gray-800 ${className}`}>
      <div className="flex flex-wrap gap-2 mb-3">
        {PRESETS.map((p) => (
          <ToggleButton
            pressed={presetKey === p.key}
            onPressedChange={() => onPickPreset(p)}
            tone="teal"
            key={p.key}
          >
            {p.label}
          </ToggleButton>
        ))}
      </div>

      <canvas
        ref={canvasRef}
        width={CANVAS_W}
        height={CANVAS_H}
        className="w-full rounded-md select-none"
      />

      <div className="mt-3 grid grid-cols-1 md:grid-cols-2 gap-3">
        <label className="flex items-center gap-2 text-xs text-gray-300">
          <span className="font-mono w-12">prior α</span>
          <RangeInput
            min={0.5}
            max={20}
            step={0.5}
            value={priorAlpha}
            onChange={(e) => {
              setPriorAlpha(parseFloat(e.target.value));
              setPresetKey('');
            }}
            className="flex-1"
          />
          <span className="font-mono w-10 text-right">{priorAlpha.toFixed(1)}</span>
        </label>
        <label className="flex items-center gap-2 text-xs text-gray-300">
          <span className="font-mono w-12">prior β</span>
          <RangeInput
            min={0.5}
            max={20}
            step={0.5}
            value={priorBeta}
            onChange={(e) => {
              setPriorBeta(parseFloat(e.target.value));
              setPresetKey('');
            }}
            className="flex-1"
          />
          <span className="font-mono w-10 text-right">{priorBeta.toFixed(1)}</span>
        </label>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <ActionButton primary tone="teal" onClick={() => flip(true)}>
          + 1 head
        </ActionButton>
        <ActionButton onClick={() => flip(false)}>
          + 1 tail
        </ActionButton>
        <ActionButton onClick={() => flipMany(10)}>
          + 10 random flips
        </ActionButton>
        <ActionButton onClick={() => flipMany(100)}>
          + 100 random flips
        </ActionButton>
        <ActionButton onClick={reset} className="ml-auto">
          Reset data
        </ActionButton>
      </div>

      <div className="mt-4 grid grid-cols-2 md:grid-cols-4 gap-2 text-xs">
        <div className="bg-gray-800 rounded-md px-3 py-2">
          <div className="text-gray-400 mb-0.5">observations</div>
          <div className="font-mono text-gray-100">
            {heads}H / {tails}T
          </div>
        </div>
        <div className="bg-gray-800 rounded-md px-3 py-2">
          <div className="text-gray-400 mb-0.5">posterior mean</div>
          <div className="font-mono text-teal-300">{betaMean(posterior).toFixed(4)}</div>
        </div>
        <div className="bg-gray-800 rounded-md px-3 py-2">
          <div className="text-gray-400 mb-0.5">posterior mode (MAP)</div>
          <div className="font-mono text-teal-300">{mode === null ? '—' : mode.toFixed(4)}</div>
        </div>
        <div className="bg-gray-800 rounded-md px-3 py-2">
          <div className="text-gray-400 mb-0.5">posterior std</div>
          <div className="font-mono text-teal-300">{stddev.toFixed(4)}</div>
        </div>
      </div>

      <p className="mt-3 text-xs text-gray-500 leading-relaxed">
        Each flip moves the posterior parameters by exactly one: a head bumps α, a tail bumps β.
        With no data the posterior equals the prior. As evidence accumulates the curve narrows
        and centres on the empirical proportion — the prior&apos;s influence dwindles. Try a
        confident prior like Beta(8, 8) and watch how many flips it takes for the posterior to
        forget it.
      </p>
    </div>
  );
}
