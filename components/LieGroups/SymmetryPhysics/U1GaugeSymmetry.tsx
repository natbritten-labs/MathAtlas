'use client';

import React, { useRef, useEffect, useState } from 'react';
import { RangeInput } from '@/components/shared/DemoControls';
import { fillMathText } from '@/lib/math-text';

/**
 * U(1) Gauge Symmetry — wavefunction as a ribbon in the complex plane.
 * Slider adjusts local phase theta(x). Shows |psi|^2 unchanged.
 * Toggle gauge field visualization. psi in blue, |psi|^2 in rose.
 */
export function U1GaugeSymmetry() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const [phase, setPhase] = useState(0);
  const [showGaugeField, setShowGaugeField] = useState(false);

  const WIDTH = 600;
  const HEIGHT = 380;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let time = 0;
    const draw = () => {
      time += 0.016;
      ctx.clearRect(0, 0, WIDTH, HEIGHT);
      ctx.fillStyle = '#0a0a1a';
      ctx.fillRect(0, 0, WIDTH, HEIGHT);

      const margin = 50;
      const plotW = WIDTH - 2 * margin;
      const midY = HEIGHT / 2 + 20;
      const amp = 60;
      const steps = 200;

      // Title
      ctx.fillStyle = 'rgba(244, 63, 94, 0.9)';
      ctx.font = 'bold 15px sans-serif';
      ctx.fillText('U(1) Gauge Symmetry', 16, 28);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
      ctx.font = '12px sans-serif';
      fillMathText(ctx, '\u03c8(x) \u2192 e^{i\u03b8(x)}\u03c8(x)  |  |\u03c8|^2 invariant', 16, 48);

      // x axis
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.15)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(margin, midY);
      ctx.lineTo(margin + plotW, midY);
      ctx.stroke();

      ctx.fillStyle = 'rgba(255, 255, 255, 0.3)';
      ctx.font = '11px monospace';
      ctx.fillText('x', margin + plotW + 8, midY + 4);

      // Wavefunction: psi(x) = A(x) * e^{i(kx + theta(x))}
      // A(x) = Gaussian envelope
      // Draw Re(psi) and Im(psi) as ribbons

      const k = 4;
      const sigma = plotW * 0.25;
      const centerX = plotW / 2;

      // Compute psi values
      const psiRe: number[] = [];
      const psiIm: number[] = [];
      const psiMag: number[] = [];

      for (let i = 0; i <= steps; i++) {
        const x = (i / steps) * plotW;
        const xRel = x - centerX;
        const envelope = Math.exp(-(xRel * xRel) / (2 * sigma * sigma));
        const localPhase = phase * (x / plotW) * 2 * Math.PI;
        const totalPhase = k * (x / plotW) * 2 * Math.PI + localPhase + time * 2;
        psiRe.push(envelope * Math.cos(totalPhase));
        psiIm.push(envelope * Math.sin(totalPhase));
        psiMag.push(envelope * envelope);
      }

      // Draw |psi|^2 (rose, filled area)
      ctx.fillStyle = 'rgba(244, 63, 94, 0.15)';
      ctx.beginPath();
      ctx.moveTo(margin, midY);
      for (let i = 0; i <= steps; i++) {
        const x = margin + (i / steps) * plotW;
        const y = midY - psiMag[i] * amp * 1.5;
        ctx.lineTo(x, y);
      }
      ctx.lineTo(margin + plotW, midY);
      ctx.closePath();
      ctx.fill();

      // |psi|^2 line
      ctx.strokeStyle = '#f43f5e';
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let i = 0; i <= steps; i++) {
        const x = margin + (i / steps) * plotW;
        const y = midY - psiMag[i] * amp * 1.5;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();

      // Re(psi) - blue
      ctx.strokeStyle = '#60a5fa';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      for (let i = 0; i <= steps; i++) {
        const x = margin + (i / steps) * plotW;
        const y = midY - psiRe[i] * amp;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();

      // Im(psi) - light blue dashed
      ctx.strokeStyle = 'rgba(96, 165, 250, 0.5)';
      ctx.lineWidth = 1;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      for (let i = 0; i <= steps; i++) {
        const x = margin + (i / steps) * plotW;
        const y = midY - psiIm[i] * amp;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
      ctx.setLineDash([]);

      // Gauge field visualization
      if (showGaugeField) {
        const fiberSpacing = 30;
        const fiberCount = Math.floor(plotW / fiberSpacing);
        for (let i = 0; i <= fiberCount; i++) {
          const x = margin + i * fiberSpacing;
          const xNorm = i / fiberCount;
          const localP = phase * xNorm * 2 * Math.PI;

          // Fiber circle at each point
          const fiberR = 10;
          const fiberY = midY + 50;
          ctx.strokeStyle = 'rgba(255, 255, 100, 0.2)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.arc(x, fiberY, fiberR, 0, 2 * Math.PI);
          ctx.stroke();

          // Phase indicator on fiber
          const px = x + fiberR * Math.cos(localP + time * 2);
          const py = fiberY - fiberR * Math.sin(localP + time * 2);
          ctx.fillStyle = 'rgba(255, 255, 100, 0.6)';
          ctx.beginPath();
          ctx.arc(px, py, 2, 0, 2 * Math.PI);
          ctx.fill();

          // Connection line between adjacent fibers
          if (i < fiberCount) {
            const nextX = margin + (i + 1) * fiberSpacing;
            const nextP = phase * ((i + 1) / fiberCount) * 2 * Math.PI;
            const npx = nextX + fiberR * Math.cos(nextP + time * 2);
            const npy = fiberY - fiberR * Math.sin(nextP + time * 2);
            ctx.strokeStyle = 'rgba(255, 255, 100, 0.15)';
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(px, py);
            ctx.lineTo(npx, npy);
            ctx.stroke();
          }
        }

        ctx.fillStyle = 'rgba(255, 255, 100, 0.5)';
        ctx.font = '10px monospace';
        ctx.fillText('Gauge field A (connection)', margin, midY + 75);
      }

      // Legend
      ctx.fillStyle = '#60a5fa';
      ctx.font = '11px monospace';
      ctx.fillText('Re(\u03c8)', margin, 80);
      ctx.fillStyle = 'rgba(96, 165, 250, 0.5)';
      ctx.fillText('Im(\u03c8)', margin + 55, 80);
      ctx.fillStyle = '#f43f5e';
      ctx.fillText('|\u03c8|\u00b2', margin + 115, 80);

      // Phase display
      ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
      ctx.font = '12px monospace';
      ctx.fillText(`\u03b8(x) = ${phase.toFixed(2)} \u00b7 2\u03c0x/L`, WIDTH - 200, 28);
      ctx.fillStyle = 'rgba(74, 222, 128, 0.7)';
      ctx.font = '11px monospace';
      ctx.fillText('|\u03c8|\u00b2 unchanged!', WIDTH - 200, 48);

      animRef.current = requestAnimationFrame(draw);
    };

    draw();
    return () => cancelAnimationFrame(animRef.current);
  }, [phase, showGaugeField]);

  return (
    <div className="bg-gray-900 rounded-lg overflow-hidden">
      <canvas ref={canvasRef} width={WIDTH} height={HEIGHT} className="w-full" />
      <div className="p-3 space-y-2 text-sm">
        <label className="text-gray-300 flex items-center gap-2">
          <span className="w-28">Local phase θ(x)</span>
          <RangeInput
            min={0}
            max={4}
            step={0.05}
            value={phase}
            onChange={(e) => setPhase(parseFloat(e.target.value))}
            className="w-48"
          />
          <span className="text-gray-500 w-14 font-mono">{phase.toFixed(2)}</span>
        </label>
        <label className="flex items-center gap-2 text-gray-300">
          <input
            type="checkbox"
            checked={showGaugeField}
            onChange={(e) => setShowGaugeField(e.target.checked)}
            className="rounded"
          />
          Show gauge field (connection)
        </label>
      </div>
    </div>
  );
}
