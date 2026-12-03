'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  LOSS_SURFACES,
  type LossSurfaceKey,
} from '@/lib/machine-learning/loss-surfaces';
import {
  gradientDescentStep,
  initState,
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
import { ActionButton, RangeInput, ToggleButton } from '@/components/shared/DemoControls';

const CANVAS_W = 560;
const CANVAS_H = 420;
const TRAIL_CAP = 600;

const SURFACE_PRESETS: { key: LossSurfaceKey; label: string; lr: number }[] = [
  { key: 'bowl', label: 'Elongated Bowl', lr: 0.06 },
  { key: 'rosenbrock', label: 'Rosenbrock', lr: 0.001 },
  { key: 'saddle', label: 'Saddle', lr: 0.05 },
  { key: 'himmelblau', label: 'Himmelblau', lr: 0.005 },
];

export function LossSurfaceExplorer({ className = '' }: { className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [surfaceKey, setSurfaceKey] = useState<LossSurfaceKey>('bowl');
  const surface = LOSS_SURFACES[surfaceKey];

  const [learningRate, setLearningRate] = useState(0.06);
  const [running, setRunning] = useState(false);
  const [state, setState] = useState<OptimizerState>(() => initState(surface.defaultStart));
  const [dragging, setDragging] = useState(false);

  const view = useMemo<Viewport>(
    () => ({ width: CANVAS_W, height: CANVAS_H, bounds: surface.bounds }),
    [surface]
  );

  // When surface changes, reset state and pick the recommended LR
  useEffect(() => {
    setState(initState(surface.defaultStart));
    const preset = SURFACE_PRESETS.find((p) => p.key === surfaceKey);
    if (preset) setLearningRate(preset.lr);
    setRunning(false);
  }, [surfaceKey, surface.defaultStart]);

  // Animation loop
  useEffect(() => {
    if (!running) return;
    let frame = 0;
    let id: number;
    const tick = () => {
      frame++;
      // Slow the loop slightly so users can see the trajectory form
      if (frame % 1 === 0) {
        setState((prev) => {
          const next = gradientDescentStep(surface, prev, { learningRate });
          // Diverged → stop
          if (
            !Number.isFinite(next.position[0]) ||
            !Number.isFinite(next.position[1]) ||
            Math.abs(next.position[0]) > 1e6
          ) {
            setRunning(false);
            return prev;
          }
          return trimTrail(next, TRAIL_CAP);
        });
      }
      id = requestAnimationFrame(tick);
    };
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }, [running, surface, learningRate]);

  // Render
  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    drawHeatmap(ctx, view, surface, 2);
    drawMinimum(ctx, view, surface.minimum);
    drawTrail(ctx, view, state.trail, '#facc15', 2);
    drawPoint(ctx, view, state.position, {
      color: '#fbbf24',
      ring: 'rgba(251,191,36,0.5)',
      radius: 6,
    });

    // Step counter overlay
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(8, 8, 170, 46);
    ctx.fillStyle = '#fff';
    ctx.font = '12px ui-monospace, monospace';
    ctx.fillText(`step:  ${state.trail.length - 1}`, 16, 24);
    const v = surface.value(state.position[0], state.position[1]);
    ctx.fillText(`f(x): ${v.toFixed(4)}`, 16, 42);
  }, [state, surface, view]);

  useEffect(() => {
    draw();
  }, [draw]);

  // Mouse interaction: drag the starting point
  const onPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.setPointerCapture(e.pointerId);
    const rect = canvas.getBoundingClientRect();
    const sx = ((e.clientX - rect.left) / rect.width) * CANVAS_W;
    const sy = ((e.clientY - rect.top) / rect.height) * CANVAS_H;
    const world = screenToWorld(view, sx, sy);
    setRunning(false);
    setState(initState(world));
    setDragging(true);
  };

  const onPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!dragging) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const sx = ((e.clientX - rect.left) / rect.width) * CANVAS_W;
    const sy = ((e.clientY - rect.top) / rect.height) * CANVAS_H;
    const world = screenToWorld(view, sx, sy);
    setState(initState(world));
  };

  const onPointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    canvasRef.current?.releasePointerCapture(e.pointerId);
    setDragging(false);
  };

  const reset = () => {
    setRunning(false);
    setState(initState(surface.defaultStart));
  };

  return (
    <div className={`bg-gray-900 rounded-xl p-4 border border-gray-800 ${className}`}>
      <div className="flex flex-wrap gap-2 mb-3">
        {SURFACE_PRESETS.map((p) => (
          <ToggleButton
            pressed={surfaceKey === p.key}
            onPressedChange={() => setSurfaceKey(p.key)}
            key={p.key}
          >
            {p.label}
          </ToggleButton>
        ))}
      </div>
      <p className="text-xs text-gray-400 mb-3 italic">{surface.description}</p>

      <canvas
        ref={canvasRef}
        width={CANVAS_W}
        height={CANVAS_H}
        className="w-full rounded-md cursor-crosshair touch-none select-none"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
      />

      <div className="mt-3 flex flex-wrap items-center gap-3">
        <ActionButton primary size="default" onClick={() => setRunning((r) => !r)}>
          {running ? 'Pause' : 'Run'}
        </ActionButton>
        <ActionButton onClick={reset} size="default">
          Reset
        </ActionButton>

        <label className="flex items-center gap-2 text-xs text-gray-300 ml-auto">
          <span className="font-mono">lr</span>
          <RangeInput
            min={-4}
            max={-0.3}
            step={0.05}
            value={Math.log10(learningRate)}
            onChange={(e) => setLearningRate(Math.pow(10, parseFloat(e.target.value)))}
            className="w-32"
          />
          <span className="font-mono w-16 text-right">{learningRate.toExponential(1)}</span>
        </label>
      </div>

      <p className="mt-3 text-xs text-gray-500 leading-relaxed">
        Click anywhere to set the starting point. Press <strong>Run</strong> to descend along the
        gradient. The dashed crosshair marks a known minimum (when one exists). Try setting the
        learning rate too high — gradient descent will overshoot or diverge.
      </p>
    </div>
  );
}
