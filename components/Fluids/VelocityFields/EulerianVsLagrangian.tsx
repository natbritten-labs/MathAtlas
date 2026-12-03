'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { Play, Pause, RotateCcw } from 'lucide-react';
import { ActionButton, RangeInput } from '@/components/shared/DemoControls';

interface Particle {
  x: number;
  y: number;
  originX: number;
  originY: number;
  hue: number;
  trail: { x: number; y: number }[];
}

// Time-varying velocity field: drifting vortex
function velocityField(x: number, y: number, t: number): [number, number] {
  // A vortex center that drifts to the right over time
  const cx = -1.5 + t * 0.15;
  const cy = 0.2 * Math.sin(t * 0.5);
  const dx = x - cx;
  const dy = y - cy;
  const r2 = dx * dx + dy * dy + 0.05;
  const gamma = 1.2;

  // Vortex + slight uniform rightward drift
  const vx = (-dy / r2) * gamma + 0.15;
  const vy = (dx / r2) * gamma;
  return [vx, vy];
}

function speedToColor(speed: number, maxSpeed: number): string {
  const t = Math.min(speed / Math.max(maxSpeed, 0.01), 1);
  const r = Math.round(t * 255);
  const b = Math.round((1 - t) * 255);
  const g = Math.round(Math.sin(t * Math.PI) * 100);
  return `rgb(${r},${g},${b})`;
}

function initParticles(count: number): Particle[] {
  const particles: Particle[] = [];
  for (let i = 0; i < count; i++) {
    const x = (Math.random() - 0.5) * 3;
    const y = (Math.random() - 0.5) * 3;
    const hue = (i / count) * 360;
    particles.push({
      x,
      y,
      originX: x,
      originY: y,
      hue,
      trail: [{ x, y }],
    });
  }
  return particles;
}

