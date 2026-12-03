'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  gaussianRateDistortion,
  gaussianDistortionFromRate,
} from '@/lib/information-theory/rate_distortion';
import { ActionButton, RangeInput } from '@/components/shared/DemoControls';

const CANVAS_W = 560;
const CANVAS_H = 360;
const PAD_T = 30;
const PAD_B = 50;
const PAD_L = 60;
const PAD_R = 30;

// We plot D on the x-axis (linear, 0…σ²) and R on the y-axis (bits, capped).
const Y_MAX = 4; // bits — anything larger than this we draw clipped

export function GaussianRateDistortionCurve({
  className = '',
}: {
  className?: string;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [variance, setVariance] = useState(1);
  // Operating distortion as a fraction of variance (so the slider is unit-free).
  const [dFrac, setDFrac] = useState(0.25);
  const [dragging, setDragging] = useState(false);

  const D = dFrac * variance;
  const R = gaussianRateDistortion(D, variance);
  // Compression ratio: 16 bits/sample raw -> R bits/sample; clamp display.
  const RAW_BITS = 16;
  const ratio = R > 0 ? RAW_BITS / R : Infinity;

  const plotW = CANVAS_W - PAD_L - PAD_R;
  const plotH = CANVAS_H - PAD_T - PAD_B;

  const xToScreen = useCallback(
    (d: number) => PAD_L + (d / variance) * plotW,
    [plotW, variance]
  );
  const yToScreen = useCallback(
    (r: number) => PAD_T + (1 - Math.min(Y_MAX, r) / Y_MAX) * plotH,
    [plotH]
  );

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

    // Grid
    ctx.strokeStyle = 'rgba(148,163,184,0.1)';
    ctx.lineWidth = 1;
    for (let i = 0; i <= 8; i++) {
      const x = PAD_L + (i / 8) * plotW;
      ctx.beginPath();
      ctx.moveTo(x, PAD_T);
      ctx.lineTo(x, PAD_T + plotH);
      ctx.stroke();
    }
    for (let i = 0; i <= Y_MAX; i++) {
      const y = yToScreen(i);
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
    ctx.font = '11px ui-monospace, monospace';
    for (let i = 0; i <= 4; i++) {
      const xVal = (i / 4) * variance;
      const x = PAD_L + (i / 4) * plotW;
      ctx.fillText(xVal.toFixed(2), x - 14, PAD_T + plotH + 16);
    }
    for (let i = 0; i <= Y_MAX; i++) {
      const y = yToScreen(i);
      ctx.fillText(`${i}`, 28, y + 4);
    }

    // Axis names
    ctx.fillStyle = '#cbd5e1';
    ctx.fillText('D  (mean squared distortion)', xToScreen(variance / 2) - 80, PAD_T + plotH + 36);
    ctx.save();
    ctx.translate(14, PAD_T + plotH / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillText('R(D)  bits / sample', -50, 0);
    ctx.restore();

    // R(D) curve
    ctx.strokeStyle = 'rgb(251,191,36)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    let started = false;
    const N = 240;
    for (let i = 0; i <= N; i++) {
      const d = (i / N) * variance;
      const r = gaussianRateDistortion(d, variance);
      if (!isFinite(r) || r > Y_MAX) {
        // Clamped — just hop to the top of the chart at this x
        if (!started) continue;
      }
      const sx = xToScreen(d);
      const sy = yToScreen(Math.min(Y_MAX, r));
      if (!started) {
        ctx.moveTo(sx, sy);
        started = true;
      } else ctx.lineTo(sx, sy);
    }
    ctx.stroke();

    // The "R(D) = 0 forever" tail is drawn as a flat line along the x-axis
    // because once D ≥ σ² the rate is identically 0.
    ctx.strokeStyle = 'rgba(251,191,36,0.5)';
    ctx.setLineDash([3, 4]);
    ctx.beginPath();
    ctx.moveTo(xToScreen(variance), yToScreen(0));
    ctx.lineTo(PAD_L + plotW, yToScreen(0));
    ctx.stroke();
    ctx.setLineDash([]);

    // Mark the D = σ² endpoint
    ctx.fillStyle = 'rgba(148,163,184,0.7)';
    ctx.beginPath();
    ctx.arc(xToScreen(variance), yToScreen(0), 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.font = '10px ui-monospace, monospace';
    ctx.fillText('R = 0 once D ≥ σ²', xToScreen(variance) - 100, yToScreen(0) - 8);

    // Mark the D = 0 limit (Shannon entropy point — infinite rate)
    ctx.fillStyle = 'rgba(148,163,184,0.7)';
    ctx.fillText('lossless: D = 0 ⇒ R → ∞', PAD_L + 8, PAD_T + 14);

    // Operating point
    const mx = xToScreen(D);
    const my = yToScreen(Math.min(Y_MAX, R));
    ctx.strokeStyle = 'rgba(251,191,36,0.45)';
    ctx.setLineDash([4, 3]);
    ctx.beginPath();
    ctx.moveTo(mx, PAD_T + plotH);
    ctx.lineTo(mx, my);
    ctx.lineTo(PAD_L, my);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#fbbf24';
    ctx.beginPath();
    ctx.arc(mx, my, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(251,191,36,0.5)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(mx, my, 10, 0, Math.PI * 2);
    ctx.stroke();

    // Numerical readout box
    ctx.fillStyle = 'rgba(0,0,0,0.6)';
    ctx.fillRect(CANVAS_W - PAD_R - 200, PAD_T + 8, 188, 76);
    ctx.fillStyle = '#fbbf24';
    ctx.font = '12px ui-monospace, monospace';
    ctx.fillText(`σ² = ${variance.toFixed(3)}`, CANVAS_W - PAD_R - 192, PAD_T + 26);
    ctx.fillText(`D  = ${D.toFixed(4)}`, CANVAS_W - PAD_R - 192, PAD_T + 44);
    ctx.fillText(
      `R(D) = ${isFinite(R) ? R.toFixed(3) + ' bits' : '∞'}`,
      CANVAS_W - PAD_R - 192,
      PAD_T + 62
    );
    ctx.fillText(
      `ratio ≈ ${isFinite(ratio) ? ratio.toFixed(1) + '×' : '∞'}`,
      CANVAS_W - PAD_R - 192,
      PAD_T + 78
    );
  }, [D, R, variance, ratio, plotH, plotW, xToScreen, yToScreen]);

  useEffect(() => {
    draw();
  }, [draw]);

  // Drag the operating point along the curve (use x position to set D).
  const setFromEvent = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const sx = ((e.clientX - rect.left) / rect.width) * CANVAS_W;
    const raw = (sx - PAD_L) / plotW;
    setDFrac(Math.max(0.001, Math.min(1, raw)));
  };
  const onPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    canvasRef.current?.setPointerCapture(e.pointerId);
    setDragging(true);
    setFromEvent(e);
  };
  const onPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!dragging) return;
    setFromEvent(e);
  };
  const onPointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    canvasRef.current?.releasePointerCapture(e.pointerId);
    setDragging(false);
  };

  // Map D inversely from a target rate so the user can also "ask for" a rate.
  const setRate = (r: number) => {
    const d = gaussianDistortionFromRate(r, variance);
    setDFrac(Math.max(0.001, Math.min(1, d / variance)));
  };

  return (
    <div className={`bg-gray-900 rounded-xl p-4 border border-gray-800 ${className}`}>
      <p className="text-xs text-gray-400 mb-3 italic">
        For a Gaussian source N(0, σ²) with squared-error distortion,
        R(D) = (1/2) log₂(σ²/D) for D ≤ σ², and 0 otherwise. Drag along the
        curve to pick an operating point.
      </p>

      <canvas
        ref={canvasRef}
        width={CANVAS_W}
        height={CANVAS_H}
        className="w-full rounded-md cursor-ew-resize touch-none select-none"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
      />

      <div className="mt-3 flex flex-wrap items-center gap-3">
        <label className="flex items-center gap-2 text-xs text-gray-300">
          <span className="font-mono">σ²</span>
          <RangeInput
            min={0.1}
            max={4}
            step={0.05}
            value={variance}
            onChange={(e) => setVariance(parseFloat(e.target.value))}
            className="w-32"
          />
          <span className="font-mono w-10 text-right">{variance.toFixed(2)}</span>
        </label>
        <label className="flex items-center gap-2 text-xs text-gray-300 flex-1">
          <span className="font-mono">D / σ²</span>
          <RangeInput
            min={0.001}
            max={1}
            step={0.001}
            value={dFrac}
            onChange={(e) => setDFrac(parseFloat(e.target.value))}
            className="flex-1"
          />
          <span className="font-mono w-12 text-right">{dFrac.toFixed(3)}</span>
        </label>
      </div>

      <div className="mt-3 flex flex-wrap gap-2 items-center">
        <span className="text-xs text-gray-500 mr-1">jump to rate:</span>
        {[0.5, 1, 2, 3, 4].map((r) => (
          <ActionButton onClick={() => setRate(r)} key={r}>
            R = {r} bit{r === 1 ? '' : 's'}
          </ActionButton>
        ))}
      </div>

      <div className="mt-4 grid grid-cols-3 gap-2 text-xs">
        <div className="bg-gray-800 rounded-md px-3 py-2">
          <div className="text-gray-400 text-[10px] uppercase">rate R</div>
          <div className="font-mono text-amber-300 text-base">
            {isFinite(R) ? R.toFixed(3) + ' bits' : '∞'}
          </div>
        </div>
        <div className="bg-gray-800 rounded-md px-3 py-2">
          <div className="text-gray-400 text-[10px] uppercase">distortion D</div>
          <div className="font-mono text-gray-200 text-base">{D.toFixed(4)}</div>
        </div>
        <div className="bg-gray-800 rounded-md px-3 py-2">
          <div className="text-gray-400 text-[10px] uppercase">vs raw 16 bits</div>
          <div className="font-mono text-gray-200 text-base">
            {isFinite(ratio) ? ratio.toFixed(1) + '× smaller' : '—'}
          </div>
        </div>
      </div>

      <p className="mt-3 text-xs text-gray-500 leading-relaxed">
        At D = 0 the curve diverges — perfect reconstruction means perfect
        coding, which for a continuous source needs infinitely many bits per
        sample. This is the lossless &ldquo;Shannon entropy&rdquo; corner of
        rate-distortion. Slide right and the curve falls fast: doubling the
        tolerable distortion saves exactly half a bit per sample, which is why
        modest distortion budgets enable enormous compression ratios.
      </p>
    </div>
  );
}
