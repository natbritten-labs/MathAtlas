'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Play, Pause, RotateCcw } from 'lucide-react';
import { ActionButton, RangeInput } from '@/components/shared/DemoControls';

/**
 * Predator-Prey (Lotka-Volterra) Demo
 * dx/dt = alpha*x - beta*x*y (prey)
 * dy/dt = delta*x*y - gamma*y (predator)
 */
export function PredatorPreyDemo() {
  const phaseCanvasRef = useRef<HTMLCanvasElement>(null);
  const timeCanvasRef = useRef<HTMLCanvasElement>(null);
  const animFrameRef = useRef<number>(0);

  const [alpha, setAlpha] = useState(1.5);
  const [beta, setBeta] = useState(1.0);
  const [gamma, setGamma] = useState(3.0);
  const [delta, setDelta] = useState(1.0);
  const [playing, setPlaying] = useState(false);
  const [initialCondition, setInitialCondition] = useState<{ x: number; y: number }>({ x: 1.0, y: 1.0 });

  const trajectoryRef = useRef<{ x: number; y: number; t: number }[]>([]);
  const currentIndexRef = useRef(0);

  const phaseW = 400;
  const phaseH = 400;
  const timeW = 400;
  const timeH = 300;

  // Phase space scaling
  const xMax = 8;
  const yMax = 8;

  const toPhaseCanvas = useCallback((x: number, y: number) => ({
    cx: (x / xMax) * phaseW,
    cy: phaseH - (y / yMax) * phaseH,
  }), []);

  // RK4 integration step
  const rk4Step = useCallback((x: number, y: number, dt: number) => {
    const fx = (xx: number, yy: number) => alpha * xx - beta * xx * yy;
    const fy = (xx: number, yy: number) => delta * xx * yy - gamma * yy;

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
  }, [alpha, beta, gamma, delta]);

  // Compute full trajectory
  const computeTrajectory = useCallback(() => {
    const traj: { x: number; y: number; t: number }[] = [];
    let { x, y } = initialCondition;
    const dt = 0.005;
    const totalTime = 20;
    const steps = Math.floor(totalTime / dt);

    for (let i = 0; i < steps; i++) {
      if (i % 4 === 0) {
        traj.push({ x, y, t: i * dt });
      }
      const next = rk4Step(x, y, dt);
      x = next.x;
      y = next.y;
      if (x < 0 || y < 0 || x > xMax * 2 || y > yMax * 2) break;
    }

    trajectoryRef.current = traj;
    currentIndexRef.current = 0;
  }, [initialCondition, rk4Step]);

  // Recompute on param/IC change
  useEffect(() => {
    computeTrajectory();
    setPlaying(false);
  }, [computeTrajectory]);

  // Draw everything
  const draw = useCallback(() => {
    const phaseCtx = phaseCanvasRef.current?.getContext('2d');
    const timeCtx = timeCanvasRef.current?.getContext('2d');
    if (!phaseCtx || !timeCtx) return;

    const traj = trajectoryRef.current;
    const idx = currentIndexRef.current;

    // --- Phase portrait ---
    phaseCtx.fillStyle = '#0a0a1a';
    phaseCtx.fillRect(0, 0, phaseW, phaseH);

    // Grid
    phaseCtx.strokeStyle = 'rgba(56, 189, 248, 0.1)';
    phaseCtx.lineWidth = 0.5;
    for (let i = 0; i <= xMax; i++) {
      const px = (i / xMax) * phaseW;
      phaseCtx.beginPath();
      phaseCtx.moveTo(px, 0);
      phaseCtx.lineTo(px, phaseH);
      phaseCtx.stroke();
    }
    for (let i = 0; i <= yMax; i++) {
      const py = phaseH - (i / yMax) * phaseH;
      phaseCtx.beginPath();
      phaseCtx.moveTo(0, py);
      phaseCtx.lineTo(phaseW, py);
      phaseCtx.stroke();
    }

    // Axis labels
    phaseCtx.fillStyle = 'rgba(56, 189, 248, 0.6)';
    phaseCtx.font = '12px monospace';
    phaseCtx.fillText('Prey (x)', phaseW - 70, phaseH - 8);
    phaseCtx.save();
    phaseCtx.translate(14, 80);
    phaseCtx.rotate(-Math.PI / 2);
    phaseCtx.fillText('Predator (y)', 0, 0);
    phaseCtx.restore();

    // Equilibrium point (gamma/delta, alpha/beta)
    const eqX = gamma / delta;
    const eqY = alpha / beta;
    const eqCanvas = toPhaseCanvas(eqX, eqY);
    phaseCtx.fillStyle = '#f59e0b';
    phaseCtx.beginPath();
    phaseCtx.arc(eqCanvas.cx, eqCanvas.cy, 6, 0, Math.PI * 2);
    phaseCtx.fill();
    phaseCtx.fillStyle = 'rgba(245, 158, 11, 0.8)';
    phaseCtx.font = '11px monospace';
    phaseCtx.fillText(`(${eqX.toFixed(1)}, ${eqY.toFixed(1)})`, eqCanvas.cx + 10, eqCanvas.cy - 8);

    // Trajectory (full trail)
    if (traj.length > 1) {
      phaseCtx.strokeStyle = 'rgba(56, 189, 248, 0.5)';
      phaseCtx.lineWidth = 1;
      phaseCtx.beginPath();
      for (let i = 0; i < traj.length; i++) {
        const p = toPhaseCanvas(traj[i].x, traj[i].y);
        if (i === 0) phaseCtx.moveTo(p.cx, p.cy);
        else phaseCtx.lineTo(p.cx, p.cy);
      }
      phaseCtx.stroke();
    }

    // Animated trail (up to current index)
    if (idx > 0) {
      phaseCtx.strokeStyle = '#22d3ee';
      phaseCtx.lineWidth = 2;
      phaseCtx.beginPath();
      for (let i = 0; i <= Math.min(idx, traj.length - 1); i++) {
        const p = toPhaseCanvas(traj[i].x, traj[i].y);
        if (i === 0) phaseCtx.moveTo(p.cx, p.cy);
        else phaseCtx.lineTo(p.cx, p.cy);
      }
      phaseCtx.stroke();

      // Moving dot on phase portrait
      const curr = traj[Math.min(idx, traj.length - 1)];
      const cp = toPhaseCanvas(curr.x, curr.y);
      phaseCtx.fillStyle = '#fff';
      phaseCtx.beginPath();
      phaseCtx.arc(cp.cx, cp.cy, 5, 0, Math.PI * 2);
      phaseCtx.fill();
      phaseCtx.fillStyle = '#22d3ee';
      phaseCtx.beginPath();
      phaseCtx.arc(cp.cx, cp.cy, 3, 0, Math.PI * 2);
      phaseCtx.fill();
    }

    // Start point
    const sp = toPhaseCanvas(initialCondition.x, initialCondition.y);
    phaseCtx.fillStyle = '#10b981';
    phaseCtx.beginPath();
    phaseCtx.arc(sp.cx, sp.cy, 4, 0, Math.PI * 2);
    phaseCtx.fill();

    // --- Time series ---
    timeCtx.fillStyle = '#0a0a1a';
    timeCtx.fillRect(0, 0, timeW, timeH);

    // Grid
    timeCtx.strokeStyle = 'rgba(56, 189, 248, 0.1)';
    timeCtx.lineWidth = 0.5;
    for (let t = 0; t <= 20; t += 2) {
      const tx = (t / 20) * timeW;
      timeCtx.beginPath();
      timeCtx.moveTo(tx, 0);
      timeCtx.lineTo(tx, timeH);
      timeCtx.stroke();
    }

    // Axis labels
    timeCtx.fillStyle = 'rgba(56, 189, 248, 0.6)';
    timeCtx.font = '11px monospace';
    timeCtx.fillText('t', timeW - 15, timeH - 8);

    const endIdx = Math.min(idx > 0 ? idx : traj.length - 1, traj.length - 1);
    const maxPopulation = 8;

    // Draw x(t) - prey in cyan
    if (traj.length > 1) {
      timeCtx.strokeStyle = '#22d3ee';
      timeCtx.lineWidth = 1.5;
      timeCtx.beginPath();
      for (let i = 0; i <= endIdx; i++) {
        const tx = (traj[i].t / 20) * timeW;
        const ty = timeH - (traj[i].x / maxPopulation) * timeH;
        if (i === 0) timeCtx.moveTo(tx, ty);
        else timeCtx.lineTo(tx, ty);
      }
      timeCtx.stroke();
    }

    // Draw y(t) - predator in rose
    if (traj.length > 1) {
      timeCtx.strokeStyle = '#fb7185';
      timeCtx.lineWidth = 1.5;
      timeCtx.beginPath();
      for (let i = 0; i <= endIdx; i++) {
        const tx = (traj[i].t / 20) * timeW;
        const ty = timeH - (traj[i].y / maxPopulation) * timeH;
        if (i === 0) timeCtx.moveTo(tx, ty);
        else timeCtx.lineTo(tx, ty);
      }
      timeCtx.stroke();
    }

    // Time cursor
    if (idx > 0 && idx < traj.length) {
      const currT = traj[idx].t;
      const tx = (currT / 20) * timeW;
      timeCtx.strokeStyle = 'rgba(255,255,255,0.3)';
      timeCtx.lineWidth = 1;
      timeCtx.setLineDash([4, 4]);
      timeCtx.beginPath();
      timeCtx.moveTo(tx, 0);
      timeCtx.lineTo(tx, timeH);
      timeCtx.stroke();
      timeCtx.setLineDash([]);
    }

    // Legend
    timeCtx.fillStyle = '#22d3ee';
    timeCtx.fillRect(timeW - 120, 10, 12, 3);
    timeCtx.fillStyle = '#22d3ee';
    timeCtx.font = '11px monospace';
    timeCtx.fillText('Prey x(t)', timeW - 104, 15);
    timeCtx.fillStyle = '#fb7185';
    timeCtx.fillRect(timeW - 120, 24, 12, 3);
    timeCtx.fillStyle = '#fb7185';
    timeCtx.fillText('Predator y(t)', timeW - 104, 29);
  }, [alpha, beta, gamma, delta, initialCondition, toPhaseCanvas]);

  // Animation loop
  useEffect(() => {
    if (!playing) return;

    const animate = () => {
      const traj = trajectoryRef.current;
      if (currentIndexRef.current < traj.length - 1) {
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

  // Handle click on phase canvas to set initial condition
  const handlePhaseClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = phaseCanvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const scaleX = phaseW / rect.width;
    const scaleY = phaseH / rect.height;
    const mx = (e.clientX - rect.left) * scaleX;
    const my = (e.clientY - rect.top) * scaleY;
    const x = (mx / phaseW) * xMax;
    const y = ((phaseH - my) / phaseH) * yMax;
    if (x > 0.1 && y > 0.1) {
      setInitialCondition({ x, y });
    }
  };

  const handleReset = () => {
    setPlaying(false);
    currentIndexRef.current = 0;
    setInitialCondition({ x: 1.0, y: 1.0 });
  };

  const handlePlayPause = () => {
    if (!playing && currentIndexRef.current >= trajectoryRef.current.length - 2) {
      currentIndexRef.current = 0;
    }
    setPlaying(!playing);
  };

  return (
    <div>
      <div className="flex flex-col lg:flex-row gap-4 justify-center items-start mb-4">
        <div className="border border-sky-800/30 rounded-lg overflow-hidden">
          <canvas
            ref={phaseCanvasRef}
            width={phaseW}
            height={phaseH}
            onClick={handlePhaseClick}
            className="cursor-crosshair block"
            style={{ maxWidth: '100%', height: 'auto' }}
            aria-label="Phase portrait of predator-prey system. Click to set initial conditions."
          />
          <div className="bg-gray-900/60 text-center py-1 text-xs text-sky-400/70">
            Phase Portrait (click to set initial conditions)
          </div>
        </div>
        <div className="border border-sky-800/30 rounded-lg overflow-hidden">
          <canvas
            ref={timeCanvasRef}
            width={timeW}
            height={timeH}
            className="block"
            style={{ maxWidth: '100%', height: 'auto' }}
            aria-label="Time series of prey and predator populations"
          />
          <div className="bg-gray-900/60 text-center py-1 text-xs text-sky-400/70">
            Time Series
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

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div>
            <label className="block text-xs text-sky-400 mb-1">
              alpha (prey growth): {alpha.toFixed(2)}
            </label>
            <RangeInput
              min={0.5}
              max={3}
              step={0.05}
              value={alpha}
              onChange={(e) => setAlpha(parseFloat(e.target.value))}
              className="w-full"
            />
          </div>
          <div>
            <label className="block text-xs text-sky-400 mb-1">
              beta (predation): {beta.toFixed(2)}
            </label>
            <RangeInput
              min={0.2}
              max={2}
              step={0.05}
              value={beta}
              onChange={(e) => setBeta(parseFloat(e.target.value))}
              className="w-full"
            />
          </div>
          <div>
            <label className="block text-xs text-sky-400 mb-1">
              gamma (predator death): {gamma.toFixed(2)}
            </label>
            <RangeInput
              min={0.5}
              max={5}
              step={0.1}
              value={gamma}
              onChange={(e) => setGamma(parseFloat(e.target.value))}
              className="w-full"
            />
          </div>
          <div>
            <label className="block text-xs text-sky-400 mb-1">
              delta (predator growth): {delta.toFixed(2)}
            </label>
            <RangeInput
              min={0.2}
              max={2}
              step={0.05}
              value={delta}
              onChange={(e) => setDelta(parseFloat(e.target.value))}
              className="w-full"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