export function EulerianVsLagrangian() {
  const eulerRef = useRef<HTMLCanvasElement>(null);
  const lagrangeRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const timeRef = useRef(0);
  const particlesRef = useRef<Particle[]>(initParticles(50));

  const [isRunning, setIsRunning] = useState(true);
  const [speed, setSpeed] = useState(1.0);
  const isRunningRef = useRef(isRunning);
  const speedRef = useRef(speed);

  const CW = 350;
  const CH = 400;
  const FIELD_SCALE = 80;
  const MAX_TRAIL = 80;

  useEffect(() => {
    isRunningRef.current = isRunning;
  }, [isRunning]);

  useEffect(() => {
    speedRef.current = speed;
  }, [speed]);

  const toCanvas = useCallback(
    (fx: number, fy: number): [number, number] => {
      return [fx * FIELD_SCALE + CW / 2, -fy * FIELD_SCALE + CH / 2];
    },
    []
  );

  const drawEulerian = useCallback(
    (ctx: CanvasRenderingContext2D, t: number) => {
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(0, 0, CW, CH);

      const spacing = 35;
      const cols = Math.floor(CW / spacing);
      const rows = Math.floor(CH / spacing);

      // Compute max speed for color normalization
      let maxSpeed = 0;
      const grid: { px: number; py: number; vx: number; vy: number; speed: number }[] = [];

      for (let i = 0; i <= cols; i++) {
        for (let j = 0; j <= rows; j++) {
          const px = i * spacing + spacing / 2;
          const py = j * spacing + spacing / 2;
          const fx = (px - CW / 2) / FIELD_SCALE;
          const fy = -(py - CH / 2) / FIELD_SCALE;
          const [vx, vy] = velocityField(fx, fy, t);
          const s = Math.sqrt(vx * vx + vy * vy);
          if (s > maxSpeed) maxSpeed = s;
          grid.push({ px, py, vx, vy, speed: s });
        }
      }

      if (maxSpeed === 0) maxSpeed = 1;
      const maxLen = spacing * 0.8;

      for (const { px, py, vx, vy, speed: s } of grid) {
        if (s < 1e-10) continue;
        const len = (s / maxSpeed) * maxLen;
        const angle = Math.atan2(-vy, vx);

        const ex = px + Math.cos(angle) * len;
        const ey = py + Math.sin(angle) * len;

        const color = speedToColor(s, maxSpeed);
        ctx.strokeStyle = color;
        ctx.fillStyle = color;
        ctx.lineWidth = 1.2;

        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(ex, ey);
        ctx.stroke();

        const headLen = Math.min(len * 0.35, 5);
        const headAngle = 0.45;
        ctx.beginPath();
        ctx.moveTo(ex, ey);
        ctx.lineTo(
          ex - Math.cos(angle - headAngle) * headLen,
          ey - Math.sin(angle - headAngle) * headLen
        );
        ctx.lineTo(
          ex - Math.cos(angle + headAngle) * headLen,
          ey - Math.sin(angle + headAngle) * headLen
        );
        ctx.closePath();
        ctx.fill();
      }

      // Fixed measurement point markers
      for (const { px, py } of grid) {
        ctx.fillStyle = 'rgba(255,255,255,0.15)';
        ctx.beginPath();
        ctx.arc(px, py, 2, 0, Math.PI * 2);
        ctx.fill();
      }

      // Label
      ctx.fillStyle = 'rgba(255,255,255,0.6)';
      ctx.font = 'bold 12px system-ui, sans-serif';
      ctx.fillText('Eulerian (fixed points)', 10, CH - 10);
    },
    []
  );

  const drawLagrangian = useCallback(
    (ctx: CanvasRenderingContext2D, t: number, dt: number) => {
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(0, 0, CW, CH);

      const particles = particlesRef.current;
      const bounds = 3;

      // Update particle positions
      for (const p of particles) {
        const [vx, vy] = velocityField(p.x, p.y, t);
        p.x += vx * dt;
        p.y += vy * dt;

        p.trail.push({ x: p.x, y: p.y });
        if (p.trail.length > MAX_TRAIL) {
          p.trail.shift();
        }

        // Re-seed if out of bounds
        if (
          Math.abs(p.x) > bounds ||
          Math.abs(p.y) > bounds
        ) {
          p.x = (Math.random() - 0.5) * 3;
          p.y = (Math.random() - 0.5) * 3;
          p.trail = [{ x: p.x, y: p.y }];
        }
      }

      // Draw trails
      for (const p of particles) {
        if (p.trail.length < 2) continue;
        for (let i = 1; i < p.trail.length; i++) {
          const alpha = (i / p.trail.length) * 0.6;
          const [x1, y1] = toCanvas(p.trail[i - 1].x, p.trail[i - 1].y);
          const [x2, y2] = toCanvas(p.trail[i].x, p.trail[i].y);

          ctx.strokeStyle = `hsla(${p.hue}, 80%, 60%, ${alpha})`;
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(x1, y1);
          ctx.lineTo(x2, y2);
          ctx.stroke();
        }
      }

      // Draw particles
      for (const p of particles) {
        const [px, py] = toCanvas(p.x, p.y);
        ctx.fillStyle = `hsl(${p.hue}, 80%, 65%)`;
        ctx.beginPath();
        ctx.arc(px, py, 3.5, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = `hsl(${p.hue}, 80%, 40%)`;
        ctx.lineWidth = 0.8;
        ctx.stroke();
      }

      // Label
      ctx.fillStyle = 'rgba(255,255,255,0.6)';
      ctx.font = 'bold 12px system-ui, sans-serif';
      ctx.fillText('Lagrangian (moving parcels)', 10, CH - 10);
    },
    [toCanvas]
  );

  const reset = useCallback(() => {
    timeRef.current = 0;
    particlesRef.current = initParticles(50);
  }, []);

  useEffect(() => {
    let lastTime = performance.now();

    const animate = (now: number) => {
      const rawDt = (now - lastTime) / 1000;
      lastTime = now;

      if (isRunningRef.current) {
        const dt = rawDt * speedRef.current;
        timeRef.current += dt;

        const eulerCtx = eulerRef.current?.getContext('2d');
        const lagrangeCtx = lagrangeRef.current?.getContext('2d');

        if (eulerCtx) drawEulerian(eulerCtx, timeRef.current);
        if (lagrangeCtx) drawLagrangian(lagrangeCtx, timeRef.current, dt);
      }

      animRef.current = requestAnimationFrame(animate);
    };

    animRef.current = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(animRef.current);
    };
  }, [drawEulerian, drawLagrangian]);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="rounded-xl overflow-hidden border border-border bg-gray-900">
          <canvas
            ref={eulerRef}
            width={CW}
            height={CH}
            className="w-full"
            style={{ aspectRatio: `${CW}/${CH}` }}
          />
        </div>
        <div className="rounded-xl overflow-hidden border border-border bg-gray-900">
          <canvas
            ref={lagrangeRef}
            width={CW}
            height={CH}
            className="w-full"
            style={{ aspectRatio: `${CW}/${CH}` }}
          />
        </div>
      </div>

      <div className="flex flex-wrap gap-3 items-center bg-card rounded-xl border border-border p-4">
        {/* Play/Pause */}
        <ActionButton onClick={() => setIsRunning(!isRunning)} size="default" className="gap-1.5">
          {isRunning ? (
            <Pause className="w-3.5 h-3.5" />
          ) : (
            <Play className="w-3.5 h-3.5" />
          )}
          {isRunning ? 'Pause' : 'Play'}
        </ActionButton>

        {/* Reset */}
        <ActionButton onClick={reset} size="default" className="gap-1.5">
          <RotateCcw className="w-3.5 h-3.5" />
          Reset
        </ActionButton>

        {/* Speed slider */}
        <div className="flex-1 min-w-[160px]">
          <div className="flex justify-between text-xs mb-1">
            <span className="text-muted-foreground">Simulation Speed</span>
            <span className="text-gray-500 font-mono">{speed.toFixed(1)}x</span>
          </div>
          <RangeInput
            min={0.1}
            max={3.0}
            step={0.1}
            value={speed}
            onChange={(e) => setSpeed(parseFloat(e.target.value))}
            className="w-full"
          />
        </div>
      </div>
    </div>
  );
}
