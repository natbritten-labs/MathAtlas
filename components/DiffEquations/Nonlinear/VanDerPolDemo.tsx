'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Play, Pause, RotateCcw } from 'lucide-react';
import { ActionButton, RangeInput } from '@/components/shared/DemoControls';

interface Trajectory {
  points: { x: number; y: number; t: number }[];
  color: string;
}

/**
 * Van der Pol Oscillator Demo
 * x'' - mu*(1 - x^2)*x' + x = 0
 * System: dx/dt = y, dy/dt = mu*(1-x^2)*y - x
 */
export function VanDerPolDemo() {
  const phaseCanvasRef = useRef<HTMLCanvasElement>(null);
  const timeCanvasRef = useRef<HTMLCanvasElement>(null);
  const animFrameRef = useRef<number>(0);

  const [mu, setMu] = useState(1.5);
  const [playing, setPlaying] = useState(false);

  const trajectoriesRef = useRef<Trajectory[]>([]);
  const currentIndexRef = useRef(0);

  const phaseW = 500;
  const phaseH = 500;
  const timeW = 500;
  const timeH = 200;

  const viewRange = 5;

  const toCanvas = useCallback((x: number, y: number) => ({
    cx: phaseW / 2 + (x / viewRange) * (phaseW / 2),
    cy: phaseH / 2 - (y / viewRange) * (phaseH / 2),
  }), []);

  // RK4 step
  const rk4Step = useCallback((x: number, y: number, dt: number, muVal: number) => {
    const fx = (_x: number, _y: number) => _y;
    const fy = (_x: number, _y: number) => muVal * (1 - _x * _x) * _y - _x;

    const k1x = fx(x, y);
    const k1y = fy(x, y);
    const k2x = fx(x + 0.5 * dt * k1x, y + 0.5 * dt * k1y);
    const k2y = fy(x + 0.5 * dt * k1x, y + 0.5 * dt * k1y);
    const k3x = fx(x + 0.5 * dt * k2x, y + 0.5 * dt * k2y);
    const k3y = fy(x + 0.5 * dt * k2x, y + 0.5 * dt * k2y);
    const k4x = fx(x + dt * k3x, y + dt * k3y);
    const k4y = fy(x + dt * k3x, y + dt * k3y);

    return {
      x: x + (dt / 6) * (k1x + 2 * k2x + 2 * k3x + k4x),
      y: y + (dt / 6) * (k1y + 2 * k2y + 2 * k3y + k4y),
    };
  }, []);

  // Compute trajectories from multiple initial conditions
  const computeTrajectories = useCallback(() => {
    const dt = 0.005;
    const totalTime = 30;
    const steps = Math.floor(totalTime / dt);

    // Initial conditions: some inside, some outside the limit cycle
    const ics = [
      { x: 0.1, y: 0.1, color: '#22d3ee' },    // inside
      { x: 0.5, y: 0.0, color: '#38bdf8' },    // inside
      { x: 4.0, y: 0.0, color: '#f472b6' },    // outside
      { x: 0.0, y: 5.0, color: '#a78bfa' },    // outside
    ];

    const trajs: Trajectory[] = ics.map(ic => {
      const points: { x: number; y: number; t: number }[] = [];
      let x = ic.x;
      let y = ic.y;

      for (let i = 0; i < steps; i++) {
        if (i % 4 === 0) {
          points.push({ x, y, t: i * dt });
        }
        const next = rk4Step(x, y, dt, mu);
        x = next.x;
        y = next.y;
        if (Math.abs(x) > 20 || Math.abs(y) > 20) break;
      }

      return { points, color: ic.color };
    });

    trajectoriesRef.current = trajs;
    currentIndexRef.current = 0;
  }, [mu, rk4Step]);

  useEffect(() => {
    computeTrajectories();
    setPlaying(false);
  }, [computeTrajectories]);

  // Draw
  const draw = useCallback(() => {
    const phaseCtx = phaseCanvasRef.current?.getContext('2d');
    const timeCtx = timeCanvasRef.current?.getContext('2d');
    if (!phaseCtx || !timeCtx) return;

    const trajs = trajectoriesRef.current;
    const idx = currentIndexRef.current;

    // --- Phase portrait ---
    phaseCtx.fillStyle = '#0a0a1a';
    phaseCtx.fillRect(0, 0, phaseW, phaseH);

    // Grid
    phaseCtx.strokeStyle = 'rgba(56, 189, 248, 0.08)';
    phaseCtx.lineWidth = 0.5;
    for (let v = -viewRange; v <= viewRange; v++) {
      const p1 = toCanvas(v, -viewRange);
      const p2 = toCanvas(v, viewRange);
      phaseCtx.beginPath();
      phaseCtx.moveTo(p1.cx, p1.cy);
      phaseCtx.lineTo(p2.cx, p2.cy);
      phaseCtx.stroke();

      const p3 = toCanvas(-viewRange, v);
      const p4 = toCanvas(viewRange, v);
      phaseCtx.beginPath();
      phaseCtx.moveTo(p3.cx, p3.cy);
      phaseCtx.lineTo(p4.cx, p4.cy);
      phaseCtx.stroke();
    }

    // Axes
    phaseCtx.strokeStyle = 'rgba(56, 189, 248, 0.25)';
    phaseCtx.lineWidth = 1;
    const origin = toCanvas(0, 0);
    phaseCtx.beginPath();
    phaseCtx.moveTo(0, origin.cy);
    phaseCtx.lineTo(phaseW, origin.cy);
    phaseCtx.stroke();
    phaseCtx.beginPath();
    phaseCtx.moveTo(origin.cx, 0);
    phaseCtx.lineTo(origin.cx, phaseH);
    phaseCtx.stroke();

    // Labels
    phaseCtx.fillStyle = 'rgba(56, 189, 248, 0.6)';
    phaseCtx.font = '12px monospace';
    phaseCtx.fillText('x', phaseW - 20, origin.cy - 8);
    phaseCtx.fillText("x'", origin.cx + 8, 16);

    // Draw trajectories
    trajs.forEach((traj) => {
      const drawEnd = idx > 0 ? Math.min(idx, traj.points.length - 1) : traj.points.length - 1;

      // Full faint trail
      phaseCtx.strokeStyle = traj.color + '30';
      phaseCtx.lineWidth = 0.8;
      phaseCtx.beginPath();
      for (let i = 0; i < traj.points.length; i++) {
        const p = toCanvas(traj.points[i].x, traj.points[i].y);
        if (i === 0) phaseCtx.moveTo(p.cx, p.cy);
        else phaseCtx.lineTo(p.cx, p.cy);
      }
      phaseCtx.stroke();

      // Animated portion
      if (idx > 0) {
        phaseCtx.strokeStyle = traj.color;
        phaseCtx.lineWidth = 2;
        phaseCtx.beginPath();
        for (let i = 0; i <= drawEnd; i++) {
          const p = toCanvas(traj.points[i].x, traj.points[i].y);
          if (i === 0) phaseCtx.moveTo(p.cx, p.cy);
          else phaseCtx.lineTo(p.cx, p.cy);
        }
        phaseCtx.stroke();

        // Moving dot
        const curr = traj.points[drawEnd];
        const cp = toCanvas(curr.x, curr.y);
        phaseCtx.fillStyle = '#fff';
        phaseCtx.beginPath();
        phaseCtx.arc(cp.cx, cp.cy, 4, 0, Math.PI * 2);
        phaseCtx.fill();
        phaseCtx.fillStyle = traj.color;
        phaseCtx.beginPath();
        phaseCtx.arc(cp.cx, cp.cy, 2.5, 0, Math.PI * 2);
        phaseCtx.fill();
      }
    });

    // Origin unstable equilibrium
    phaseCtx.fillStyle = '#ef4444';
    phaseCtx.beginPath();
    phaseCtx.arc(origin.cx, origin.cy, 4, 0, Math.PI * 2);
    phaseCtx.fill();

    // --- Time series (x(t) for first trajectory) ---
    timeCtx.fillStyle = '#0a0a1a';
    timeCtx.fillRect(0, 0, timeW, timeH);

    // Grid
    timeCtx.strokeStyle = 'rgba(56, 189, 248, 0.08)';
    timeCtx.lineWidth = 0.5;
    const tMax = 30;
    for (let t = 0; t <= tMax; t += 5) {
      const tx = (t / tMax) * timeW;
      timeCtx.beginPath();
      timeCtx.moveTo(tx, 0);
      timeCtx.lineTo(tx, timeH);
      timeCtx.stroke();
    }
    // Zero line
    timeCtx.strokeStyle = 'rgba(56, 189, 248, 0.2)';
    timeCtx.beginPath();
    timeCtx.moveTo(0, timeH / 2);
    timeCtx.lineTo(timeW, timeH / 2);
    timeCtx.stroke();

    // Labels
    timeCtx.fillStyle = 'rgba(56, 189, 248, 0.6)';
    timeCtx.font = '11px monospace';
    timeCtx.fillText('t', timeW - 15, timeH / 2 + 14);
    timeCtx.fillText('x(t)', 5, 14);

    // Draw x(t) for each trajectory
    trajs.forEach((traj) => {
      const drawEnd = idx > 0 ? Math.min(idx, traj.points.length - 1) : traj.points.length - 1;
      const xAmplitude = 4;

      timeCtx.strokeStyle = traj.color + (idx > 0 ? 'ff' : '60');
      timeCtx.lineWidth = 1.2;
      timeCtx.beginPath();
      for (let i = 0; i <= drawEnd; i++) {
        const tx = (traj.points[i].t / tMax) * timeW;
        const ty = timeH / 2 - (traj.points[i].x / xAmplitude) * (timeH / 2);
        if (i === 0) timeCtx.moveTo(tx, ty);
        else timeCtx.lineTo(tx, ty);
      }
      timeCtx.stroke();
    });

    // mu label on phase
    phaseCtx.fillStyle = 'rgba(56, 189, 248, 0.8)';
    phaseCtx.font = '13px monospace';
    phaseCtx.fillText(`mu = ${mu.toFixed(2)}`, 12, 20);
  }, [mu, toCanvas]);

  // Animation loop
  useEffect(() => {
    if (!playing) return;

    const animate = () => {
      const maxLen = Math.max(...trajectoriesRef.current.map(t => t.points.length));
      if (currentIndexRef.current < maxLen - 1) {
        currentIndexRef.current += 2;
        draw();
        animFrameRef.current = requestAnimationFrame(animate);
      } else {
        setPlaying(false);
      }
    };

    animFrameRef.current = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(animFrameRef.current);
  }, [playing, draw]);

  // Initial draw
  useEffect(() => {
    draw();
  }, [draw]);

  const handleReset = () => {
    setPlaying(false);
    currentIndexRef.current = 0;
    computeTrajectories();
  };

  const handlePlayPause = () => {
    if (!playing && currentIndexRef.current >= Math.max(...trajectoriesRef.current.map(t => t.points.length)) - 2) {
      currentIndexRef.current = 0;
    }
    setPlaying(!playing);
  };

  return (
    <div>
      <div className="flex justify-center mb-2">
        <div className="border border-sky-800/30 rounded-lg overflow-hidden">
          <canvas
            ref={phaseCanvasRef}
            width={phaseW}
            height={phaseH}
            className="block"
            style={{ maxWidth: '100%', height: 'auto' }}
            aria-label="Phase portrait of the Van der Pol oscillator showing limit cycle"
          />
          <div className="bg-gray-900/60 text-center py-1 text-xs text-sky-400/70">
            Phase Portrait — trajectories converge to the limit cycle
          </div>
        </div>
      </div>

      <div className="flex justify-center mb-4">
        <div className="border border-sky-800/30 rounded-lg overflow-hidden">
          <canvas
            ref={timeCanvasRef}
            width={timeW}
            height={timeH}
            className="block"
            style={{ maxWidth: '100%', height: 'auto' }}
            aria-label="Time series x(t) of the Van der Pol oscillator"
          />
          <div className="bg-gray-900/60 text-center py-1 text-xs text-sky-400/70">
            Time Series x(t) — relaxation oscillations for large mu
          </div>
        </div>
      </div>

      {/* Controls */}
      <div className="border border-sky-800/40 rounded-lg p-4 bg-gray-900/40">
        <div className="flex items-center gap-3 mb-4">
          <ActionButton
            primary
            tone="blue"
            size="default"
            onClick={handlePlayPause}
            className="gap-2"
          >
            {playing ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
            {playing ? 'Pause' : 'Play'}
          </ActionButton>
          <ActionButton onClick={handleReset} size="default" className="gap-2">
            <RotateCcw className="w-4 h-4" />
            Reset
          </ActionButton>
        </div>

        <div className="max-w-sm">
          <label className="block text-xs text-sky-400 mb-1">
            mu (nonlinearity): {mu.toFixed(2)}
          </label>
          <RangeInput
            min={0.1}
            max={5}
            step={0.05}
            value={mu}
            onChange={(e) => setMu(parseFloat(e.target.value))}
            className="w-full"
          />
          <div className="flex justify-between text-[10px] text-sky-400/50 mt-0.5">
            <span>0.1 (nearly sinusoidal)</span>
            <span>5.0 (relaxation)</span>
          </div>
        </div>
      </div>
    </div>
  );
}
