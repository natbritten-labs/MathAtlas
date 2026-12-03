'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { RangeInput } from '@/components/shared/DemoControls';

const WIDTH = 700;
const HEIGHT = 350;
const NUM_PARTICLES = 100;

interface Particle {
  x: number;
  y: number;
  baseY: number;
}

/**
 * Interactive Reynolds number explorer with flow visualization.
 * Shows laminar, transitional, and turbulent flow regimes in a pipe.
 */
export function DimensionlessNumbers() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const particlesRef = useRef<Particle[]>([]);
  const timeRef = useRef(0);

  const [density, setDensity] = useState(1.0);
  const [velocity, setVelocity] = useState(1.0);
  const [lengthScale, setLengthScale] = useState(1.0);
  const [viscosity, setViscosity] = useState(0.5);

  const Re = (density * velocity * lengthScale) / viscosity;

  // Pipe geometry
  const PIPE_TOP = 0.15;
  const PIPE_BOT = 0.85;
  const PIPE_HEIGHT = PIPE_BOT - PIPE_TOP;
  const PIPE_CENTER = (PIPE_TOP + PIPE_BOT) / 2;

  // Initialize particles
  const initParticles = useCallback(() => {
    const particles: Particle[] = [];
    for (let i = 0; i < NUM_PARTICLES; i++) {
      const baseY = PIPE_TOP + 0.05 + Math.random() * (PIPE_HEIGHT - 0.1);
      particles.push({
        x: Math.random(),
        y: baseY,
        baseY,
      });
    }
    particlesRef.current = particles;
  }, [PIPE_HEIGHT]);

  useEffect(() => {
    initParticles();
  }, [initParticles]);

  // Parabolic velocity profile (laminar) - normalized position within pipe
  const laminarProfile = useCallback((y: number): number => {
    const normalized = (y - PIPE_CENTER) / (PIPE_HEIGHT / 2);
    return Math.max(0, 1 - normalized * normalized);
  }, [PIPE_CENTER, PIPE_HEIGHT]);

  const getRegimeColor = useCallback((): string => {
    if (Re < 2300) return '#22c55e';
    if (Re < 4000) return '#eab308';
    return '#ef4444';
  }, [Re]);

  const getRegimeLabel = useCallback((): string => {
    if (Re < 2300) return 'Laminar';
    if (Re < 4000) return 'Transitional';
    return 'Turbulent';
  }, [Re]);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const t = timeRef.current;

    // Background
    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    // Pipe walls
    const pipeTopPx = PIPE_TOP * HEIGHT;
    const pipeBotPx = PIPE_BOT * HEIGHT;

    // Pipe interior gradient
    const pipeGrad = ctx.createLinearGradient(0, pipeTopPx, 0, pipeBotPx);
    pipeGrad.addColorStop(0, '#0f172a');
    pipeGrad.addColorStop(0.5, '#1e293b');
    pipeGrad.addColorStop(1, '#0f172a');
    ctx.fillStyle = pipeGrad;
    ctx.fillRect(0, pipeTopPx, WIDTH, pipeBotPx - pipeTopPx);

    // Pipe wall lines
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, pipeTopPx);
    ctx.lineTo(WIDTH, pipeTopPx);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, pipeBotPx);
    ctx.lineTo(WIDTH, pipeBotPx);
    ctx.stroke();

    // Draw velocity profile on the left
    ctx.strokeStyle = 'rgba(59, 130, 246, 0.5)';
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    for (let py = pipeTopPx; py <= pipeBotPx; py += 2) {
      const ny = py / HEIGHT;
      const profileVal = laminarProfile(ny);
      const profilePx = profileVal * 60;
      if (py === pipeTopPx) {
        ctx.moveTo(20 + profilePx, py);
      } else {
        ctx.lineTo(20 + profilePx, py);
      }
    }
    ctx.stroke();
    ctx.setLineDash([]);

    // Label for profile
    ctx.fillStyle = '#3b82f6';
    ctx.font = '9px monospace';
    ctx.fillText('velocity', 15, pipeTopPx - 5);
    ctx.fillText('profile', 15, pipeTopPx + 5);

    // Update and draw particles
    const dt = 0.004 * velocity;
    const turbulenceFactor = Re > 2300 ? Math.min((Re - 2300) / 3000, 1) : 0;

    for (const p of particlesRef.current) {
      // Base velocity from parabolic profile
      const profileSpeed = laminarProfile(p.y);
      let vx = profileSpeed * dt * 2;

      // Turbulent perturbations
      if (Re > 2300) {
        const perturbX = turbulenceFactor * 0.003 * (Math.random() - 0.5);
        const perturbY = turbulenceFactor * 0.006 * (Math.random() - 0.5);

        // Add coherent eddies for realism
        const eddy = Math.sin(p.x * 30 + t * 2) * Math.cos(p.y * 20 + t * 1.5);
        const eddyX = eddy * turbulenceFactor * 0.001;
        const eddyY = eddy * turbulenceFactor * 0.003;

        vx += perturbX + eddyX;
        p.y += perturbY + eddyY;

        // Clamp within pipe
        p.y = Math.max(PIPE_TOP + 0.02, Math.min(PIPE_BOT - 0.02, p.y));
      } else {
        // Laminar: gently return to base streamline
        p.y += (p.baseY - p.y) * 0.02;
      }

      // In transition zone, add intermittent bursts
      if (Re >= 2300 && Re < 4000) {
        if (Math.random() < 0.005) {
          p.y += (Math.random() - 0.5) * 0.06;
          p.y = Math.max(PIPE_TOP + 0.02, Math.min(PIPE_BOT - 0.02, p.y));
        }
      }

      p.x += vx;

      // Wrap around
      if (p.x > 1.02) {
        p.x = -0.02;
        p.baseY = PIPE_TOP + 0.05 + Math.random() * (PIPE_HEIGHT - 0.1);
        p.y = p.baseY;
      }
    }

    // Draw particles
    for (const p of particlesRef.current) {
      const px = p.x * WIDTH;
      const py = p.y * HEIGHT;

      if (px < 0 || px > WIDTH) continue;

      // Color by speed
      const speed = laminarProfile(p.y);
      const r = Math.round(59 + 180 * speed);
      const g = Math.round(130 + 80 * speed);
      const b = Math.round(246 - 100 * speed);

      ctx.fillStyle = `rgb(${r}, ${g}, ${b})`;
      ctx.beginPath();
      ctx.arc(px, py, 2.5, 0, Math.PI * 2);
      ctx.fill();

      // Trail
      if (Re < 2300) {
        // Neat streamline trails for laminar
        ctx.strokeStyle = `rgba(${r}, ${g}, ${b}, 0.3)`;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(px - 15 * speed, py);
        ctx.stroke();
      } else {
        // Short messy trails for turbulent
        ctx.strokeStyle = `rgba(${r}, ${g}, ${b}, 0.2)`;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(
          px - 8 * speed + (Math.random() - 0.5) * 4 * turbulenceFactor,
          py + (Math.random() - 0.5) * 4 * turbulenceFactor
        );
        ctx.stroke();
      }
    }

    // Flow direction arrow
    ctx.fillStyle = '#334155';
    ctx.font = '10px monospace';
    ctx.fillText('flow \u2192', WIDTH - 55, pipeTopPx - 8);

    // Labels
    ctx.fillStyle = '#475569';
    ctx.font = '10px monospace';
    ctx.fillText('pipe wall', WIDTH - 65, pipeTopPx + 14);
    ctx.fillText('pipe wall', WIDTH - 65, pipeBotPx - 6);

    timeRef.current += 1;
  }, [velocity, Re, laminarProfile, PIPE_HEIGHT]);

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
      {/* Reynolds number display */}
      <div className="p-4 border-b border-border bg-muted/50">
        <div className="flex items-center justify-between">
          <div className="font-mono text-sm text-muted-foreground">
            Re = &rho;UL / &mu; = ({density.toFixed(1)} &times; {velocity.toFixed(1)} &times; {lengthScale.toFixed(1)}) / {viscosity.toFixed(2)}
          </div>
          <div className="flex items-center gap-3">
            <span
              className="text-2xl font-bold font-mono"
              style={{ color: getRegimeColor() }}
            >
              Re = {Re.toFixed(0)}
            </span>
            <span
              className="px-2 py-0.5 rounded text-xs font-semibold"
              style={{
                backgroundColor: getRegimeColor() + '20',
                color: getRegimeColor(),
              }}
            >
              {getRegimeLabel()}
            </span>
          </div>
        </div>
      </div>

      {/* Canvas */}
      <canvas
        ref={canvasRef}
        width={WIDTH}
        height={HEIGHT}
        className="w-full"
        style={{ maxWidth: WIDTH }}
      />

      {/* Sliders */}
      <div className="p-4 border-t border-border">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <div className="flex justify-between text-xs mb-1">
              <span className="text-muted-foreground">Density (&rho;)</span>
              <span className="text-gray-500 dark:text-gray-500 font-mono">{density.toFixed(1)}</span>
            </div>
            <RangeInput
              min={0.1}
              max={10}
              step={0.1}
              value={density}
              onChange={(e) => setDensity(parseFloat(e.target.value))}
              className="w-full"
            />
          </div>

          <div>
            <div className="flex justify-between text-xs mb-1">
              <span className="text-muted-foreground">Velocity (U)</span>
              <span className="text-gray-500 dark:text-gray-500 font-mono">{velocity.toFixed(1)}</span>
            </div>
            <RangeInput
              min={0.1}
              max={10}
              step={0.1}
              value={velocity}
              onChange={(e) => setVelocity(parseFloat(e.target.value))}
              className="w-full"
            />
          </div>

          <div>
            <div className="flex justify-between text-xs mb-1">
              <span className="text-muted-foreground">Length Scale (L)</span>
              <span className="text-gray-500 dark:text-gray-500 font-mono">{lengthScale.toFixed(1)}</span>
            </div>
            <RangeInput
              min={0.1}
              max={10}
              step={0.1}
              value={lengthScale}
              onChange={(e) => setLengthScale(parseFloat(e.target.value))}
              className="w-full"
            />
          </div>

          <div>
            <div className="flex justify-between text-xs mb-1">
              <span className="text-muted-foreground">Viscosity (&mu;)</span>
              <span className="text-gray-500 dark:text-gray-500 font-mono">{viscosity.toFixed(2)}</span>
            </div>
            <RangeInput
              min={0.01}
              max={10}
              step={0.01}
              value={viscosity}
              onChange={(e) => setViscosity(parseFloat(e.target.value))}
              className="w-full"
            />
          </div>
        </div>

        {/* Regime guide */}
        <div className="mt-4 flex items-center gap-4 text-xs">
          <div className="flex items-center gap-1.5">
            <div className="w-2.5 h-2.5 rounded-full bg-green-500" />
            <span className="text-muted-foreground">Re &lt; 2300: Laminar</span>
          </div>
          <div className="flex items-center gap-1.5">
            <div className="w-2.5 h-2.5 rounded-full bg-yellow-500" />
            <span className="text-muted-foreground">2300&ndash;4000: Transitional</span>
          </div>
          <div className="flex items-center gap-1.5">
            <div className="w-2.5 h-2.5 rounded-full bg-red-500" />
            <span className="text-muted-foreground">Re &gt; 4000: Turbulent</span>
          </div>
        </div>
      </div>
    </div>
  );
}
