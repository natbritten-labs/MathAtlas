'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { RangeInput } from '@/components/shared/DemoControls';

const W = 700;
const H = 500;
const C_SPEED = 3e8;

export function WavePropagationDemo() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const timeRef = useRef<number>(0);
  const [wavelength, setWavelength] = useState<number>(200);

  const draw = useCallback((ctx: CanvasRenderingContext2D, t: number) => {
    const dpr = window.devicePixelRatio || 1;
    const canvas = ctx.canvas;
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    ctx.scale(dpr, dpr);

    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, W, H);

    const midY = H * 0.5;
    const zStart = 60;
    const zEnd = W - 40;
    const zLen = zEnd - zStart;
    const amp = 100;
    const lambda = wavelength;
    const freq = (C_SPEED / (lambda * 1e-9)).toExponential(2);
    const k = (2 * Math.PI) / lambda;
    const omega = 0.04;
    const phase = omega * t;

    // Draw z-axis
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(zStart, midY);
    ctx.lineTo(zEnd, midY);
    ctx.stroke();

    // Perspective tilt for B (horizontal) field
    const tiltY = 0.3;

    // Draw E-field wave (vertical, purple)
    ctx.strokeStyle = '#a855f7';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i <= zLen; i++) {
      const z = zStart + i;
      const val = amp * Math.sin(k * i - phase);
      const y = midY - val;
      if (i === 0) ctx.moveTo(z, y);
      else ctx.lineTo(z, y);
    }
    ctx.stroke();

    // Draw E arrows every half wavelength
    ctx.strokeStyle = '#a855f7';
    ctx.lineWidth = 1.5;
    const arrowSpacing = lambda / 4;
    for (let i = 0; i < zLen; i += arrowSpacing) {
      const z = zStart + i;
      const val = amp * Math.sin(k * i - phase);
      if (Math.abs(val) > 5) {
        ctx.beginPath();
        ctx.moveTo(z, midY);
        ctx.lineTo(z, midY - val);
        ctx.stroke();
        const dir = val > 0 ? -1 : 1;
        ctx.beginPath();
        ctx.moveTo(z, midY - val);
        ctx.lineTo(z - 3, midY - val + dir * 8);
        ctx.moveTo(z, midY - val);
        ctx.lineTo(z + 3, midY - val + dir * 8);
        ctx.stroke();
      }
    }

    // Draw B-field wave (horizontal perspective, lighter purple)
    ctx.strokeStyle = '#c4b5fd';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i <= zLen; i++) {
      const z = zStart + i;
      const val = amp * Math.sin(k * i - phase);
      const bx = z;
      const by = midY + val * tiltY;
      if (i === 0) ctx.moveTo(bx, by);
      else ctx.lineTo(bx, by);
    }
    ctx.stroke();

    // Draw B arrows
    ctx.strokeStyle = '#c4b5fd';
    ctx.lineWidth = 1.5;
    for (let i = 0; i < zLen; i += arrowSpacing) {
      const z = zStart + i;
      const val = amp * Math.sin(k * i - phase);
      const by = midY + val * tiltY;
      if (Math.abs(val * tiltY) > 3) {
        ctx.beginPath();
        ctx.moveTo(z, midY);
        ctx.lineTo(z, by);
        ctx.stroke();
      }
    }

    // Axis labels
    ctx.fillStyle = '#e2e8f0';
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('z (propagation)', (zStart + zEnd) / 2, midY + 25);
    ctx.save();
    ctx.translate(zStart - 25, midY);
    ctx.rotate(-Math.PI / 2);
    ctx.fillStyle = '#a855f7';
    ctx.fillText('E (electric)', 0, 0);
    ctx.restore();
    ctx.fillStyle = '#c4b5fd';
    ctx.fillText('B (magnetic)', zStart + 80, midY + 45);

    // Title and formula
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '13px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Electromagnetic Wave Propagation', W / 2, 20);

    ctx.fillStyle = '#94a3b8';
    ctx.font = '12px sans-serif';
    ctx.fillText(`c = 1/\u221A(\u03BC\u2080\u03B5\u2080) = 3\u00D710\u2078 m/s`, W / 2, 42);
    ctx.fillText(`\u03BB = ${wavelength} nm    f = ${freq} Hz    c = \u03BBf`, W / 2, 60);

    // Legend
    ctx.textAlign = 'right';
    ctx.fillStyle = '#a855f7';
    ctx.fillText('\u25A0 E-field (vertical)', W - 20, 20);
    ctx.fillStyle = '#c4b5fd';
    ctx.fillText('\u25A0 B-field (horizontal)', W - 20, 38);
  }, [wavelength]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const loop = () => {
      timeRef.current += 1;
      draw(ctx, timeRef.current);
      animRef.current = requestAnimationFrame(loop);
    };
    animRef.current = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animRef.current);
  }, [draw]);

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      <canvas
        ref={canvasRef}
        style={{ width: W, height: H, maxWidth: '100%' }}
        className="w-full"
      />
      <div className="p-4 border-t border-border bg-muted/50 space-y-3">
        <div className="flex items-center gap-3 flex-wrap">
          <span className="text-sm font-medium text-foreground/80">
            Wavelength λ: {wavelength} nm
          </span>
          <RangeInput
            min={100}
            max={700}
            step={10}
            value={wavelength}
            onChange={(e) => setWavelength(Number(e.target.value))}
            className="flex-1"
          />
        </div>
        <p className="text-xs text-muted-foreground">
          E and B fields oscillate in phase, perpendicular to each other and to the direction of propagation.
          The wave travels at c = λf in vacuum.
        </p>
      </div>
    </div>
  );
}
