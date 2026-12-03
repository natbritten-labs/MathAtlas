'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import {
  sampleImplicitCurve,
  weierstrassF,
  weierstrassDiscriminant,
  findRealInflections,
} from '@/lib/beautiful-varieties/hesse';
import { RangeInput, ToggleButton } from '@/components/shared/DemoControls';

const PRESETS = [
  { name: 'Classic', a: -3, b: 1 },
  { name: 'One branch', a: 1, b: 1 },
  { name: 'Tight oval', a: -2, b: 0.5 },
];

const X_MIN = -4;
const X_MAX = 4;
const Y_MIN = -4;
const Y_MAX = 4;

export function RealCubicInflections({ className = '' }: { className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const [a, setA] = useState(-3);
  const [b, setB] = useState(1);

  const delta = weierstrassDiscriminant(a, b);
  const smooth = Math.abs(delta) > 1e-6;
  const inflections = smooth ? findRealInflections(a, b) : [];

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, w, h);

    const toSx = (x: number) => ((x - X_MIN) / (X_MAX - X_MIN)) * w;
    const toSy = (y: number) => h - ((y - Y_MIN) / (Y_MAX - Y_MIN)) * h;

    // Grid
    ctx.strokeStyle = '#1a1a2e';
    ctx.lineWidth = 1;
    for (let x = X_MIN + 1; x < X_MAX; x++) {
      ctx.beginPath(); ctx.moveTo(toSx(x), 0); ctx.lineTo(toSx(x), h); ctx.stroke();
    }
    for (let y = Y_MIN + 1; y < Y_MAX; y++) {
      ctx.beginPath(); ctx.moveTo(0, toSy(y)); ctx.lineTo(w, toSy(y)); ctx.stroke();
    }

    // Axes
    ctx.strokeStyle = '#334155';
    ctx.beginPath(); ctx.moveTo(0, toSy(0)); ctx.lineTo(w, toSy(0)); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(toSx(0), 0); ctx.lineTo(toSx(0), h); ctx.stroke();

    // The cubic curve
    const segments = sampleImplicitCurve(weierstrassF(a, b), X_MIN, X_MAX, Y_MIN, Y_MAX, 220);
    ctx.strokeStyle = smooth ? '#e879f9' : '#ef4444';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    for (const [p, q] of segments) {
      ctx.moveTo(toSx(p.x), toSy(p.y));
      ctx.lineTo(toSx(q.x), toSy(q.y));
    }
    ctx.stroke();

    // The line through the 3 real inflection points: it is vertical, x = x0,
    // because the third real inflection is the point at infinity (0:1:0).
    if (inflections.length > 0) {
      const x0 = inflections[0].x;
      const sx0 = toSx(x0);

      ctx.strokeStyle = '#f0abfc';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([6, 5]);
      ctx.beginPath();
      ctx.moveTo(sx0, 0);
      ctx.lineTo(sx0, h);
      ctx.stroke();
      ctx.setLineDash([]);

      // Arrowhead pointing "up to infinity"
      ctx.fillStyle = '#f0abfc';
      ctx.beginPath();
      ctx.moveTo(sx0, 4);
      ctx.lineTo(sx0 - 5, 14);
      ctx.lineTo(sx0 + 5, 14);
      ctx.closePath();
      ctx.fill();
      ctx.font = '11px monospace';
      ctx.textAlign = sx0 > w - 190 ? 'right' : 'left';
      ctx.fillText(
        '3rd real inflection: at infinity (0:1:0)',
        sx0 + (sx0 > w - 190 ? -10 : 10),
        18
      );
      ctx.textAlign = 'left';

      // Affine inflection markers
      for (const p of inflections) {
        const sx = toSx(p.x);
        const sy = toSy(p.y);
        ctx.beginPath();
        ctx.arc(sx, sy, 7, 0, Math.PI * 2);
        ctx.fillStyle = '#d946ef';
        ctx.fill();
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 2;
        ctx.stroke();
      }
    }

    // Label
    ctx.fillStyle = '#94a3b8';
    ctx.font = '12px monospace';
    ctx.fillText(`y² = x³ + (${a.toFixed(1)})x + (${b.toFixed(1)})`, 8, h - 12);

    if (!smooth) {
      ctx.fillStyle = '#ef4444';
      ctx.font = 'bold 12px monospace';
      ctx.fillText('SINGULAR (Δ = 0) — inflections undefined', 8, h - 30);
    }
  }, [a, b, smooth, inflections]);

  useEffect(() => {
    draw();
  }, [draw]);

  return (
    <div className={`space-y-4 ${className}`}>
      <div className="bg-primary/10 border border-primary/30 rounded-lg px-4 py-3 text-sm text-fuchsia-800 dark:text-fuchsia-200">
        <strong>You&apos;re seeing 3 of 9</strong> — every smooth cubic has exactly 9
        inflection points over the complex numbers, but only 3 can ever be real. Here they
        are: two on the curve, one at infinity — and the dashed line hits all 3.
      </div>

      <div className="flex flex-wrap gap-4 items-end">
        <div className="flex gap-2">
          {PRESETS.map((p) => (
            <ToggleButton
              pressed={a === p.a && b === p.b}
              onPressedChange={() => { setA(p.a); setB(p.b); }}
              key={p.name}
            >
              {p.name}
            </ToggleButton>
          ))}
        </div>
        <div className="flex-1 min-w-[140px]">
          <label className="block text-sm font-medium text-foreground/80 mb-1">
            a = {a.toFixed(2)}
          </label>
          <RangeInput
            min={-4}
            max={4}
            step={0.05}
            value={a}
            onChange={(e) => setA(Number(e.target.value))}
            className="w-full"
          />
        </div>
        <div className="flex-1 min-w-[140px]">
          <label className="block text-sm font-medium text-foreground/80 mb-1">
            b = {b.toFixed(2)}
          </label>
          <RangeInput
            min={-4}
            max={4}
            step={0.05}
            value={b}
            onChange={(e) => setB(Number(e.target.value))}
            className="w-full"
          />
        </div>
      </div>

      <canvas
        ref={canvasRef}
        width={640}
        height={480}
        className="w-full rounded-lg border border-border"
      />

      <div className="grid grid-cols-3 gap-3">
        <div className="bg-muted/50 rounded-md p-3 font-mono text-xs">
          <span className="text-gray-500">Real inflections:</span>{' '}
          <span className="text-module">
            {smooth ? `${inflections.length} affine + 1 at ∞` : '—'}
          </span>
        </div>
        <div className="bg-muted/50 rounded-md p-3 font-mono text-xs">
          <span className="text-gray-500">Line:</span>{' '}
          <span className="text-module">
            {inflections.length > 0 ? `x = ${inflections[0].x.toFixed(3)}` : '—'}
          </span>
        </div>
        <div className="bg-muted/50 rounded-md p-3 font-mono text-xs">
          <span className="text-gray-500">Δ =</span>{' '}
          <span className={smooth ? 'text-emerald-500' : 'text-red-500'}>
            {delta.toFixed(1)}
          </span>
        </div>
      </div>
    </div>
  );
}
