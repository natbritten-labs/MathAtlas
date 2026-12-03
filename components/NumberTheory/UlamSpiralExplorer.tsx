'use client';

import { useRef, useEffect, useMemo, useState } from 'react';
import { ulamSpiralPosition } from '@/lib/number-theory/visualization';
import {
  isPrime,
  isTwinPrime,
  isSophieGermainPrime,
} from '@/lib/number-theory/primes';
import { RangeInput } from '@/components/shared/DemoControls';

type ColorMode = 'all' | 'twin' | 'sophie';

const COLOR_MODES: { value: ColorMode; label: string }[] = [
  { value: 'all', label: 'All Primes' },
  { value: 'twin', label: 'Twin Primes' },
  { value: 'sophie', label: 'Sophie Germain' },
];

function shouldHighlight(n: number, mode: ColorMode): boolean {
  switch (mode) {
    case 'all':
      return isPrime(n);
    case 'twin':
      return isTwinPrime(n);
    case 'sophie':
      return isSophieGermainPrime(n);
  }
}

export function UlamSpiralExplorer() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [gridSize, setGridSize] = useState(51);
  const [colorMode, setColorMode] = useState<ColorMode>('all');

  const totalCells = gridSize * gridSize;
  const half = Math.floor(gridSize / 2);

  // Pre-compute highlighted set for the current grid size and mode
  const highlighted = useMemo(() => {
    const set = new Set<number>();
    for (let n = 2; n <= totalCells; n++) {
      if (shouldHighlight(n, colorMode)) {
        set.add(n);
      }
    }
    return set;
  }, [totalCells, colorMode]);

  // Draw on canvas whenever highlighted set or grid size changes
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    canvas.width = gridSize;
    canvas.height = gridSize;

    // Clear to dark background
    ctx.fillStyle = '#111827'; // gray-900
    ctx.fillRect(0, 0, gridSize, gridSize);

    const amberColor = '#f59e0b'; // amber-500
    const faintColor = 'rgba(255,255,255,0.06)';

    for (let n = 1; n <= totalCells; n++) {
      const { x, y } = ulamSpiralPosition(n);
      // Convert spiral coords (centered at 0,0) to canvas coords
      const cx = half + x;
      const cy = half - y; // flip y so up is negative in canvas

      if (cx < 0 || cx >= gridSize || cy < 0 || cy >= gridSize) continue;

      ctx.fillStyle = highlighted.has(n) ? amberColor : faintColor;
      ctx.fillRect(cx, cy, 1, 1);
    }
  }, [gridSize, totalCells, half, highlighted]);

  return (
    <div className="rounded-xl bg-white p-6 shadow dark:bg-gray-800">
      <h3 className="mb-4 text-lg font-semibold text-foreground">
        Ulam Spiral Explorer
      </h3>

      {/* Controls */}
      <div className="mb-4 flex flex-wrap items-center gap-4">
        <label className="flex items-center gap-2 text-sm text-foreground/80">
          Grid:
          <RangeInput
            min={21}
            max={101}
            step={2}
            value={gridSize}
            onChange={(e) => setGridSize(Number(e.target.value))}
            className="w-32"
          />
          <span className="w-16 tabular-nums">
            {gridSize}&times;{gridSize}
          </span>
        </label>

        <label className="flex items-center gap-2 text-sm text-foreground/80">
          Highlight:
          <select
            value={colorMode}
            onChange={(e) => setColorMode(e.target.value as ColorMode)}
            className="rounded border border-gray-300 bg-white px-2 py-1 text-sm dark:border-gray-600 dark:bg-gray-700"
          >
            {COLOR_MODES.map((m) => (
              <option key={m.value} value={m.value}>
                {m.label}
              </option>
            ))}
          </select>
        </label>
      </div>

      {/* Canvas */}
      <div className="flex justify-center">
        <canvas
          ref={canvasRef}
          className="rounded"
          style={{
            width: '100%',
            maxWidth: 500,
            aspectRatio: '1 / 1',
            imageRendering: 'pixelated',
          }}
        />
      </div>

      <p className="mt-3 text-center text-xs text-muted-foreground">
        Each dot is an integer spiraling outward from the center. Amber dots are
        primes — notice the diagonal alignments.
      </p>
    </div>
  );
}
