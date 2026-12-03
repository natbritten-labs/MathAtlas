'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import {
  sampleCurve,
  discriminant,
  jInvariant,
  isSmooth,
} from '@/lib/algebraic-geometry/elliptic-curves';
import { RangeInput } from '@/components/shared/DemoControls';

export function ParameterSpaceExplorer({ className = '' }: { className?: string }) {
  const curveCanvasRef = useRef<HTMLCanvasElement>(null);
  const paramCanvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);

  const [a, setA] = useState(-1);
  const [b, setB] = useState(1);

  const curve = { a, b };
  const delta = discriminant(curve);
  const j = jInvariant(curve);
  const smooth = isSmooth(curve);

  const drawCurve = useCallback(() => {
    const canvas = curveCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = canvas.width, h = canvas.height;
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, w, h);

    const xMin = -4, xMax = 4, yMin = -4, yMax = 4;
    const toSx = (x: number) => ((x - xMin) / (xMax - xMin)) * w;
    const toSy = (y: number) => h - ((y - yMin) / (yMax - yMin)) * h;

    // Grid
    ctx.strokeStyle = '#1a1a2e';
    ctx.lineWidth = 1;
    for (let x = -3; x <= 3; x++) {
      ctx.beginPath(); ctx.moveTo(toSx(x), 0); ctx.lineTo(toSx(x), h); ctx.stroke();
    }
    for (let y = -3; y <= 3; y++) {
      ctx.beginPath(); ctx.moveTo(0, toSy(y)); ctx.lineTo(w, toSy(y)); ctx.stroke();
    }

    // Axes
    ctx.strokeStyle = '#334155';
    ctx.beginPath(); ctx.moveTo(0, toSy(0)); ctx.lineTo(w, toSy(0)); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(toSx(0), 0); ctx.lineTo(toSx(0), h); ctx.stroke();

    // Curve
    const { upper, lower } = sampleCurve(curve, xMin, xMax, 600);

    ctx.strokeStyle = smooth ? '#8b5cf6' : '#ef4444';
    ctx.lineWidth = 2.5;

    for (const branch of [upper, lower]) {
      if (branch.length < 2) continue;
      ctx.beginPath();
      let started = false;
      for (let i = 0; i < branch.length; i++) {
        const sx = toSx(branch[i].x);
        const sy = toSy(branch[i].y);
        if (sy < 0 || sy > h) { started = false; continue; }
        if (!started) { ctx.moveTo(sx, sy); started = true; }
        else ctx.lineTo(sx, sy);
      }
      ctx.stroke();
    }

    // Label
    ctx.fillStyle = '#94a3b8';
    ctx.font = '12px monospace';
    ctx.fillText(`y² = x³ + (${a.toFixed(1)})x + (${b.toFixed(1)})`, 8, 20);

    if (!smooth) {
      ctx.fillStyle = '#ef4444';
      ctx.font = 'bold 12px monospace';
      ctx.fillText('SINGULAR (Δ = 0)', 8, 40);
    }
  }, [a, b, curve, smooth]);

  const drawParamSpace = useCallback(() => {
    const canvas = paramCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = canvas.width, h = canvas.height;
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, w, h);

    const aMin = -5, aMax = 5, bMin = -5, bMax = 5;
    const toSx = (av: number) => ((av - aMin) / (aMax - aMin)) * w;
    const toSy = (bv: number) => h - ((bv - bMin) / (bMax - bMin)) * h;

    // Draw discriminant locus Δ = 0: 4a³ + 27b² = 0
    ctx.strokeStyle = '#ef4444';
    ctx.lineWidth = 2;
    ctx.beginPath();
    let started = false;
    for (let bv = bMin; bv <= bMax; bv += 0.02) {
      // 4a³ = -27b²  → a = ∛(-27b²/4)
      const aVal = Math.cbrt(-27 * bv * bv / 4);
      const sx = toSx(aVal);
      const sy = toSy(bv);
      if (!started) { ctx.moveTo(sx, sy); started = true; }
      else ctx.lineTo(sx, sy);
    }
    ctx.stroke();

    // Current point
    const px = toSx(a);
    const py = toSy(b);
    ctx.beginPath();
    ctx.arc(px, py, 7, 0, Math.PI * 2);
    ctx.fillStyle = smooth ? '#8b5cf6' : '#ef4444';
    ctx.fill();
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Labels
    ctx.fillStyle = '#94a3b8';
    ctx.font = '11px monospace';
    ctx.fillText('a →', w - 30, h - 8);
    ctx.fillText('b ↑', 4, 14);

    ctx.fillStyle = '#ef4444';
    ctx.font = '10px monospace';
    ctx.fillText('Δ = 0', toSx(-3.5), toSy(3.5));
  }, [a, b, smooth]);

  useEffect(() => {
    const render = () => {
      drawCurve();
      drawParamSpace();
      animRef.current = requestAnimationFrame(render);
    };
    render();
    return () => cancelAnimationFrame(animRef.current);
  }, [drawCurve, drawParamSpace]);

  return (
    <div className={`space-y-4 ${className}`}>
      <div className="flex flex-wrap gap-4 items-end">
        <div className="flex-1 min-w-[150px]">
          <label className="block text-sm font-medium text-foreground/80 mb-1">
            a = {a.toFixed(2)}
          </label>
          <RangeInput
            min={-4}
            max={4}
            step={0.1}
            value={a}
            onChange={(e) => setA(Number(e.target.value))}
            className="w-full"
          />
        </div>
        <div className="flex-1 min-w-[150px]">
          <label className="block text-sm font-medium text-foreground/80 mb-1">
            b = {b.toFixed(2)}
          </label>
          <RangeInput
            min={-4}
            max={4}
            step={0.1}
            value={b}
            onChange={(e) => setB(Number(e.target.value))}
            className="w-full"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <div className="text-xs text-muted-foreground mb-1 font-mono">Elliptic Curve</div>
          <canvas ref={curveCanvasRef} width={400} height={400}
            className="w-full h-[400px] rounded-lg border border-border" />
        </div>
        <div>
          <div className="text-xs text-muted-foreground mb-1 font-mono">Parameter Space (a, b)</div>
          <canvas ref={paramCanvasRef} width={400} height={400}
            className="w-full h-[400px] rounded-lg border border-border" />
        </div>
      </div>

      <div className="grid grid-cols-3 gap-3">
        <div className="bg-muted/50 rounded-md p-3 font-mono text-xs">
          <span className="text-gray-500">Δ =</span>{' '}
          <span className={smooth ? 'text-module' : 'text-red-500'}>
            {delta.toFixed(2)}
          </span>
        </div>
        <div className="bg-muted/50 rounded-md p-3 font-mono text-xs">
          <span className="text-gray-500">j =</span>{' '}
          <span className="text-module">
            {isFinite(j) ? j.toFixed(2) : '∞'}
          </span>
        </div>
        <div className="bg-muted/50 rounded-md p-3 font-mono text-xs">
          <span className="text-gray-500">Status:</span>{' '}
          <span className={smooth ? 'text-emerald-500' : 'text-red-500'}>
            {smooth ? 'Smooth' : 'Singular'}
          </span>
        </div>
      </div>
    </div>
  );
}
