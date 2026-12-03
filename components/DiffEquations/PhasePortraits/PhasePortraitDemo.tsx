'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Trash2 } from 'lucide-react';
import { ActionButton } from '@/components/shared/DemoControls';

interface SystemPreset {
  name: string;
  dxdt: (x: number, y: number) => number;
  dydt: (x: number, y: number) => number;
  label: string;
}

const PRESETS: SystemPreset[] = [
  {
    name: 'Stable Spiral',
    label: 'dx/dt = -x + 2y, dy/dt = -2x - y',
    dxdt: (x, y) => -x + 2 * y,
    dydt: (x, y) => -2 * x - y,
  },
  {
    name: 'Saddle Point',
    label: 'dx/dt = x, dy/dt = -2y',
    dxdt: (x) => x,
    dydt: (_x, y) => -2 * y,
  },
  {
    name: 'Center',
    label: 'dx/dt = y, dy/dt = -x',
    dxdt: (_x, y) => y,
    dydt: (x) => -x,
  },
  {
    name: 'Unstable Node',
    label: 'dx/dt = 2x, dy/dt = 3y',
    dxdt: (x) => 2 * x,
    dydt: (_x, y) => 3 * y,
  },
  {
    name: 'Stable Node',
    label: 'dx/dt = -x, dy/dt = -2y',
    dxdt: (x) => -x,
    dydt: (_x, y) => -2 * y,
  },
];

const TRAJECTORY_COLORS = [
  '#38bdf8',
  '#f472b6',
  '#a78bfa',
  '#34d399',
  '#fbbf24',
  '#fb923c',
  '#e879f9',
  '#2dd4bf',
];

interface TrajectoryPoint {
  x: number;
  y: number;
}

interface Trajectory {
  points: TrajectoryPoint[];
  color: string;
  progress: number;
}

const SIZE = 600;
const RANGE = 4;

function worldToCanvas(wx: number, wy: number): [number, number] {
  const cx = ((wx + RANGE) / (2 * RANGE)) * SIZE;
  const cy = ((-wy + RANGE) / (2 * RANGE)) * SIZE;
  return [cx, cy];
}

function canvasToWorld(cx: number, cy: number): [number, number] {
  const wx = (cx / SIZE) * 2 * RANGE - RANGE;
  const wy = -((cy / SIZE) * 2 * RANGE - RANGE);
  return [wx, wy];
}

function rk4Step(
  x: number,
  y: number,
  dt: number,
  dxdt: (x: number, y: number) => number,
  dydt: (x: number, y: number) => number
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

export function PhasePortraitDemo() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const trajRef = useRef<Trajectory[]>([]);
  const [presetIndex, setPresetIndex] = useState(0);
  const [, setTrajCount] = useState(0);

  const preset = PRESETS[presetIndex];

  const computeTrajectory = useCallback(
    (x0: number, y0: number): TrajectoryPoint[] => {
      const points: TrajectoryPoint[] = [{ x: x0, y: y0 }];
      const dt = 0.02;
      let x = x0;
      let y = y0;
      for (let i = 0; i < 800; i++) {
        [x, y] = rk4Step(x, y, dt, preset.dxdt, preset.dydt);
        if (Math.abs(x) > RANGE * 2 || Math.abs(y) > RANGE * 2) break;
        points.push({ x, y });
      }
      return points;
    },
    [preset]
  );

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, SIZE, SIZE);

    // Grid lines
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 1;
    for (let v = -RANGE; v <= RANGE; v++) {
      const [cx, cy] = worldToCanvas(v, v);
      ctx.beginPath();
      ctx.moveTo(cx, 0);
      ctx.lineTo(cx, SIZE);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, cy);
      ctx.lineTo(SIZE, cy);
      ctx.stroke();
    }

    // Axes
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1.5;
    const [ox, oy] = worldToCanvas(0, 0);
    ctx.beginPath();
    ctx.moveTo(ox, 0);
    ctx.lineTo(ox, SIZE);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, oy);
    ctx.lineTo(SIZE, oy);
    ctx.stroke();

    // Vector field
    const step = 0.5;
    for (let wx = -RANGE + step / 2; wx <= RANGE; wx += step) {
      for (let wy = -RANGE + step / 2; wy <= RANGE; wy += step) {
        const dx = preset.dxdt(wx, wy);
        const dy = preset.dydt(wx, wy);
        const mag = Math.sqrt(dx * dx + dy * dy);
        if (mag < 1e-8) continue;
        const scale = Math.min(0.18, 0.18 * Math.log(1 + mag));
        const nx = (dx / mag) * scale;
        const ny = (dy / mag) * scale;

        const [x1, y1] = worldToCanvas(wx - nx * 0.5, wy - ny * 0.5);
        const [x2, y2] = worldToCanvas(wx + nx * 0.5, wy + ny * 0.5);

        const alpha = Math.min(0.7, 0.2 + 0.3 * Math.log(1 + mag));
        ctx.strokeStyle = `rgba(56, 189, 248, ${alpha})`;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();

        // Arrow head
        const angle = Math.atan2(y1 - y2, x1 - x2);
        const headLen = 4;
        ctx.beginPath();
        ctx.moveTo(x2, y2);
        ctx.lineTo(
          x2 + headLen * Math.cos(angle + 0.4),
          y2 + headLen * Math.sin(angle + 0.4)
        );
        ctx.moveTo(x2, y2);
        ctx.lineTo(
          x2 + headLen * Math.cos(angle - 0.4),
          y2 + headLen * Math.sin(angle - 0.4)
        );
        ctx.stroke();
      }
    }

    // Equilibrium point
    const [eqx, eqy] = worldToCanvas(0, 0);
    ctx.beginPath();
    ctx.arc(eqx, eqy, 5, 0, Math.PI * 2);
    ctx.fillStyle = '#f472b6';
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.5;
    ctx.stroke();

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

      // Starting dot
      ctx.beginPath();
      ctx.arc(sx, sy, 4, 0, Math.PI * 2);
      ctx.fillStyle = traj.color;
      ctx.fill();

      // Current position dot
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
    ctx.fillText('x', SIZE - 15, oy - 8);
    ctx.fillText('y', ox + 12, 15);
  }, [preset]);

  useEffect(() => {
    let running = true;

    const animate = () => {
      if (!running) return;
      let anyAnimating = false;
      for (const traj of trajRef.current) {
        if (traj.progress < traj.points.length) {
          traj.progress += 4;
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

  useEffect(() => {
    trajRef.current = [];
    setTrajCount(0);
    draw();
  }, [presetIndex, draw]);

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

    // Restart animation
    cancelAnimationFrame(animRef.current);
    const animate = () => {
      let anyAnimating = false;
      for (const traj of trajRef.current) {
        if (traj.progress < traj.points.length) {
          traj.progress += 4;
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
        <div className="flex flex-wrap items-center gap-3">
          <label className="text-sm text-gray-300 font-medium">System:</label>
          <select
            value={presetIndex}
            onChange={(e) => setPresetIndex(Number(e.target.value))}
            className="bg-gray-800 text-gray-200 border border-gray-600 rounded px-3 py-1.5 text-sm focus:border-sky-500 focus:outline-none"
          >
            {PRESETS.map((p, i) => (
              <option key={p.name} value={i}>
                {p.name}
              </option>
            ))}
          </select>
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
        <p className="text-xs text-gray-400 font-mono">{preset.label}</p>
        <p className="text-xs text-gray-500">
          Click anywhere on the phase plane to place an initial condition and
          watch the trajectory evolve.
        </p>
      </div>
    </div>
  );
}
