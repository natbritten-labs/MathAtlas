'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { enumerateFiniteField } from '@/lib/algebraic-geometry/elliptic-curves';
import { RangeInput } from '@/components/shared/DemoControls';

export function FiniteFieldElliptic({ className = '' }: { className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);

  const [prime, setPrime] = useState(23);
  const [a, setA] = useState(-1);
  const [b, setB] = useState(1);

  const points = enumerateFiniteField(a, b, prime);
  // +1 for point at infinity
  const groupOrder = points.length + 1;

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = canvas.width, h = canvas.height;
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, w, h);

    const padding = 40;
    const plotW = w - 2 * padding;
    const plotH = h - 2 * padding;

    const toSx = (x: number) => padding + (x / (prime - 1)) * plotW;
    const toSy = (y: number) => h - padding - (y / (prime - 1)) * plotH;

    // Grid dots
    ctx.fillStyle = '#1a1a2e';
    for (let x = 0; x < prime; x++) {
      for (let y = 0; y < prime; y++) {
        ctx.beginPath();
        ctx.arc(toSx(x), toSy(y), 1, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Axis labels
    ctx.fillStyle = '#475569';
    ctx.font = '10px monospace';
    for (let x = 0; x < prime; x += Math.max(1, Math.floor(prime / 10))) {
      ctx.fillText(String(x), toSx(x) - 4, h - padding + 16);
    }
    for (let y = 0; y < prime; y += Math.max(1, Math.floor(prime / 10))) {
      ctx.fillText(String(y), padding - 24, toSy(y) + 4);
    }

    // Points on the curve
    for (const p of points) {
      const sx = toSx(p.x);
      const sy = toSy(p.y);

      // Glow
      const gradient = ctx.createRadialGradient(sx, sy, 0, sx, sy, 10);
      gradient.addColorStop(0, '#8b5cf680');
      gradient.addColorStop(1, '#8b5cf600');
      ctx.fillStyle = gradient;
      ctx.beginPath();
      ctx.arc(sx, sy, 10, 0, Math.PI * 2);
      ctx.fill();

      // Point
      ctx.beginPath();
      ctx.arc(sx, sy, 4, 0, Math.PI * 2);
      ctx.fillStyle = '#8b5cf6';
      ctx.fill();
    }

    // Labels
    ctx.fillStyle = '#94a3b8';
    ctx.font = '12px monospace';
    ctx.fillText(`E(𝔽${prime}): y² ≡ x³ + (${a})x + (${b})  mod ${prime}`, padding, 24);
    ctx.fillText(`|E(𝔽${prime})| = ${groupOrder}  (including O)`, padding, 42);
  }, [prime, a, b, points, groupOrder]);

  useEffect(() => {
    const render = () => {
      draw();
      animRef.current = requestAnimationFrame(render);
    };
    render();
    return () => cancelAnimationFrame(animRef.current);
  }, [draw]);

  const primes = [7, 11, 13, 17, 19, 23, 29, 31, 37, 41];

  return (
    <div className={`space-y-4 ${className}`}>
      <div className="flex flex-wrap gap-4 items-end">
        <div className="flex-1 min-w-[120px]">
          <label className="block text-sm font-medium text-foreground/80 mb-1">
            Prime p
          </label>
          <select value={prime} onChange={(e) => setPrime(Number(e.target.value))}
            className="w-full px-3 py-2 bg-card border border-border rounded-md shadow-sm focus:ring-violet-500 text-sm">
            {primes.map(p => <option key={p} value={p}>{p}</option>)}
          </select>
        </div>
        <div className="flex-1 min-w-[100px]">
          <label className="block text-sm font-medium text-foreground/80 mb-1">
            a = {a}
          </label>
          <RangeInput
            min={-5}
            max={5}
            step={1}
            value={a}
            onChange={(e) => setA(Number(e.target.value))}
            className="w-full"
          />
        </div>
        <div className="flex-1 min-w-[100px]">
          <label className="block text-sm font-medium text-foreground/80 mb-1">
            b = {b}
          </label>
          <RangeInput
            min={-5}
            max={5}
            step={1}
            value={b}
            onChange={(e) => setB(Number(e.target.value))}
            className="w-full"
          />
        </div>
      </div>

      <canvas ref={canvasRef} width={500} height={500}
        className="w-full rounded-lg border border-border" />

      <div className="bg-muted/50 rounded-md p-3 text-xs text-muted-foreground">
        Each glowing point (x, y) satisfies y² ≡ x³ + ax + b (mod p). The group order |E(𝔽<sub>p</sub>)|
        is bounded by Hasse&apos;s theorem: |p + 1 - |E|| ≤ 2√p ≈ {(2 * Math.sqrt(prime)).toFixed(1)}.
      </div>
    </div>
  );
}
