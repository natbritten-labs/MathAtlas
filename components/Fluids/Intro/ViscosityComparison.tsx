'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { RotateCcw } from 'lucide-react';
import { ActionButton, RangeInput } from '@/components/shared/DemoControls';

interface TracerParticle {
  x: number;
  y: number;
}

/**
 * Viscosity Comparison — side-by-side Couette flow between parallel plates.
 *
 * Left canvas: low viscosity (water) — thin boundary layer, nearly uniform
 * velocity except near walls.
 * Right canvas: high viscosity (honey) — linear velocity profile.
 *
 * Tracer particles follow the flow, colored by local speed.
 */
export function ViscosityComparison() {
  const canvasLeftRef = useRef<HTMLCanvasElement>(null);
  const canvasRightRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const particlesLeftRef = useRef<TracerParticle[]>([]);
  const particlesRightRef = useRef<TracerParticle[]>([]);

  const [plateSpeed, setPlateSpeed] = useState(3);
  const [viscosityRatio, setViscosityRatio] = useState(0.3);

  const CW = 350;
  const CH = 300;
  const PLATE_MARGIN = 30;
  const PARTICLE_COUNT = 100;

  // Plate positions
  const topPlateY = PLATE_MARGIN;
  const botPlateY = CH - PLATE_MARGIN;
  const gapHeight = botPlateY - topPlateY;

  // Generate initial particles
  const initParticles = useCallback((): TracerParticle[] => {
    const particles: TracerParticle[] = [];
    for (let i = 0; i < PARTICLE_COUNT; i++) {
      particles.push({
        x: Math.random() * CW,
        y: topPlateY + Math.random() * gapHeight,
      });
    }
    return particles;
  }, [topPlateY, gapHeight]);

  const resetParticles = useCallback(() => {
    particlesLeftRef.current = initParticles();
    particlesRightRef.current = initParticles();
  }, [initParticles]);

  useEffect(() => {
    resetParticles();
  }, [resetParticles]);

  // Velocity profile function
  // lowVisc: boundary-layer-like (plug flow with thin shear near walls)
  // highVisc: linear (Couette)
  const getVelocity = useCallback(
    (y: number, isLowViscosity: boolean, speed: number, ratio: number): number => {
      // Normalize y: 0 = bottom plate, 1 = top plate
      const yNorm = (botPlateY - y) / gapHeight; // 0 at bottom, 1 at top

      if (isLowViscosity) {
        // Low viscosity: boundary-layer profile (thin shear layers near walls)
        // Use tanh to create thin BL
        const blThickness = 0.05 + ratio * 0.4; // thinner with lower ratio
        const profile =
          0.5 *
          (Math.tanh((yNorm - 0) / blThickness) -
            Math.tanh((yNorm - 1) / blThickness) -
            1);
        return profile * speed;
      } else {
        // High viscosity: linear Couette profile
        return yNorm * speed;
      }
    },
    [botPlateY, gapHeight]
  );

  // Color from speed (blue=slow to red=fast)
  const speedColor = useCallback(
    (v: number, maxV: number): string => {
      const norm = Math.abs(v) / Math.max(maxV, 0.01);
      const clamped = Math.min(norm, 1);
      // Blue -> Cyan -> Yellow -> Red
      const r = Math.floor(clamped < 0.5 ? clamped * 2 * 100 : 255);
      const g = Math.floor(
        clamped < 0.5 ? 100 + clamped * 2 * 155 : 255 * (1 - (clamped - 0.5) * 2)
      );
      const b = Math.floor(clamped < 0.5 ? 255 * (1 - clamped * 2) : 0);
      return `rgb(${r}, ${g}, ${b})`;
    },
    []
  );

  // Draw one canvas
  const drawCanvas = useCallback(
    (
      canvas: HTMLCanvasElement,
      particles: TracerParticle[],
      isLowVisc: boolean,
      label: string,
      speed: number,
      ratio: number
    ) => {
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      ctx.fillStyle = '#0a0a1a';
      ctx.fillRect(0, 0, CW, CH);

      // Draw plates
      // Top plate (moving)
      ctx.fillStyle = '#475569';
      ctx.fillRect(0, topPlateY - 6, CW, 6);
      // Moving indicator on top plate
      const arrowSpacing = 40;
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 1.5;
      for (let ax = 20; ax < CW - 10; ax += arrowSpacing) {
        const arrowLen = Math.min(speed * 4, 18);
        ctx.beginPath();
        ctx.moveTo(ax, topPlateY - 9);
        ctx.lineTo(ax + arrowLen, topPlateY - 9);
        ctx.stroke();
        // arrowhead
        ctx.beginPath();
        ctx.moveTo(ax + arrowLen, topPlateY - 9);
        ctx.lineTo(ax + arrowLen - 4, topPlateY - 12);
        ctx.lineTo(ax + arrowLen - 4, topPlateY - 6);
        ctx.closePath();
        ctx.fillStyle = '#94a3b8';
        ctx.fill();
      }

      // Bottom plate (stationary)
      ctx.fillStyle = '#475569';
      ctx.fillRect(0, botPlateY, CW, 6);
      ctx.fillStyle = '#64748b';
      ctx.font = '9px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('stationary', CW / 2, botPlateY + 18);

      // Update and draw particles
      for (const p of particles) {
        const v = getVelocity(p.y, isLowVisc, speed, ratio);
        p.x += v * 0.6;

        // Wrap horizontally
        if (p.x > CW) p.x -= CW;
        if (p.x < 0) p.x += CW;

        // Draw particle
        ctx.fillStyle = speedColor(v, speed);
        ctx.beginPath();
        ctx.arc(p.x, p.y, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }

      // Draw velocity profile curve on the right side
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.6)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      const profileX = CW - 50;
      const profileW = 35;
      for (let py = topPlateY; py <= botPlateY; py += 1) {
        const v = getVelocity(py, isLowVisc, speed, ratio);
        const px = profileX + (v / speed) * profileW;
        if (py === topPlateY) {
          ctx.moveTo(px, py);
        } else {
          ctx.lineTo(px, py);
        }
      }
      ctx.stroke();

      // Profile axis
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.3)';
      ctx.lineWidth = 0.5;
      ctx.beginPath();
      ctx.moveTo(profileX, topPlateY);
      ctx.lineTo(profileX, botPlateY);
      ctx.stroke();

      ctx.fillStyle = 'rgba(148, 163, 184, 0.5)';
      ctx.font = '8px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('u(y)', profileX + profileW / 2, botPlateY + 18);

      // Label
      ctx.fillStyle = '#e2e8f0';
      ctx.font = 'bold 12px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(label, CW / 2, CH - 6);
    },
    [topPlateY, botPlateY, getVelocity, speedColor]
  );

  // Animation loop
  useEffect(() => {
    const loop = () => {
      const left = canvasLeftRef.current;
      const right = canvasRightRef.current;
      if (left && right) {
        drawCanvas(
          left,
          particlesLeftRef.current,
          true,
          'Low Viscosity (Water)',
          plateSpeed,
          viscosityRatio
        );
        drawCanvas(
          right,
          particlesRightRef.current,
          false,
          'High Viscosity (Honey)',
          plateSpeed,
          viscosityRatio
        );
      }
      animRef.current = requestAnimationFrame(loop);
    };
    animRef.current = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animRef.current);
  }, [drawCanvas, plateSpeed, viscosityRatio]);

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      <div className="flex flex-col sm:flex-row">
        <canvas
          ref={canvasLeftRef}
          width={CW}
          height={CH}
          className="w-full sm:w-1/2"
          style={{ maxWidth: CW }}
        />
        <div className="hidden sm:block w-px bg-muted" />
        <canvas
          ref={canvasRightRef}
          width={CW}
          height={CH}
          className="w-full sm:w-1/2"
          style={{ maxWidth: CW }}
        />
      </div>

      <div className="p-4 border-t border-border space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-foreground/80 mb-1">
              Top Plate Speed: {plateSpeed.toFixed(1)}
            </label>
            <RangeInput
              min={0.5}
              max={6}
              step={0.1}
              value={plateSpeed}
              onChange={(e) => setPlateSpeed(Number(e.target.value))}
              className="w-full"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-foreground/80 mb-1">
              Boundary Layer Thickness: {viscosityRatio.toFixed(2)}
            </label>
            <RangeInput
              min={0.05}
              max={0.8}
              step={0.01}
              value={viscosityRatio}
              onChange={(e) => setViscosityRatio(Number(e.target.value))}
              className="w-full"
            />
            <div className="flex justify-between text-xs text-muted-foreground mt-0.5">
              <span>Thin</span>
              <span>Thick</span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <ActionButton onClick={resetParticles} size="default" className="gap-1.5">
            <RotateCcw className="w-3.5 h-3.5" />
            Reset Particles
          </ActionButton>
          <span className="text-xs text-muted-foreground">
            Particle color: <span className="text-blue-400">slow</span> &rarr; <span className="text-red-400">fast</span> &nbsp;|&nbsp; White curve = velocity profile u(y)
          </span>
        </div>
      </div>
    </div>
  );
}
