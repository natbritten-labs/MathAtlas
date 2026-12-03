'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  evalPolynomial,
  polynomialDesign,
  ridgeSolve,
} from '@/lib/machine-learning/regression';
import { ActionButton, RangeInput } from '@/components/shared/DemoControls';

const CANVAS_W = 560;
const CANVAS_H = 360;

const X_MIN = -1.05;
const X_MAX = 1.05;
const Y_MIN = -1.6;
const Y_MAX = 1.6;

const DEGREE = 9;
const X_SCALE = 1; // x already lives in [-1, 1]

// Deterministic noisy training data sampled from a smooth truth function.
// We pin the noise so the visualization is reproducible across renders.
function generateData(): { x: number[]; y: number[]; truth: (x: number) => number } {
  const truth = (x: number) => Math.sin(2.6 * x) - 0.4 * x * x;
  const noise = [
    0.18, -0.22, 0.31, -0.14, 0.05, -0.27, 0.41, -0.18, 0.12, -0.33,
    0.21, -0.06, 0.37, -0.25, 0.09, -0.41,
  ];
  const xs = Array.from({ length: noise.length }, (_, i) => -0.95 + (i * 1.9) / (noise.length - 1));
  const ys = xs.map((x, i) => truth(x) + noise[i]);
  return { x: xs, y: ys, truth };
}

function worldToScreen(x: number, y: number): [number, number] {
  const sx = ((x - X_MIN) / (X_MAX - X_MIN)) * CANVAS_W;
  const sy = ((Y_MAX - y) / (Y_MAX - Y_MIN)) * CANVAS_H;
  return [sx, sy];
}

