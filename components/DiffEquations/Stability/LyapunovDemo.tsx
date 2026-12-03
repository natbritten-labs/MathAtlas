'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { ActionButton, RangeInput } from '@/components/shared/DemoControls';

// System: dx/dt = -x, dy/dt = -y + x^2
// Lyapunov function: V(x,y) = x^2 + y^2

const PHASE_SIZE = 350;
const TIME_WIDTH = 350;
const TIME_HEIGHT = 200;

function systemF(x: number, y: number): [number, number] {
  return [-x, -y + x * x];
}

function lyapunovV(x: number, y: number): number {
  return x * x + y * y;
}

function rk4Step(
  x: number,
  y: number,
  dt: number,
  f: (x: number, y: number) => [number, number]
): [number, number] {
  const [k1x, k1y] = f(x, y);
  const [k2x, k2y] = f(x + 0.5 * dt * k1x, y + 0.5 * dt * k1y);
  const [k3x, k3y] = f(x + 0.5 * dt * k2x, y + 0.5 * dt * k2y);
  const [k4x, k4y] = f(x + dt * k3x, y + dt * k3y);
  return [
    x + (dt / 6) * (k1x + 2 * k2x + 2 * k3x + k4x),
    y + (dt / 6) * (k1y + 2 * k2y + 2 * k3y + k4y),
  ];
}

