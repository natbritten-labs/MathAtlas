'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { binaryEntropy } from '@/lib/information-theory/entropy';
import { RangeInput } from '@/components/shared/DemoControls';

const CANVAS_W = 560;
const CANVAS_H = 360;
const PAD_T = 30;
const PAD_B = 50;
const PAD_L = 50;
const PAD_R = 30;

export function BinaryEntropyCurve({ className = '' }: { className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [p, setP] = useState(0.5);
  const [dragging, setDragging] = useState(false);

  const plotW = CANVAS_W - PAD_L - PAD_R;
  const plotH = CANVAS_H - PAD_T - PAD_B;

  const xToScreen = (x: number) => PAD_L + x * plotW;
  const yToScreen = (y: number) => PAD_T + (1 - y) * plotH;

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

    // Axis labels
    ctx.fillStyle = '#94a3b8';
    ctx.font = '11px ui-monospace, monospace';
    for (let i = 0; i <= 4; i++) {
      const yVal = i / 4;
      const y = yToScreen(yVal);
      ctx.fillText(yVal.toFixed(2), 16, y + 4);
    }
    for (let i = 0; i <= 4; i++) {
      const xVal = i / 4;
      const x = xToScreen(xVal);
      ctx.fillText(xVal.toFixed(2), x - 12, PAD_T + plotH + 16);
    }
    ctx.font = '11px ui-monospace, monospace';
    ctx.fillStyle = '#cbd5e1';
    ctx.fillText('p', xToScreen(0.5) - 4, PAD_T + plotH + 36);
    ctx.save();
    ctx.translate(14, PAD_T + plotH / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillText('H(p)  bits', -36, 0);
    ctx.restore();

    // Curve
    ctx.strokeStyle = 'rgb(251,191,36)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    const N = 240;
    for (let i = 0; i <= N; i++) {
      const px = i / N;
      const h = binaryEntropy(px, 'bits');
      const sx = xToScreen(px);
      const sy = yToScreen(h);
      if (i === 0) ctx.moveTo(sx, sy);
      else ctx.lineTo(sx, sy);
    }
    ctx.stroke();

    // Marker for current p
    const h = binaryEntropy(p, 'bits');
    const mx = xToScreen(p);
    const my = yToScreen(h);
    // Vertical drop line
    ctx.strokeStyle = 'rgba(251,191,36,0.45)';
    ctx.setLineDash([4, 3]);
    ctx.beginPath();
    ctx.moveTo(mx, PAD_T + plotH);
    ctx.lineTo(mx, my);
    ctx.lineTo(PAD_L, my);
    ctx.stroke();
    ctx.setLineDash([]);
    // Dot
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
    if (Math.abs(p - 0.5) > 0.01) {
      const peakX = xToScreen(0.5);
      const peakY = yToScreen(1);
      ctx.fillStyle = 'rgba(148,163,184,0.7)';
      ctx.beginPath();
      ctx.arc(peakX, peakY, 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.font = '10px ui-monospace, monospace';
      ctx.fillText('max: 1 bit at p = 1/2', peakX + 8, peakY - 6);
    }

    // Numerical readout box
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(CANVAS_W - PAD_R - 180, PAD_T + 8, 168, 60);
    ctx.fillStyle = '#fbbf24';
    ctx.font = '13px ui-monospace, monospace';
    ctx.fillText(`p = ${p.toFixed(3)}`, CANVAS_W - PAD_R - 172, PAD_T + 28);
    ctx.fillText(`H(p) = ${h.toFixed(4)} bits`, CANVAS_W - PAD_R - 172, PAD_T + 52);
  }, [p, plotH, plotW]);

  useEffect(() => {
    draw();
  }, [draw]);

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
  function setPFromEvent(e: React.PointerEvent<HTMLCanvasElement>) {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const sx = ((e.clientX - rect.left) / rect.width) * CANVAS_W;
    const raw = (sx - PAD_L) / plotW;
    setP(Math.max(0, Math.min(1, raw)));
  }

  return (
    <div className={`bg-gray-900 rounded-xl p-4 border border-gray-800 ${className}`}>
      <p className="text-xs text-gray-400 mb-3 italic">
        H(p) = −p log₂ p − (1−p) log₂ (1−p). Click or drag along the curve to
        move the marker.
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

      <div className="mt-3 flex items-center gap-3">
        <label className="flex items-center gap-2 text-xs text-gray-300 flex-1">
          <span className="font-mono">p</span>
          <RangeInput
            min={0}
            max={1}
            step={0.001}
            value={p}
            onChange={(e) => setP(parseFloat(e.target.value))}
            className="flex-1"
          />
          <span className="font-mono w-16 text-right">{p.toFixed(3)}</span>
        </label>
      </div>

      <p className="mt-3 text-xs text-gray-500 leading-relaxed">
        A fair coin (p = 1/2) carries exactly 1 bit. A coin biased to almost always
        come up heads (p near 1) carries almost no information — you already know
        the answer. The curve is symmetric: a coin that always comes up tails is
        just as predictable as one that always comes up heads.
      </p>
    </div>
  );
}
