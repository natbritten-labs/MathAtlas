'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { ToggleButton } from '@/components/shared/DemoControls';

interface CurvePreset {
  label: string;
  equation: string;
  f: (x: number, y: number) => number;
  description: string;
}

const PRESETS: CurvePreset[] = [
  {
    label: 'Circle',
    equation: 'x\u00B2 + y\u00B2 - 1 = 0',
    f: (x, y) => x * x + y * y - 1,
    description: 'The unit circle: simplest algebraic curve, genus 0.',
  },
  {
    label: 'Elliptic Curve',
    equation: 'y\u00B2 - x\u00B3 + x = 0',
    f: (x, y) => y * y - x * x * x + x,
    description: 'An elliptic curve: genus 1, central to number theory and cryptography.',
  },
  {
    label: 'Hyperbola',
    equation: 'x\u00B2 - y\u00B2 - 1 = 0',
    f: (x, y) => x * x - y * y - 1,
    description: 'A hyperbola: a conic section with two branches.',
  },
  {
    label: 'Fermat Cubic',
    equation: 'x\u00B3 + y\u00B3 - 1 = 0',
    f: (x, y) => x * x * x + y * y * y - 1,
    description: 'Fermat cubic: related to Fermat\'s Last Theorem for n=3.',
  },
  {
    label: 'Singular Curve',
    equation: 'x\u00B2y - y\u00B2x = 0',
    f: (x, y) => x * x * y - y * y * x,
    description: 'Factors as xy(x-y)=0: three lines through the origin, a singular variety.',
  },
];

export function AlgebraicCurvesDemo() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [curveIdx, setCurveIdx] = useState(0);
  const curve = PRESETS[curveIdx];

  const W = 700;
  const H = 500;
  const RANGE = 3;

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, W, H);

    const isDark = typeof window !== 'undefined' && window.matchMedia('(prefers-color-scheme: dark)').matches;
    ctx.fillStyle = isDark ? '#0a0a1a' : '#f9fafb';
    ctx.fillRect(0, 0, W, H);

    const plotX = 50;
    const plotY = 40;
    const plotW = W - 100;
    const plotH = H - 100;

    const toScreenX = (x: number) => plotX + ((x + RANGE) / (2 * RANGE)) * plotW;
    const toScreenY = (y: number) => plotY + ((RANGE - y) / (2 * RANGE)) * plotH;

    // Grid lines
    ctx.strokeStyle = isDark ? '#1e293b' : '#e5e7eb';
    ctx.lineWidth = 0.5;
    for (let v = -RANGE; v <= RANGE; v++) {
      ctx.beginPath();
      ctx.moveTo(toScreenX(v), plotY);
      ctx.lineTo(toScreenX(v), plotY + plotH);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(plotX, toScreenY(v));
      ctx.lineTo(plotX + plotW, toScreenY(v));
      ctx.stroke();
    }

    // Axes
    ctx.strokeStyle = isDark ? '#4b5563' : '#9ca3af';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(toScreenX(-RANGE), toScreenY(0));
    ctx.lineTo(toScreenX(RANGE), toScreenY(0));
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(toScreenX(0), toScreenY(-RANGE));
    ctx.lineTo(toScreenX(0), toScreenY(RANGE));
    ctx.stroke();

    // Axis labels
    ctx.font = '10px ui-monospace, monospace';
    ctx.fillStyle = isDark ? '#6b7280' : '#9ca3af';
    ctx.textAlign = 'center';
    for (let v = -RANGE; v <= RANGE; v++) {
      if (v !== 0) {
        ctx.fillText(String(v), toScreenX(v), toScreenY(0) + 14);
        ctx.fillText(String(v), toScreenX(0) - 14, toScreenY(v) + 4);
      }
    }

    // Plot the curve using contour-style rendering
    const resolution = 600;
    const step = (2 * RANGE) / resolution;
    const imgData = ctx.createImageData(resolution, resolution);

    for (let pi = 0; pi < resolution; pi++) {
      for (let pj = 0; pj < resolution; pj++) {
        const x = -RANGE + pj * step;
        const y = RANGE - pi * step;
        const val = curve.f(x, y);
        const absVal = Math.abs(val);
        const idx = (pi * resolution + pj) * 4;

        if (absVal < 0.08) {
          // On the curve - bright emerald
          imgData.data[idx] = 16;
          imgData.data[idx + 1] = 185;
          imgData.data[idx + 2] = 129;
          imgData.data[idx + 3] = 255;
        } else if (absVal < 0.3) {
          // Near the curve - dimmer emerald
          const alpha = Math.max(0, 1 - absVal / 0.3);
          imgData.data[idx] = 16;
          imgData.data[idx + 1] = 185;
          imgData.data[idx + 2] = 129;
          imgData.data[idx + 3] = Math.floor(alpha * 160);
        } else {
          // Background heat: positive vs negative
          const intensity = Math.min(1, absVal / 4);
          if (val > 0) {
            imgData.data[idx] = isDark ? 15 : 200;
            imgData.data[idx + 1] = isDark ? 23 : 210;
            imgData.data[idx + 2] = isDark ? 42 : 230;
            imgData.data[idx + 3] = Math.floor(intensity * (isDark ? 60 : 30));
          } else {
            imgData.data[idx] = isDark ? 42 : 230;
            imgData.data[idx + 1] = isDark ? 15 : 200;
            imgData.data[idx + 2] = isDark ? 25 : 210;
            imgData.data[idx + 3] = Math.floor(intensity * (isDark ? 60 : 30));
          }
        }
      }
    }

    // Draw the image data onto a temp canvas, then scale to plot area
    const tempCanvas = document.createElement('canvas');
    tempCanvas.width = resolution;
    tempCanvas.height = resolution;
    const tempCtx = tempCanvas.getContext('2d');
    if (tempCtx) {
      tempCtx.putImageData(imgData, 0, 0);
      ctx.drawImage(tempCanvas, plotX, plotY, plotW, plotH);
    }

    // Equation label
    ctx.font = 'bold 16px ui-monospace, monospace';
    ctx.fillStyle = '#10b981';
    ctx.textAlign = 'center';
    ctx.fillText(curve.equation, W / 2, H - 30);

    // Description
    ctx.font = '11px ui-sans-serif, system-ui, sans-serif';
    ctx.fillStyle = isDark ? '#9ca3af' : '#6b7280';
    ctx.fillText(curve.description, W / 2, H - 12);
  }, [curve, W, H]);

  useEffect(() => { draw(); }, [draw]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    const ctx = canvas.getContext('2d');
    if (ctx) ctx.scale(dpr, dpr);
    draw();
  }, [draw]);

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      <canvas ref={canvasRef} style={{ width: W, height: H, maxWidth: '100%' }} className="w-full" />
      <div className="p-4 border-t border-border bg-muted/50 space-y-3">
        <div className="flex flex-wrap gap-2">
          {PRESETS.map((p, i) => (
            <ToggleButton
              pressed={i === curveIdx}
              onPressedChange={() => setCurveIdx(i)}
              size="default"
              key={p.label}
            >{p.label}</ToggleButton>
          ))}
        </div>
        <p className="text-xs text-muted-foreground">
          Algebraic geometry studies the zero sets of polynomials. Green curves show where f(x,y) = 0.
          Blue/red shading indicates positive/negative regions. These objects connect ring theory to geometry.
        </p>
      </div>
    </div>
  );
}
