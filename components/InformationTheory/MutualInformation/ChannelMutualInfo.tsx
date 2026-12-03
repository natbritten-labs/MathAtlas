'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  binarySymmetricChannelJoint,
  mutualInformation,
} from '@/lib/information-theory/joint';
import { binaryEntropy } from '@/lib/information-theory/entropy';
import { RangeInput } from '@/components/shared/DemoControls';

const CANVAS_W = 560;
const CANVAS_H = 360;
const PAD_T = 30;
const PAD_B = 50;
const PAD_L = 50;
const PAD_R = 30;

export function ChannelMutualInfo({ className = '' }: { className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [p, setP] = useState(0.5);
  const [eps, setEps] = useState(0.1);
  const [dragging, setDragging] = useState(false);

  const plotW = CANVAS_W - PAD_L - PAD_R;
  const plotH = CANVAS_H - PAD_T - PAD_B;

  // Capacity: C = 1 - H(eps) for the binary symmetric channel.
  const capacity = Math.max(0, 1 - binaryEntropy(eps));

  // Current operating point: I(X; Y) at this (p, eps).
  const I = mutualInformation(binarySymmetricChannelJoint(p, eps));

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const xToScreen = (x: number) => PAD_L + x * plotW;
    // y axis is bits from 0 to 1 (max possible mutual info for binary channel)
    const yToScreen = (y: number) => PAD_T + (1 - y) * plotH;

    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

    // Grid
    ctx.strokeStyle = 'rgba(148,163,184,0.1)';
    ctx.lineWidth = 1;
    for (let i = 0; i <= 10; i++) {
      const x = xToScreen(i / 10);
      ctx.beginPath();
      ctx.moveTo(x, PAD_T);
      ctx.lineTo(x, PAD_T + plotH);
      ctx.stroke();
    }
    for (let i = 0; i <= 4; i++) {
      const y = yToScreen(i / 4);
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
      const yVal = i / 4;
      const y = yToScreen(yVal);
      ctx.fillText(yVal.toFixed(2), 14, y + 4);
    }
    for (let i = 0; i <= 4; i++) {
      const xVal = i / 4;
      const x = xToScreen(xVal);
      ctx.fillText(xVal.toFixed(2), x - 12, PAD_T + plotH + 16);
    }
    ctx.fillStyle = '#cbd5e1';
    ctx.fillText('input bias  p', xToScreen(0.5) - 36, PAD_T + plotH + 36);
    ctx.save();
    ctx.translate(14, PAD_T + plotH / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillText('I(X ; Y)  bits', -36, 0);
    ctx.restore();

    // Capacity reference line at y = capacity
    if (capacity > 0) {
      const yC = yToScreen(capacity);
      ctx.strokeStyle = 'rgba(148,163,184,0.5)';
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      ctx.moveTo(PAD_L, yC);
      ctx.lineTo(PAD_L + plotW, yC);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = '#94a3b8';
      ctx.font = '10px ui-monospace, monospace';
      ctx.fillText(
        `C = 1 − H(${eps.toFixed(2)}) = ${capacity.toFixed(3)}`,
        PAD_L + 6,
        yC - 4
      );
    }

    // I(X; Y) curve as a function of p (for the current eps)
    ctx.strokeStyle = 'rgb(251,191,36)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    const N = 240;
    for (let i = 0; i <= N; i++) {
      const px = i / N;
      const Ip = mutualInformation(binarySymmetricChannelJoint(px, eps));
      const sx = xToScreen(px);
      const sy = yToScreen(Math.min(1, Ip));
      if (i === 0) ctx.moveTo(sx, sy);
      else ctx.lineTo(sx, sy);
    }
    ctx.stroke();

    // Marker for current p
    const mx = xToScreen(p);
    const my = yToScreen(Math.min(1, I));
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

    // Mark the maximum at p = 0.5
    if (Math.abs(p - 0.5) > 0.01 && capacity > 0) {
      const peakX = xToScreen(0.5);
      const peakY = yToScreen(capacity);
      ctx.fillStyle = 'rgba(148,163,184,0.7)';
      ctx.beginPath();
      ctx.arc(peakX, peakY, 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.font = '10px ui-monospace, monospace';
      ctx.fillText('max at p = 1/2 (channel capacity)', peakX + 8, peakY - 6);
    }

    // Numerical readout
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(CANVAS_W - PAD_R - 200, PAD_T + 8, 188, 76);
    ctx.fillStyle = '#fbbf24';
    ctx.font = '12px ui-monospace, monospace';
    ctx.fillText(`p   = ${p.toFixed(3)}`, CANVAS_W - PAD_R - 192, PAD_T + 26);
    ctx.fillText(`ε   = ${eps.toFixed(3)}`, CANVAS_W - PAD_R - 192, PAD_T + 44);
    ctx.fillText(
      `I = ${I.toFixed(4)} bits`,
      CANVAS_W - PAD_R - 192,
      PAD_T + 62
    );
    ctx.fillStyle = '#cbd5e1';
    ctx.fillText(
      `C = ${capacity.toFixed(4)}`,
      CANVAS_W - PAD_R - 192,
      PAD_T + 78
    );
  }, [p, eps, plotH, plotW, capacity, I]);

  useEffect(() => {
    draw();
  }, [draw]);

  const setPFromEvent = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const sx = ((e.clientX - rect.left) / rect.width) * CANVAS_W;
    const raw = (sx - PAD_L) / plotW;
    setP(Math.max(0, Math.min(1, raw)));
  };
  const onPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    canvasRef.current?.setPointerCapture(e.pointerId);
    setDragging(true);
    setPFromEvent(e);
  };
  const onPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!dragging) return;
    setPFromEvent(e);
  };
  const onPointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    canvasRef.current?.releasePointerCapture(e.pointerId);
    setDragging(false);
  };

  return (
    <div className={`bg-gray-900 rounded-xl p-4 border border-gray-800 ${className}`}>
      <p className="text-xs text-gray-400 mb-3 italic">
        Binary symmetric channel: input X ~ Bernoulli(p), output Y = X &oplus;
        noise, where the noise flips each bit independently with probability ε.
        I(X ; Y) measures how many bits per use the channel actually delivers.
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

      <div className="mt-3 grid sm:grid-cols-2 gap-3">
        <label className="flex items-center gap-2 text-xs text-gray-300">
          <span className="font-mono w-28">input bias p</span>
          <RangeInput
            min={0}
            max={1}
            step={0.001}
            value={p}
            onChange={(e) => setP(parseFloat(e.target.value))}
            className="flex-1"
          />
          <span className="font-mono w-12 text-right">{p.toFixed(3)}</span>
        </label>
        <label className="flex items-center gap-2 text-xs text-gray-300">
          <span className="font-mono w-28">noise ε</span>
          <RangeInput
            min={0}
            max={0.5}
            step={0.001}
            value={eps}
            onChange={(e) => setEps(parseFloat(e.target.value))}
            className="flex-1"
          />
          <span className="font-mono w-12 text-right">{eps.toFixed(3)}</span>
        </label>
      </div>

      <div className="mt-4 grid grid-cols-3 gap-2 text-xs">
        <div className="bg-gray-800 rounded-md px-3 py-2">
          <div className="text-gray-400 text-[10px] uppercase">I(X ; Y) at this p</div>
          <div className="font-mono text-amber-300 text-base">{I.toFixed(4)}</div>
        </div>
        <div className="bg-gray-800 rounded-md px-3 py-2 ring-1 ring-amber-500/40">
          <div className="text-amber-400 text-[10px] uppercase">capacity C</div>
          <div className="font-mono text-amber-300 text-base">{capacity.toFixed(4)}</div>
        </div>
        <div className="bg-gray-800 rounded-md px-3 py-2">
          <div className="text-gray-400 text-[10px] uppercase">noise H(ε)</div>
          <div className="font-mono text-gray-300 text-base">
            {binaryEntropy(eps).toFixed(4)}
          </div>
        </div>
      </div>

      <p className="mt-3 text-xs text-gray-500 leading-relaxed">
        For any noise level ε, the curve I(X ; Y) versus p peaks at p = 1/2 — a
        uniform input is optimal. The peak value, C = 1 − H(ε), is the
        Shannon capacity of the binary symmetric channel. At ε = 0 (noiseless)
        you get a full bit per use; at ε = 1/2 (pure noise) you get zero bits;
        and at ε = 1 (deterministic flip) you again get a full bit because the
        flip is reversible. Lesson 5 will turn this number into a coding theorem.
      </p>
    </div>
  );
}
