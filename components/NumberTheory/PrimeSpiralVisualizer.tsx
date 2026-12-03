'use client';

import React, { useState, useMemo, useRef, useEffect } from 'react';
import { sieveOfEratosthenes } from '@/lib/number-theory/primes';
import { sacksSpiral } from '@/lib/number-theory/visualization';
import { RangeInput } from '@/components/shared/DemoControls';

type SpiralType = 'sacks' | 'archimedes';

export function PrimeSpiralVisualizer() {
  const [spiralType, setSpiralType] = useState<SpiralType>('sacks');
  const [range, setRange] = useState(2000);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const primeSet = useMemo(() => new Set(sieveOfEratosthenes(range)), [range]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;
    const cx = w / 2;
    const cy = h / 2;

    ctx.fillStyle = getComputedStyle(canvas).getPropertyValue('color').includes('255') ? '#1f2937' : '#ffffff';
    ctx.fillRect(0, 0, w, h);

    const maxR = Math.sqrt(range);
    const scale = Math.min(w, h) / (maxR * 2.4);

    for (let n = 2; n <= range; n++) {
      const isPrime = primeSet.has(n);
      let x: number, y: number;

      if (spiralType === 'sacks') {
        const pos = sacksSpiral(n);
        x = cx + pos.x * scale;
        y = cy - pos.y * scale;
      } else {
        // Archimedes spiral: theta proportional to n
        const theta = n * 0.1;
        const r = theta * 0.5 * scale * 0.15;
        x = cx + r * Math.cos(theta);
        y = cy - r * Math.sin(theta);
      }

      if (isPrime) {
        ctx.fillStyle = '#f59e0b';
        ctx.beginPath();
        ctx.arc(x, y, 1.5, 0, 2 * Math.PI);
        ctx.fill();
      } else {
        ctx.fillStyle = 'rgba(156, 163, 175, 0.15)';
        ctx.beginPath();
        ctx.arc(x, y, 0.8, 0, 2 * Math.PI);
        ctx.fill();
      }
    }
  }, [range, spiralType, primeSet]);

  return (
    <div className="bg-card rounded-xl shadow-md p-6 space-y-4">
      <div className="flex flex-wrap gap-4 items-center">
        <select
          value={spiralType}
          onChange={(e) => setSpiralType(e.target.value as SpiralType)}
          className="px-3 py-1.5 text-sm border border-border rounded-lg bg-white dark:bg-gray-700 text-foreground"
        >
          <option value="sacks">Sacks Spiral</option>
          <option value="archimedes">Archimedes Spiral</option>
        </select>
        <label className="flex items-center gap-2 text-sm text-foreground/80">
          Points: {range}
          <RangeInput min={500} max={10000} step={500} value={range} onChange={(e) => setRange(Number(e.target.value))} className="w-32" />
        </label>
      </div>

      <div className="flex justify-center">
        <canvas
          ref={canvasRef}
          width={500}
          height={500}
          className="w-full max-w-[500px] rounded-lg border border-border text-foreground"
        />
      </div>

      <p className="text-xs text-muted-foreground text-center">
        {spiralType === 'sacks'
          ? 'Sacks spiral: integer n placed at angle 2π√n, radius √n. Primes form striking radial lines.'
          : 'Archimedes spiral: integers placed along a uniformly expanding spiral. Prime clusters appear as radial arcs.'}
      </p>
    </div>
  );
}
