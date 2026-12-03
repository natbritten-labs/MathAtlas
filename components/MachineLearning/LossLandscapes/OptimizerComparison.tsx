'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  LOSS_SURFACES,
  type LossSurfaceKey,
} from '@/lib/machine-learning/loss-surfaces';
import {
  gradientDescentStep,
  initState,
  momentumStep,
  newtonStep,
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
import { ActionButton, ToggleButton } from '@/components/shared/DemoControls';

const CANVAS_W = 560;
const CANVAS_H = 420;
const TRAIL_CAP = 800;

const SURFACE_OPTIONS: {
  key: LossSurfaceKey;
  label: string;
  gd: number;
  momentum: number;
  newton: number;
}[] = [
  { key: 'bowl', label: 'Elongated Bowl', gd: 0.06, momentum: 0.06, newton: 1.0 },
  { key: 'rosenbrock', label: 'Rosenbrock', gd: 0.001, momentum: 0.0008, newton: 0.5 },
  { key: 'himmelblau', label: 'Himmelblau', gd: 0.005, momentum: 0.004, newton: 0.5 },
];

interface OptimizerTrack {
  name: string;
  color: string;
  state: OptimizerState;
}

export function OptimizerComparison({ className = '' }: { className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [surfaceKey, setSurfaceKey] = useState<LossSurfaceKey>('bowl');
  const surface = LOSS_SURFACES[surfaceKey];
  const cfg = SURFACE_OPTIONS.find((o) => o.key === surfaceKey)!;

  const [start, setStart] = useState<[number, number]>(surface.defaultStart);
  const [tracks, setTracks] = useState<OptimizerTrack[]>(() => buildTracks(start));
  const [running, setRunning] = useState(false);

  const view = useMemo<Viewport>(
    () => ({ width: CANVAS_W, height: CANVAS_H, bounds: surface.bounds }),
    [surface]
  );

  function buildTracks(s: [number, number]): OptimizerTrack[] {
    return [
      { name: 'Gradient Descent', color: '#fbbf24', state: initState(s) },
      { name: 'Momentum',         color: '#60a5fa', state: initState(s) },
      { name: "Newton's Method",  color: '#f472b6', state: initState(s) },
    ];
  }

  // Reset when surface or start changes
  useEffect(() => {
    setTracks(buildTracks(start));
    setRunning(false);
  }, [surfaceKey, start]);

  // When surface changes, also reset start to its default
  useEffect(() => {
    setStart(surface.defaultStart);
  }, [surface.defaultStart]);

  // Animation
  useEffect(() => {
    if (!running) return;
    let id: number;
    const tick = () => {
      setTracks((prev) => prev.map((t) => {
        let next: OptimizerState;
        if (t.name === 'Gradient Descent') {
          next = gradientDescentStep(surface, t.state, { learningRate: cfg.gd });
        } else if (t.name === 'Momentum') {
          next = momentumStep(surface, t.state, { learningRate: cfg.momentum, beta: 0.9 });
        } else {
          next = newtonStep(surface, t.state, {
            damping: cfg.newton,
            fallbackLearningRate: cfg.gd,
          });
        }
        if (
          !Number.isFinite(next.position[0]) ||
          !Number.isFinite(next.position[1]) ||
          Math.abs(next.position[0]) > 1e6
        ) {
          return t;
        }
        return { ...t, state: trimTrail(next, TRAIL_CAP) };
      }));
      id = requestAnimationFrame(tick);
    };
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }, [running, surface, cfg]);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    drawHeatmap(ctx, view, surface, 2);
    drawMinimum(ctx, view, surface.minimum);

    for (const t of tracks) {
      drawTrail(ctx, view, t.state.trail, t.color, 2);
    }
    for (const t of tracks) {
      drawPoint(ctx, view, t.state.position, {
        color: t.color,
        ring: t.color + '80',
        radius: 5,
      });
    }
  }, [tracks, surface, view]);

  useEffect(() => {
    draw();
  }, [draw]);

  // Drag start
  const onPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.setPointerCapture(e.pointerId);
    const rect = canvas.getBoundingClientRect();
    const sx = ((e.clientX - rect.left) / rect.width) * CANVAS_W;
    const sy = ((e.clientY - rect.top) / rect.height) * CANVAS_H;
    const world = screenToWorld(view, sx, sy);
    setRunning(false);
    setStart([world[0], world[1]]);
  };

  return (
    <div className={`bg-gray-900 rounded-xl p-4 border border-gray-800 ${className}`}>
      <div className="flex flex-wrap gap-2 mb-3">
        {SURFACE_OPTIONS.map((p) => (
          <ToggleButton
            pressed={surfaceKey === p.key}
            onPressedChange={() => setSurfaceKey(p.key)}
            key={p.key}
          >
            {p.label}
          </ToggleButton>
        ))}
      </div>

      <canvas
        ref={canvasRef}
        width={CANVAS_W}
        height={CANVAS_H}
        className="w-full rounded-md cursor-crosshair touch-none select-none"
        onPointerDown={onPointerDown}
      />

      <div className="mt-3 flex flex-wrap items-center gap-3">
        <ActionButton primary size="default" onClick={() => setRunning((r) => !r)}>
          {running ? 'Pause' : 'Race'}
        </ActionButton>
        <ActionButton
          onClick={() => { setRunning(false); setTracks(buildTracks(start)); }}
          size="default"
        >
          Reset
        </ActionButton>
      </div>

      <div className="mt-4 grid grid-cols-1 md:grid-cols-3 gap-2 text-xs">
        {tracks.map((t) => {
          const v = surface.value(t.state.position[0], t.state.position[1]);
          return (
            <div
              key={t.name}
              className="flex items-center gap-2 bg-gray-800 rounded-md px-3 py-2"
            >
              <span className="w-3 h-3 rounded-full" style={{ background: t.color }} />
              <span className="font-medium text-gray-200">{t.name}</span>
              <span className="ml-auto font-mono text-gray-400">
                {Number.isFinite(v) ? v.toFixed(3) : '—'}
              </span>
            </div>
          );
        })}
      </div>

      <p className="mt-3 text-xs text-gray-500 leading-relaxed">
        Same surface, same starting point, three optimizers. Gradient descent zig-zags down narrow
        valleys; momentum carries velocity through the bends; Newton&apos;s method uses the Hessian to
        jump straight toward the minimum. Click the canvas to relocate the starting point.
      </p>
    </div>
  );
}
