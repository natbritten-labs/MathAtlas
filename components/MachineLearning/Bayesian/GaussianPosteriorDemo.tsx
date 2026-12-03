'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  meanLikelihood,
  normalPdf,
  updateNormalMean,
  type NormalParams,
} from '@/lib/machine-learning/bayesian';
import { ActionButton, RangeInput } from '@/components/shared/DemoControls';

const CANVAS_W = 560;
const CANVAS_H = 360;
const PAD_L = 44;
const PAD_R = 16;
const PAD_T = 16;
const PAD_B = 60; // extra room for the data-points strip

const MU_MIN = -6;
const MU_MAX = 6;

function plotX(mu: number): number {
  return PAD_L + ((mu - MU_MIN) / (MU_MAX - MU_MIN)) * (CANVAS_W - PAD_L - PAD_R);
}

function plotY(y: number, yMax: number): number {
  return CANVAS_H - PAD_B - (y / yMax) * (CANVAS_H - PAD_T - PAD_B);
}

function pointToMu(sx: number): number {
  return MU_MIN + ((sx - PAD_L) / (CANVAS_W - PAD_L - PAD_R)) * (MU_MAX - MU_MIN);
}

function findYMax(...pdfs: ((mu: number) => number)[]): number {
  let m = 0.4;
  const N = 200;
  for (const p of pdfs) {
    for (let i = 0; i <= N; i++) {
      const mu = MU_MIN + (i / N) * (MU_MAX - MU_MIN);
      const v = p(mu);
      if (Number.isFinite(v) && v > m) m = v;
    }
  }
  return m * 1.1;
}

