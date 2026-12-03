'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  LOSS_SURFACES,
} from '@/lib/machine-learning/loss-surfaces';
import {
  gradientDescentStep,
  initState,
  sgdStep,
  trimTrail,
  type OptimizerState,
} from '@/lib/machine-learning/optimizers';
import {
  drawHeatmap,
  drawMinimum,
  drawPoint,
  drawTrail,
  screenToWorld,
  type Viewport,
} from '@/lib/machine-learning/render';
import { ActionButton, RangeInput } from '@/components/shared/DemoControls';

const CANVAS_W = 560;
const CANVAS_H = 420;
const TRAIL_CAP = 800;

export function SGDNoise({ className = '' }: { className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const surface = LOSS_SURFACES.himmelblau;

  const [start, setStart] = useState<[number, number]>([0, 0]);
  const [noise, setNoise] = useState(2.0);
  const [running, setRunning] = useState(false);

  const [gd, setGd] = useState<OptimizerState>(() => initState(start));
  const [sgd, setSgd] = useState<OptimizerState>(() => initState(start));

  const view = useMemo<Viewport>(
    () => ({ width: CANVAS_W, height: CANVAS_H, bounds: surface.bounds }),
    [surface]
  );

  // Reset both runs when start changes
  useEffect(() => {
    setGd(initState(start));
    setSgd(initState(start));
    setRunning(false);
  }, [start]);

  // Animation
  useEffect(() => {
    if (!running) return;
    let id: number;
    const tick = () => {
      setGd((prev) => {
        const next = gradientDescentStep(surface, prev, { learningRate: 0.005 });
        return Number.isFinite(next.position[0]) ? trimTrail(next, TRAIL_CAP) : prev;
      });
      setSgd((prev) => {
        const next = sgdStep(surface, prev, { learningRate: 0.005, noise });
        return Number.isFinite(next.position[0]) ? trimTrail(next, TRAIL_CAP) : prev;
      });
      id = requestAnimationFrame(tick);
    };
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }, [running, surface, noise]);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    drawHeatmap(ctx, view, surface, 2);

    // Mark all four Himmelblau minima for reference
    const minima: [number, number][] = [
      [3.0, 2.0],
      [-2.805118, 3.131312],
      [-3.779310, -3.283186],
      [3.584428, -1.848126],
    ];
    for (const m of minima) drawMinimum(ctx, view, m);

    drawTrail(ctx, view, gd.trail, '#fbbf24', 2);
    drawTrail(ctx, view, sgd.trail, '#60a5fa', 1.5);
    drawPoint(ctx, view, gd.position,  { color: '#fbbf24', ring: 'rgba(251,191,36,0.5)', radius: 6 });
    drawPoint(ctx, view, sgd.position, { color: '#60a5fa', ring: 'rgba(96,165,250,0.5)', radius: 6 });
  }, [gd, sgd, surface, view]);

  useEffect(() => {
    draw();
  }, [draw]);

  const onPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.setPointerCapture(e.pointerId);
    const rect = canvas.getBoundingClientRect();
    const sx = ((e.clientX - rect.left) / rect.width) * CANVAS_W;
    const sy = ((e.clientY - rect.top) / rect.height) * CANVAS_H;
    const world = screenToWorld(view, sx, sy);
    setStart([world[0], world[1]]);
  };

  return (
    <div className={`bg-gray-900 rounded-xl p-4 border border-gray-800 ${className}`}>
      <p className="text-xs text-gray-400 mb-3 italic">
        Himmelblau&apos;s function: four global minima of equal depth. Click anywhere to relocate
        the start.
      </p>

      <canvas
        ref={canvasRef}
        width={CANVAS_W}
        height={CANVAS_H}
        className="w-full rounded-md cursor-crosshair touch-none select-none"
        onPointerDown={onPointerDown}
      />

      <div className="mt-3 flex flex-wrap items-center gap-3">
        <ActionButton primary size="default" onClick={() => setRunning((r) => !r)}>
          {running ? 'Pause' : 'Run'}
        </ActionButton>
        <ActionButton
          onClick={() => { setRunning(false); setGd(initState(start)); setSgd(initState(start)); }}
          size="default"
        >
          Reset
        </ActionButton>
        <label className="flex items-center gap-2 text-xs text-gray-300 ml-auto">
          <span className="font-mono">noise σ</span>
          <RangeInput
            min={0}
            max={6}
            step={0.1}
            value={noise}
            onChange={(e) => setNoise(parseFloat(e.target.value))}
            className="w-32"
          />
          <span className="font-mono w-10 text-right">{noise.toFixed(1)}</span>
        </label>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-3 text-xs">
        <div className="flex items-center gap-2 bg-gray-800 rounded-md px-3 py-2">
          <span className="w-3 h-3 rounded-full bg-amber-400" />
          <span className="text-gray-200">batch GD (clean gradient)</span>
          <span className="ml-auto font-mono text-gray-400">
            {surface.value(gd.position[0], gd.position[1]).toFixed(2)}
          </span>
        </div>
        <div className="flex items-center gap-2 bg-gray-800 rounded-md px-3 py-2">
          <span className="w-3 h-3 rounded-full bg-blue-400" />
          <span className="text-gray-200">SGD (noisy gradient)</span>
          <span className="ml-auto font-mono text-gray-400">
            {surface.value(sgd.position[0], sgd.position[1]).toFixed(2)}
          </span>
        </div>
      </div>

      <p className="mt-3 text-xs text-gray-500 leading-relaxed">
        Batch gradient descent commits to whichever minimum its initial gradient points toward.
        Stochastic gradient descent jitters along the way — and that jitter can carry it across
        ridges into a different basin entirely. Crank the noise slider up and watch SGD wander.
      </p>
    </div>
  );
}
