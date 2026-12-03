'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { RotateCcw } from 'lucide-react';
import { ActionButton, RangeInput } from '@/components/shared/DemoControls';

interface TracerParticle {
  x: number;
  y: number;
  age: number;
}

const WIDTH = 700;
const HEIGHT = 400;
const GROUND_Y = 340;
const BUMP_CX = 350;
const BUMP_RADIUS = 100;
const PARTICLE_COUNT = 100;

/**
 * Flow Separation — flow over a half-cylinder (bump) showing boundary layer
 * separation due to an adverse pressure gradient on the downstream side.
 * Tracer particles show smooth attached flow upstream and chaotic recirculating
 * flow in the wake downstream.
 */
export function FlowSeparation() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const particlesRef = useRef<TracerParticle[]>([]);
  const timeRef = useRef(0);

  const [flowSpeed, setFlowSpeed] = useState(2.5);
  const [showPressure, setShowPressure] = useState(false);

  // Bump surface: half-circle centered at (BUMP_CX, GROUND_Y)
  const bumpSurfaceY = useCallback((x: number): number => {
    const dx = x - BUMP_CX;
    if (Math.abs(dx) > BUMP_RADIUS) return GROUND_Y;
    return GROUND_Y - Math.sqrt(BUMP_RADIUS * BUMP_RADIUS - dx * dx);
  }, []);

  // Separation angle depends on flow speed: higher speed => separation further downstream
  // For a cylinder: laminar separation ~82 deg from front, turbulent ~120 deg
  const separationAngle = useCallback((): number => {
    // Map flowSpeed 0.5-6 to separation angle 70-120 degrees from front (measured from top)
    const minAngle = 70;
    const maxAngle = 120;
    const norm = Math.min((flowSpeed - 0.5) / 5.5, 1);
    return minAngle + norm * (maxAngle - minAngle);
  }, [flowSpeed]);

  // Separation point on the bump surface
  const separationPoint = useCallback((): { x: number; y: number } => {
    // Angle from top of bump, clockwise = downstream
    const angDeg = separationAngle();
    // Convert: 0 deg = top, 90 deg = right side (downstream tangent)
    const angRad = (angDeg * Math.PI) / 180;
    const sx = BUMP_CX + BUMP_RADIUS * Math.sin(angRad);
    const sy = GROUND_Y - BUMP_RADIUS * Math.cos(angRad);
    return { x: sx, y: Math.min(sy, GROUND_Y) };
  }, [separationAngle]);

  // Approximate viscosity factor from flow speed (higher Re = thinner BL)
  const viscosityFactor = useCallback((): number => {
    return 1 / Math.max(flowSpeed, 0.5);
  }, [flowSpeed]);

  // Flow velocity field
  const getVelocity = useCallback(
    (x: number, y: number, t: number): [number, number] => {
      const surfY = bumpSurfaceY(x);
      const sep = separationPoint();

      // Below surface: no flow
      if (y >= surfY) return [0, 0];
      if (y >= GROUND_Y) return [0, 0];

      const distFromSurface = surfY - y;
      const dx = x - BUMP_CX;
      const isOverBump = Math.abs(dx) <= BUMP_RADIUS;

      // Upstream of separation point, or above bump and attached
      if (x < sep.x || !isOverBump) {
        // Potential flow deflection over the bump
        let vx = flowSpeed;
        let vy = 0;

        if (isOverBump && distFromSurface < BUMP_RADIUS * 1.5) {
          // Accelerate over the top of the bump (flow constriction)
          const constriction = BUMP_RADIUS / Math.max(distFromSurface + 20, 10);
          vx = flowSpeed * (1 + constriction * 0.5);

          // Vertical deflection following the surface
          const angle = Math.atan2(dx, Math.sqrt(Math.max(BUMP_RADIUS * BUMP_RADIUS - dx * dx, 1)));
          vy = -vx * Math.sin(angle) * 0.3;
        }

        // Boundary layer: velocity goes to zero at the wall
        const blThick = 15 + (viscosityFactor() * 10);
        if (distFromSurface < blThick) {
          const eta = distFromSurface / blThick;
          const blFactor = Math.min(2 * eta - eta * eta, 1);
          vx *= blFactor;
          vy *= blFactor;
        }

        return [vx, vy];
      }

      // Downstream of separation: wake/recirculation zone
      const wakeStart = sep.x;
      const wakeLength = BUMP_RADIUS * 2.5;
      const wakeEnd = wakeStart + wakeLength;

      if (x > wakeStart && x < wakeEnd) {
        // Recirculation region: distance from the wall matters
        const wakeHeight = (GROUND_Y - sep.y) * (1 - (x - wakeStart) / wakeLength);

        if (distFromSurface < wakeHeight + 20) {
          // Inside wake: slow recirculating flow
          const wakePhase = ((x - wakeStart) / wakeLength) * Math.PI;
          const vertPhase = (distFromSurface / Math.max(wakeHeight, 1)) * Math.PI;

          const recircStrength = flowSpeed * 0.3;
          const vx = -recircStrength * Math.sin(wakePhase) * Math.sin(vertPhase)
            + (Math.sin(t * 1.5 + x * 0.05) * 0.3);
          const vy = recircStrength * 0.5 * Math.cos(wakePhase) * Math.sin(vertPhase)
            + (Math.cos(t * 2.0 + y * 0.08) * 0.2);

          return [vx, vy];
        }
      }

      // Above wake: freestream with gradual recovery
      const recoveryFactor = x > wakeEnd ? 1 : Math.max(0.3, distFromSurface / (BUMP_RADIUS * 1.5));
      return [flowSpeed * recoveryFactor, 0];
    },
    [flowSpeed, bumpSurfaceY, separationPoint, viscosityFactor]
  );

  // Initialize particles
  const initParticles = useCallback((): TracerParticle[] => {
    const particles: TracerParticle[] = [];
    for (let i = 0; i < PARTICLE_COUNT; i++) {
      particles.push({
        x: Math.random() * WIDTH,
        y: 40 + Math.random() * (GROUND_Y - 60),
        age: Math.random() * 200,
      });
    }
    return particles;
  }, []);

  const resetParticles = useCallback(() => {
    particlesRef.current = initParticles();
  }, [initParticles]);

  useEffect(() => {
    resetParticles();
  }, [resetParticles]);

  // Speed-to-color
  const speedColor = useCallback(
    (vx: number, vy: number): string => {
      const speed = Math.sqrt(vx * vx + vy * vy);
      const norm = Math.min(speed / Math.max(flowSpeed * 1.5, 1), 1);
      const r = Math.floor(norm < 0.5 ? norm * 2 * 80 : 50 + norm * 205);
      const g = Math.floor(
        norm < 0.5 ? 80 + norm * 2 * 175 : 255 * (1 - (norm - 0.5) * 1.2)
      );
      const b = Math.floor(norm < 0.5 ? 255 * (1 - norm * 1.5) : 0);
      return `rgb(${Math.min(r, 255)}, ${Math.min(g, 255)}, ${Math.max(b, 0)})`;
    },
    [flowSpeed]
  );

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const t = timeRef.current;
    timeRef.current += 0.016;

    // Background
    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    // Draw ground
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(0, GROUND_Y, WIDTH, HEIGHT - GROUND_Y);

    // Draw bump (half-cylinder)
    ctx.fillStyle = '#334155';
    ctx.beginPath();
    ctx.arc(BUMP_CX, GROUND_Y, BUMP_RADIUS, Math.PI, 0);
    ctx.lineTo(BUMP_CX + BUMP_RADIUS, GROUND_Y);
    ctx.lineTo(BUMP_CX - BUMP_RADIUS, GROUND_Y);
    ctx.closePath();
    ctx.fill();

    // Bump outline
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(BUMP_CX, GROUND_Y, BUMP_RADIUS, Math.PI, 0);
    ctx.stroke();

    // Ground line
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, GROUND_Y);
    ctx.lineTo(BUMP_CX - BUMP_RADIUS, GROUND_Y);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(BUMP_CX + BUMP_RADIUS, GROUND_Y);
    ctx.lineTo(WIDTH, GROUND_Y);
    ctx.stroke();

    // Draw pressure distribution along the surface if toggled
    if (showPressure) {
      const pressurePoints = 60;
      for (let i = 0; i < pressurePoints; i++) {
        const angle = (Math.PI * i) / (pressurePoints - 1); // PI (left) to 0 (right)
        const sx = BUMP_CX - BUMP_RADIUS * Math.cos(angle);
        const sy = GROUND_Y - BUMP_RADIUS * Math.sin(angle);

        // Pressure coefficient: favorable (low) on upstream/top, adverse (high) on downstream
        // Cp ~ 1 - 4*sin^2(theta) for potential flow, but we show separation effect
        const thetaFromFront = angle; // 0 = right (back), PI = left (front)
        const thetaFromStag = Math.PI - thetaFromFront;
        let cp = 1 - 4 * Math.sin(thetaFromStag) * Math.sin(thetaFromStag);

        // After separation, pressure plateaus (doesn't recover)
        const sepAng = (separationAngle() * Math.PI) / 180;
        if (thetaFromStag > sepAng * 0.9) {
          cp = Math.max(cp, -0.5);
        }

        // Color: green = favorable (low pressure), red = adverse (high pressure)
        const pressNorm = (cp + 3) / 4; // normalize roughly -3..1 to 0..1
        const pr = Math.floor(pressNorm * 255);
        const pg = Math.floor((1 - pressNorm) * 255);

        // Draw pressure indicator as a short line normal to surface
        const nx = -Math.cos(angle);
        const ny = -Math.sin(angle);
        const pLen = Math.abs(cp) * 15;
        const sign = cp > 0 ? -1 : 1;

        ctx.strokeStyle = `rgba(${pr}, ${pg}, 50, 0.8)`;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(sx + nx * pLen * sign, sy + ny * pLen * sign);
        ctx.stroke();
      }

      // Pressure legend
      ctx.fillStyle = '#22c55e';
      ctx.font = '9px monospace';
      ctx.textAlign = 'left';
      ctx.fillText('green = favorable (low P)', 10, HEIGHT - 24);
      ctx.fillStyle = '#ef4444';
      ctx.fillText('red = adverse (high P)', 10, HEIGHT - 12);
    }

    // Draw separation point
    const sep = separationPoint();
    if (sep.y < GROUND_Y) {
      // Bright dot at separation
      ctx.fillStyle = '#f59e0b';
      ctx.shadowColor = '#f59e0b';
      ctx.shadowBlur = 12;
      ctx.beginPath();
      ctx.arc(sep.x, sep.y, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;

      // Label
      ctx.fillStyle = '#f59e0b';
      ctx.font = '10px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('separation', sep.x, sep.y - 12);
    }

    // Draw wake region outline (dashed)
    const wakeStart = sep.x;
    const wakeLength = BUMP_RADIUS * 2.5;
    ctx.strokeStyle = 'rgba(239, 68, 68, 0.3)';
    ctx.lineWidth = 1;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(wakeStart, sep.y);
    for (let wx = wakeStart; wx <= wakeStart + wakeLength; wx += 3) {
      const progress = (wx - wakeStart) / wakeLength;
      const wakeH = (GROUND_Y - sep.y) * (1 - progress);
      const surfY = bumpSurfaceY(wx);
      ctx.lineTo(wx, Math.min(surfY - wakeH, surfY));
    }
    ctx.stroke();
    ctx.setLineDash([]);

    // Update and draw tracer particles
    const particles = particlesRef.current;
    for (const p of particles) {
      const [vx, vy] = getVelocity(p.x, p.y, t);
      p.x += vx * 0.6;
      p.y += vy * 0.6;
      p.age += 1;

      // Keep particles above surface
      const surfY = bumpSurfaceY(p.x);
      if (p.y > surfY - 2) {
        p.y = surfY - 2;
      }
      if (p.y > GROUND_Y - 2) {
        p.y = GROUND_Y - 2;
      }

      // Reset particles that leave the canvas
      if (p.x > WIDTH + 10 || p.x < -10 || p.y < -10 || p.age > 600) {
        p.x = -5;
        p.y = 40 + Math.random() * (GROUND_Y - 80);
        p.age = 0;
      }

      // Draw particle
      ctx.fillStyle = speedColor(vx, vy);
      ctx.beginPath();
      ctx.arc(p.x, p.y, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Flow direction indicator
    ctx.fillStyle = 'rgba(148, 163, 184, 0.5)';
    ctx.font = '10px monospace';
    ctx.textAlign = 'left';
    ctx.fillText('flow \u2192', 10, 20);

    // Legend
    ctx.fillStyle = '#64748b';
    ctx.font = '9px monospace';
    ctx.textAlign = 'right';
    ctx.fillText(
      'Particle color: slow (blue) \u2192 fast (red)',
      WIDTH - 10,
      HEIGHT - 10
    );
  }, [showPressure, bumpSurfaceY, separationPoint, separationAngle, getVelocity, speedColor]);

  // Animation loop
  useEffect(() => {
    const loop = () => {
      draw();
      animRef.current = requestAnimationFrame(loop);
    };
    animRef.current = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animRef.current);
  }, [draw]);

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      <canvas
        ref={canvasRef}
        width={WIDTH}
        height={HEIGHT}
        className="w-full"
        style={{ maxWidth: WIDTH }}
      />

      <div className="p-4 border-t border-border space-y-4">
        <div>
          <label className="block text-sm font-medium text-foreground/80 mb-1">
            Flow Speed: {flowSpeed.toFixed(1)}
          </label>
          <RangeInput
            min={0.5}
            max={6}
            step={0.1}
            value={flowSpeed}
            onChange={(e) => setFlowSpeed(Number(e.target.value))}
            className="w-full"
          />
          <div className="flex justify-between text-xs text-muted-foreground mt-0.5">
            <span>Slow (early separation)</span>
            <span>Fast (delayed separation)</span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={showPressure}
              onChange={(e) => setShowPressure(e.target.checked)}
              className="rounded border-border text-blue-500 focus:ring-blue-500"
            />
            <span className="text-sm text-foreground/80">
              Show pressure distribution
            </span>
          </label>

          <ActionButton onClick={resetParticles} size="default" className="gap-1.5">
            <RotateCcw className="w-3.5 h-3.5" />
            Reset Particles
          </ActionButton>
        </div>
      </div>
    </div>
  );
}
