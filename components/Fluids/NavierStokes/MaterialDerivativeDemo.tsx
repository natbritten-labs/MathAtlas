'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { Play, Pause, RotateCcw } from 'lucide-react';
import { ActionButton, RangeInput } from '@/components/shared/DemoControls';

const WIDTH = 700;
const HEIGHT = 400;

// Nozzle geometry
const NOZZLE_TOP = 0.15;
const NOZZLE_BOT = 0.85;
const THROAT_TOP = 0.35;
const THROAT_BOT = 0.65;
const THROAT_X = 0.5;
const NOZZLE_WIDTH = 0.15;

/**
 * Demonstrates the difference between partial derivative (Eulerian)
 * and material derivative (Lagrangian) in a converging-diverging nozzle flow.
 */
export function MaterialDerivativeDemo() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const timeRef = useRef(0);

  const [isPlaying, setIsPlaying] = useState(true);
  const [speed, setSpeed] = useState(1);
  const [parcelX, setParcelX] = useState(0.08);
  const [parcelY, setParcelY] = useState(0.5);

  const parcelRef = useRef({ x: 0.08, y: 0.5 });

  // Nozzle half-width at position x
  const nozzleHalfWidth = useCallback((x: number): number => {
    const dist = Math.abs(x - THROAT_X);
    const sigma = NOZZLE_WIDTH;
    const minHW = (THROAT_BOT - THROAT_TOP) / 2;
    const maxHW = (NOZZLE_BOT - NOZZLE_TOP) / 2;
    const hw = minHW + (maxHW - minHW) * (1 - Math.exp(-dist * dist / (sigma * sigma)));
    return hw;
  }, []);

  // Velocity field: flow accelerating through a nozzle
  // By continuity, u is inversely proportional to cross-section area
  const velocityField = useCallback((x: number, _y: number): [number, number] => {
    const hw = nozzleHalfWidth(x);
    const refHw = nozzleHalfWidth(0);
    const u = 0.3 * (refHw / hw); // faster in throat
    const v = 0; // simplified: no vertical component for clarity
    return [u, v];
  }, [nozzleHalfWidth]);

  // Partial time derivative at a fixed point (Eulerian)
  // For a steady flow, dv/dt = 0 at every fixed point
  const partialDerivative = useCallback((_x: number, _y: number): [number, number] => {
    // Steady flow: partial derivative is zero
    return [0, 0];
  }, []);

  // Material derivative: Dv/Dt = dv/dt + (v dot nabla)v
  const materialDerivative = useCallback((x: number, y: number): [number, number] => {
    const eps = 0.005;
    const [u, v] = velocityField(x, y);

    // Compute spatial gradients of u-component
    const uRight = velocityField(x + eps, y)[0];
    const uLeft = velocityField(x - eps, y)[0];
    const dudx = (uRight - uLeft) / (2 * eps);

    const uUp = velocityField(x, y + eps)[0];
    const uDown = velocityField(x, y - eps)[0];
    const dudy = (uUp - uDown) / (2 * eps);

    // Compute spatial gradients of v-component
    const vRight = velocityField(x + eps, y)[1];
    const vLeft = velocityField(x - eps, y)[1];
    const dvdx = (vRight - vLeft) / (2 * eps);

    const vUp = velocityField(x, y + eps)[1];
    const vDown = velocityField(x, y - eps)[1];
    const dvdy = (vUp - vDown) / (2 * eps);

    // (v dot nabla)v
    const convU = u * dudx + v * dudy;
    const convV = u * dvdx + v * dvdy;

    // Dv/Dt = partial + convective
    const [pt, pv] = partialDerivative(x, y);
    return [pt + convU, pv + convV];
  }, [velocityField, partialDerivative]);

  const reset = useCallback(() => {
    parcelRef.current = { x: 0.08, y: 0.5 };
    setParcelX(0.08);
    setParcelY(0.5);
    timeRef.current = 0;
  }, []);

  const drawArrow = useCallback(
    (ctx: CanvasRenderingContext2D, sx: number, sy: number, dx: number, dy: number, color: string, lineWidth: number, scale: number) => {
      const mag = Math.sqrt(dx * dx + dy * dy);
      if (mag < 0.0001) return;

      const len = mag * scale;
      const angle = Math.atan2(-dy, dx); // canvas y flipped

      const ex = sx + len * Math.cos(angle);
      const ey = sy + len * Math.sin(angle);

      ctx.strokeStyle = color;
      ctx.fillStyle = color;
      ctx.lineWidth = lineWidth;

      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(ex, ey);
      ctx.stroke();

      const headLen = Math.min(10, len * 0.35);
      ctx.beginPath();
      ctx.moveTo(ex, ey);
      ctx.lineTo(
        ex - headLen * Math.cos(angle - Math.PI / 6),
        ey - headLen * Math.sin(angle - Math.PI / 6)
      );
      ctx.lineTo(
        ex - headLen * Math.cos(angle + Math.PI / 6),
        ey - headLen * Math.sin(angle + Math.PI / 6)
      );
      ctx.closePath();
      ctx.fill();
    },
    []
  );

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Background
    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    // Draw nozzle walls
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 2;
    ctx.fillStyle = '#1e293b';

    // Top wall
    ctx.beginPath();
    ctx.moveTo(0, 0);
    for (let px = 0; px <= WIDTH; px += 2) {
      const nx = px / WIDTH;
      const hw = nozzleHalfWidth(nx);
      const wallY = (0.5 - hw) * HEIGHT;
      ctx.lineTo(px, wallY);
    }
    ctx.lineTo(WIDTH, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Bottom wall
    ctx.beginPath();
    ctx.moveTo(0, HEIGHT);
    for (let px = 0; px <= WIDTH; px += 2) {
      const nx = px / WIDTH;
      const hw = nozzleHalfWidth(nx);
      const wallY = (0.5 + hw) * HEIGHT;
      ctx.lineTo(px, wallY);
    }
    ctx.lineTo(WIDTH, HEIGHT);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Draw background velocity field arrows
    ctx.globalAlpha = 0.3;
    for (let i = 1; i < 25; i++) {
      for (let j = 1; j < 12; j++) {
        const nx = i / 25;
        const ny = j / 12;
        const hw = nozzleHalfWidth(nx);
        if (ny < 0.5 - hw + 0.03 || ny > 0.5 + hw - 0.03) continue;

        const px = nx * WIDTH;
        const py = ny * HEIGHT;
        const [u, v] = velocityField(nx, ny);
        drawArrow(ctx, px, py, u, v, '#64748b', 1, 50);
      }
    }
    ctx.globalAlpha = 1;

    // Draw speed coloring along center
    for (let px = 0; px < WIDTH; px += 3) {
      const nx = px / WIDTH;
      const [u] = velocityField(nx, 0.5);
      const intensity = Math.min(u / 1.0, 1);
      const hw = nozzleHalfWidth(nx);

      ctx.fillStyle = `rgba(${Math.round(59 + 196 * intensity)}, ${Math.round(130 - 60 * intensity)}, ${Math.round(246 - 200 * intensity)}, 0.06)`;
      const topY = (0.5 - hw) * HEIGHT;
      const botY = (0.5 + hw) * HEIGHT;
      ctx.fillRect(px, topY, 3, botY - topY);
    }

    // Draw fluid parcel
    const pxX = parcelRef.current.x * WIDTH;
    const pxY = parcelRef.current.y * HEIGHT;

    // Parcel glow
    const glow = ctx.createRadialGradient(pxX, pxY, 0, pxX, pxY, 25);
    glow.addColorStop(0, 'rgba(251, 191, 36, 0.3)');
    glow.addColorStop(1, 'rgba(251, 191, 36, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(pxX, pxY, 25, 0, Math.PI * 2);
    ctx.fill();

    // Parcel circle
    ctx.fillStyle = 'rgba(251, 191, 36, 0.6)';
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(pxX, pxY, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Draw partial derivative arrow (cyan) - Eulerian
    const [pdU, pdV] = partialDerivative(parcelRef.current.x, parcelRef.current.y);
    drawArrow(ctx, pxX, pxY, pdU, pdV, '#22d3ee', 3, 200);

    // Draw material derivative arrow (orange) - Lagrangian
    const [mdU, mdV] = materialDerivative(parcelRef.current.x, parcelRef.current.y);
    drawArrow(ctx, pxX, pxY, mdU, mdV, '#f97316', 3, 200);

    // Current velocity label
    const [curU] = velocityField(parcelRef.current.x, parcelRef.current.y);
    ctx.fillStyle = '#94a3b8';
    ctx.font = '11px monospace';
    ctx.fillText(`velocity: ${curU.toFixed(2)}`, 10, HEIGHT - 10);

    // Throat label
    ctx.fillStyle = '#475569';
    ctx.font = '10px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('throat', THROAT_X * WIDTH, 18);
    ctx.textAlign = 'left';
  }, [nozzleHalfWidth, velocityField, partialDerivative, materialDerivative, drawArrow]);

  // Animation loop
  useEffect(() => {
    const loop = () => {
      if (isPlaying) {
        const dt = 0.002 * speed;
        const p = parcelRef.current;
        const [u, v] = velocityField(p.x, p.y);
        p.x += u * dt;
        p.y += v * dt;

        // Wrap around
        if (p.x > 1.0) {
          p.x = 0.05;
        }

        // Clamp to nozzle
        const hw = nozzleHalfWidth(p.x);
        p.y = Math.max(0.5 - hw + 0.04, Math.min(0.5 + hw - 0.04, p.y));

        setParcelX(p.x);
        setParcelY(p.y);
        timeRef.current += dt;
      }

      draw();
      animRef.current = requestAnimationFrame(loop);
    };

    animRef.current = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animRef.current);
  }, [draw, isPlaying, speed, velocityField, nozzleHalfWidth]);

  // Compute live values for display
  const [pdU] = partialDerivative(parcelX, parcelY);
  const [mdU, mdV] = materialDerivative(parcelX, parcelY);
  const mdMag = Math.sqrt(mdU * mdU + mdV * mdV);

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      <canvas
        ref={canvasRef}
        width={WIDTH}
        height={HEIGHT}
        className="w-full"
        style={{ maxWidth: WIDTH }}
      />

      {/* Info panels */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4 border-t border-border">
        {/* Eulerian */}
        <div className="rounded-lg bg-cyan-50 dark:bg-cyan-900/20 p-3 border border-cyan-200 dark:border-cyan-800">
          <div className="flex items-center gap-2 mb-2">
            <div className="w-3 h-3 rounded-full bg-cyan-400" />
            <span className="text-sm font-semibold text-cyan-700 dark:text-cyan-300">
              Eulerian: &part;v/&part;t
            </span>
          </div>
          <p className="text-xs text-muted-foreground mb-1">
            Rate of change at a <strong>fixed point</strong> in space.
          </p>
          <p className="font-mono text-sm text-cyan-700 dark:text-cyan-300">
            |&part;v/&part;t| = {Math.abs(pdU).toFixed(3)}
          </p>
          <p className="text-xs text-gray-500 dark:text-gray-500 mt-1">
            Zero for this steady flow &mdash; the velocity at any fixed location never changes.
          </p>
        </div>

        {/* Lagrangian */}
        <div className="rounded-lg bg-orange-50 dark:bg-orange-900/20 p-3 border border-orange-200 dark:border-orange-800">
          <div className="flex items-center gap-2 mb-2">
            <div className="w-3 h-3 rounded-full bg-orange-400" />
            <span className="text-sm font-semibold text-orange-700 dark:text-orange-300">
              Lagrangian: Dv/Dt
            </span>
          </div>
          <p className="text-xs text-muted-foreground mb-1">
            Rate of change <strong>following the parcel</strong> (material derivative).
          </p>
          <p className="font-mono text-sm text-orange-700 dark:text-orange-300">
            |Dv/Dt| = {mdMag.toFixed(3)}
          </p>
          <p className="text-xs text-gray-500 dark:text-gray-500 mt-1">
            Non-zero because the parcel accelerates as it enters the nozzle throat.
          </p>
        </div>
      </div>

      {/* Controls */}
      <div className="flex flex-wrap items-center gap-3 p-4 border-t border-border">
        <ActionButton onClick={() => setIsPlaying(!isPlaying)} size="default" className="gap-1.5">
          {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
          {isPlaying ? 'Pause' : 'Play'}
        </ActionButton>

        <ActionButton onClick={reset} size="default" className="gap-1.5">
          <RotateCcw className="w-3.5 h-3.5" />
          Reset
        </ActionButton>

        <div className="flex items-center gap-2 ml-auto">
          <span className="text-xs text-muted-foreground">Speed:</span>
          <RangeInput
            min={0.2}
            max={3}
            step={0.1}
            value={speed}
            onChange={(e) => setSpeed(parseFloat(e.target.value))}
            className="w-24"
          />
          <span className="text-xs text-muted-foreground font-mono w-8">
            {speed.toFixed(1)}x
          </span>
        </div>
      </div>
    </div>
  );
}
