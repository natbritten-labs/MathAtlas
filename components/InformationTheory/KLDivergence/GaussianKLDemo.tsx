'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { gaussianKL, gaussianPdf } from '@/lib/information-theory/kl';
import { ActionButton, RangeInput } from '@/components/shared/DemoControls';

const CANVAS_W = 560;
const CANVAS_H = 320;
const PAD_T = 30;
const PAD_B = 40;
const PAD_L = 50;
const PAD_R = 30;
const X_MIN = -8;
const X_MAX = 8;

const P_COLOR = 'rgb(251,146,60)';
const Q_COLOR = 'rgb(96,165,250)';

export function GaussianKLDemo({ className = '' }: { className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [muP, setMuP] = useState(-1);
  const [sigmaP, setSigmaP] = useState(1.0);
  const [muQ, setMuQ] = useState(1);
  const [sigmaQ, setSigmaQ] = useState(1.5);

  // Both directions, in nats and bits.
  const klPQ_nats = useMemo(() => gaussianKL(muP, sigmaP, muQ, sigmaQ, 'nats'), [muP, sigmaP, muQ, sigmaQ]);
  const klQP_nats = useMemo(() => gaussianKL(muQ, sigmaQ, muP, sigmaP, 'nats'), [muP, sigmaP, muQ, sigmaQ]);
  const klPQ_bits = klPQ_nats / Math.LN2;
  const klQP_bits = klQP_nats / Math.LN2;

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

    const plotW = CANVAS_W - PAD_L - PAD_R;
    const plotH = CANVAS_H - PAD_T - PAD_B;

    const N = 240;
    const pSamples = new Array<number>(N);
    const qSamples = new Array<number>(N);
    let yMax = 0;
    for (let i = 0; i < N; i++) {
      const x = X_MIN + (i / (N - 1)) * (X_MAX - X_MIN);
      pSamples[i] = gaussianPdf(x, muP, sigmaP);
      qSamples[i] = gaussianPdf(x, muQ, sigmaQ);
      if (pSamples[i] > yMax) yMax = pSamples[i];
      if (qSamples[i] > yMax) yMax = qSamples[i];
    }
    yMax = Math.max(yMax * 1.2, 0.05);

    const xToScreen = (x: number) =>
      PAD_L + ((x - X_MIN) / (X_MAX - X_MIN)) * plotW;
    const yToScreen = (y: number) => PAD_T + plotH - (y / yMax) * plotH;

    // Grid
    ctx.strokeStyle = 'rgba(148,163,184,0.08)';
    ctx.lineWidth = 1;
    for (let x = X_MIN; x <= X_MAX; x += 2) {
      const sx = xToScreen(x);
      ctx.beginPath();
      ctx.moveTo(sx, PAD_T);
      ctx.lineTo(sx, PAD_T + plotH);
      ctx.stroke();
    }

    // Axes
    ctx.strokeStyle = 'rgba(148,163,184,0.3)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(PAD_L, PAD_T);
    ctx.lineTo(PAD_L, PAD_T + plotH);
    ctx.lineTo(PAD_L + plotW, PAD_T + plotH);
    ctx.stroke();

    ctx.fillStyle = '#94a3b8';
    ctx.font = '10px ui-monospace, monospace';
    for (let x = X_MIN; x <= X_MAX; x += 2) {
      ctx.fillText(x.toString(), xToScreen(x) - 6, PAD_T + plotH + 14);
    }

    // Symmetric difference shading: the absolute area between the two PDFs.
    // This is a pretty visualization but is *not* exactly the KL integrand —
    // it's an L1 visual cue showing how distinguishable the two densities are.
    ctx.beginPath();
    ctx.moveTo(xToScreen(X_MIN), yToScreen(0));
    for (let i = 0; i < N; i++) {
      const x = X_MIN + (i / (N - 1)) * (X_MAX - X_MIN);
      const lower = Math.min(pSamples[i], qSamples[i]);
      ctx.lineTo(xToScreen(x), yToScreen(lower));
    }
    for (let i = N - 1; i >= 0; i--) {
      const x = X_MIN + (i / (N - 1)) * (X_MAX - X_MIN);
      const upper = Math.max(pSamples[i], qSamples[i]);
      ctx.lineTo(xToScreen(x), yToScreen(upper));
    }
    ctx.closePath();
    ctx.fillStyle = 'rgba(244,114,182,0.18)'; // pink
    ctx.fill();

    // q (blue)
    ctx.strokeStyle = Q_COLOR;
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

    // p (orange)
    ctx.strokeStyle = P_COLOR;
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

    // Mean markers
    const drawMean = (mu: number, sigma: number, color: string) => {
      const sx = xToScreen(mu);
      const peak = gaussianPdf(mu, mu, sigma);
      const sy = yToScreen(peak);
      ctx.strokeStyle = color;
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx, PAD_T + plotH);
      ctx.stroke();
      ctx.setLineDash([]);
    };
    drawMean(muP, sigmaP, 'rgba(251,146,60,0.7)');
    drawMean(muQ, sigmaQ, 'rgba(96,165,250,0.7)');

    // Legend (top-left)
    ctx.font = '11px ui-monospace, monospace';
    ctx.fillStyle = P_COLOR;
    ctx.fillRect(PAD_L, PAD_T, 14, 3);
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.fillText(`p ~ N(${muP.toFixed(1)}, ${(sigmaP * sigmaP).toFixed(2)})`, PAD_L + 18, PAD_T + 6);
    ctx.fillStyle = Q_COLOR;
    ctx.fillRect(PAD_L + 200, PAD_T, 14, 3);
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.fillText(`q ~ N(${muQ.toFixed(1)}, ${(sigmaQ * sigmaQ).toFixed(2)})`, PAD_L + 218, PAD_T + 6);
  }, [muP, sigmaP, muQ, sigmaQ]);

  useEffect(() => {
    draw();
  }, [draw]);

  // Quick action: swap (μ_p ↔ μ_q) — KL stays the same in the (mean-only)
  // case where σ_p = σ_q (because the formula only depends on (μ_p − μ_q)²).
  const swapMeans = () => {
    setMuP(muQ);
    setMuQ(muP);
  };

  // Swap variances — KL changes, because the asymmetry lives in σ.
  const swapSigmas = () => {
    setSigmaP(sigmaQ);
    setSigmaQ(sigmaP);
  };

  return (
    <div className={`bg-gray-900 rounded-xl p-4 border border-gray-800 ${className}`}>
      <div className="flex flex-wrap items-center gap-2 mb-3">
        <ActionButton onClick={swapMeans}>
          swap μ<sub>p</sub> ↔ μ<sub>q</sub>
        </ActionButton>
        <ActionButton onClick={swapSigmas}>
          swap σ<sub>p</sub> ↔ σ<sub>q</sub>
        </ActionButton>
        <ActionButton
          onClick={() => {
            setMuP(0); setSigmaP(1); setMuQ(0); setSigmaQ(1);
          }}
        >
          reset (KL = 0)
        </ActionButton>
      </div>

      <canvas
        ref={canvasRef}
        width={CANVAS_W}
        height={CANVAS_H}
        className="w-full rounded-md select-none"
      />

      <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-3">
        <div className="space-y-2 bg-gray-800 rounded-md p-3">
          <div className="text-xs text-orange-300 font-semibold mb-1">p (orange)</div>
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
        <div className="rounded-md px-3 py-2 bg-orange-900/30 border border-orange-800/60">
          <div className="text-orange-300">D(p ‖ q)</div>
          <div className="font-mono text-orange-200">
            {klPQ_nats.toFixed(4)} nats <span className="text-gray-500">/ {klPQ_bits.toFixed(4)} bits</span>
          </div>
        </div>
        <div className="rounded-md px-3 py-2 bg-blue-900/30 border border-blue-800/60">
          <div className="text-blue-300">D(q ‖ p)</div>
          <div className="font-mono text-blue-200">
            {klQP_nats.toFixed(4)} nats <span className="text-gray-500">/ {klQP_bits.toFixed(4)} bits</span>
          </div>
        </div>
      </div>

      <p className="mt-3 text-xs text-gray-500 leading-relaxed">
        Closed form:{' '}
        <span className="font-mono text-gray-300">
          D = log(σ<sub>q</sub>/σ<sub>p</sub>) + (σ<sub>p</sub>² + (μ<sub>p</sub> − μ<sub>q</sub>)²) / (2σ<sub>q</sub>²) − 1/2
        </span>
        . When σ<sub>p</sub> = σ<sub>q</sub>, swapping the means leaves D unchanged — the formula
        only sees (μ<sub>p</sub> − μ<sub>q</sub>)². But swapping the variances usually changes D,
        because σ<sub>p</sub> and σ<sub>q</sub> play different roles in the closed form. Setting
        μ<sub>p</sub> = μ<sub>q</sub> and σ<sub>p</sub> = σ<sub>q</sub> gives D = 0 exactly.
      </p>
    </div>
  );
}