export function LyapunovDemo() {
  const phaseCanvasRef = useRef<HTMLCanvasElement>(null);
  const timeCanvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const timeRef = useRef<number>(0);
  const [angle, setAngle] = useState(0.8);
  const [isRunning, setIsRunning] = useState(true);

  const trajectoryRef = useRef<{ x: number; y: number; t: number; v: number }[]>([]);
  const currentPosRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });

  const viewRadius = 2.0;
  const r0 = 1.5;

  const resetTrajectory = useCallback(
    (ang: number) => {
      const startX = r0 * Math.cos(ang);
      const startY = r0 * Math.sin(ang);
      currentPosRef.current = { x: startX, y: startY };
      trajectoryRef.current = [
        { x: startX, y: startY, t: 0, v: lyapunovV(startX, startY) },
      ];
      timeRef.current = 0;
    },
    [r0]
  );

  useEffect(() => {
    resetTrajectory(angle);
  }, [angle, resetTrajectory]);

  const drawPhasePortrait = useCallback(() => {
    const canvas = phaseCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = PHASE_SIZE;
    const h = PHASE_SIZE;
    const pad = 35;

    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, w, h);

    const toPixelX = (x: number) =>
      pad + ((x + viewRadius) / (2 * viewRadius)) * (w - 2 * pad);
    const toPixelY = (y: number) =>
      h - pad - ((y + viewRadius) / (2 * viewRadius)) * (h - 2 * pad);

    // Draw Lyapunov contours V(x,y) = c
    const contourLevels = [0.25, 0.5, 1.0, 1.5, 2.0, 3.0, 4.0];
    contourLevels.forEach((c) => {
      const r = Math.sqrt(c);
      if (r > viewRadius * 1.5) return;

      const cx = toPixelX(0);
      const cy = toPixelY(0);
      const rx = (r / (2 * viewRadius)) * (w - 2 * pad);
      const ry = (r / (2 * viewRadius)) * (h - 2 * pad);

      ctx.strokeStyle = `rgba(34, 211, 238, ${0.15 + 0.05 * (4 - c)})`;
      ctx.lineWidth = 1;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      // Label
      ctx.fillStyle = 'rgba(34, 211, 238, 0.4)';
      ctx.font = '9px monospace';
      ctx.textAlign = 'left';
      ctx.fillText(`V=${c}`, toPixelX(r * 0.7) + 2, toPixelY(r * 0.7) - 2);
    });

    // Axes
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.3)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(pad, toPixelY(0));
    ctx.lineTo(w - pad, toPixelY(0));
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(toPixelX(0), pad);
    ctx.lineTo(toPixelX(0), h - pad);
    ctx.stroke();

    // Direction field
    const arrowCount = 12;
    for (let i = 0; i <= arrowCount; i++) {
      for (let j = 0; j <= arrowCount; j++) {
        const x = -viewRadius + (2 * viewRadius * i) / arrowCount;
        const y = -viewRadius + (2 * viewRadius * j) / arrowCount;
        const [dx, dy] = systemF(x, y);
        const mag = Math.sqrt(dx * dx + dy * dy);
        if (mag < 1e-8) continue;

        const scale = Math.min(
          viewRadius / (arrowCount * 1.8),
          (viewRadius * 0.05) / mag
        );
        const px = toPixelX(x);
        const py = toPixelY(y);
        const ex = toPixelX(x + dx * scale);
        const ey = toPixelY(y + dy * scale);

        ctx.strokeStyle = 'rgba(148, 163, 184, 0.15)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(ex, ey);
        ctx.stroke();
      }
    }

    // Draw trajectory
    const traj = trajectoryRef.current;
    if (traj.length > 1) {
      ctx.strokeStyle = '#f472b6';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(toPixelX(traj[0].x), toPixelY(traj[0].y));
      for (let i = 1; i < traj.length; i++) {
        ctx.lineTo(toPixelX(traj[i].x), toPixelY(traj[i].y));
      }
      ctx.stroke();
    }

    // Current position
    if (traj.length > 0) {
      const last = traj[traj.length - 1];
      ctx.fillStyle = '#f472b6';
      ctx.shadowColor = '#f472b6';
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.arc(toPixelX(last.x), toPixelY(last.y), 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
    }

    // Start position marker
    if (traj.length > 0) {
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(toPixelX(traj[0].x), toPixelY(traj[0].y), 6, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Equilibrium point
    ctx.fillStyle = '#22d3ee';
    ctx.shadowColor = '#22d3ee';
    ctx.shadowBlur = 8;
    ctx.beginPath();
    ctx.arc(toPixelX(0), toPixelY(0), 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;

    // Title
    ctx.fillStyle = '#7dd3fc';
    ctx.font = '12px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('Phase Portrait with V contours', w / 2, 16);

    // Axis labels
    ctx.fillStyle = '#94a3b8';
    ctx.font = '11px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('x', w / 2, h - 6);
    ctx.save();
    ctx.translate(10, h / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillText('y', 0, 0);
    ctx.restore();
  }, [viewRadius]);

  const drawTimeSeries = useCallback(() => {
    const canvas = timeCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = TIME_WIDTH;
    const h = TIME_HEIGHT;
    const pad = { left: 50, right: 20, top: 25, bottom: 30 };

    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, w, h);

    const traj = trajectoryRef.current;
    if (traj.length === 0) return;

    const maxT = Math.max(traj[traj.length - 1].t, 3);
    const maxV = Math.max(traj[0].v * 1.1, 1);

    const toPixelX = (t: number) =>
      pad.left + (t / maxT) * (w - pad.left - pad.right);
    const toPixelY = (v: number) =>
      h - pad.bottom - (v / maxV) * (h - pad.top - pad.bottom);

    // Grid
    ctx.strokeStyle = 'rgba(100, 150, 200, 0.1)';
    ctx.lineWidth = 1;
    for (let i = 0; i <= 4; i++) {
      const gy = pad.top + ((h - pad.top - pad.bottom) * i) / 4;
      ctx.beginPath();
      ctx.moveTo(pad.left, gy);
      ctx.lineTo(w - pad.right, gy);
      ctx.stroke();
    }

    // Axes
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.4)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(pad.left, h - pad.bottom);
    ctx.lineTo(w - pad.right, h - pad.bottom);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(pad.left, pad.top);
    ctx.lineTo(pad.left, h - pad.bottom);
    ctx.stroke();

    // V(t) curve
    ctx.strokeStyle = '#22d3ee';
    ctx.lineWidth = 2;
    ctx.beginPath();
    let started = false;
    for (let i = 0; i < traj.length; i++) {
      const px = toPixelX(traj[i].t);
      const py = toPixelY(traj[i].v);
      if (!started) {
        ctx.moveTo(px, py);
        started = true;
      } else {
        ctx.lineTo(px, py);
      }
    }
    ctx.stroke();

    // Current value marker
    const last = traj[traj.length - 1];
    ctx.fillStyle = '#22d3ee';
    ctx.shadowColor = '#22d3ee';
    ctx.shadowBlur = 6;
    ctx.beginPath();
    ctx.arc(toPixelX(last.t), toPixelY(last.v), 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;

    // Labels
    ctx.fillStyle = '#7dd3fc';
    ctx.font = '12px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('V(x(t), y(t)) over time', w / 2, 16);

    ctx.fillStyle = '#94a3b8';
    ctx.font = '11px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('t', w / 2, h - 6);

    ctx.save();
    ctx.translate(14, (h - pad.top - pad.bottom) / 2 + pad.top);
    ctx.rotate(-Math.PI / 2);
    ctx.fillText('V(t)', 0, 0);
    ctx.restore();

    // Current V value
    ctx.fillStyle = '#22d3ee';
    ctx.font = '11px monospace';
    ctx.textAlign = 'right';
    ctx.fillText(`V = ${last.v.toFixed(4)}`, w - pad.right - 5, pad.top + 15);

    // Decreasing indicator arrow
    if (traj.length > 10) {
      const prevV = traj[traj.length - 10].v;
      if (last.v < prevV) {
        ctx.fillStyle = '#22c55e';
        ctx.fillText('(decreasing)', w - pad.right - 5, pad.top + 30);
      }
    }
  }, []);

  // Animation loop
  useEffect(() => {
    const step = () => {
      if (isRunning) {
        const dt = 0.02;
        const pos = currentPosRef.current;
        const [nx, ny] = rk4Step(pos.x, pos.y, dt, systemF);
        currentPosRef.current = { x: nx, y: ny };
        timeRef.current += dt;

        trajectoryRef.current.push({
          x: nx,
          y: ny,
          t: timeRef.current,
          v: lyapunovV(nx, ny),
        });

        // Limit trajectory length for performance
        if (trajectoryRef.current.length > 2000) {
          trajectoryRef.current = trajectoryRef.current.slice(-2000);
        }
      }

      drawPhasePortrait();
      drawTimeSeries();
      animRef.current = requestAnimationFrame(step);
    };

    animRef.current = requestAnimationFrame(step);
    return () => cancelAnimationFrame(animRef.current);
  }, [isRunning, drawPhasePortrait, drawTimeSeries]);

  const handleAngleChange = (newAngle: number) => {
    setAngle(newAngle);
    resetTrajectory(newAngle);
  };

  return (
    <div>
      <div className="flex flex-col md:flex-row justify-center gap-4 mb-4">
        <div className="flex flex-col gap-4">
          <canvas
            ref={phaseCanvasRef}
            width={PHASE_SIZE}
            height={PHASE_SIZE}
            className="rounded-lg border border-gray-700 max-w-full"
            style={{ maxWidth: PHASE_SIZE }}
          />
        </div>
        <div className="flex flex-col gap-4">
          <canvas
            ref={timeCanvasRef}
            width={TIME_WIDTH}
            height={TIME_HEIGHT}
            className="rounded-lg border border-gray-700 max-w-full"
            style={{ maxWidth: TIME_WIDTH }}
          />
          <div className="bg-gray-800/60 rounded-lg p-3 text-sm text-gray-300 font-mono leading-relaxed"
            style={{ maxWidth: TIME_WIDTH }}>
            <p className="text-cyan-400 font-medium mb-1">System</p>
            <p>dx/dt = -x</p>
            <p>dy/dt = -y + x&#178;</p>
            <p className="text-cyan-400 font-medium mt-2 mb-1">Lyapunov Function</p>
            <p>V(x, y) = x&#178; + y&#178;</p>
            <p className="text-gray-500 text-xs mt-2">
              dV/dt = 2x(-x) + 2y(-y + x&#178;) = -2x&#178; - 2y&#178; + 2x&#178;y
            </p>
          </div>
        </div>
      </div>

      <div className="rounded-lg border border-gray-700 bg-gray-900/50 p-4 space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-300 mb-2">
            Initial Condition Angle: {((angle * 180) / Math.PI).toFixed(0)} degrees
          </label>
          <RangeInput
            min={0}
            max={6.28}
            step={0.05}
            value={angle}
            onChange={(e) => handleAngleChange(parseFloat(e.target.value))}
            className="w-full"
          />
          <p className="text-xs text-gray-500 mt-1">
            Starting point: ({(r0 * Math.cos(angle)).toFixed(2)},{' '}
            {(r0 * Math.sin(angle)).toFixed(2)}), radius = {r0}
          </p>
        </div>

        <div className="flex items-center gap-4">
          <ActionButton primary tone="blue" size="default" onClick={() => setIsRunning(!isRunning)}>
            {isRunning ? 'Pause' : 'Play'}
          </ActionButton>
          <ActionButton
            onClick={() => {
              resetTrajectory(angle);
            }}
            size="default"
          >
            Reset
          </ActionButton>
        </div>
      </div>
    </div>
  );
}
