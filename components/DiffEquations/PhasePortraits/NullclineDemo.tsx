'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Trash2 } from 'lucide-react';
import { ActionButton } from '@/components/shared/DemoControls';

const SIZE = 600;
const X_MIN = -0.5;
const X_MAX = 4.5;
const Y_MIN = -0.5;
const Y_MAX = 3.5;

interface TrajectoryPoint {
  x: number;
  y: number;
}

interface Trajectory {
  points: TrajectoryPoint[];
  color: string;
  progress: number;
}

const TRAJECTORY_COLORS = [
  '#38bdf8',
  '#a78bfa',
  '#34d399',
  '#fbbf24',
  '#fb923c',
  '#e879f9',
  '#2dd4bf',
  '#f472b6',
];

// Competing species: dx/dt = x(3 - x - 2y), dy/dt = y(2 - x - y)
function dxdt(x: number, y: number): number {
  return x * (3 - x - 2 * y);
}

function dydt(x: number, y: number): number {
  return y * (2 - x - y);
}

function worldToCanvas(wx: number, wy: number): [number, number] {
  const cx = ((wx - X_MIN) / (X_MAX - X_MIN)) * SIZE;
  const cy = ((Y_MAX - wy) / (Y_MAX - Y_MIN)) * SIZE;
  return [cx, cy];
}

function canvasToWorld(cx: number, cy: number): [number, number] {
  const wx = (cx / SIZE) * (X_MAX - X_MIN) + X_MIN;
  const wy = Y_MAX - (cy / SIZE) * (Y_MAX - Y_MIN);
  return [wx, wy];
}

function rk4Step(
  x: number,
  y: number,
  dt: number
): [number, number] {
  const k1x = dxdt(x, y);
  const k1y = dydt(x, y);
  const k2x = dxdt(x + 0.5 * dt * k1x, y + 0.5 * dt * k1y);
  const k2y = dydt(x + 0.5 * dt * k1x, y + 0.5 * dt * k1y);
  const k3x = dxdt(x + 0.5 * dt * k2x, y + 0.5 * dt * k2y);
  const k3y = dydt(x + 0.5 * dt * k2x, y + 0.5 * dt * k2y);
  const k4x = dxdt(x + dt * k3x, y + dt * k3y);
  const k4y = dydt(x + dt * k3x, y + dt * k3y);
  return [
    x + (dt / 6) * (k1x + 2 * k2x + 2 * k3x + k4x),
    y + (dt / 6) * (k1y + 2 * k2y + 2 * k3y + k4y),
  ];
}

