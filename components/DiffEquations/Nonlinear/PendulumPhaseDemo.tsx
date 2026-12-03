'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Play, Pause, RotateCcw } from 'lucide-react';
import { ActionButton, RangeInput } from '@/components/shared/DemoControls';

/**
 * Nonlinear Pendulum Phase Portrait Demo
 * theta'' + (g/L)*sin(theta) = 0
 * System: d(theta)/dt = omega, d(omega)/dt = -(g/L)*sin(theta)
 */
export function PendulumPhaseDemo() {
  const pendCanvasRef = useRef<HTMLCanvasElement>(null);
  const phaseCanvasRef = useRef<HTMLCanvasElement>(null);
  const animFrameRef = useRef<number>(0);

  const [omega0, setOmega0] = useState(1.8);
  const [playing, setPlaying] = useState(false);

  const trajectoryRef = useRef<{ theta: number; omega: number; t: number }[]>([]);
  const currentIndexRef = useRef(0);

  // Additional background trajectories for the full phase portrait
  const bgTrajectoriesRef = useRef<{ theta: number; omega: number }[][]>([]);

  const pendW = 200;
  const pendH = 300;
  const phaseW = 500;
  const phaseH = 500;

  const gOverL = 9.81;
  const thetaRange = Math.PI * 1.5;
  const omegaRange = 8;

  const toPhaseCanvas = useCallback((theta: number, omega: number) => ({
    cx: phaseW / 2 + (theta / thetaRange) * (phaseW / 2),
    cy: phaseH / 2 - (omega / omegaRange) * (phaseH / 2),
  }), []);

  // RK4
  const rk4Step = useCallback((theta: number, omega: number, dt: number) => {
    const fTheta = (_t: number, _o: number) => _o;
    const fOmega = (_t: number, _o: number) => -gOverL * Math.sin(_t);

    const k1t = fTheta(theta, omega);
    const k1o = fOmega(theta, omega);
    const k2t = fTheta(theta + 0.5 * dt * k1t, omega + 0.5 * dt * k1o);
    const k2o = fOmega(theta + 0.5 * dt * k1t, omega + 0.5 * dt * k1o);
    const k3t = fTheta(theta + 0.5 * dt * k2t, omega + 0.5 * dt * k2o);
    const k3o = fOmega(theta + 0.5 * dt * k2t, omega + 0.5 * dt * k2o);
    const k4t = fTheta(theta + dt * k3t, omega + dt * k3o);
    const k4o = fOmega(theta + dt * k3t, omega + dt * k3o);

    return {
      theta: theta + (dt / 6) * (k1t + 2 * k2t + 2 * k3t + k4t),
      omega: omega + (dt / 6) * (k1o + 2 * k2o + 2 * k3o + k4o),
    };
  }, []);

  // Compute the main trajectory and background phase portrait
  const computeAll = useCallback(() => {
    const dt = 0.004;
    const totalTime = 20;
    const steps = Math.floor(totalTime / dt);

    // Main trajectory from theta=0, omega=omega0
    const traj: { theta: number; omega: number; t: number }[] = [];
    let theta = 0;
    let omega = omega0;

    for (let i = 0; i < steps; i++) {
      if (i % 3 === 0) {
        traj.push({ theta, omega, t: i * dt });
      }
      const next = rk4Step(theta, omega, dt);
      theta = next.theta;
      omega = next.omega;
    }
    trajectoryRef.current = traj;
    currentIndexRef.current = 0;

    // Background trajectories for phase portrait
    const bgTrajs: { theta: number; omega: number }[][] = [];

    // Closed orbits (libration) at various energy levels
    const librationOmegas = [0.5, 1.0, 1.5, 2.0, 2.5, 3.0];
    for (const w0 of librationOmegas) {
      // Only below separatrix energy: E = 0.5*w^2 - gOverL*cos(theta), separatrix at E = gOverL,
      // so starting from theta=0 that means 0.5*w0^2 < 2*gOverL
      if (0.5 * w0 * w0 < 2 * gOverL) {
        const pts: { theta: number; omega: number }[] = [];
        let th = 0;
        let om = w0;
        for (let i = 0; i < 4000; i++) {
          if (i % 2 === 0) pts.push({ theta: th, omega: om });
          const n = rk4Step(th, om, 0.005);
          th = n.theta;
          om = n.omega;
        }
        bgTrajs.push(pts);
      }
    }

    // Separatrix: energy E = gOverL (connects saddle points at theta=+-pi)
    const sepEps = 0.001;
    for (const sign of [1, -1]) {
      const pts: { theta: number; omega: number }[] = [];
      let th = -Math.PI + sepEps * sign;
      // omega from energy conservation: 0.5*w^2 = gOverL*(1 + cos(theta))
      let om = sign * Math.sqrt(2 * gOverL * (1 + Math.cos(th)));
      for (let i = 0; i < 4000; i++) {
        if (i % 2 === 0) pts.push({ theta: th, omega: om });
        const n = rk4Step(th, om, 0.004);
        th = n.theta;
        om = n.omega;
        if (Math.abs(th) > thetaRange * 1.2) break;
      }
      bgTrajs.push(pts);
    }

    // Rotation orbits (above separatrix)
    const rotationOmegas = [6.5, 7.2, 8.0];
    for (const w0 of rotationOmegas) {
      const pts: { theta: number; omega: number }[] = [];
      let th = 0;
      let om = w0;
      for (let i = 0; i < 5000; i++) {
        if (i % 2 === 0) pts.push({ theta: th, omega: om });
        const n = rk4Step(th, om, 0.004);
        th = n.theta;
        om = n.omega;
        if (Math.abs(th) > thetaRange * 2) break;
      }
      bgTrajs.push(pts);
      // Negative rotation
      const pts2: { theta: number; omega: number }[] = [];
      th = 0;
      om = -w0;
      for (let i = 0; i < 5000; i++) {
        if (i % 2 === 0) pts2.push({ theta: th, omega: om });
        const n = rk4Step(th, om, 0.004);
        th = n.theta;
        om = n.omega;
        if (Math.abs(th) > thetaRange * 2) break;
      }
      bgTrajs.push(pts2);
    }

    bgTrajectoriesRef.current = bgTrajs;
  }, [omega0, rk4Step]);

  useEffect(() => {
    computeAll();
    setPlaying(false);
  }, [computeAll]);

  // Draw pendulum animation
  const drawPendulum = useCallback((ctx: CanvasRenderingContext2D, theta: number) => {
    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, pendW, pendH);

    const pivotX = pendW / 2;
    const pivotY = 60;
    const rodLength = 140;

    const bobX = pivotX + rodLength * Math.sin(theta);
    const bobY = pivotY + rodLength * Math.cos(theta);

    // Pivot
    ctx.fillStyle = '#64748b';
    ctx.beginPath();
    ctx.arc(pivotX, pivotY, 5, 0, Math.PI * 2);
    ctx.fill();

    // Rod
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(pivotX, pivotY);
    ctx.lineTo(bobX, bobY);
    ctx.stroke();

    // Bob
    ctx.fillStyle = '#22d3ee';
    ctx.beginPath();
    ctx.arc(bobX, bobY, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#0e7490';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Trail arc
    ctx.strokeStyle = 'rgba(34, 211, 238, 0.15)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(pivotX, pivotY, rodLength, -Math.PI / 2, Math.PI * 1.5);
    ctx.stroke();

    // Label
    ctx.fillStyle = 'rgba(56, 189, 248, 0.6)';
    ctx.font = '11px monospace';
    const thetaDeg = ((theta * 180) / Math.PI).toFixed(1);
    ctx.fillText(`theta = ${thetaDeg} deg`, 10, pendH - 12);
  }, []);

  // Draw everything
  const draw = useCallback(() => {
    const pendCtx = pendCanvasRef.current?.getContext('2d');
    const phaseCtx = phaseCanvasRef.current?.getContext('2d');
    if (!pendCtx || !phaseCtx) return;

    const traj = trajectoryRef.current;
    const idx = currentIndexRef.current;
    const bgTrajs = bgTrajectoriesRef.current;

    // Current theta for pendulum
    const currentPoint = idx > 0 && idx < traj.length
      ? traj[idx]
      : traj[0] || { theta: 0, omega: omega0, t: 0 };

    drawPendulum(pendCtx, currentPoint.theta);

    // --- Phase portrait ---
    phaseCtx.fillStyle = '#0a0a1a';
    phaseCtx.fillRect(0, 0, phaseW, phaseH);

    // Grid
    phaseCtx.strokeStyle = 'rgba(56, 189, 248, 0.06)';
    phaseCtx.lineWidth = 0.5;
    for (let v = -4; v <= 4; v++) {
      const p1 = toPhaseCanvas(v, -omegaRange);
      const p2 = toPhaseCanvas(v, omegaRange);
      phaseCtx.beginPath();
      phaseCtx.moveTo(p1.cx, p1.cy);
      phaseCtx.lineTo(p2.cx, p2.cy);
      phaseCtx.stroke();
    }
    for (let v = -8; v <= 8; v += 2) {
      const p1 = toPhaseCanvas(-thetaRange, v);
      const p2 = toPhaseCanvas(thetaRange, v);
      phaseCtx.beginPath();
      phaseCtx.moveTo(p1.cx, p1.cy);
      phaseCtx.lineTo(p2.cx, p2.cy);
      phaseCtx.stroke();
    }

    // Axes
    phaseCtx.strokeStyle = 'rgba(56, 189, 248, 0.2)';
    phaseCtx.lineWidth = 1;
    const origin = toPhaseCanvas(0, 0);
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
    phaseCtx.fillText('theta', phaseW - 45, origin.cy - 8);
    phaseCtx.fillText("theta'", origin.cx + 8, 16);

    // Mark saddle points at theta = +-pi
    for (const sTheta of [-Math.PI, Math.PI]) {
      const sp = toPhaseCanvas(sTheta, 0);
      phaseCtx.fillStyle = '#ef4444';
      phaseCtx.beginPath();
      phaseCtx.arc(sp.cx, sp.cy, 5, 0, Math.PI * 2);
      phaseCtx.fill();
    }

    // Stable center at origin
    phaseCtx.fillStyle = '#10b981';
    phaseCtx.beginPath();
    phaseCtx.arc(origin.cx, origin.cy, 5, 0, Math.PI * 2);
    phaseCtx.fill();

    // Pi labels
    phaseCtx.fillStyle = 'rgba(239, 68, 68, 0.7)';
    phaseCtx.font = '11px monospace';
    const piLeft = toPhaseCanvas(-Math.PI, 0);
    phaseCtx.fillText('-pi', piLeft.cx - 10, piLeft.cy + 18);
    const piRight = toPhaseCanvas(Math.PI, 0);
    phaseCtx.fillText('pi', piRight.cx - 5, piRight.cy + 18);

    // Background trajectories
    bgTrajs.forEach((pts, i) => {
      // Separatrices are after libration orbits
      const isSeparatrix = i >= bgTrajs.length - 2 - 6 && i < bgTrajs.length - 6;
      const isRotation = i >= bgTrajs.length - 6;

      if (isSeparatrix) {
        phaseCtx.strokeStyle = 'rgba(251, 146, 60, 0.6)';
        phaseCtx.lineWidth = 1.5;
      } else if (isRotation) {
        phaseCtx.strokeStyle = 'rgba(167, 139, 250, 0.3)';
        phaseCtx.lineWidth = 0.8;
      } else {
        phaseCtx.strokeStyle = 'rgba(56, 189, 248, 0.2)';
        phaseCtx.lineWidth = 0.8;
      }

      phaseCtx.beginPath();
      let started = false;
      for (const pt of pts) {
        if (Math.abs(pt.theta) > thetaRange) {
          started = false;
          continue;
        }
        const p = toPhaseCanvas(pt.theta, pt.omega);
        if (!started) {
          phaseCtx.moveTo(p.cx, p.cy);
          started = true;
        } else {
          phaseCtx.lineTo(p.cx, p.cy);
        }
      }
      phaseCtx.stroke();
    });

    // Main trajectory
    if (traj.length > 1) {
      const drawEnd = idx > 0 ? Math.min(idx, traj.length - 1) : traj.length - 1;

      // Full faint trail
      phaseCtx.strokeStyle = 'rgba(34, 211, 238, 0.25)';
      phaseCtx.lineWidth = 1;
      phaseCtx.beginPath();
      let started = false;
      for (let i = 0; i < traj.length; i++) {
        if (Math.abs(traj[i].theta) > thetaRange) { started = false; continue; }
        const p = toPhaseCanvas(traj[i].theta, traj[i].omega);
        if (!started) { phaseCtx.moveTo(p.cx, p.cy); started = true; }
        else phaseCtx.lineTo(p.cx, p.cy);
      }
      phaseCtx.stroke();

      // Animated portion
      if (idx > 0) {
        phaseCtx.strokeStyle = '#22d3ee';
        phaseCtx.lineWidth = 2.5;
        phaseCtx.beginPath();
        started = false;
        for (let i = 0; i <= drawEnd; i++) {
          if (Math.abs(traj[i].theta) > thetaRange) { started = false; continue; }
          const p = toPhaseCanvas(traj[i].theta, traj[i].omega);
          if (!started) { phaseCtx.moveTo(p.cx, p.cy); started = true; }
          else phaseCtx.lineTo(p.cx, p.cy);
        }
        phaseCtx.stroke();

        // Moving dot
        if (Math.abs(traj[drawEnd].theta) <= thetaRange) {
          const cp = toPhaseCanvas(traj[drawEnd].theta, traj[drawEnd].omega);
          phaseCtx.fillStyle = '#fff';
          phaseCtx.beginPath();
          phaseCtx.arc(cp.cx, cp.cy, 5, 0, Math.PI * 2);
          phaseCtx.fill();
          phaseCtx.fillStyle = '#22d3ee';
          phaseCtx.beginPath();
          phaseCtx.arc(cp.cx, cp.cy, 3, 0, Math.PI * 2);
          phaseCtx.fill();
        }
      }
    }

    // Legend
    phaseCtx.font = '10px monospace';
    phaseCtx.fillStyle = 'rgba(56, 189, 248, 0.5)';
    phaseCtx.fillText('Libration (closed orbits)', 10, phaseH - 40);
    phaseCtx.fillStyle = 'rgba(251, 146, 60, 0.7)';
    phaseCtx.fillText('Separatrix', 10, phaseH - 26);
    phaseCtx.fillStyle = 'rgba(167, 139, 250, 0.5)';
    phaseCtx.fillText('Rotation (open orbits)', 10, phaseH - 12);
  }, [omega0, toPhaseCanvas, drawPendulum]);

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

  // Click on phase portrait to set initial condition
  const handlePhaseClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = phaseCanvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const scaleX = phaseW / rect.width;
    const scaleY = phaseH / rect.height;
    const mx = (e.clientX - rect.left) * scaleX;
    const my = (e.clientY - rect.top) * scaleY;

    // Convert back to theta, omega
    const theta = ((mx - phaseW / 2) / (phaseW / 2)) * thetaRange;
    const omega = -((my - phaseH / 2) / (phaseH / 2)) * omegaRange;

    // Recompute trajectory from this new IC
    const dt = 0.004;
    const totalTime = 20;
    const steps = Math.floor(totalTime / dt);
    const traj: { theta: number; omega: number; t: number }[] = [];
    let th = theta;
    let om = omega;
    for (let i = 0; i < steps; i++) {
      if (i % 3 === 0) traj.push({ theta: th, omega: om, t: i * dt });
      const next = rk4Step(th, om, dt);
      th = next.theta;
      om = next.omega;
    }
    trajectoryRef.current = traj;
    currentIndexRef.current = 0;
    setPlaying(false);
    draw();
  };

  const handleReset = () => {
    setPlaying(false);
    currentIndexRef.current = 0;
    setOmega0(1.8);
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
            ref={pendCanvasRef}
            width={pendW}
            height={pendH}
            className="block"
            style={{ maxWidth: '100%', height: 'auto' }}
            aria-label="Animated pendulum swinging"
          />
          <div className="bg-gray-900/60 text-center py-1 text-xs text-sky-400/70">
            Pendulum Animation
          </div>
        </div>
        <div className="border border-sky-800/30 rounded-lg overflow-hidden">
          <canvas
            ref={phaseCanvasRef}
            width={phaseW}
            height={phaseH}
            onClick={handlePhaseClick}
            className="cursor-crosshair block"
            style={{ maxWidth: '100%', height: 'auto' }}
            aria-label="Phase portrait of nonlinear pendulum. Click to place trajectories."
          />
          <div className="bg-gray-900/60 text-center py-1 text-xs text-sky-400/70">
            Phase Portrait (click to set initial condition)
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
            Initial angular velocity (ω<sub>0</sub>): {omega0.toFixed(2)} rad/s
          </label>
          <RangeInput
            min={0.2}
            max={7}
            step={0.1}
            value={omega0}
            onChange={(e) => setOmega0(parseFloat(e.target.value))}
            className="w-full"
          />
          <div className="flex justify-between text-[10px] text-sky-400/50 mt-0.5">
            <span>Small oscillation</span>
            <span>Separatrix ~ {(2 * Math.sqrt(gOverL)).toFixed(1)}</span>
            <span>Full rotation</span>
          </div>
        </div>
      </div>
    </div>
  );
}
