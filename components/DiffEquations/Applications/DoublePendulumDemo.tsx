'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { Play, Pause, RotateCcw } from 'lucide-react';
import { ActionButton, RangeInput } from '@/components/shared/DemoControls';

/**
 * DoublePendulumDemo - Chaotic double pendulum with two side-by-side
 * pendulums starting from nearly identical initial conditions.
 * Rainbow-colored trail shows the path of each pendulum's tip.
 */
export function DoublePendulumDemo() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const stateRef = useRef({
    // Pendulum A
    a1_a: 0, a2_a: 0, w1_a: 0, w2_a: 0,
    trailA: [] as { x: number; y: number }[],
    // Pendulum B (slightly different initial condition)
    a1_b: 0, a2_b: 0, w1_b: 0, w2_b: 0,
    trailB: [] as { x: number; y: number }[],
    time: 0,
    running: true,
  });

  const [angle2, setAngle2] = useState(2.5);
  const [running, setRunning] = useState(true);
  const [resetKey, setResetKey] = useState(0);

  const WIDTH = 700;
  const HEIGHT = 500;
  const L1 = 80;
  const L2 = 80;
  const M1 = 1;
  const M2 = 1;
  const G = 9.81;
  const DELTA = 0.001; // Tiny difference for chaos demonstration

  // RK4 step for double pendulum
  const step = useCallback((a1: number, a2: number, w1: number, w2: number, dt: number) => {
    const derivs = (a1: number, a2: number, w1: number, w2: number) => {
      const da = a1 - a2;
      const den1 = (2 * M1 + M2 - M2 * Math.cos(2 * da));
      const den2 = den1;

      const dw1 = (
        -G * (2 * M1 + M2) * Math.sin(a1)
        - M2 * G * Math.sin(a1 - 2 * a2)
        - 2 * Math.sin(da) * M2 * (w2 * w2 * L2 + w1 * w1 * L1 * Math.cos(da))
      ) / (L1 * den1);

      const dw2 = (
        2 * Math.sin(da) * (
          w1 * w1 * L1 * (M1 + M2)
          + G * (M1 + M2) * Math.cos(a1)
          + w2 * w2 * L2 * M2 * Math.cos(da)
        )
      ) / (L2 * den2);

      return { da1: w1, da2: w2, dw1, dw2 };
    };

    const k1 = derivs(a1, a2, w1, w2);
    const k2 = derivs(
      a1 + k1.da1 * dt / 2, a2 + k1.da2 * dt / 2,
      w1 + k1.dw1 * dt / 2, w2 + k1.dw2 * dt / 2
    );
    const k3 = derivs(
      a1 + k2.da1 * dt / 2, a2 + k2.da2 * dt / 2,
      w1 + k2.dw1 * dt / 2, w2 + k2.dw2 * dt / 2
    );
    const k4 = derivs(
      a1 + k3.da1 * dt, a2 + k3.da2 * dt,
      w1 + k3.dw1 * dt, w2 + k3.dw2 * dt
    );

    return {
      a1: a1 + (k1.da1 + 2 * k2.da1 + 2 * k3.da1 + k4.da1) * dt / 6,
      a2: a2 + (k1.da2 + 2 * k2.da2 + 2 * k3.da2 + k4.da2) * dt / 6,
      w1: w1 + (k1.dw1 + 2 * k2.dw1 + 2 * k3.dw1 + k4.dw1) * dt / 6,
      w2: w2 + (k1.dw2 + 2 * k2.dw2 + 2 * k3.dw2 + k4.dw2) * dt / 6,
    };
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Initialize both pendulums
    const st = stateRef.current;
    st.a1_a = Math.PI / 2;
    st.a2_a = angle2;
    st.w1_a = 0;
    st.w2_a = 0;
    st.trailA = [];

    st.a1_b = Math.PI / 2;
    st.a2_b = angle2 + DELTA;
    st.w1_b = 0;
    st.w2_b = 0;
    st.trailB = [];

    st.time = 0;
    st.running = running;

    const dt = 0.02;
    const subSteps = 3;
    const pivotAx = WIDTH / 2 - 100;
    const pivotBx = WIDTH / 2 + 100;
    const pivotY = 120;

    const hslColor = (hue: number, alpha: number) =>
      `hsla(${hue % 360}, 90%, 60%, ${alpha})`;

    const draw = () => {
      if (st.running) {
        for (let s = 0; s < subSteps; s++) {
          const resA = step(st.a1_a, st.a2_a, st.w1_a, st.w2_a, dt);
          st.a1_a = resA.a1; st.a2_a = resA.a2; st.w1_a = resA.w1; st.w2_a = resA.w2;

          const resB = step(st.a1_b, st.a2_b, st.w1_b, st.w2_b, dt);
          st.a1_b = resB.a1; st.a2_b = resB.a2; st.w1_b = resB.w1; st.w2_b = resB.w2;
        }
        st.time += dt * subSteps;

        // Tip positions
        const tipAx = pivotAx + L1 * Math.sin(st.a1_a) + L2 * Math.sin(st.a2_a);
        const tipAy = pivotY + L1 * Math.cos(st.a1_a) + L2 * Math.cos(st.a2_a);
        st.trailA.push({ x: tipAx, y: tipAy });

        const tipBx = pivotBx + L1 * Math.sin(st.a1_b) + L2 * Math.sin(st.a2_b);
        const tipBy = pivotY + L1 * Math.cos(st.a1_b) + L2 * Math.cos(st.a2_b);
        st.trailB.push({ x: tipBx, y: tipBy });

        if (st.trailA.length > 1200) st.trailA = st.trailA.slice(-1000);
        if (st.trailB.length > 1200) st.trailB = st.trailB.slice(-1000);
      }

      // Clear
      ctx.fillStyle = '#0a0a1a';
      ctx.fillRect(0, 0, WIDTH, HEIGHT);

      // Subtle glow
      const glow = ctx.createRadialGradient(WIDTH / 2, HEIGHT / 2, 0, WIDTH / 2, HEIGHT / 2, 300);
      glow.addColorStop(0, 'rgba(14, 165, 233, 0.03)');
      glow.addColorStop(1, 'rgba(10, 10, 26, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, WIDTH, HEIGHT);

      // Divider
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 1;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(WIDTH / 2, 10);
      ctx.lineTo(WIDTH / 2, HEIGHT - 10);
      ctx.stroke();
      ctx.setLineDash([]);

      // Labels
      ctx.fillStyle = '#64748b';
      ctx.font = '11px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`Pendulum A: \u03B8\u2082 = ${angle2.toFixed(3)}`, pivotAx, 20);
      ctx.fillText(`Pendulum B: \u03B8\u2082 = ${(angle2 + DELTA).toFixed(3)}`, pivotBx, 20);

      // Draw trails with rainbow gradient
      const drawTrail = (trail: typeof st.trailA) => {
        if (trail.length < 2) return;
        for (let i = 1; i < trail.length; i++) {
          const hue = (i / trail.length) * 360;
          const alpha = (i / trail.length) * 0.8;
          ctx.beginPath();
          ctx.moveTo(trail[i - 1].x, trail[i - 1].y);
          ctx.lineTo(trail[i].x, trail[i].y);
          ctx.strokeStyle = hslColor(hue, alpha);
          ctx.lineWidth = 1.5;
          ctx.stroke();
        }
      };

      drawTrail(st.trailA);
      drawTrail(st.trailB);

      // Draw pendulums
      const drawPendulum = (px: number, py: number, a1: number, a2: number, color: string) => {
        const x1 = px + L1 * Math.sin(a1);
        const y1 = py + L1 * Math.cos(a1);
        const x2 = x1 + L2 * Math.sin(a2);
        const y2 = y1 + L2 * Math.cos(a2);

        // Rods
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(x1, y1);
        ctx.strokeStyle = '#94a3b8';
        ctx.lineWidth = 3;
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.strokeStyle = '#94a3b8';
        ctx.lineWidth = 3;
        ctx.stroke();

        // Pivot
        ctx.beginPath();
        ctx.arc(px, py, 4, 0, Math.PI * 2);
        ctx.fillStyle = '#475569';
        ctx.fill();

        // Mass 1
        ctx.beginPath();
        ctx.arc(x1, y1, 8, 0, Math.PI * 2);
        ctx.fillStyle = color;
        ctx.shadowColor = color;
        ctx.shadowBlur = 10;
        ctx.fill();
        ctx.shadowBlur = 0;

        // Mass 2
        ctx.beginPath();
        ctx.arc(x2, y2, 8, 0, Math.PI * 2);
        ctx.fillStyle = color;
        ctx.shadowColor = color;
        ctx.shadowBlur = 10;
        ctx.fill();
        ctx.shadowBlur = 0;
      };

      drawPendulum(pivotAx, pivotY, st.a1_a, st.a2_a, '#22d3ee');
      drawPendulum(pivotBx, pivotY, st.a1_b, st.a2_b, '#f472b6');

      // Divergence measure

      // Angular difference
      const angDiff = Math.abs(st.a2_a - st.a2_b);
      const diverged = angDiff > 0.1;

      ctx.fillStyle = '#94a3b8';
      ctx.font = '11px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`t = ${st.time.toFixed(1)}s`, WIDTH / 2, HEIGHT - 40);
      ctx.fillText(`|\u0394\u03B8| = ${angDiff.toFixed(4)}`, WIDTH / 2, HEIGHT - 22);

      if (diverged) {
        ctx.fillStyle = '#ef4444';
        ctx.font = 'bold 12px sans-serif';
        ctx.fillText('DIVERGED - Chaos!', WIDTH / 2, HEIGHT - 6);
      }

      // Title
      ctx.fillStyle = '#e2e8f0';
      ctx.font = 'bold 14px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Double Pendulum - Sensitivity to Initial Conditions', WIDTH / 2, 46);

      animRef.current = requestAnimationFrame(draw);
    };

    animRef.current = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(animRef.current);
  }, [angle2, resetKey, running, step]);

  useEffect(() => {
    stateRef.current.running = running;
  }, [running]);

  const handleReset = () => {
    setRunning(true);
    setResetKey((k) => k + 1);
  };

  return (
    <div>
      <canvas
        ref={canvasRef}
        width={WIDTH}
        height={HEIGHT}
        className="w-full rounded-lg"
        style={{ maxWidth: WIDTH }}
      />
      <div className="mt-3 border border-border rounded-lg p-4 bg-white dark:bg-gray-800/50">
        <div className="flex flex-wrap gap-6 mb-3">
          <label className="flex flex-col gap-1 text-sm text-foreground/80">
            <span>
              Initial angle &theta;<sub>2</sub> = {angle2.toFixed(2)} rad
            </span>
            <RangeInput
              min={0.5}
              max={3.1}
              step={0.01}
              value={angle2}
              onChange={(e) => { setAngle2(parseFloat(e.target.value)); handleReset(); }}
              className="w-52"
            />
            <span className="text-xs text-gray-400">
              Small angles = regular, large = chaotic
            </span>
          </label>
        </div>
        <div className="flex items-center gap-3">
          <ActionButton
            primary
            tone="blue"
            size="default"
            onClick={() => setRunning(!running)}
            className="gap-1.5"
          >
            {running ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            {running ? 'Pause' : 'Play'}
          </ActionButton>
          <ActionButton onClick={handleReset} size="default" className="gap-1.5">
            <RotateCcw className="w-3.5 h-3.5" />
            Reset
          </ActionButton>
          <span className="ml-auto text-xs text-gray-400">
            Difference: &Delta;&theta; = {DELTA}
          </span>
        </div>
      </div>
    </div>
  );
}
