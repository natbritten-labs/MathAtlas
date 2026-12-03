'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { gaussianKL, gaussianPdf } from '@/lib/machine-learning/information';
import { RangeInput, ToggleButton } from '@/components/shared/DemoControls';

const CANVAS_W = 560;
const CANVAS_H = 360;
const PADDING = { top: 20, right: 16, bottom: 32, left: 44 };
const X_MIN = -8;
const X_MAX = 8;

type Order = 'pq' | 'qp';

export function KLDivergenceDemo({ className = '' }: { className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [muP, setMuP] = useState(-1);
  const [sigmaP, setSigmaP] = useState(1.0);
  const [muQ, setMuQ] = useState(1);
  const [sigmaQ, setSigmaQ] = useState(1.5);
  const [order, setOrder] = useState<Order>('pq');

  // KL in nats and bits, both directions
  const klPQnats = useMemo(() => gaussianKL(muP, sigmaP, muQ, sigmaQ, 'nats'), [muP, sigmaP, muQ, sigmaQ]);
  const klQPnats = useMemo(() => gaussianKL(muQ, sigmaQ, muP, sigmaP, 'nats'), [muP, sigmaP, muQ, sigmaQ]);
  const klPQbits = klPQnats / Math.LN2;
  const klQPbits = klQPnats / Math.LN2;

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

    const plotW = CANVAS_W - PADDING.left - PADDING.right;
    const plotH = CANVAS_H - PADDING.top - PADDING.bottom;

    // Sample both densities; find max for y-scaling
    const N = 240;
    const pSamples: number[] = new Array(N);
    const qSamples: number[] = new Array(N);
    let yMax = 0;
    for (let i = 0; i < N; i++) {
      const x = X_MIN + (i / (N - 1)) * (X_MAX - X_MIN);
      pSamples[i] = gaussianPdf(x, muP, sigmaP);
      qSamples[i] = gaussianPdf(x, muQ, sigmaQ);
      if (pSamples[i] > yMax) yMax = pSamples[i];
      if (qSamples[i] > yMax) yMax = qSamples[i];
    }
    yMax = Math.max(yMax * 1.15, 0.05);

    const xToScreen = (x: number) =>
      PADDING.left + ((x - X_MIN) / (X_MAX - X_MIN)) * plotW;
    const yToScreen = (y: number) =>
      PADDING.top + plotH - (y / yMax) * plotH;

    // Grid + axes
    ctx.strokeStyle = 'rgba(255,255,255,0.08)';
    ctx.lineWidth = 1;
    for (let x = X_MIN; x <= X_MAX; x += 2) {
      const sx = xToScreen(x);
      ctx.beginPath();
      ctx.moveTo(sx, PADDING.top);
      ctx.lineTo(sx, PADDING.top + plotH);
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(255,255,255,0.18)';
    ctx.beginPath();
    ctx.moveTo(PADDING.left, PADDING.top + plotH);
    ctx.lineTo(PADDING.left + plotW, PADDING.top + plotH);
    ctx.stroke();

    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.font = '10px ui-monospace, monospace';
    for (let x = X_MIN; x <= X_MAX; x += 2) {
      ctx.fillText(x.toString(), xToScreen(x) - 6, PADDING.top + plotH + 14);
    }

    // Shade integrand region — area where p log(p/q) is large (the
    // pointwise contribution to KL(p ‖ q)). We just shade where p > q to
    // keep the visual simple, since the integrand is bounded by the
    // density gap.
    const isPQ = order === 'pq';
    ctx.beginPath();
    ctx.moveTo(xToScreen(X_MIN), yToScreen(0));
    for (let i = 0; i < N; i++) {
      const x = X_MIN + (i / (N - 1)) * (X_MAX - X_MIN);
      const lower = isPQ ? qSamples[i] : pSamples[i];
      const v = Math.max(lower, 0); // baseline
      // Build outline: go along bottom, then back along top
      ctx.lineTo(xToScreen(x), yToScreen(v));
    }
    for (let i = N - 1; i >= 0; i--) {
      const x = X_MIN + (i / (N - 1)) * (X_MAX - X_MIN);
      const upper = isPQ ? pSamples[i] : qSamples[i];
      const lower = isPQ ? qSamples[i] : pSamples[i];
      const v = Math.max(upper, lower);
      ctx.lineTo(xToScreen(x), yToScreen(v));
    }
    ctx.closePath();
    ctx.fillStyle = isPQ ? 'rgba(16,185,129,0.18)' : 'rgba(96,165,250,0.18)';
    ctx.fill();

    // q (blue)
    ctx.strokeStyle = '#60a5fa';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i < N; i++) {
      const x = X_MIN + (i / (N - 1)) * (X_MAX - X_MIN);
      const sx = xToScreen(x);
      const sy = yToScreen(qSamples[i]);
      if (i === 0) ctx.moveTo(sx, sy);
      else ctx.lineTo(sx, sy);
    }
    ctx.stroke();

    // p (emerald)
    ctx.strokeStyle = '#10b981';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i < N; i++) {
      const x = X_MIN + (i / (N - 1)) * (X_MAX - X_MIN);
      const sx = xToScreen(x);
      const sy = yToScreen(pSamples[i]);
      if (i === 0) ctx.moveTo(sx, sy);
      else ctx.lineTo(sx, sy);
    }
    ctx.stroke();

    // Markers for means
    const drawMean = (mu: number, sigma: number, color: string) => {
      const sx = xToScreen(mu);
      const peak = gaussianPdf(mu, mu, sigma);
      const sy = yToScreen(peak);
      ctx.strokeStyle = color;
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx, PADDING.top + plotH);
      ctx.stroke();
      ctx.setLineDash([]);
    };
    drawMean(muP, sigmaP, 'rgba(16,185,129,0.7)');
    drawMean(muQ, sigmaQ, 'rgba(96,165,250,0.7)');

    // Legend
    ctx.font = '11px ui-monospace, monospace';
    ctx.fillStyle = '#10b981';
    ctx.fillRect(PADDING.left, PADDING.top, 14, 3);
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.fillText(`p ~ N(${muP.toFixed(1)}, ${(sigmaP * sigmaP).toFixed(2)})`, PADDING.left + 18, PADDING.top + 5);

    ctx.fillStyle = '#60a5fa';
    ctx.fillRect(PADDING.left + 200, PADDING.top, 14, 3);
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.fillText(`q ~ N(${muQ.toFixed(1)}, ${(sigmaQ * sigmaQ).toFixed(2)})`, PADDING.left + 218, PADDING.top + 5);
  }, [muP, sigmaP, muQ, sigmaQ, order]);

  useEffect(() => {
    draw();
  }, [draw]);

  return (
    <div className={`bg-gray-900 rounded-xl p-4 border border-gray-800 ${className}`}>
      <div className="flex flex-wrap items-center gap-2 mb-3">
        <div className="text-xs text-gray-400 mr-2">Showing:</div>
        <div className="flex gap-1">
          <ToggleButton pressed={order === 'pq'} onPressedChange={() => setOrder('pq')}>
            KL(p ‖ q)
          </ToggleButton>
          <ToggleButton pressed={order === 'qp'} onPressedChange={() => setOrder('qp')} tone="blue">
            KL(q ‖ p)
          </ToggleButton>
        </div>
      </div>

      <canvas
        ref={canvasRef}
        width={CANVAS_W}
        height={CANVAS_H}
        className="w-full rounded-md select-none"
      />

      <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-3">
        <div className="space-y-2 bg-gray-800 rounded-md p-3">
          <div className="text-xs text-emerald-300 font-semibold mb-1">p (emerald)</div>
          <label className="flex items-center gap-2 text-xs text-gray-300">
            <span className="font-mono w-12">μ<sub>p</sub></span>
            <RangeInput
              min={-5}
              max={5}
              step={0.05}
              value={muP}
              onChange={(e) => setMuP(parseFloat(e.target.value))}
              className="flex-1"
            />
            <span className="font-mono w-12 text-right">{muP.toFixed(2)}</span>
          </label>
          <label className="flex items-center gap-2 text-xs text-gray-300">
            <span className="font-mono w-12">σ<sub>p</sub></span>
            <RangeInput
              min={0.2}
              max={3}
              step={0.05}
              value={sigmaP}
              onChange={(e) => setSigmaP(parseFloat(e.target.value))}
              className="flex-1"
            />
            <span className="font-mono w-12 text-right">{sigmaP.toFixed(2)}</span>
          </label>
        </div>
        <div className="space-y-2 bg-gray-800 rounded-md p-3">
          <div className="text-xs text-blue-300 font-semibold mb-1">q (blue)</div>
          <label className="flex items-center gap-2 text-xs text-gray-300">
            <span className="font-mono w-12">μ<sub>q</sub></span>
            <RangeInput
              min={-5}
              max={5}
              step={0.05}
              value={muQ}
              onChange={(e) => setMuQ(parseFloat(e.target.value))}
              className="flex-1"
            />
            <span className="font-mono w-12 text-right">{muQ.toFixed(2)}</span>
          </label>
          <label className="flex items-center gap-2 text-xs text-gray-300">
            <span className="font-mono w-12">σ<sub>q</sub></span>
            <RangeInput
              min={0.2}
              max={3}
              step={0.05}
              value={sigmaQ}
              onChange={(e) => setSigmaQ(parseFloat(e.target.value))}
              className="flex-1"
            />
            <span className="font-mono w-12 text-right">{sigmaQ.toFixed(2)}</span>
          </label>
        </div>
      </div>

      <div className="mt-3 grid grid-cols-2 gap-3 text-xs">
        <div className={`rounded-md px-3 py-2 ${order === 'pq' ? 'bg-emerald-900/40 border border-emerald-700' : 'bg-gray-800'}`}>
          <div className="text-gray-300">KL(p ‖ q)</div>
          <div className="font-mono text-emerald-300">
            {klPQnats.toFixed(4)} nats <span className="text-gray-500">/ {klPQbits.toFixed(4)} bits</span>
          </div>
        </div>
        <div className={`rounded-md px-3 py-2 ${order === 'qp' ? 'bg-blue-900/40 border border-blue-700' : 'bg-gray-800'}`}>
          <div className="text-gray-300">KL(q ‖ p)</div>
          <div className="font-mono text-blue-300">
            {klQPnats.toFixed(4)} nats <span className="text-gray-500">/ {klQPbits.toFixed(4)} bits</span>
          </div>
        </div>
      </div>

      <p className="mt-3 text-xs text-gray-500 leading-relaxed">
        Slide the means together — both KLs go to zero. Slide them apart, or change the
        variances, and the two values diverge: KL is asymmetric. Set μ<sub>p</sub> = μ<sub>q</sub> and σ<sub>p</sub> = σ<sub>q</sub>{' '}
        to see KL = 0 exactly. The closed form for Gaussians is{' '}
        <span className="font-mono text-gray-300">
          log(σ<sub>q</sub>/σ<sub>p</sub>) + (σ<sub>p</sub>² + (μ<sub>p</sub>−μ<sub>q</sub>)²)/(2σ<sub>q</sub>²) − 1/2
        </span>.
      </p>
    </div>
  );
}