export function NullclineDemo() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const trajRef = useRef<Trajectory[]>([]);
  const [showXNullcline, setShowXNullcline] = useState(true);
  const [showYNullcline, setShowYNullcline] = useState(true);
  const [, setTrajCount] = useState(0);

  const computeTrajectory = useCallback(
    (x0: number, y0: number): TrajectoryPoint[] => {
      const points: TrajectoryPoint[] = [{ x: x0, y: y0 }];
      const dt = 0.01;
      let x = x0;
      let y = y0;
      for (let i = 0; i < 2000; i++) {
        [x, y] = rk4Step(x, y, dt);
        if (x < X_MIN - 1 || x > X_MAX + 1 || y < Y_MIN - 1 || y > Y_MAX + 1) break;
        if (x < -5 || x > 10 || y < -5 || y > 10) break;
        points.push({ x, y });
      }
      return points;
    },
    []
  );

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, SIZE, SIZE);

    // Grid
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 1;
    for (let v = Math.ceil(X_MIN); v <= Math.floor(X_MAX); v++) {
      const [cx] = worldToCanvas(v, 0);
      ctx.beginPath();
      ctx.moveTo(cx, 0);
      ctx.lineTo(cx, SIZE);
      ctx.stroke();
    }
    for (let v = Math.ceil(Y_MIN); v <= Math.floor(Y_MAX); v++) {
      const [, cy] = worldToCanvas(0, v);
      ctx.beginPath();
      ctx.moveTo(0, cy);
      ctx.lineTo(SIZE, cy);
      ctx.stroke();
    }

    // Axes
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1.5;
    const [ax] = worldToCanvas(0, 0);
    const [, ay] = worldToCanvas(0, 0);
    if (ax >= 0 && ax <= SIZE) {
      ctx.beginPath();
      ctx.moveTo(ax, 0);
      ctx.lineTo(ax, SIZE);
      ctx.stroke();
    }
    if (ay >= 0 && ay <= SIZE) {
      ctx.beginPath();
      ctx.moveTo(0, ay);
      ctx.lineTo(SIZE, ay);
      ctx.stroke();
    }

    // Directional arrows in regions
    const arrowStep = 0.35;
    for (let wx = X_MIN + arrowStep; wx < X_MAX; wx += arrowStep) {
      for (let wy = Y_MIN + arrowStep; wy < Y_MAX; wy += arrowStep) {
        const dx = dxdt(wx, wy);
        const dy = dydt(wx, wy);
        const mag = Math.sqrt(dx * dx + dy * dy);
        if (mag < 1e-8) continue;

        const scale = Math.min(0.12, 0.08 * Math.log(1 + mag));
        const nx = (dx / mag) * scale;
        const ny = (dy / mag) * scale;
        const [x1, y1] = worldToCanvas(wx, wy);
        const [x2, y2] = worldToCanvas(wx + nx, wy + ny);

        const alpha = Math.min(0.5, 0.15 + 0.15 * Math.log(1 + mag));
        ctx.strokeStyle = `rgba(100, 116, 139, ${alpha})`;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();

        const angle = Math.atan2(y1 - y2, x1 - x2);
        const headLen = 3;
        ctx.beginPath();
        ctx.moveTo(x2, y2);
        ctx.lineTo(
          x2 + headLen * Math.cos(angle + 0.5),
          y2 + headLen * Math.sin(angle + 0.5)
        );
        ctx.moveTo(x2, y2);
        ctx.lineTo(
          x2 + headLen * Math.cos(angle - 0.5),
          y2 + headLen * Math.sin(angle - 0.5)
        );
        ctx.stroke();
      }
    }

    // X-nullclines: dx/dt = 0 => x = 0 or y = (3 - x) / 2
    if (showXNullcline) {
      ctx.setLineDash([8, 4]);
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 2;

      // x = 0
      const [nx0] = worldToCanvas(0, 0);
      ctx.beginPath();
      ctx.moveTo(nx0, 0);
      ctx.lineTo(nx0, SIZE);
      ctx.stroke();

      // y = (3 - x) / 2
      ctx.beginPath();
      let started = false;
      for (let wx = X_MIN; wx <= X_MAX; wx += 0.02) {
        const wy = (3 - wx) / 2;
        const [px, py] = worldToCanvas(wx, wy);
        if (!started) {
          ctx.moveTo(px, py);
          started = true;
        } else {
          ctx.lineTo(px, py);
        }
      }
      ctx.stroke();

      // Labels
      ctx.setLineDash([]);
      ctx.fillStyle = '#ef4444';
      ctx.font = '11px monospace';
      const [lx, ly] = worldToCanvas(0.6, (3 - 0.6) / 2 + 0.2);
      ctx.fillText('x-nullcline: y=(3-x)/2', lx, ly);
    }

    // Y-nullclines: dy/dt = 0 => y = 0 or y = 2 - x
    if (showYNullcline) {
      ctx.setLineDash([8, 4]);
      ctx.strokeStyle = '#3b82f6';
      ctx.lineWidth = 2;

      // y = 0
      const [, ny0] = worldToCanvas(0, 0);
      ctx.beginPath();
      ctx.moveTo(0, ny0);
      ctx.lineTo(SIZE, ny0);
      ctx.stroke();

      // y = 2 - x
      ctx.beginPath();
      let started = false;
      for (let wx = X_MIN; wx <= X_MAX; wx += 0.02) {
        const wy = 2 - wx;
        const [px, py] = worldToCanvas(wx, wy);
        if (!started) {
          ctx.moveTo(px, py);
          started = true;
        } else {
          ctx.lineTo(px, py);
        }
      }
      ctx.stroke();

      ctx.setLineDash([]);
      ctx.fillStyle = '#3b82f6';
      ctx.font = '11px monospace';
      const [lx, ly] = worldToCanvas(0.6, 2 - 0.6 - 0.2);
      ctx.fillText('y-nullcline: y=2-x', lx, ly);
    }

    ctx.setLineDash([]);

    // Equilibria at intersections
    // (0,0), (3,0), (0,2), (1,1)
    const equilibria: [number, number, string][] = [
      [0, 0, '(0,0)'],
      [3, 0, '(3,0)'],
      [0, 2, '(0,2)'],
      [1, 1, '(1,1)'],
    ];
    for (const [ex, ey, label] of equilibria) {
      const [cx, cy] = worldToCanvas(ex, ey);
      ctx.beginPath();
      ctx.arc(cx, cy, 6, 0, Math.PI * 2);
      ctx.fillStyle = '#fbbf24';
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.fillStyle = '#fbbf24';
      ctx.font = '11px monospace';
      ctx.textAlign = 'left';
      ctx.fillText(label, cx + 10, cy - 5);
    }

    // Trajectories
    const trajectories = trajRef.current;
    for (const traj of trajectories) {
      const drawCount = Math.min(
        traj.points.length,
        Math.floor(traj.progress)
      );
      if (drawCount < 2) continue;

      ctx.strokeStyle = traj.color;
      ctx.lineWidth = 2;
      ctx.beginPath();
      const [sx, sy] = worldToCanvas(traj.points[0].x, traj.points[0].y);
      ctx.moveTo(sx, sy);
      for (let i = 1; i < drawCount; i++) {
        const [px, py] = worldToCanvas(traj.points[i].x, traj.points[i].y);
        ctx.lineTo(px, py);
      }
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(sx, sy, 4, 0, Math.PI * 2);
      ctx.fillStyle = traj.color;
      ctx.fill();

      if (drawCount > 0) {
        const last = traj.points[drawCount - 1];
        const [lx, ly] = worldToCanvas(last.x, last.y);
        ctx.beginPath();
        ctx.arc(lx, ly, 3, 0, Math.PI * 2);
        ctx.fillStyle = '#ffffff';
        ctx.fill();
      }
    }

    // Axis labels
    ctx.fillStyle = '#64748b';
    ctx.font = '12px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('x (species 1)', SIZE - 52, ay - 8);
    ctx.save();
    ctx.translate(ax + 14, 50);
    ctx.fillText('y (species 2)', 0, 0);
    ctx.restore();
  }, [showXNullcline, showYNullcline]);

  useEffect(() => {
    let running = true;

    const animate = () => {
      if (!running) return;
      let anyAnimating = false;
      for (const traj of trajRef.current) {
        if (traj.progress < traj.points.length) {
          traj.progress += 3;
          anyAnimating = true;
        }
      }
      draw();
      if (anyAnimating) {
        animRef.current = requestAnimationFrame(animate);
      }
    };

    animate();

    return () => {
      running = false;
      cancelAnimationFrame(animRef.current);
    };
  }, [draw]);

  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const scaleX = SIZE / rect.width;
    const scaleY = SIZE / rect.height;
    const cx = (e.clientX - rect.left) * scaleX;
    const cy = (e.clientY - rect.top) * scaleY;
    const [wx, wy] = canvasToWorld(cx, cy);

    const color =
      TRAJECTORY_COLORS[trajRef.current.length % TRAJECTORY_COLORS.length];
    const points = computeTrajectory(wx, wy);
    trajRef.current.push({ points, color, progress: 1 });
    setTrajCount(trajRef.current.length);

    cancelAnimationFrame(animRef.current);
    const animate = () => {
      let anyAnimating = false;
      for (const traj of trajRef.current) {
        if (traj.progress < traj.points.length) {
          traj.progress += 3;
          anyAnimating = true;
        }
      }
      draw();
      if (anyAnimating) {
        animRef.current = requestAnimationFrame(animate);
      }
    };
    animate();
  };

  return (
    <div>
      <div className="flex justify-center mb-4">
        <canvas
          ref={canvasRef}
          width={SIZE}
          height={SIZE}
          onClick={handleCanvasClick}
          className="rounded-lg cursor-crosshair border border-gray-700 w-full max-w-[600px]"
          style={{ aspectRatio: '1/1' }}
        />
      </div>
      <div className="border border-gray-700 rounded-lg p-4 bg-gray-900/50 space-y-3">
        <p className="text-sm text-gray-300 font-mono">
          Competing Species: dx/dt = x(3 - x - 2y), dy/dt = y(2 - x - y)
        </p>
        <div className="flex flex-wrap items-center gap-4">
          <label className="flex items-center gap-2 text-sm text-gray-300 cursor-pointer">
            <input
              type="checkbox"
              checked={showXNullcline}
              onChange={(e) => setShowXNullcline(e.target.checked)}
              className="accent-red-500"
            />
            <span className="text-red-400">x-nullclines</span>
          </label>
          <label className="flex items-center gap-2 text-sm text-gray-300 cursor-pointer">
            <input
              type="checkbox"
              checked={showYNullcline}
              onChange={(e) => setShowYNullcline(e.target.checked)}
              className="accent-blue-500"
            />
            <span className="text-blue-400">y-nullclines</span>
          </label>
          <ActionButton
            onClick={() => {
              trajRef.current = [];
              setTrajCount(0);
              draw();
            }}
            size="default"
            className="gap-1.5"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Clear Trajectories
          </ActionButton>
        </div>
        <p className="text-xs text-gray-500">
          Click on the phase plane to add trajectories. Nullclines divide the
          plane into regions with distinct flow directions.
        </p>
      </div>
    </div>
  );
}
