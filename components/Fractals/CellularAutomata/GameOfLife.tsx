'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { ActionButton, RangeInput } from '@/components/shared/DemoControls';
import { getCanvasPoint } from '@/lib/canvas-pointer';
import { useSinglePointerDrag } from '@/hooks/useSinglePointerDrag';
import { cancelStroke, paintCell, startStroke, type PaintStroke } from '@/lib/fractals/paint-stroke';

interface GameOfLifeProps {
  initialPattern?: 'random' | 'glider' | 'gliderGun' | 'pulsar' | 'clear';
}

// Famous patterns
const PATTERNS = {
  glider: [
    [0, 1, 0],
    [0, 0, 1],
    [1, 1, 1],
  ],
  gliderGun: [
    // Gosper's Glider Gun - produces gliders infinitely
    [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,0,0,0,0,0,0,0,0,0,0,0],
    [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,0,1,0,0,0,0,0,0,0,0,0,0,0],
    [0,0,0,0,0,0,0,0,0,0,0,0,1,1,0,0,0,0,0,0,1,1,0,0,0,0,0,0,0,0,0,0,0,0,1,1],
    [0,0,0,0,0,0,0,0,0,0,0,1,0,0,0,1,0,0,0,0,1,1,0,0,0,0,0,0,0,0,0,0,0,0,1,1],
    [1,1,0,0,0,0,0,0,0,0,1,0,0,0,0,0,1,0,0,0,1,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0],
    [1,1,0,0,0,0,0,0,0,0,1,0,0,0,1,0,1,1,0,0,0,0,1,0,1,0,0,0,0,0,0,0,0,0,0,0],
    [0,0,0,0,0,0,0,0,0,0,1,0,0,0,0,0,1,0,0,0,0,0,0,0,1,0,0,0,0,0,0,0,0,0,0,0],
    [0,0,0,0,0,0,0,0,0,0,0,1,0,0,0,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],
    [0,0,0,0,0,0,0,0,0,0,0,0,1,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],
  ],
  pulsar: [
    [0,0,1,1,1,0,0,0,1,1,1,0,0],
    [0,0,0,0,0,0,0,0,0,0,0,0,0],
    [1,0,0,0,0,1,0,1,0,0,0,0,1],
    [1,0,0,0,0,1,0,1,0,0,0,0,1],
    [1,0,0,0,0,1,0,1,0,0,0,0,1],
    [0,0,1,1,1,0,0,0,1,1,1,0,0],
    [0,0,0,0,0,0,0,0,0,0,0,0,0],
    [0,0,1,1,1,0,0,0,1,1,1,0,0],
    [1,0,0,0,0,1,0,1,0,0,0,0,1],
    [1,0,0,0,0,1,0,1,0,0,0,0,1],
    [1,0,0,0,0,1,0,1,0,0,0,0,1],
    [0,0,0,0,0,0,0,0,0,0,0,0,0],
    [0,0,1,1,1,0,0,0,1,1,1,0,0],
  ],
};

