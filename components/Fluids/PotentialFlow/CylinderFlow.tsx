'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { ArrowUp } from 'lucide-react';
import { RangeInput } from '@/components/shared/DemoControls';

/**
 * CylinderFlow - Flow around a circular cylinder via potential flow superposition.
 *
 * Built from: uniform stream + doublet (creates cylinder) + vortex (creates lift).
 * - Gamma = 0: symmetric flow with stagnation points at 0 and 180 degrees
 * - Gamma > 0: stagnation points move, net upward force (Magnus effect)
 *
 * Optionally shows the pressure distribution on the cylinder surface.
 */
export function CylinderFlow() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const [circulation, setCirculation] = useState(0);
  const [showPressure, setShowPressure] = useState(false);

  const WIDTH = 700;
  const HEIGHT = 500;
  const CX = WIDTH / 2;
  const CY = HEIGHT / 2;
  const R = 60; // cylinder radius in pixels
  const U_INF = 1.0; // freestream speed (normalized)

  // Velocity field for flow around a cylinder (in physical coordinates)
  // Using complex potential: w = U*(z + R^2/z) + (i*Gamma/(2*pi))*ln(z)
  const velocityAt = useCallback(
    (px: number, py: number): [number, number] => {
      const x = px - CX;
      const y = -(py - CY); // flip y for math convention
      const r2 = x * x + y * y;
      const R2 = R * R;

      if (r2 < R2 * 0.9) return [0, 0]; // inside cylinder

      const eps = 1;
      const r2e = r2 + eps;

      // Uniform + doublet
      const vx_ud = U_INF * (1 - (R2 * (x * x - y * y)) / (r2e * r2e));
      const vy_ud = U_INF * ((-R2 * 2 * x * y) / (r2e * r2e));

      // Vortex contribution: Gamma/(2*pi*r^2) * (-y, x)
      const G = circulation;
      const vx_v = (-G * (-y)) / (2 * Math.PI * r2e);
      const vy_v = (-G * x) / (2 * Math.PI * r2e);

      return [vx_ud + vx_v, -(vy_ud + vy_v)]; // flip vy back to screen coords
    },
    [circulation, CX, CY]
  );

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    // --- Draw streamlines using RK4 ---
    ctx.strokeStyle = 'rgba(96, 165, 250, 0.45)';
    ctx.lineWidth = 1;

    const numSeeds = 42;
    const dt = 1.8;
    const maxSteps = 500;

    for (let i = 0; i < numSeeds; i++) {
      let sx = 0;
      let sy = (HEIGHT * (i + 0.5)) / numSeeds;

      ctx.beginPath();
      ctx.moveTo(sx, sy);

      for (let step = 0; step < maxSteps; step++) {
        const [k1x, k1y] = velocityAt(sx, sy);
        const s1 = Math.sqrt(k1x * k1x + k1y * k1y);
        if (s1 < 0.001) break;
        const n1x = k1x / s1;
        const n1y = k1y / s1;

        const [k2x, k2y] = velocityAt(sx + n1x * dt * 0.5, sy + n1y * dt * 0.5);
        const s2 = Math.sqrt(k2x * k2x + k2y * k2y);
        if (s2 < 0.001) break;
        const n2x = k2x / s2;
        const n2y = k2y / s2;

        const [k3x, k3y] = velocityAt(sx + n2x * dt * 0.5, sy + n2y * dt * 0.5);
        const s3 = Math.sqrt(k3x * k3x + k3y * k3y);
        if (s3 < 0.001) break;
        const n3x = k3x / s3;
        const n3y = k3y / s3;

        const [k4x, k4y] = velocityAt(sx + n3x * dt, sy + n3y * dt);
        const s4 = Math.sqrt(k4x * k4x + k4y * k4y);
        if (s4 < 0.001) break;
        const n4x = k4x / s4;
        const n4y = k4y / s4;

        const newX = sx + (dt / 6) * (n1x + 2 * n2x + 2 * n3x + n4x);
        const newY = sy + (dt / 6) * (n1y + 2 * n2y + 2 * n3y + n4y);

        // Don't draw inside cylinder
        const dx = newX - CX;
        const dy = newY - CY;
        if (dx * dx + dy * dy < R * R * 0.95) break;

        if (newX < -20 || newX > WIDTH + 20 || newY < -20 || newY > HEIGHT + 20) break;

        sx = newX;
        sy = newY;
        ctx.lineTo(sx, sy);
      }
      ctx.stroke();
    }

    // --- Pressure distribution on cylinder ---
    if (showPressure) {
      // Cp = 1 - (v_theta / U_inf)^2
      // v_theta on surface = -2*U*sin(theta) - Gamma/(2*pi*R)
      const pressurePoints = 200;
      for (let i = 0; i < pressurePoints; i++) {
        const theta = (2 * Math.PI * i) / pressurePoints;
        const vTheta = -2 * U_INF * Math.sin(theta) - circulation / (2 * Math.PI * R);
        const Cp = 1 - (vTheta * vTheta) / (U_INF * U_INF);

        // Map Cp to color: positive (high pressure) = red, negative (low pressure) = blue
        const cpClamped = Math.max(Math.min(Cp, 2), -6);
        const t = (cpClamped + 6) / 8; // normalize to [0, 1]
        const r = Math.round(t < 0.5 ? 50 + t * 2 * 200 : 255);
        const g = Math.round(t < 0.5 ? 50 : 50 + (1 - (t - 0.5) * 2) * 200);
        const b = Math.round(t < 0.5 ? 255 : 255 * (1 - (t - 0.5) * 2));

        // Draw pressure bar extending outward from cylinder
        const barLen = Math.abs(Cp) * 20;
        const dir = Cp > 0 ? -1 : 1; // positive Cp pushes inward (drawn inward for visual)
        const surfX = CX + R * Math.cos(theta);
        const surfY = CY - R * Math.sin(theta);
        const endX = surfX + dir * barLen * Math.cos(theta);
        const endY = surfY - dir * barLen * Math.sin(theta);

        ctx.strokeStyle = `rgb(${r}, ${g}, ${b})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(surfX, surfY);
        ctx.lineTo(endX, endY);
        ctx.stroke();
      }

      // Pressure legend
      ctx.fillStyle = 'rgba(0,0,0,0.6)';
      ctx.fillRect(WIDTH - 130, 10, 120, 40);
      ctx.font = '10px monospace';
      ctx.textAlign = 'left';
      ctx.fillStyle = '#93c5fd';
      ctx.fillText('Blue = low pressure', WIDTH - 124, 26);
      ctx.fillStyle = '#fca5a5';
      ctx.fillText('Red = high pressure', WIDTH - 124, 42);
    }

    // --- Draw cylinder ---
    ctx.fillStyle = '#334155';
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(CX, CY, R, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // --- Stagnation points ---
    // On the cylinder surface: v_theta = 0
    // -2*U*sin(theta) - Gamma/(2*pi*R) = 0
    // sin(theta) = -Gamma / (4*pi*U*R)
    const sinVal = -circulation / (4 * Math.PI * U_INF * R);
    if (Math.abs(sinVal) <= 1) {
      const theta1 = Math.asin(sinVal);
      const theta2 = Math.PI - theta1;
      const stags = [theta1, theta2];

      for (const theta of stags) {
        const sx = CX + R * Math.cos(theta);
        const sy = CY - R * Math.sin(theta);
        ctx.fillStyle = '#fbbf24';
        ctx.beginPath();
        ctx.arc(sx, sy, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 1;
        ctx.stroke();
      }

      // Label stagnation points
      ctx.fillStyle = '#fbbf24';
      ctx.font = '10px monospace';
      ctx.textAlign = 'left';
      ctx.fillText('Stagnation points', 10, HEIGHT - 10);
    }

    // --- Lift force arrow ---
    const liftMagnitude = circulation * U_INF; // Kutta-Joukowski: L = rho * U * Gamma (rho=1)
    if (Math.abs(liftMagnitude) > 0.5) {
      const arrowLen = Math.min(Math.abs(liftMagnitude) * 0.8, 120);
      const arrowDir = liftMagnitude > 0 ? -1 : 1; // negative y = upward on screen
      const arrowStartX = CX;
      const arrowStartY = CY;
      const arrowEndY = CY + arrowDir * arrowLen;

      ctx.strokeStyle = '#f97316';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(arrowStartX, arrowStartY);
      ctx.lineTo(arrowStartX, arrowEndY);
      ctx.stroke();

      // Arrowhead
      ctx.fillStyle = '#f97316';
      ctx.beginPath();
      ctx.moveTo(arrowStartX, arrowEndY);
      ctx.lineTo(arrowStartX - 8, arrowEndY - arrowDir * 12);
      ctx.lineTo(arrowStartX + 8, arrowEndY - arrowDir * 12);
      ctx.closePath();
      ctx.fill();

      // Label
      ctx.fillStyle = '#f97316';
      ctx.font = 'bold 12px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(
        `Lift = ${liftMagnitude.toFixed(1)}`,
        CX,
        arrowEndY + arrowDir * 18
      );
    }

    // --- Info text ---
    ctx.fillStyle = 'rgba(148, 163, 184, 0.8)';
    ctx.font = 'bold 12px monospace';
    ctx.textAlign = 'left';
    ctx.fillText(
      `\u0393 = ${circulation.toFixed(1)}` +
        (Math.abs(circulation) < 0.1
          ? '  (symmetric, no lift)'
          : circulation > 0
          ? '  (upward lift \u2014 Magnus effect)'
          : '  (downward lift)'),
      10,
      24
    );
  }, [circulation, showPressure, velocityAt, CX, CY]);

  useEffect(() => {
    const loop = () => {
      draw();
      animRef.current = requestAnimationFrame(loop);
    };
    animRef.current = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animRef.current);
  }, [draw]);

  return (
    <div className="space-y-4">
      <div className="relative rounded-xl overflow-hidden border border-border bg-gray-900">
        <canvas
          ref={canvasRef}
          width={WIDTH}
          height={HEIGHT}
          className="w-full"
          style={{ aspectRatio: `${WIDTH}/${HEIGHT}` }}
        />
      </div>

      <div className="flex flex-wrap gap-4 items-start bg-card rounded-xl border border-border p-4">
        {/* Circulation slider */}
        <div className="flex-1 min-w-[250px]">
          <div className="flex justify-between text-xs mb-1">
            <span className="text-muted-foreground">
              Circulation ({'\u0393'})
            </span>
            <span className="text-gray-500 font-mono">
              {circulation.toFixed(1)}
            </span>
          </div>
          <RangeInput
            min={-600}
            max={600}
            step={5}
            value={circulation}
            onChange={(e) => setCirculation(parseFloat(e.target.value))}
            className="w-full"
          />
          <div className="flex justify-between text-xs text-gray-400 mt-0.5">
            <span>Clockwise</span>
            <span>{'\u0393'} = 0</span>
            <span>Counter-clockwise</span>
          </div>
        </div>

        {/* Pressure toggle */}
        <div className="flex flex-col gap-2">
          <label className="flex items-center gap-2 text-sm text-foreground/80 cursor-pointer">
            <input
              type="checkbox"
              checked={showPressure}
              onChange={(e) => setShowPressure(e.target.checked)}
              className="rounded accent-primary"
            />
            Show Pressure Distribution
          </label>
          <div className="flex items-center gap-1 text-xs text-muted-foreground">
            <ArrowUp className="w-3 h-3 text-orange-400" />
            Orange arrow = lift force (Kutta-Joukowski)
          </div>
        </div>
      </div>
    </div>
  );
}