export function RidgeRegressionDemo({ className = '' }: { className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [logLambda, setLogLambda] = useState(-6); // log10
  const lambda = Math.pow(10, logLambda);

  const data = useMemo(() => generateData(), []);
  const X = useMemo(() => polynomialDesign(data.x, DEGREE, X_SCALE), [data.x]);

  const beta = useMemo(() => ridgeSolve(X, data.y, lambda), [X, data.y, lambda]);

  // Derived stats: training MSE and total coefficient L2 norm
  const stats = useMemo(() => {
    let sse = 0;
    for (let i = 0; i < data.x.length; i++) {
      const yhat = evalPolynomial(beta, data.x[i], X_SCALE);
      const r = data.y[i] - yhat;
      sse += r * r;
    }
    const mse = sse / data.x.length;
    let l2 = 0;
    // skip the bias term β₀ from the penalty norm so users see the effect on the wiggly coefficients
    for (let k = 1; k < beta.length; k++) l2 += beta[k] * beta[k];
    return { mse, l2: Math.sqrt(l2) };
  }, [beta, data]);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

    // Grid
    ctx.strokeStyle = 'rgba(255,255,255,0.06)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = -1; x <= 1; x += 0.5) {
      const [sx] = worldToScreen(x, 0);
      ctx.moveTo(sx, 0);
      ctx.lineTo(sx, CANVAS_H);
    }
    for (let y = -1.5; y <= 1.5; y += 0.5) {
      const [, sy] = worldToScreen(0, y);
      ctx.moveTo(0, sy);
      ctx.lineTo(CANVAS_W, sy);
    }
    ctx.stroke();

    // Truth curve (faint dashed)
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    let started = false;
    for (let px = 0; px < CANVAS_W; px++) {
      const x = X_MIN + (px / CANVAS_W) * (X_MAX - X_MIN);
      const y = data.truth(x);
      const [sx, sy] = worldToScreen(x, y);
      if (!started) {
        ctx.moveTo(sx, sy);
        started = true;
      } else ctx.lineTo(sx, sy);
    }
    ctx.stroke();
    ctx.setLineDash([]);

    // Fitted polynomial
    ctx.strokeStyle = '#34d399';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    started = false;
    for (let px = 0; px < CANVAS_W; px++) {
      const x = X_MIN + (px / CANVAS_W) * (X_MAX - X_MIN);
      const y = evalPolynomial(beta, x, X_SCALE);
      const [sx, sy] = worldToScreen(x, y);
      if (!started) {
        ctx.moveTo(sx, sy);
        started = true;
      } else ctx.lineTo(sx, sy);
    }
    ctx.stroke();

    // Data points
    for (let i = 0; i < data.x.length; i++) {
      const [sx, sy] = worldToScreen(data.x[i], data.y[i]);
      ctx.fillStyle = '#60a5fa';
      ctx.strokeStyle = 'rgba(255,255,255,0.7)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(sx, sy, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Legend
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(8, 8, 220, 56);
    ctx.fillStyle = '#fff';
    ctx.font = '12px ui-monospace, monospace';
    ctx.fillText(`λ = ${lambda.toExponential(1)}`, 16, 26);
    ctx.fillText(`MSE = ${stats.mse.toFixed(4)}`, 16, 44);
    ctx.fillText(`‖β₁..₉‖ = ${stats.l2.toFixed(2)}`, 16, 60);
  }, [beta, data, lambda, stats]);

  useEffect(() => {
    draw();
  }, [draw]);

  // Coefficient bar magnitudes — visualize them clamped on a log scale
  const maxAbs = Math.max(1e-9, ...beta.slice(1).map((b) => Math.abs(b)));

  return (
    <div className={`bg-gray-900 rounded-xl p-4 border border-gray-800 ${className}`}>
      <p className="text-xs text-gray-400 mb-3 italic">
        Degree-{DEGREE} polynomial fit to noisy data. The dashed white curve is
        the true generating function. As λ increases, ridge regression shrinks
        the wiggly coefficients toward zero — the green curve smooths from a
        manic overfit into a near-line.
      </p>

      <canvas
        ref={canvasRef}
        width={CANVAS_W}
        height={CANVAS_H}
        className="w-full rounded-md select-none"
      />

      <div className="mt-3 flex flex-wrap items-center gap-3">
        <label className="flex items-center gap-2 text-xs text-gray-300 w-full">
          <span className="font-mono w-12">log₁₀ λ</span>
          <RangeInput
            min={-8}
            max={2}
            step={0.1}
            value={logLambda}
            onChange={(e) => setLogLambda(parseFloat(e.target.value))}
            className="flex-1"
          />
          <span className="font-mono w-20 text-right">
            {logLambda.toFixed(1)}
          </span>
        </label>
        <div className="flex gap-2 flex-wrap">
          {[-8, -4, -2, 0, 2].map((v) => (
            <ActionButton onClick={() => setLogLambda(v)} key={v} className="font-mono">
              <span>λ = 10<sup>{v}</sup></span>
            </ActionButton>
          ))}
        </div>
      </div>

      {/* Coefficient magnitude bars */}
      <div className="mt-4 bg-gray-800 rounded-md p-3">
        <div className="text-[11px] text-gray-400 mb-2">
          Coefficient magnitudes |βₖ| (k = 1 … {DEGREE}, scaled by max)
        </div>
        <div className="flex items-end gap-1 h-20">
          {beta.slice(1).map((b, idx) => {
            const h = Math.max(2, (Math.abs(b) / maxAbs) * 76);
            return (
              <div key={idx} className="flex-1 flex flex-col items-center gap-1">
                <div
                  className={`w-full ${b >= 0 ? 'bg-emerald-500' : 'bg-rose-500'} rounded-sm`}
                  style={{ height: `${h}px` }}
                />
                <div className="text-[9px] text-gray-500 font-mono">x<sup>{idx + 1}</sup></div>
              </div>
            );
          })}
        </div>
      </div>

      <p className="mt-3 text-xs text-gray-500 leading-relaxed">
        Ridge replaces Xᵀ X with Xᵀ X + λ I in the normal equations. This is
        the closest point in the column space to y subject to a soft penalty
        on ‖β‖² — projection with a constraint. Slide λ from 10⁻⁸ to 10² and
        watch the high-degree coefficients collapse first; the model goes from
        memorizing noise to reproducing only what is reliably there.
      </p>
    </div>
  );
}