export function GameOfLife({ initialPattern = 'random' }: GameOfLifeProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const gridWidth = 120;
  const gridHeight = 80;
  const cellSize = 6;

  const [grid, setGrid] = useState<boolean[][]>(() => {
    const g = Array.from({ length: gridHeight }, () =>
      Array.from({ length: gridWidth }, () => false)
    );
    return g;
  });

  const [isRunning, setIsRunning] = useState(false);
  const [generation, setGeneration] = useState(0);
  const [speed, setSpeed] = useState(100);

  const width = gridWidth * cellSize;
  const height = gridHeight * cellSize;

  // Initialize with pattern
  const loadPattern = useCallback((patternName: string) => {
    const newGrid = Array.from({ length: gridHeight }, () =>
      Array.from({ length: gridWidth }, () => false)
    );

    if (patternName === 'random') {
      for (let y = 0; y < gridHeight; y++) {
        for (let x = 0; x < gridWidth; x++) {
          newGrid[y][x] = Math.random() < 0.3;
        }
      }
    } else if (patternName === 'clear') {
      // Already all false
    } else {
      const pattern = PATTERNS[patternName as keyof typeof PATTERNS];
      if (pattern) {
        const offsetY = Math.floor((gridHeight - pattern.length) / 2);
        const offsetX = Math.floor((gridWidth - pattern[0].length) / 2);
        for (let y = 0; y < pattern.length; y++) {
          for (let x = 0; x < pattern[y].length; x++) {
            if (offsetY + y >= 0 && offsetY + y < gridHeight &&
                offsetX + x >= 0 && offsetX + x < gridWidth) {
              newGrid[offsetY + y][offsetX + x] = pattern[y][x] === 1;
            }
          }
        }
      }
    }

    setGrid(newGrid);
    setGeneration(0);
  }, []);

  useEffect(() => {
    loadPattern(initialPattern);
  }, [initialPattern, loadPattern]);

  // Count neighbors
  const countNeighbors = useCallback((g: boolean[][], x: number, y: number): number => {
    let count = 0;
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        if (dx === 0 && dy === 0) continue;
        const ny = (y + dy + gridHeight) % gridHeight;
        const nx = (x + dx + gridWidth) % gridWidth;
        if (g[ny][nx]) count++;
      }
    }
    return count;
  }, []);

  // Step simulation
  const step = useCallback(() => {
    setGrid((prevGrid) => {
      const newGrid = prevGrid.map((row) => [...row]);
      for (let y = 0; y < gridHeight; y++) {
        for (let x = 0; x < gridWidth; x++) {
          const neighbors = countNeighbors(prevGrid, x, y);
          const alive = prevGrid[y][x];

          if (alive) {
            // Rule: Live cell dies with < 2 or > 3 neighbors
            newGrid[y][x] = neighbors === 2 || neighbors === 3;
          } else {
            // Rule: Dead cell becomes alive with exactly 3 neighbors
            newGrid[y][x] = neighbors === 3;
          }
        }
      }
      return newGrid;
    });
    setGeneration((g) => g + 1);
  }, [countNeighbors]);

  // Animation loop
  useEffect(() => {
    if (!isRunning) return;

    const interval = setInterval(step, speed);
    return () => clearInterval(interval);
  }, [isRunning, speed, step]);

  // Render
  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!ctx) return;

    // Background
    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, width, height);

    // Grid lines (very subtle)
    ctx.strokeStyle = '#1a1a2a';
    ctx.lineWidth = 0.5;
    for (let x = 0; x <= width; x += cellSize) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
      ctx.stroke();
    }
    for (let y = 0; y <= height; y += cellSize) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
      ctx.stroke();
    }

    // Cells
    for (let y = 0; y < gridHeight; y++) {
      for (let x = 0; x < gridWidth; x++) {
        if (grid[y][x]) {
          ctx.fillStyle = '#10b981';
          ctx.fillRect(x * cellSize + 1, y * cellSize + 1, cellSize - 2, cellSize - 2);
        }
      }
    }
  }, [grid, width, height]);

  // Drawing: one pointer paints cells to life. A pinch (second finger, or the
  // browser cancelling the pointer) takes back only what the stroke painted,
  // and only if no tick or button has changed the grid since.
  const paintAt = (e: React.PointerEvent<HTMLCanvasElement>, stroke: PaintStroke) => {
    const point = getCanvasPoint(e, e.currentTarget);
    const x = Math.floor(point.x / cellSize);
    const y = Math.floor(point.y / cellSize);
    if (x >= 0 && x < gridWidth && y >= 0 && y < gridHeight) {
      setGrid((prev) => paintCell(prev, x, y, stroke));
    }
  };

  const paint = useSinglePointerDrag({
    onStart: (e) => {
      const stroke = startStroke();
      paintAt(e, stroke);
      return stroke;
    },
    onMove: paintAt,
    onCancel: (stroke) => setGrid((prev) => cancelStroke(prev, stroke)),
  });

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      <canvas
        ref={canvasRef}
        width={width}
        height={height}
        className="w-full cursor-crosshair"
        // One finger draws instead of scrolling; two fingers still pinch-zoom the page.
        style={{ maxWidth: width, touchAction: 'pinch-zoom' }}
        {...paint}
      />

      <div className="p-4 border-t border-border space-y-4">
        {/* Stats */}
        <div className="flex gap-4 text-sm font-mono">
          <span className="text-muted-foreground">
            Generation: {generation}
          </span>
          <span className="text-muted-foreground">
            Population: {grid.flat().filter(Boolean).length}
          </span>
        </div>

        {/* Controls */}
        <div className="flex flex-wrap items-center gap-3">
          <ActionButton
            primary
            tone={isRunning ? 'rose' : 'emerald'}
            size="default"
            onClick={() => setIsRunning(!isRunning)}
          >
            {isRunning ? 'Pause' : 'Play'}
          </ActionButton>

          <ActionButton onClick={step} size="default" disabled={isRunning}>
            Step
          </ActionButton>

          <div className="flex items-center gap-2">
            <label className="text-sm text-muted-foreground">Speed:</label>
            <RangeInput
              min={20}
              max={500}
              value={500 - speed + 20}
              onChange={(e) => setSpeed(500 - Number(e.target.value) + 20)}
              className="w-24"
            />
          </div>
        </div>

        {/* Pattern selector */}
        <div>
          <label className="block text-sm font-medium text-foreground/80 mb-2">
            Load Pattern
          </label>
          <div className="flex flex-wrap gap-2">
            {['random', 'glider', 'gliderGun', 'pulsar', 'clear'].map((p) => (
              <ActionButton
                onClick={() => {
                  setIsRunning(false);
                  loadPattern(p);
                }}
                size="default"
                key={p}
              >
                {p === 'gliderGun' ? 'Glider Gun' : p}
              </ActionButton>
            ))}
          </div>
        </div>

        <p className="text-sm text-muted-foreground">
          <strong>Click and drag</strong> to draw cells. The Glider Gun produces
          a stream of gliders forever - one of the most famous patterns!
        </p>
      </div>
    </div>
  );
}