function drawCurve(
  ctx: CanvasRenderingContext2D,
  pdf: (mu: number) => number,
  yMax: number,
  color: string,
  fillAlpha = 0.18,
  lineWidth = 2
): void {
  const N = 280;
  ctx.beginPath();
  ctx.moveTo(plotX(MU_MIN), plotY(0, yMax));
  for (let i = 0; i <= N; i++) {
    const mu = MU_MIN + (i / N) * (MU_MAX - MU_MIN);
    const y = pdf(mu);
    ctx.lineTo(plotX(mu), plotY(Math.min(y, yMax * 1.05), yMax));
  }
  ctx.lineTo(plotX(MU_MAX), plotY(0, yMax));
  ctx.closePath();
  ctx.fillStyle = color
    .replace('rgb(', 'rgba(')
    .replace(')', `,${fillAlpha})`);
  ctx.fill();

  ctx.strokeStyle = color;
  ctx.lineWidth = lineWidth;
  ctx.beginPath();
  for (let i = 0; i <= N; i++) {
    const mu = MU_MIN + (i / N) * (MU_MAX - MU_MIN);
    const y = pdf(mu);
    const px = plotX(mu);
    const py = plotY(Math.min(y, yMax * 1.05), yMax);
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.stroke();
}

function drawAxes(ctx: CanvasRenderingContext2D): void {
  // Curve axes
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
  for (let v = MU_MIN; v <= MU_MAX; v += 1) {
    const x = plotX(v);
    ctx.fillText(v.toString(), x, CANVAS_H - PAD_B + 14);
    ctx.strokeStyle = 'rgba(148,163,184,0.18)';
    ctx.beginPath();
    ctx.moveTo(x, CANVAS_H - PAD_B);
    ctx.lineTo(x, CANVAS_H - PAD_B + 3);
    ctx.stroke();
  }

  // Number-line strip below for data points
  ctx.strokeStyle = 'rgba(148,163,184,0.55)';
  ctx.beginPath();
  ctx.moveTo(PAD_L, CANVAS_H - 18);
  ctx.lineTo(CANVAS_W - PAD_R, CANVAS_H - 18);
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.fillText('μ (unknown mean)', PAD_L + 4, PAD_T + 12);
  ctx.fillText('observations →', PAD_L + 4, CANVAS_H - 4);
}

function drawDataPoints(ctx: CanvasRenderingContext2D, xs: number[]): void {
  for (const x of xs) {
    if (x < MU_MIN || x > MU_MAX) continue;
    const px = plotX(x);
    const py = CANVAS_H - 18;
    ctx.fillStyle = '#fbbf24';
    ctx.beginPath();
    ctx.arc(px, py, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(251,191,36,0.4)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(px, py, 6, 0, Math.PI * 2);
    ctx.stroke();
  }
}

export function GaussianPosteriorDemo({ className = '' }: { className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // Prior over μ
  const [priorMean, setPriorMean] = useState(0);
  const [priorVariance, setPriorVariance] = useState(4);

  // Data variance (known)
  const [dataVar, setDataVar] = useState(1);

  // Observations
  const [data, setData] = useState<number[]>([]);

  const prior: NormalParams = useMemo(
    () => ({ mean: priorMean, variance: priorVariance }),
    [priorMean, priorVariance]
  );
  const posterior = useMemo(
    () => updateNormalMean(prior, data, dataVar),
    [prior, data, dataVar]
  );

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

    const priorPdf = (mu: number) => normalPdf(mu, prior.mean, prior.variance);
    const postPdf = (mu: number) => normalPdf(mu, posterior.mean, posterior.variance);
    const likePdf = (mu: number) => meanLikelihood(mu, data, dataVar);

    const yMax = findYMax(priorPdf, postPdf, likePdf);

    drawAxes(ctx);

    drawCurve(ctx, priorPdf, yMax, 'rgb(148,163,184)', 0.10, 1.5);
    if (data.length > 0) {
      drawCurve(ctx, likePdf, yMax, 'rgb(251,191,36)', 0.16, 1.5);
    }
    drawCurve(ctx, postPdf, yMax, 'rgb(45,212,191)', 0.22, 2.5);

    drawDataPoints(ctx, data);

    // Posterior mean tick
    ctx.strokeStyle = 'rgba(45,212,191,0.85)';
    ctx.setLineDash([4, 3]);
    ctx.beginPath();
    ctx.moveTo(plotX(posterior.mean), PAD_T);
    ctx.lineTo(plotX(posterior.mean), CANVAS_H - PAD_B);
    ctx.stroke();
    ctx.setLineDash([]);

    // Legend
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(CANVAS_W - PAD_R - 184, PAD_T + 6, 172, 60);
    ctx.font = '12px ui-monospace, monospace';
    ctx.fillStyle = '#cbd5e1';
    ctx.fillText('— prior', CANVAS_W - PAD_R - 176, PAD_T + 22);
    ctx.fillStyle = '#fbbf24';
    ctx.fillText('— likelihood', CANVAS_W - PAD_R - 176, PAD_T + 40);
    ctx.fillStyle = '#5eead4';
    ctx.fillText('— posterior', CANVAS_W - PAD_R - 176, PAD_T + 58);
  }, [prior, posterior, data, dataVar]);

  useEffect(() => {
    draw();
  }, [draw]);

  const onPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const sx = ((e.clientX - rect.left) / rect.width) * CANVAS_W;
    const mu = pointToMu(sx);
    if (mu < MU_MIN || mu > MU_MAX) return;
    // Sample one observation around the click, with the assumed data variance
    const noise = Math.sqrt(dataVar) * gaussian();
    const obs = Math.max(MU_MIN, Math.min(MU_MAX, mu + noise));
    setData((d) => [...d, obs]);
  };

  const reset = () => setData([]);

  const sampleMean =
    data.length > 0 ? data.reduce((s, x) => s + x, 0) / data.length : NaN;

  return (
    <div className={`bg-gray-900 rounded-xl p-4 border border-gray-800 ${className}`}>
      <p className="text-xs text-gray-400 mb-3 italic">
        Click anywhere on the strip below to add an observation. The posterior over μ
        narrows toward the sample mean as more data arrives.
      </p>

      <canvas
        ref={canvasRef}
        width={CANVAS_W}
        height={CANVAS_H}
        className="w-full rounded-md cursor-crosshair touch-none select-none"
        onPointerDown={onPointerDown}
      />

      <div className="mt-3 grid grid-cols-1 md:grid-cols-3 gap-3">
        <label className="flex items-center gap-2 text-xs text-gray-300">
          <span className="font-mono w-16">prior μ₀</span>
          <RangeInput
            min={-5}
            max={5}
            step={0.1}
            value={priorMean}
            onChange={(e) => setPriorMean(parseFloat(e.target.value))}
            className="flex-1"
          />
          <span className="font-mono w-12 text-right">{priorMean.toFixed(1)}</span>
        </label>
        <label className="flex items-center gap-2 text-xs text-gray-300">
          <span className="font-mono w-16">prior σ₀²</span>
          <RangeInput
            min={0.1}
            max={20}
            step={0.1}
            value={priorVariance}
            onChange={(e) => setPriorVariance(parseFloat(e.target.value))}
            className="flex-1"
          />
          <span className="font-mono w-12 text-right">{priorVariance.toFixed(1)}</span>
        </label>
        <label className="flex items-center gap-2 text-xs text-gray-300">
          <span className="font-mono w-16">data σ²</span>
          <RangeInput
            min={0.1}
            max={4}
            step={0.05}
            value={dataVar}
            onChange={(e) => setDataVar(parseFloat(e.target.value))}
            className="flex-1"
          />
          <span className="font-mono w-12 text-right">{dataVar.toFixed(2)}</span>
        </label>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <ActionButton onClick={reset}>
          Clear data
        </ActionButton>
        <span className="text-xs text-gray-500">
          tip: a tight prior σ₀² resists the data; a loose prior lets the data dominate
        </span>
      </div>

      <div className="mt-4 grid grid-cols-2 md:grid-cols-4 gap-2 text-xs">
        <div className="bg-gray-800 rounded-md px-3 py-2">
          <div className="text-gray-400 mb-0.5">n</div>
          <div className="font-mono text-gray-100">{data.length}</div>
        </div>
        <div className="bg-gray-800 rounded-md px-3 py-2">
          <div className="text-gray-400 mb-0.5">sample mean x̄</div>
          <div className="font-mono text-amber-300">
            {Number.isFinite(sampleMean) ? sampleMean.toFixed(3) : '—'}
          </div>
        </div>
        <div className="bg-gray-800 rounded-md px-3 py-2">
          <div className="text-gray-400 mb-0.5">posterior mean</div>
          <div className="font-mono text-teal-300">{posterior.mean.toFixed(3)}</div>
        </div>
        <div className="bg-gray-800 rounded-md px-3 py-2">
          <div className="text-gray-400 mb-0.5">posterior σ</div>
          <div className="font-mono text-teal-300">
            {Math.sqrt(posterior.variance).toFixed(3)}
          </div>
        </div>
      </div>

      <p className="mt-3 text-xs text-gray-500 leading-relaxed">
        With known data variance σ², the posterior over μ is Gaussian: the precisions add,
        and the posterior mean is a precision-weighted average of the prior mean and the
        sample mean. With one observation, the posterior already shifts noticeably; with
        many, it pins down μ almost exactly — and you can see the prior&apos;s pull fade.
      </p>
    </div>
  );
}

// Box–Muller, just for synthesizing one observation around a click.
function gaussian(): number {
  const u = Math.max(1e-9, Math.random());
  const v = Math.max(1e-9, Math.random());
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}
