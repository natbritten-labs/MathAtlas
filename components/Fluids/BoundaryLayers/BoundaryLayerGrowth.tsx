'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { RotateCcw } from 'lucide-react';
import { ActionButton, RangeInput } from '@/components/shared/DemoControls';

interface TracerParticle {
  x: number;
  y: number;
  baseY: number;
}

const WIDTH = 700;
const HEIGHT = 400;
const PLATE_Y = 340;
const PLATE_X_START = 80;
const PLATE_X_END = 660;
const FREESTREAM_Y = 60;
const PARTICLE_COUNT = 80;

/**
 * Boundary Layer Growth — visualization of boundary layer development
 * over a flat plate. Shows how the boundary layer thickness grows as
 * delta(x) ~ sqrt(nu * x / U), with velocity profiles at several stations
 * and tracer particles colored by local speed.
 */
export function BoundaryLayerGrowth() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const particlesRef = useRef<TracerParticle[]>([]);
  const timeRef = useRef(0);

  const [freestreamU, setFreestreamU] = useState(3.0);
  const [viscosity, setViscosity] = useState(0.4);
  const [showBlasius, setShowBlasius] = useState(false);

  // Boundary layer thickness at a given x-distance from leading edge
  const blThickness = useCallback(
    (xDist: number): number => {
      if (xDist <= 0) return 0;
      // delta ~ 5 * sqrt(nu * x / U), scaled for visualization
      const delta = 5.0 * Math.sqrt((viscosity * xDist) / Math.max(freestreamU, 0.3));
      return Math.min(delta * 1.8, PLATE_Y - FREESTREAM_Y - 10);
    },
    [freestreamU, viscosity]
  );

  // Blasius-like velocity profile: u/U = f(eta) where eta = y / delta
  // Using an approximation: u/U ~ 2*eta - 2*eta^3 + eta^4 for eta in [0,1]
  const blasiusProfile = useCallback((eta: number): number => {
    const e = Math.max(0, Math.min(1, eta));
    // Polynomial approximation to Blasius profile
    return 2 * e - 2 * e * e * e + e * e * e * e;
  }, []);

  // Get local velocity at a point (x, y) on the canvas
  const getLocalVelocity = useCallback(
    (x: number, y: number): number => {
      // Upstream of plate — freestream everywhere
      if (x < PLATE_X_START) return freestreamU;

      const xDist = x - PLATE_X_START;
      const delta = blThickness(xDist);

      if (delta <= 0) return freestreamU;

      // Distance from the wall
      const yFromWall = PLATE_Y - y;
      if (yFromWall <= 0) return 0;

      const eta = yFromWall / delta;
      if (eta >= 1) return freestreamU;

      return freestreamU * blasiusProfile(eta);
    },
    [freestreamU, blThickness, blasiusProfile]
  );

  // Initialize particles
  const initParticles = useCallback((): TracerParticle[] => {
    const particles: TracerParticle[] = [];
    for (let i = 0; i < PARTICLE_COUNT; i++) {
      const baseY = FREESTREAM_Y + Math.random() * (PLATE_Y - FREESTREAM_Y - 5);
      particles.push({
        x: Math.random() * WIDTH,
        y: baseY,
        baseY,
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

  // Speed-to-color: blue (slow near wall) -> cyan -> yellow -> red (fast freestream)
  const speedColor = useCallback(
    (speed: number): string => {
      const norm = Math.min(speed / Math.max(freestreamU, 0.3), 1);
      const r = Math.floor(norm < 0.5 ? norm * 2 * 80 : 50 + norm * 205);
      const g = Math.floor(
        norm < 0.5 ? 80 + norm * 2 * 175 : 255 * (1 - (norm - 0.5) * 1.2)
      );
      const b = Math.floor(norm < 0.5 ? 255 * (1 - norm * 1.5) : 0);
      return `rgb(${Math.min(r, 255)}, ${Math.min(g, 255)}, ${Math.max(b, 0)})`;
    },
    [freestreamU]
  );

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    timeRef.current += 0.016;

    // Background
    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    // Draw freestream flow arrows at top
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.3)';
    ctx.lineWidth = 1;
    for (let ax = 20; ax < WIDTH - 10; ax += 50) {
      const arrowLen = Math.min(freestreamU * 6, 28);
      const ay = 30;
      ctx.beginPath();
      ctx.moveTo(ax, ay);
      ctx.lineTo(ax + arrowLen, ay);
      ctx.stroke();
      ctx.fillStyle = 'rgba(148, 163, 184, 0.3)';
      ctx.beginPath();
      ctx.moveTo(ax + arrowLen, ay);
      ctx.lineTo(ax + arrowLen - 4, ay - 3);
      ctx.lineTo(ax + arrowLen - 4, ay + 3);
      ctx.closePath();
      ctx.fill();
    }

    ctx.fillStyle = 'rgba(148, 163, 184, 0.5)';
    ctx.font = '10px monospace';
    ctx.textAlign = 'left';
    ctx.fillText('U\u221E (freestream)', 10, 18);

    // Draw flat plate
    ctx.fillStyle = '#475569';
    ctx.fillRect(PLATE_X_START, PLATE_Y, PLATE_X_END - PLATE_X_START, 6);
    // Plate label
    ctx.fillStyle = '#94a3b8';
    ctx.font = '10px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('flat plate', (PLATE_X_START + PLATE_X_END) / 2, PLATE_Y + 22);

    // Leading edge marker
    ctx.fillStyle = '#f59e0b';
    ctx.beginPath();
    ctx.arc(PLATE_X_START, PLATE_Y + 3, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f59e0b';
    ctx.font = '9px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('leading edge', PLATE_X_START, PLATE_Y + 36);

    // Draw boundary layer edge curve
    ctx.strokeStyle = '#22d3ee';
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    ctx.moveTo(PLATE_X_START, PLATE_Y);
    for (let px = PLATE_X_START + 1; px <= PLATE_X_END; px += 2) {
      const xDist = px - PLATE_X_START;
      const delta = blThickness(xDist);
      ctx.lineTo(px, PLATE_Y - delta);
    }
    ctx.stroke();
    ctx.setLineDash([]);

    // Label the BL edge
    const labelX = PLATE_X_END - 40;
    const labelDelta = blThickness(labelX - PLATE_X_START);
    ctx.fillStyle = '#22d3ee';
    ctx.font = '10px monospace';
    ctx.textAlign = 'left';
    ctx.fillText('\u03B4(x)', labelX + 5, PLATE_Y - labelDelta - 5);

    // Draw velocity profiles at several x-stations
    const stations = [150, 250, 370, 500, 600];
    for (const sx of stations) {
      if (sx < PLATE_X_START) continue;
      const xDist = sx - PLATE_X_START;
      const delta = blThickness(xDist);
      if (delta <= 2) continue;

      // Draw profile: velocity vs y
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      const profileScale = 25;
      for (let yOff = 0; yOff <= delta + 30; yOff += 1) {
        const yPos = PLATE_Y - yOff;
        const vel = getLocalVelocity(sx, yPos);
        const px = sx + (vel / freestreamU) * profileScale;
        if (yOff === 0) {
          ctx.moveTo(px, yPos);
        } else {
          ctx.lineTo(px, yPos);
        }
      }
      ctx.stroke();

      // Baseline for the profile
      ctx.strokeStyle = 'rgba(100, 116, 139, 0.3)';
      ctx.lineWidth = 0.5;
      ctx.beginPath();
      ctx.moveTo(sx, PLATE_Y);
      ctx.lineTo(sx, PLATE_Y - delta - 30);
      ctx.stroke();

      // Show Blasius similarity overlay if toggled
      if (showBlasius && delta > 5) {
        ctx.strokeStyle = '#f97316';
        ctx.lineWidth = 1.5;
        ctx.setLineDash([3, 2]);
        ctx.beginPath();
        for (let eta = 0; eta <= 1.3; eta += 0.02) {
          const yPos = PLATE_Y - eta * delta;
          const uRatio = blasiusProfile(eta);
          const px = sx + uRatio * profileScale;
          if (eta === 0) {
            ctx.moveTo(px, yPos);
          } else {
            ctx.lineTo(px, yPos);
          }
        }
        ctx.stroke();
        ctx.setLineDash([]);
      }
    }

    // Update and draw tracer particles
    const particles = particlesRef.current;
    for (const p of particles) {
      const vel = getLocalVelocity(p.x, p.y);
      p.x += vel * 0.7;

      // Slight vertical drift toward correct BL position
      if (p.x >= PLATE_X_START) {
        const xDist = p.x - PLATE_X_START;
        const delta = blThickness(xDist);
        const yFromWall = PLATE_Y - p.y;
        if (yFromWall < delta && yFromWall > 0) {
          // Within BL: particles slow down naturally via getLocalVelocity
        }
      }

      // Wrap particles
      if (p.x > WIDTH + 10) {
        p.x = -5;
        p.y = FREESTREAM_Y + Math.random() * (PLATE_Y - FREESTREAM_Y - 5);
      }

      // Draw particle
      ctx.fillStyle = speedColor(vel);
      ctx.beginPath();
      ctx.arc(p.x, p.y, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Legend
    ctx.fillStyle = '#64748b';
    ctx.font = '9px monospace';
    ctx.textAlign = 'left';
    ctx.fillText(
      'Particle color: slow (blue) \u2192 fast (red)  |  Dashed line: \u03B4(x) boundary layer edge',
      10,
      HEIGHT - 10
    );

    if (showBlasius) {
      ctx.fillStyle = '#f97316';
      ctx.fillText('Orange dashed: Blasius similarity profile', 10, HEIGHT - 24);
    }
  }, [freestreamU, showBlasius, blThickness, getLocalVelocity, speedColor, blasiusProfile]);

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
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-foreground/80 mb-1">
              Freestream Velocity (U): {freestreamU.toFixed(1)}
            </label>
            <RangeInput
              min={0.5}
              max={6}
              step={0.1}
              value={freestreamU}
              onChange={(e) => setFreestreamU(Number(e.target.value))}
              className="w-full"
            />
            <div className="flex justify-between text-xs text-muted-foreground mt-0.5">
              <span>Slow</span>
              <span>Fast</span>
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-foreground/80 mb-1">
              Kinematic Viscosity (&nu;): {viscosity.toFixed(2)}
            </label>
            <RangeInput
              min={0.05}
              max={1.5}
              step={0.01}
              value={viscosity}
              onChange={(e) => setViscosity(Number(e.target.value))}
              className="w-full"
            />
            <div className="flex justify-between text-xs text-muted-foreground mt-0.5">
              <span>Low (thin BL)</span>
              <span>High (thick BL)</span>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={showBlasius}
              onChange={(e) => setShowBlasius(e.target.checked)}
              className="rounded border-border text-blue-500 focus:ring-blue-500"
            />
            <span className="text-sm text-foreground/80">
              Show Blasius similarity profile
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
