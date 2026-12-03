'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  fitRidge,
  predict,
  residualSumOfSquares,
} from '@/lib/machine-learning/bayesian';
import { ActionButton, RangeInput } from '@/components/shared/DemoControls';

const CANVAS_W = 560;
const CANVAS_H = 380;
const PAD_L = 44;
const PAD_R = 16;
const PAD_T = 16;
const PAD_B = 36;

const X_MIN = -5;
const X_MAX = 5;
const Y_MIN = -8;
const Y_MAX = 8;

const INITIAL: [number, number][] = [
  [-3.4, -4.2],
  [-2.1, -3.0],
  [-0.8, -0.4],
  [0.5, 1.3],
  [1.2, 1.8],
  [2.8, 4.0],
  [3.6, 5.5],
];

function plotX(x: number): number {
  return PAD_L + ((x - X_MIN) / (X_MAX - X_MIN)) * (CANVAS_W - PAD_L - PAD_R);
}

function plotY(y: number): number {
  return CANVAS_H - PAD_B - ((y - Y_MIN) / (Y_MAX - Y_MIN)) * (CANVAS_H - PAD_T - PAD_B);
}

function pixToWorld(sx: number, sy: number): [number, number] {
  const x = X_MIN + ((sx - PAD_L) / (CANVAS_W - PAD_L - PAD_R)) * (X_MAX - X_MIN);
  const y = Y_MIN + ((CANVAS_H - PAD_B - sy) / (CANVAS_H - PAD_T - PAD_B)) * (Y_MAX - Y_MIN);
  return [x, y];
}

function drawAxes(ctx: CanvasRenderingContext2D): void {
  // Bounding box
  ctx.strokeStyle = 'rgba(148,163,184,0.4)';
  ctx.lineWidth = 1;
  ctx.strokeRect(PAD_L, PAD_T, CANVAS_W - PAD_L - PAD_R, CANVAS_H - PAD_T - PAD_B);

  // x = 0 and y = 0 axes
  ctx.strokeStyle = 'rgba(148,163,184,0.55)';
  ctx.beginPath();
  ctx.moveTo(plotX(0), PAD_T);
  ctx.lineTo(plotX(0), CANVAS_H - PAD_B);
  ctx.moveTo(PAD_L, plotY(0));
  ctx.lineTo(CANVAS_W - PAD_R, plotY(0));
  ctx.stroke();

  // Tick labels
  ctx.fillStyle = '#94a3b8';
  ctx.font = '11px ui-monospace, monospace';
  ctx.textAlign = 'center';
  for (let v = X_MIN; v <= X_MAX; v += 1) {
    if (v === 0) continue;
    ctx.fillText(v.toString(), plotX(v), CANVAS_H - PAD_B + 14);
  }
  ctx.textAlign = 'right';
  for (let v = Y_MIN; v <= Y_MAX; v += 2) {
    if (v === 0) continue;
    ctx.fillText(v.toString(), PAD_L - 4, plotY(v) + 3);
  }
  ctx.textAlign = 'left';
  ctx.fillText('x', CANVAS_W - PAD_R - 12, plotY(0) - 4);
  ctx.fillText('y', plotX(0) + 4, PAD_T + 10);
}

function drawLine(
  ctx: CanvasRenderingContext2D,
  fit: { coefficients: [number, number] },
  color: string,
  lineWidth = 2,
  dash: number[] = []
): void {
  ctx.strokeStyle = color;
  ctx.lineWidth = lineWidth;
  ctx.setLineDash(dash);
  ctx.beginPath();
  const y0 = predict(fit, X_MIN);
  const y1 = predict(fit, X_MAX);
  ctx.moveTo(plotX(X_MIN), plotY(y0));
  ctx.lineTo(plotX(X_MAX), plotY(y1));
  ctx.stroke();
  ctx.setLineDash([]);
}

