'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  classifyCurvature,
  eigenvalues2,
  LOSS_SURFACES,
  type LossSurface,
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
  drawPoint,
  drawTrail,
  screenToWorld,
  worldToScreen,
  type Viewport,
} from '@/lib/machine-learning/render';
import { ActionButton, ToggleButton } from '@/components/shared/DemoControls';

const CANVAS_W = 560;
const CANVAS_H = 420;
const TRAIL_CAP = 400;

const SURFACES: { key: LossSurfaceKey; label: string; lr: number }[] = [
  { key: 'saddle', label: 'Saddle: x² − y²', lr: 0.04 },
  { key: 'rosenbrock', label: 'Rosenbrock', lr: 0.001 },
];

function curvatureBadge(c: ReturnType<typeof classifyCurvature>): { text: string; color: string } {
  switch (c) {
    case 'minimum':   return { text: 'local minimum',   color: 'bg-emerald-700 text-emerald-100' };
    case 'maximum':   return { text: 'local maximum',   color: 'bg-rose-700 text-rose-100' };
    case 'saddle':    return { text: 'saddle point',    color: 'bg-amber-700 text-amber-100' };
    case 'degenerate':return { text: 'degenerate',      color: 'bg-gray-700 text-gray-200' };
  }
}

export function SaddlePointExplorer({ className = '' }: { className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [surfaceKey, setSurfaceKey] = useState<LossSurfaceKey>('saddle');
  const surface: LossSurface = LOSS_SURFACES[surfaceKey];
  const cfg = SURFACES.find((s) => s.key === surfaceKey)!;

  const [state, setState] = useState<OptimizerState>(() => initState(surface.defaultStart));
  const [running, setRunning] = useState(false);

  const view = useMemo<Viewport>(
    () => ({ width: CANVAS_W, height: CANVAS_H, bounds: surface.bounds }),
    [surface]
  );

  useEffect(() => {
    setState(initState(surface.defaultStart));
    setRunning(false);
  }, [surfaceKey, surface.defaultStart]);

  // Animation
  useEffect(() => {
    if (!running) return;
    let id: number;
    const tick = () => {
      setState((prev) => {
        const next = gradientDescentStep(surface, prev, { learningRate: cfg.lr });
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
      id = requestAnimationFrame(tick);
    };
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }, [running, surface, cfg.lr]);

  // Hessian inspection at current position
  const h = surface.hessian(state.position[0], state.position[1]);
  const [l1, l2] = eigenvalues2(h);
  const klass = classifyCurvature(h);
  const badge = curvatureBadge(klass);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    drawHeatmap(ctx, view, surface, 2);

    // For the saddle, annotate the principal directions of the Hessian at origin
    if (surfaceKey === 'saddle') {
      const [cx, cy] = worldToScreen(view, 0, 0);
      ctx.strokeStyle = 'rgba(244,114,182,0.7)'; // unstable direction (eigenvalue < 0)
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.moveTo(cx, 0);
      ctx.lineTo(cx, view.height);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(96,165,250,0.7)'; // stable direction (eigenvalue > 0)
      ctx.beginPath();
      ctx.moveTo(0, cy);
      ctx.lineTo(view.width, cy);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = '#fff';
      ctx.font = '11px ui-monospace, monospace';
      ctx.fillText('stable axis (λ > 0)', 8, cy - 6);
      ctx.fillText('unstable axis (λ < 0)', cx + 8, 16);
    }

    drawTrail(ctx, view, state.trail, '#facc15', 2);
    drawPoint(ctx, view, state.position, {
      color: '#fbbf24',
      ring: 'rgba(251,191,36,0.5)',
      radius: 6,
    });
  }, [state, surface, view, surfaceKey]);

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
    setRunning(false);
    setState(initState(world));
  };

  return (
    <div className={`bg-gray-900 rounded-xl p-4 border border-gray-800 ${className}`}>
      <div className="flex flex-wrap gap-2 mb-3">
        {SURFACES.map((s) => (
          <ToggleButton
            pressed={surfaceKey === s.key}
            onPressedChange={() => setSurfaceKey(s.key)}
            key={s.key}
          >
            {s.label}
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
          {running ? 'Pause' : 'Run'}
        </ActionButton>
        <ActionButton
          onClick={() => { setRunning(false); setState(initState(surface.defaultStart)); }}
          size="default"
        >
          Reset
        </ActionButton>
      </div>

      <div className="mt-4 bg-gray-800 rounded-md p-3 text-xs">
        <div className="flex items-center gap-2 mb-2">
          <span className="text-gray-400">at point:</span>
          <span className="font-mono text-gray-200">
            ({state.position[0].toFixed(2)}, {state.position[1].toFixed(2)})
          </span>
          <span className={`ml-auto px-2 py-0.5 rounded text-[10px] uppercase tracking-wide ${badge.color}`}>
            {badge.text}
          </span>
        </div>
        <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-gray-300 font-mono">
          <span>Hessian eigenvalues:</span>
          <span>λ₁ = {l1.toFixed(3)}, λ₂ = {l2.toFixed(3)}</span>
          <span>trace H:</span>
          <span>{(l1 + l2).toFixed(3)}</span>
          <span>det H:</span>
          <span>{(l1 * l2).toFixed(3)}</span>
        </div>
      </div>

      <p className="mt-3 text-xs text-gray-500 leading-relaxed">
        The signs of the Hessian&apos;s eigenvalues classify the local geometry.
        On the saddle x² − y², λ₁ = +2 and λ₂ = −2: gradient descent gets attracted along the
        x-axis but pushed away along the y-axis. Drop the ball <em>exactly</em> on the saddle
        point — gradient descent never moves. Drop it slightly off-axis and it slides away.
      </p>
    </div>
  );
}
