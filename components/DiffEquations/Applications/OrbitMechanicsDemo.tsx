'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { Play, Pause, RotateCcw } from 'lucide-react';
import { ActionButton, RangeInput } from '@/components/shared/DemoControls';

/**
 * OrbitMechanicsDemo - Two-body orbital mechanics visualization.
 * Animates a body orbiting a central mass with energy bar and orbit type label.
 */
export function OrbitMechanicsDemo() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const stateRef = useRef({
    x: 0, y: 0, vx: 0, vy: 0,
    trail: [] as { x: number; y: number; age: number }[],
    time: 0,
    running: true,
  });

  const [initVelocity, setInitVelocity] = useState(0.7);
  const [running, setRunning] = useState(true);
  const [resetKey, setResetKey] = useState(0);

  const WIDTH = 600;
  const HEIGHT = 600;
  const GM = 1000; // gravitational parameter
  const INIT_R = 150; // initial distance from center

  const getOrbitType = useCallback((v: number) => {
    // At distance r with velocity v:
    // E = 0.5*v^2 - GM/r, circular when v = sqrt(GM/r)
    const vCirc = Math.sqrt(GM / INIT_R);
    const vEscape = Math.sqrt(2 * GM / INIT_R);
    if (Math.abs(v - vCirc) < 0.1) return 'Circular';
    if (v < vCirc) return 'Elliptical (sub-circular)';
    if (v < vEscape - 0.1) return 'Elliptical';
    if (Math.abs(v - vEscape) < 0.1) return 'Parabolic';
    return 'Hyperbolic';
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const cx = WIDTH / 2;
    const cy = HEIGHT / 2;

    // Initialize: start at (r, 0) with velocity (0, v); slider value is v/v_esc with v_esc = sqrt(2GM/r)
    const scaledV = initVelocity * Math.sqrt(2 * GM / INIT_R);
    stateRef.current.x = INIT_R;
    stateRef.current.y = 0;
    stateRef.current.vx = 0;
    stateRef.current.vy = scaledV;
    stateRef.current.trail = [];
    stateRef.current.time = 0;
    stateRef.current.running = running;

    const dt = 0.15;
    const orbitType = getOrbitType(scaledV);

    const draw = () => {
      const st = stateRef.current;

      if (st.running) {
        // Velocity Verlet integration
        const r = Math.sqrt(st.x * st.x + st.y * st.y);
        const rCubed = r * r * r;
        const ax = -GM * st.x / rCubed;
        const ay = -GM * st.y / rCubed;

        // Half-step velocity
        const vxHalf = st.vx + ax * dt * 0.5;
        const vyHalf = st.vy + ay * dt * 0.5;

        // Full-step position
        st.x += vxHalf * dt;
        st.y += vyHalf * dt;

        // New acceleration
        const r2 = Math.sqrt(st.x * st.x + st.y * st.y);
        const r2Cubed = r2 * r2 * r2;
        const ax2 = -GM * st.x / r2Cubed;
        const ay2 = -GM * st.y / r2Cubed;

        // Full-step velocity
        st.vx = vxHalf + ax2 * dt * 0.5;
        st.vy = vyHalf + ay2 * dt * 0.5;

        st.time += dt;

        // Add to trail
        st.trail.push({ x: st.x, y: st.y, age: 0 });
        // Age all points
        for (const p of st.trail) p.age += 1;
        // Remove old points
        if (st.trail.length > 800) {
          st.trail = st.trail.slice(-600);
        }

        // If body escapes too far, stop
        if (r2 > WIDTH) {
          st.running = false;
        }
      }

      // Clear
      ctx.fillStyle = '#0a0a1a';
      ctx.fillRect(0, 0, WIDTH, HEIGHT);

      // Stars background
      const starSeed = 42;
      let rng = starSeed;
      const nextRng = () => { rng = (rng * 16807) % 2147483647; return rng / 2147483647; };
      ctx.fillStyle = '#ffffff';
      for (let i = 0; i < 80; i++) {
        const sx = nextRng() * WIDTH;
        const sy = nextRng() * HEIGHT;
        const sr = nextRng() * 1.2;
        ctx.globalAlpha = 0.3 + nextRng() * 0.4;
        ctx.beginPath();
        ctx.arc(sx, sy, sr, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // Central mass glow
      const sunGlow = ctx.createRadialGradient(cx, cy, 0, cx, cy, 40);
      sunGlow.addColorStop(0, 'rgba(251, 191, 36, 0.8)');
      sunGlow.addColorStop(0.4, 'rgba(251, 146, 60, 0.3)');
      sunGlow.addColorStop(1, 'rgba(251, 146, 60, 0)');
      ctx.fillStyle = sunGlow;
      ctx.fillRect(cx - 50, cy - 50, 100, 100);

      // Central mass
      ctx.beginPath();
      ctx.arc(cx, cy, 12, 0, Math.PI * 2);
      ctx.fillStyle = '#fbbf24';
      ctx.shadowColor = '#fbbf24';
      ctx.shadowBlur = 20;
      ctx.fill();
      ctx.shadowBlur = 0;

      // Trail with fading
      if (st.trail.length > 1) {
        const maxAge = st.trail.length;
        for (let i = 1; i < st.trail.length; i++) {
          const alpha = 1 - (st.trail[i].age / maxAge);
          ctx.beginPath();
          ctx.moveTo(cx + st.trail[i - 1].x, cy - st.trail[i - 1].y);
          ctx.lineTo(cx + st.trail[i].x, cy - st.trail[i].y);
          ctx.strokeStyle = `rgba(6, 182, 212, ${Math.max(0.05, alpha * 0.8)})`;
          ctx.lineWidth = 1.5;
          ctx.stroke();
        }
      }

      // Orbiting body
      const bx = cx + st.x;
      const by = cy - st.y;
      ctx.beginPath();
      ctx.arc(bx, by, 6, 0, Math.PI * 2);
      ctx.fillStyle = '#22d3ee';
      ctx.shadowColor = '#22d3ee';
      ctx.shadowBlur = 12;
      ctx.fill();
      ctx.shadowBlur = 0;

      // Velocity vector
      const vScale = 3;
      ctx.beginPath();
      ctx.moveTo(bx, by);
      ctx.lineTo(bx + st.vx * vScale, by - st.vy * vScale);
      ctx.strokeStyle = '#f97316';
      ctx.lineWidth = 2;
      ctx.stroke();
      // Arrowhead
      const angle = Math.atan2(-st.vy, st.vx);
      ctx.beginPath();
      ctx.moveTo(bx + st.vx * vScale, by - st.vy * vScale);
      ctx.lineTo(
        bx + st.vx * vScale - 8 * Math.cos(angle - 0.4),
        by - st.vy * vScale + 8 * Math.sin(angle - 0.4)
      );
      ctx.moveTo(bx + st.vx * vScale, by - st.vy * vScale);
      ctx.lineTo(
        bx + st.vx * vScale - 8 * Math.cos(angle + 0.4),
        by - st.vy * vScale + 8 * Math.sin(angle + 0.4)
      );
      ctx.stroke();

      // Energy bars
      const r = Math.sqrt(st.x * st.x + st.y * st.y);
      const v2 = st.vx * st.vx + st.vy * st.vy;
      const KE = 0.5 * v2;
      const PE = -GM / Math.max(r, 1);
      const totalE = KE + PE;

      const barX = 20;
      const barW = 16;
      const barMaxH = 120;
      const barBaseY = HEIGHT - 30;

      // Normalize energies for display
      const maxE = GM / INIT_R * 2;
      const keH = Math.min(barMaxH, (KE / maxE) * barMaxH);
      const peH = Math.min(barMaxH, Math.abs(PE / maxE) * barMaxH);

      // KE bar (orange)
      ctx.fillStyle = '#f97316';
      ctx.fillRect(barX, barBaseY - keH, barW, keH);
      ctx.strokeStyle = '#fb923c';
      ctx.lineWidth = 1;
      ctx.strokeRect(barX, barBaseY - barMaxH, barW, barMaxH);

      // PE bar (blue, downward)
      ctx.fillStyle = '#3b82f6';
      ctx.fillRect(barX + barW + 6, barBaseY - peH, barW, peH);
      ctx.strokeStyle = '#60a5fa';
      ctx.strokeRect(barX + barW + 6, barBaseY - barMaxH, barW, barMaxH);

      // Labels
      ctx.fillStyle = '#f97316';
      ctx.font = '10px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('KE', barX + barW / 2, barBaseY + 14);
      ctx.fillStyle = '#3b82f6';
      ctx.fillText('PE', barX + barW + 6 + barW / 2, barBaseY + 14);

      // Total energy
      ctx.fillStyle = '#94a3b8';
      ctx.font = '11px monospace';
      ctx.textAlign = 'left';
      ctx.fillText(`E = ${totalE.toFixed(1)}`, barX, barBaseY - barMaxH - 10);

      // Orbit type label
      ctx.fillStyle = '#e2e8f0';
      ctx.font = 'bold 16px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(orbitType, cx, 30);

      // ODE
      ctx.fillStyle = '#94a3b8';
      ctx.font = '12px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('r\'\' = -GM/r\u00B2', cx, 52);

      animRef.current = requestAnimationFrame(draw);
    };

    animRef.current = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(animRef.current);
  }, [initVelocity, resetKey, running, getOrbitType]);

  useEffect(() => {
    stateRef.current.running = running;
  }, [running]);

  const handleReset = () => {
    setRunning(true);
    setResetKey((k) => k + 1);
  };

  const vCirc = Math.sqrt(GM / INIT_R);
  const scaledV = initVelocity * vCirc * Math.SQRT2;
  const orbitType = getOrbitType(scaledV);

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
              Initial velocity = {initVelocity.toFixed(2)} (v/v<sub>esc</sub>)
            </span>
            <RangeInput
              min={0.2}
              max={1.2}
              step={0.01}
              value={initVelocity}
              onChange={(e) => { setInitVelocity(parseFloat(e.target.value)); handleReset(); }}
              className="w-52"
            />
          </label>
          <div className="flex flex-col gap-1 text-sm text-foreground/80">
            <span>Orbit type:</span>
            <span className="font-semibold text-cyan-400">{orbitType}</span>
          </div>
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
        </div>
      </div>
    </div>
  );
}