function drawData(
  ctx: CanvasRenderingContext2D,
  data: [number, number][],
  hover: number | null
): void {
  for (let i = 0; i < data.length; i++) {
    const [x, y] = data[i];
    const px = plotX(x);
    const py = plotY(y);
    ctx.fillStyle = i === hover ? '#fde047' : '#fbbf24';
    ctx.beginPath();
    ctx.arc(px, py, i === hover ? 6 : 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(251,191,36,0.5)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(px, py, 7, 0, Math.PI * 2);
    ctx.stroke();
  }
}

export function MAPvsMLE({ className = '' }: { className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [data, setData] = useState<[number, number][]>([...INITIAL]);
  const [logLambda, setLogLambda] = useState(0); // ridge in log space
  const [hover, setHover] = useState<number | null>(null);

  const lambda = Math.pow(10, logLambda);

  const xs = data.map((d) => d[0]);
  const ys = data.map((d) => d[1]);

  const mle = fitRidge(xs, ys, 0);
  const map = fitRidge(xs, ys, lambda);

  const sseMle = residualSumOfSquares(xs, ys, mle);
  const sseMap = residualSumOfSquares(xs, ys, map);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

    drawAxes(ctx);

    // The "shrunk-toward-zero" line lives along y = mean(y) — show it faintly
    if (data.length > 0) {
      const yBar = ys.reduce((s, y) => s + y, 0) / ys.length;
      ctx.strokeStyle = 'rgba(148,163,184,0.35)';
      ctx.lineWidth = 1;
      ctx.setLineDash([3, 4]);
      ctx.beginPath();
      ctx.moveTo(PAD_L, plotY(yBar));
      ctx.lineTo(CANVAS_W - PAD_R, plotY(yBar));
      ctx.stroke();
      ctx.setLineDash([]);
    }

    if (data.length >= 2) {
      drawLine(ctx, mle, '#fbbf24', 2.5);
      drawLine(ctx, map, '#5eead4', 2.5, [6, 4]);
    }

    drawData(ctx, data, hover);

    // Legend
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(CANVAS_W - PAD_R - 200, PAD_T + 6, 188, 60);
    ctx.font = '12px ui-monospace, monospace';
    ctx.fillStyle = '#fbbf24';
    ctx.fillText('— MLE  (λ = 0, OLS)', CANVAS_W - PAD_R - 192, PAD_T + 22);
    ctx.fillStyle = '#5eead4';
    ctx.fillText('-- MAP  (ridge, λ > 0)', CANVAS_W - PAD_R - 192, PAD_T + 40);
    ctx.fillStyle = '#94a3b8';
    ctx.fillText('··· y = ȳ  (λ → ∞ limit)', CANVAS_W - PAD_R - 192, PAD_T + 58);
  }, [data, mle, map, ys, hover]);

  useEffect(() => {
    draw();
  }, [draw]);

  // Add a point on click; clicking near an existing point removes it.
  const onPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const sx = ((e.clientX - rect.left) / rect.width) * CANVAS_W;
    const sy = ((e.clientY - rect.top) / rect.height) * CANVAS_H;
    if (sx < PAD_L || sx > CANVAS_W - PAD_R || sy < PAD_T || sy > CANVAS_H - PAD_B) return;
    const [wx, wy] = pixToWorld(sx, sy);

    // Check for hit on existing point
    for (let i = 0; i < data.length; i++) {
      const dx = plotX(data[i][0]) - sx;
      const dy = plotY(data[i][1]) - sy;
      if (dx * dx + dy * dy < 100) {
        setData((d) => d.filter((_, j) => j !== i));
        return;
      }
    }
    setData((d) => [...d, [wx, wy]]);
  };

  const onPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const sx = ((e.clientX - rect.left) / rect.width) * CANVAS_W;
    const sy = ((e.clientY - rect.top) / rect.height) * CANVAS_H;
    let h: number | null = null;
    for (let i = 0; i < data.length; i++) {
      const dx = plotX(data[i][0]) - sx;
      const dy = plotY(data[i][1]) - sy;
      if (dx * dx + dy * dy < 100) {
        h = i;
        break;
      }
    }
    setHover(h);
  };

  return (
    <div className={`bg-gray-900 rounded-xl p-4 border border-gray-800 ${className}`}>
      <p className="text-xs text-gray-400 mb-3 italic">
        Click on the canvas to add a data point; click an existing point to remove it.
        Slide λ to strengthen the Gaussian prior on the slope — the MAP line bends toward
        zero slope (ridge regression).
      </p>

      <canvas
        ref={canvasRef}
        width={CANVAS_W}
        height={CANVAS_H}
        className="w-full rounded-md cursor-crosshair touch-none select-none"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerLeave={() => setHover(null)}
      />

      <div className="mt-3 flex flex-wrap items-center gap-3">
        <label className="flex items-center gap-2 text-xs text-gray-300 flex-1 min-w-[260px]">
          <span className="font-mono w-12">log λ</span>
          <RangeInput
            min={-2}
            max={3}
            step={0.05}
            value={logLambda}
            onChange={(e) => setLogLambda(parseFloat(e.target.value))}
            className="flex-1"
          />
          <span className="font-mono w-20 text-right">λ = {lambda.toFixed(3)}</span>
        </label>
        <ActionButton onClick={() => setData([...INITIAL])}>
          Reset data
        </ActionButton>
      </div>

      <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
        <div className="bg-gray-800 rounded-md px-3 py-2">
          <div className="text-amber-300 font-medium mb-1">MLE (no prior)</div>
          <div className="font-mono text-gray-300">
            ŷ = {mle.coefficients[0].toFixed(3)} + {mle.coefficients[1].toFixed(3)} · x
          </div>
          <div className="font-mono text-gray-500 mt-0.5">
            SSE = {sseMle.toFixed(3)}
          </div>
        </div>
        <div className="bg-gray-800 rounded-md px-3 py-2">
          <div className="text-teal-300 font-medium mb-1">MAP (Gaussian prior, λ = {lambda.toFixed(3)})</div>
          <div className="font-mono text-gray-300">
            ŷ = {map.coefficients[0].toFixed(3)} + {map.coefficients[1].toFixed(3)} · x
          </div>
          <div className="font-mono text-gray-500 mt-0.5">
            SSE = {sseMap.toFixed(3)} &nbsp;·&nbsp; loss + λ‖β‖² ={' '}
            {(sseMap + lambda * map.coefficients[1] ** 2).toFixed(3)}
          </div>
        </div>
      </div>

      <p className="mt-3 text-xs text-gray-500 leading-relaxed">
        MLE picks the parameters that maximize the data likelihood — for Gaussian noise that&apos;s
        ordinary least squares. MAP adds a prior: a zero-mean Gaussian prior on the slope
        contributes a λ‖β‖² penalty, exactly recovering ridge regression. As λ → 0 the MAP line
        collapses to MLE; as λ → ∞ it flattens to ȳ. The point: MAP = MLE + regularizer, and
        the regularizer is a prior in disguise.
      </p>
    </div>
  );
}
