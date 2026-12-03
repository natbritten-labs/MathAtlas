'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { RangeInput } from '@/components/shared/DemoControls';

const W = 700;
const H = 480;

export function StandingWavesDemo() {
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

    const omega = 0.04;
    const phase = omega * t;
    const margin = 50;
    const waveLeft = margin;
    const waveRight = W - margin;
    const waveLen = waveRight - waveLeft;
    const lambda = wavelength;
    const k = (2 * Math.PI) / lambda;
    const amp = 55;

    // Section 1: Traveling waves (top)
    const y1 = 100;
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '12px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Two opposing traveling waves (faint)', W / 2, y1 - 70);

    // Wave going right
    ctx.strokeStyle = 'rgba(168, 85, 247, 0.3)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    for (let i = 0; i <= waveLen; i++) {
      const x = waveLeft + i;
      const val = amp * 0.5 * Math.sin(k * i - phase);
      const y = y1 - val;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();

    // Wave going left
    ctx.strokeStyle = 'rgba(196, 181, 253, 0.3)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    for (let i = 0; i <= waveLen; i++) {
      const x = waveLeft + i;
      const val = amp * 0.5 * Math.sin(k * i + phase);
      const y = y1 - val;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();

    // Baseline
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(waveLeft, y1);
    ctx.lineTo(waveRight, y1);
    ctx.stroke();

    // Labels
    ctx.fillStyle = 'rgba(168, 85, 247, 0.5)';
    ctx.font = '10px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('\u2192 wave', waveLeft, y1 + 18);
    ctx.fillStyle = 'rgba(196, 181, 253, 0.5)';
    ctx.textAlign = 'right';
    ctx.fillText('\u2190 wave', waveRight, y1 + 18);

    // Section 2: Standing wave (middle)
    const y2 = 240;
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '12px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Standing wave = sum (bold)', W / 2, y2 - 70);

    // Draw envelope
    ctx.strokeStyle = 'rgba(168, 85, 247, 0.15)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let i = 0; i <= waveLen; i++) {
      const x = waveLeft + i;
      const env = amp * Math.abs(Math.sin(k * i));
      if (i === 0) ctx.moveTo(x, y2 - env);
      else ctx.lineTo(x, y2 - env);
    }
    ctx.stroke();
    ctx.beginPath();
    for (let i = 0; i <= waveLen; i++) {
      const x = waveLeft + i;
      const env = amp * Math.abs(Math.sin(k * i));
      if (i === 0) ctx.moveTo(x, y2 + env);
      else ctx.lineTo(x, y2 + env);
    }
    ctx.stroke();

    // Standing wave
    ctx.strokeStyle = '#a855f7';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    for (let i = 0; i <= waveLen; i++) {
      const x = waveLeft + i;
      const val = amp * Math.sin(k * i) * Math.cos(phase);
      const y = y2 - val;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();

    // Baseline
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(waveLeft, y2);
    ctx.lineTo(waveRight, y2);
    ctx.stroke();

    // Mark nodes and antinodes
    const nodeSpacing = lambda / 2;
    for (let i = 0; i < waveLen; i += nodeSpacing) {
      const x = waveLeft + i;
      // Nodes at sin(k*i) = 0, which is i = n * lambda/2
      // Actually sin(k*i) = sin(2pi*i/lambda). Zeros at i = n*lambda/2
      // Check if this is a node
      const sinVal = Math.sin(k * i);
      if (Math.abs(sinVal) < 0.05) {
        // Node
        ctx.beginPath();
        ctx.arc(x, y2, 5, 0, 2 * Math.PI);
        ctx.fillStyle = '#ef4444';
        ctx.fill();
        ctx.fillStyle = '#ef4444';
        ctx.font = '9px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('N', x, y2 + 18);
      }
    }

    // Mark antinodes (at lambda/4 offsets from nodes)
    for (let i = lambda / 4; i < waveLen; i += nodeSpacing) {
      const x = waveLeft + i;
      const sinVal = Math.sin(k * i);
      if (Math.abs(Math.abs(sinVal) - 1) < 0.1) {
        ctx.beginPath();
        ctx.arc(x, y2, 5, 0, 2 * Math.PI);
        ctx.fillStyle = '#22c55e';
        ctx.fill();
        ctx.fillStyle = '#22c55e';
        ctx.font = '9px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('A', x, y2 + 18);
      }
    }

    // Info section
    const infoY = 320;
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '12px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('Standing wave: y(x,t) = 2A sin(kx) cos(\u03C9t)', margin, infoY);

    ctx.fillStyle = '#94a3b8';
    ctx.font = '11px sans-serif';
    ctx.fillText(`\u03BB = ${wavelength} px`, margin, infoY + 22);
    ctx.fillText(`Node spacing = \u03BB/2 = ${(wavelength / 2).toFixed(0)} px`, margin, infoY + 40);

    // Legend
    ctx.fillStyle = '#ef4444';
    ctx.fillText('\u25CF Nodes (zero amplitude)', margin, infoY + 62);
    ctx.fillStyle = '#22c55e';
    ctx.fillText('\u25CF Antinodes (maximum amplitude)', margin + 200, infoY + 62);

    // Applications
    ctx.fillStyle = '#c4b5fd';
    ctx.font = '11px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('Applications:', margin, infoY + 90);
    ctx.fillStyle = '#94a3b8';
    ctx.fillText('\u2022 Microwave ovens heat at antinodes (rotate food for even heating)', margin + 15, infoY + 108);
    ctx.fillText('\u2022 Laser cavities use standing waves between mirrors', margin + 15, infoY + 126);

    // Title
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '13px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Electromagnetic Standing Waves', W / 2, 18);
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
      <canvas ref={canvasRef} style={{ width: W, height: H, maxWidth: '100%' }} className="w-full" />
      <div className="p-4 border-t border-border bg-muted/50 space-y-3">
        <div className="flex items-center gap-3 flex-wrap">
          <span className="text-sm font-medium text-foreground/80">
            Wavelength λ: {wavelength} px
          </span>
          <RangeInput
            min={80}
            max={400}
            step={10}
            value={wavelength}
            onChange={(e) => setWavelength(Number(e.target.value))}
            className="flex-1"
          />
        </div>
        <p className="text-xs text-muted-foreground">
          When two identical waves travel in opposite directions, they create a standing wave with fixed
          nodes (zero displacement) and antinodes (maximum displacement) spaced λ/2 apart.
        </p>
      </div>
    </div>
  );
}
