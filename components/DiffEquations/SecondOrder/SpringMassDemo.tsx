'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { Play, Pause, RotateCcw } from 'lucide-react';
import { ActionButton, RangeInput } from '@/components/shared/DemoControls';

/**
 * SpringMassDemo - Animated spring-mass system with real-time displacement plot.
 * LEFT: spring connected to wall with oscillating mass block.
 * RIGHT: x(t) displacement curve building in real time.
 */
export function SpringMassDemo() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const stateRef = useRef({
    time: 0,
    trail: [] as { t: number; x: number }[],
    running: true,
  });

  const [mass, setMass] = useState(1.0);
  const [springK, setSpringK] = useState(4.0);
  const [damping, setDamping] = useState(0.5);
  const [running, setRunning] = useState(true);
  const [resetKey, setResetKey] = useState(0);

  const WIDTH = 700;
  const HEIGHT = 400;

  // Determine damping regime
  const getRegime = useCallback(
    (m: number, b: number, k: number) => {
      const disc = b * b - 4 * m * k;
      if (Math.abs(disc) < 0.01) return 'critically damped';
      if (disc < 0) return 'underdamped';
      return 'overdamped';
    },
    []
  );

  const regimeColor = useCallback(
    (regime: string) => {
      if (regime === 'underdamped') return '#22c55e';
      if (regime === 'critically damped') return '#f97316';
      return '#ef4444';
    },
    []
  );

  // Analytical solution for x(t) with x(0)=1, x'(0)=0
  const solve = useCallback(
    (t: number, m: number, b: number, k: number): number => {
      const gamma = b / (2 * m);
      const omega0sq = k / m;
      const disc = gamma * gamma - omega0sq;

      if (Math.abs(disc) < 0.001) {
        // Critically damped: x = (1 + gamma*t) * e^(-gamma*t)
        return (1 + gamma * t) * Math.exp(-gamma * t);
      } else if (disc < 0) {
        // Underdamped: x = e^(-gamma*t) * (cos(wd*t) + (gamma/wd)*sin(wd*t))
        const wd = Math.sqrt(-disc);
        return (
          Math.exp(-gamma * t) *
          (Math.cos(wd * t) + (gamma / wd) * Math.sin(wd * t))
        );
      } else {
        // Overdamped: x = A*e^(r1*t) + B*e^(r2*t)
        const sqrtDisc = Math.sqrt(disc);
        const r1 = -gamma + sqrtDisc;
        const r2 = -gamma - sqrtDisc;
        const A = r2 / (r2 - r1);
        const B = 1 - A;
        return A * Math.exp(r1 * t) + B * Math.exp(r2 * t);
      }
    },
    []
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    stateRef.current.time = 0;
    stateRef.current.trail = [];
    stateRef.current.running = running;

    const dt = 1 / 60;
    const PLOT_LEFT = 360;
    const PLOT_RIGHT = WIDTH - 20;
    const PLOT_TOP = 40;
    const PLOT_BOTTOM = HEIGHT - 40;
    const PLOT_MID_Y = (PLOT_TOP + PLOT_BOTTOM) / 2;
    const PLOT_WIDTH = PLOT_RIGHT - PLOT_LEFT;
    const PLOT_HEIGHT = PLOT_BOTTOM - PLOT_TOP;
    const TIME_WINDOW = 12; // seconds of visible plot

    // Spring-mass area
    const SPRING_LEFT = 20;
    const SPRING_RIGHT = 330;
    const SPRING_MID_Y = HEIGHT / 2;
    const WALL_X = SPRING_LEFT + 20;
    const EQUILIBRIUM_X = 200;
    const BLOCK_SIZE = 40;

    const regime = getRegime(mass, damping, springK);
    const color = regimeColor(regime);

    function drawSpring(
      ctx: CanvasRenderingContext2D,
      x1: number,
      y1: number,
      x2: number,
      y2: number,
      coils: number
    ) {
      const dx = x2 - x1;
      const len = Math.abs(dx);
      const coilWidth = 12;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      const segLen = len / (coils * 2 + 2);
      let cx = x1 + segLen;
      for (let i = 0; i < coils; i++) {
        ctx.lineTo(cx, y1 - coilWidth);
        cx += segLen;
        ctx.lineTo(cx, y1 + coilWidth);
        cx += segLen;
      }
      ctx.lineTo(x2, y2);
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    const draw = () => {
      if (stateRef.current.running) {
        stateRef.current.time += dt;
      }
      const t = stateRef.current.time;
      const x = solve(t, mass, damping, springK);

      // Record trail
      if (stateRef.current.running) {
        stateRef.current.trail.push({ t, x });
        // Keep reasonable amount
        if (stateRef.current.trail.length > 2000) {
          stateRef.current.trail = stateRef.current.trail.slice(-1500);
        }
      }

      ctx.clearRect(0, 0, WIDTH, HEIGHT);

      // Background
      ctx.fillStyle = '#0a0a1a';
      ctx.fillRect(0, 0, WIDTH, HEIGHT);

      // Subtle glow
      const glow = ctx.createRadialGradient(170, HEIGHT / 2, 0, 170, HEIGHT / 2, 200);
      glow.addColorStop(0, 'rgba(14, 165, 233, 0.04)');
      glow.addColorStop(1, 'rgba(10, 10, 26, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, WIDTH, HEIGHT);

      // === LEFT: Spring-mass system ===

      // Wall
      ctx.fillStyle = '#475569';
      ctx.fillRect(WALL_X - 5, SPRING_MID_Y - 60, 8, 120);
      // Hatching
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 1;
      for (let i = 0; i < 8; i++) {
        const yy = SPRING_MID_Y - 55 + i * 15;
        ctx.beginPath();
        ctx.moveTo(WALL_X - 5, yy);
        ctx.lineTo(WALL_X - 15, yy + 10);
        ctx.stroke();
      }

      // Block position
      const displacement = x * 60; // scale to pixels
      const blockX = EQUILIBRIUM_X + displacement;

      // Spring
      drawSpring(ctx, WALL_X + 3, SPRING_MID_Y, blockX - BLOCK_SIZE / 2, SPRING_MID_Y, 8);

      // Block
      ctx.fillStyle = '#0ea5e9';
      ctx.shadowColor = '#0ea5e9';
      ctx.shadowBlur = 15;
      ctx.fillRect(
        blockX - BLOCK_SIZE / 2,
        SPRING_MID_Y - BLOCK_SIZE / 2,
        BLOCK_SIZE,
        BLOCK_SIZE
      );
      ctx.shadowBlur = 0;

      // Mass label
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 14px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('m', blockX, SPRING_MID_Y + 5);

      // Ground line
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 1;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(WALL_X, SPRING_MID_Y + BLOCK_SIZE / 2 + 10);
      ctx.lineTo(SPRING_RIGHT, SPRING_MID_Y + BLOCK_SIZE / 2 + 10);
      ctx.stroke();
      ctx.setLineDash([]);

      // Equilibrium dashed line
      ctx.strokeStyle = '#475569';
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.moveTo(EQUILIBRIUM_X, SPRING_MID_Y - 70);
      ctx.lineTo(EQUILIBRIUM_X, SPRING_MID_Y + 70);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = '#64748b';
      ctx.font = '10px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('x=0', EQUILIBRIUM_X, SPRING_MID_Y + 85);

      // ODE display
      ctx.fillStyle = '#e2e8f0';
      ctx.font = '14px monospace';
      ctx.textAlign = 'left';
      ctx.fillText(`${mass.toFixed(1)}x'' + ${damping.toFixed(1)}x' + ${springK.toFixed(1)}x = 0`, SPRING_LEFT + 10, 30);

      // Regime label
      ctx.fillStyle = color;
      ctx.font = 'bold 12px sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(regime.toUpperCase(), SPRING_LEFT + 10, HEIGHT - 20);

      // Separator
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(345, 10);
      ctx.lineTo(345, HEIGHT - 10);
      ctx.stroke();

      // === RIGHT: Displacement plot ===

      // Plot background
      ctx.fillStyle = '#0d0d22';
      ctx.fillRect(PLOT_LEFT, PLOT_TOP, PLOT_WIDTH, PLOT_HEIGHT);

      // Grid lines
      ctx.strokeStyle = '#1a1a3a';
      ctx.lineWidth = 0.5;
      for (let i = 0; i <= 4; i++) {
        const yy = PLOT_TOP + (PLOT_HEIGHT / 4) * i;
        ctx.beginPath();
        ctx.moveTo(PLOT_LEFT, yy);
        ctx.lineTo(PLOT_RIGHT, yy);
        ctx.stroke();
      }

      // Zero line
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(PLOT_LEFT, PLOT_MID_Y);
      ctx.lineTo(PLOT_RIGHT, PLOT_MID_Y);
      ctx.stroke();

      // Axis labels
      ctx.fillStyle = '#64748b';
      ctx.font = '10px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('x(t)', PLOT_LEFT + PLOT_WIDTH / 2, PLOT_TOP - 8);
      ctx.fillText('t', PLOT_RIGHT + 5, PLOT_MID_Y + 4);

      // Y-axis ticks
      ctx.textAlign = 'right';
      ctx.fillText('+1', PLOT_LEFT - 4, PLOT_TOP + (PLOT_HEIGHT / 4) + 4);
      ctx.fillText('-1', PLOT_LEFT - 4, PLOT_TOP + (3 * PLOT_HEIGHT / 4) + 4);

      // Draw trail
      const trail = stateRef.current.trail;
      if (trail.length > 1) {
        const tMax = Math.max(trail[trail.length - 1].t, TIME_WINDOW);
        const tMin = tMax - TIME_WINDOW;
        const scaleY = PLOT_HEIGHT / 4; // +-1 maps to quarter height

        ctx.beginPath();
        ctx.strokeStyle = color;
        ctx.lineWidth = 2;
        let started = false;
        for (const pt of trail) {
          if (pt.t < tMin) continue;
          const px = PLOT_LEFT + ((pt.t - tMin) / TIME_WINDOW) * PLOT_WIDTH;
          const py = PLOT_MID_Y - pt.x * scaleY;
          if (!started) {
            ctx.moveTo(px, py);
            started = true;
          } else {
            ctx.lineTo(px, py);
          }
        }
        ctx.stroke();

        // Current point indicator
        const lastPt = trail[trail.length - 1];
        const cpx = PLOT_LEFT + ((lastPt.t - tMin) / TIME_WINDOW) * PLOT_WIDTH;
        const cpy = PLOT_MID_Y - lastPt.x * scaleY;
        ctx.beginPath();
        ctx.arc(cpx, cpy, 4, 0, Math.PI * 2);
        ctx.fillStyle = color;
        ctx.fill();
      }

      // Time display
      ctx.fillStyle = '#94a3b8';
      ctx.font = '11px monospace';
      ctx.textAlign = 'right';
      ctx.fillText(`t = ${t.toFixed(1)}s`, PLOT_RIGHT, HEIGHT - 15);

      animRef.current = requestAnimationFrame(draw);
    };

    animRef.current = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(animRef.current);
  }, [mass, springK, damping, resetKey, running, solve, getRegime, regimeColor]);

  // Sync running state to ref
  useEffect(() => {
    stateRef.current.running = running;
  }, [running]);

  const handleReset = () => {
    stateRef.current.time = 0;
    stateRef.current.trail = [];
    setRunning(true);
    setResetKey((k) => k + 1);
  };

  const regime = getRegime(mass, damping, springK);
  const color = regimeColor(regime);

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
        <div className="flex flex-wrap gap-6 mb-4">
          <label className="flex flex-col gap-1 text-sm text-foreground/80">
            <span>
              Mass <em>m</em> = {mass.toFixed(1)}
            </span>
            <RangeInput
              min={0.2}
              max={3}
              step={0.1}
              value={mass}
              onChange={(e) => setMass(parseFloat(e.target.value))}
              className="w-36"
            />
          </label>
          <label className="flex flex-col gap-1 text-sm text-foreground/80">
            <span>
              Spring constant <em>k</em> = {springK.toFixed(1)}
            </span>
            <RangeInput
              min={0.5}
              max={10}
              step={0.5}
              value={springK}
              onChange={(e) => setSpringK(parseFloat(e.target.value))}
              className="w-36"
            />
          </label>
          <label className="flex flex-col gap-1 text-sm text-foreground/80">
            <span>
              Damping <em>b</em> = {damping.toFixed(1)}
            </span>
            <RangeInput
              min={0}
              max={8}
              step={0.1}
              value={damping}
              onChange={(e) => setDamping(parseFloat(e.target.value))}
              className="w-36"
            />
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
          <span
            className="ml-auto text-xs font-semibold px-2 py-1 rounded"
            style={{ color, borderWidth: '1px', borderStyle: 'solid', borderColor: color }}
          >
            {regime}
          </span>
        </div>
      </div>
    </div>
  );
}
