'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { RotateCcw, ArrowRight } from 'lucide-react';
import { ActionButton, ToggleButton } from '@/components/shared/DemoControls';

interface FluidParticle {
  x: number;
  y: number;
  baseX: number; // equilibrium x position
  vx: number;
}

/**
 * Compressibility Demo — a tube with a piston showing the difference
 * between compressible and incompressible flow.
 *
 * Compressible: pushing creates a visible pressure wave that propagates
 * rightward (particles compress then expand).
 * Incompressible: all particles shift simultaneously (instantaneous
 * pressure transmission).
 */
export function CompressibilityDemo() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const particlesRef = useRef<FluidParticle[]>([]);
  const waveRef = useRef({
    active: false,
    x: 0, // wave front position
    speed: 0,
    time: 0,
    pushAmount: 0,
  });

  const [mode, setMode] = useState<'compressible' | 'incompressible'>('compressible');
  const [isPushed, setIsPushed] = useState(false);

  const WIDTH = 700;
  const HEIGHT = 300;
  const TUBE_TOP = 60;
  const TUBE_BOT = HEIGHT - 60;
  const TUBE_HEIGHT = TUBE_BOT - TUBE_TOP;
  const PISTON_X = 60;
  const TUBE_LEFT = PISTON_X;
  const TUBE_RIGHT = WIDTH - 30;
  const TUBE_LENGTH = TUBE_RIGHT - TUBE_LEFT;

  const COLS = 25;
  const ROWS = 8;
  const PARTICLE_SPACING_X = TUBE_LENGTH / (COLS + 1);
  const PARTICLE_SPACING_Y = TUBE_HEIGHT / (ROWS + 1);

  // Initialize particles in a grid inside the tube
  const initParticles = useCallback(() => {
    const particles: FluidParticle[] = [];
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const x = TUBE_LEFT + PARTICLE_SPACING_X * (c + 1);
        const y = TUBE_TOP + PARTICLE_SPACING_Y * (r + 1);
        particles.push({
          x,
          y,
          baseX: x,
          vx: 0,
        });
      }
    }
    particlesRef.current = particles;
  }, [PARTICLE_SPACING_X, PARTICLE_SPACING_Y, TUBE_LEFT]);

  useEffect(() => {
    initParticles();
  }, [initParticles]);

  const reset = useCallback(() => {
    initParticles();
    waveRef.current = { active: false, x: 0, speed: 0, time: 0, pushAmount: 0 };
    setIsPushed(false);
  }, [initParticles]);

  const push = useCallback(() => {
    if (isPushed) return;
    setIsPushed(true);

    const pushAmount = 30;

    if (mode === 'compressible') {
      // Start a pressure wave from the piston
      waveRef.current = {
        active: true,
        x: TUBE_LEFT,
        speed: 4, // wave propagation speed (px per frame)
        time: 0,
        pushAmount,
      };
    } else {
      // Incompressible: all particles shift simultaneously
      for (const p of particlesRef.current) {
        p.baseX += pushAmount;
        p.x = p.baseX;
      }
    }
  }, [isPushed, mode, TUBE_LEFT]);

  // Density-to-color mapping
  const densityColor = useCallback(
    (density: number): string => {
      // density: 0 = very low, 1 = normal, 2+ = compressed
      const norm = Math.max(0, Math.min((density - 0.5) / 1.5, 1));
      // Blue (low density) -> White (normal) -> Red (high density)
      if (norm < 0.5) {
        const t = norm * 2;
        const r = Math.floor(60 + t * 195);
        const g = Math.floor(120 + t * 135);
        const b = Math.floor(255);
        return `rgb(${r}, ${g}, ${b})`;
      } else {
        const t = (norm - 0.5) * 2;
        const r = 255;
        const g = Math.floor(255 * (1 - t * 0.8));
        const b = Math.floor(255 * (1 - t));
        return `rgb(${r}, ${g}, ${b})`;
      }
    },
    []
  );

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const particles = particlesRef.current;
    const wave = waveRef.current;

    // Update compressible wave
    if (mode === 'compressible' && wave.active) {
      wave.time += 1;
      wave.x = TUBE_LEFT + wave.speed * wave.time;

      // Apply displacement to particles based on wave front
      const waveWidth = 80; // width of the transition zone
      for (const p of particles) {
        const distFromWave = p.baseX - wave.x;

        if (distFromWave < -waveWidth) {
          // Well behind wave front: fully displaced
          p.x = p.baseX + wave.pushAmount;
        } else if (distFromWave < waveWidth) {
          // In the wave transition zone
          const t = (distFromWave + waveWidth) / (2 * waveWidth);
          const smooth = 0.5 - 0.5 * Math.cos(Math.PI * (1 - t));
          p.x = p.baseX + wave.pushAmount * smooth;
        } else {
          // Ahead of wave: undisturbed
          p.x = p.baseX;
        }
      }

      // Wave has passed the tube
      if (wave.x > TUBE_RIGHT + waveWidth) {
        wave.active = false;
        // Update base positions
        for (const p of particles) {
          p.baseX += wave.pushAmount;
          p.x = p.baseX;
        }
      }
    }

    // Clear
    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    // Draw tube walls
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 3;
    // Top wall
    ctx.beginPath();
    ctx.moveTo(TUBE_LEFT - 10, TUBE_TOP);
    ctx.lineTo(TUBE_RIGHT + 5, TUBE_TOP);
    ctx.stroke();
    // Bottom wall
    ctx.beginPath();
    ctx.moveTo(TUBE_LEFT - 10, TUBE_BOT);
    ctx.lineTo(TUBE_RIGHT + 5, TUBE_BOT);
    ctx.stroke();
    // Right wall (closed end)
    ctx.beginPath();
    ctx.moveTo(TUBE_RIGHT + 5, TUBE_TOP);
    ctx.lineTo(TUBE_RIGHT + 5, TUBE_BOT);
    ctx.stroke();

    // Draw piston
    const pistonDisplacement = isPushed
      ? mode === 'incompressible'
        ? 30
        : wave.active
        ? Math.min(wave.time * 0.8, 30)
        : 30
      : 0;
    const pistonX = TUBE_LEFT - 10 + pistonDisplacement;

    ctx.fillStyle = '#475569';
    ctx.fillRect(pistonX - 20, TUBE_TOP + 2, 20, TUBE_HEIGHT - 4);
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 1;
    ctx.strokeRect(pistonX - 20, TUBE_TOP + 2, 20, TUBE_HEIGHT - 4);

    // Piston handle
    ctx.fillStyle = '#64748b';
    ctx.fillRect(pistonX - 35, TUBE_TOP + TUBE_HEIGHT / 2 - 5, 18, 10);

    // Compute local density per column for coloring
    const colDensities: number[] = new Array(COLS).fill(0);
    const columnWidth = PARTICLE_SPACING_X;

    for (const p of particles) {
      const col = Math.round((p.x - TUBE_LEFT) / columnWidth) - 1;
      if (col >= 0 && col < COLS) {
        colDensities[col] += 1;
      }
    }
    const normalDensity = ROWS;

    // Draw particles
    for (const p of particles) {
      // Clamp to tube
      const drawX = Math.max(pistonX + 3, Math.min(p.x, TUBE_RIGHT - 3));
      const col = Math.round((p.x - TUBE_LEFT) / columnWidth) - 1;
      const density =
        col >= 0 && col < COLS
          ? colDensities[col] / normalDensity
          : 1;
      ctx.fillStyle = densityColor(density);
      ctx.beginPath();
      ctx.arc(drawX, p.y, 4, 0, Math.PI * 2);
      ctx.fill();
    }

    // Draw wave front indicator (compressible mode)
    if (mode === 'compressible' && wave.active && wave.x > TUBE_LEFT && wave.x < TUBE_RIGHT) {
      ctx.strokeStyle = 'rgba(255, 255, 100, 0.4)';
      ctx.lineWidth = 2;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(wave.x, TUBE_TOP + 2);
      ctx.lineTo(wave.x, TUBE_BOT - 2);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = 'rgba(255, 255, 100, 0.7)';
      ctx.font = '10px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('wave front', wave.x, TUBE_TOP - 8);
    }

    // Mode label
    ctx.fillStyle = '#e2e8f0';
    ctx.font = 'bold 13px monospace';
    ctx.textAlign = 'left';
    ctx.fillText(
      mode === 'compressible' ? 'Compressible Flow' : 'Incompressible Flow',
      15,
      25
    );

    ctx.fillStyle = '#94a3b8';
    ctx.font = '10px monospace';
    ctx.fillText(
      mode === 'compressible'
        ? 'Pressure wave propagates at finite speed'
        : 'Pressure transmitted instantaneously',
      15,
      42
    );

    // Density legend
    ctx.fillStyle = '#64748b';
    ctx.font = '10px monospace';
    ctx.textAlign = 'right';
    ctx.fillText('Density:', WIDTH - 130, HEIGHT - 20);

    // Legend gradient
    const legendW = 80;
    const legendX = WIDTH - 120;
    const legendY = HEIGHT - 28;
    for (let i = 0; i < legendW; i++) {
      const d = 0.5 + (i / legendW) * 1.5;
      ctx.fillStyle = densityColor(d);
      ctx.fillRect(legendX + i, legendY, 1, 10);
    }
    ctx.fillStyle = '#64748b';
    ctx.textAlign = 'left';
    ctx.fillText('low', legendX, HEIGHT - 8);
    ctx.textAlign = 'right';
    ctx.fillText('high', legendX + legendW, HEIGHT - 8);
  }, [mode, isPushed, densityColor, PARTICLE_SPACING_X, TUBE_BOT, TUBE_HEIGHT, TUBE_LEFT, TUBE_RIGHT]);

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

      <div className="p-4 border-t border-border space-y-3">
        <div className="flex flex-wrap items-center gap-3">
          <ActionButton
            primary
            size="default"
            onClick={push}
            disabled={isPushed}
            className="gap-1.5"
          >
            <ArrowRight className="w-4 h-4" />
            Push Piston
          </ActionButton>

          <ActionButton onClick={reset} size="default" className="gap-1.5">
            <RotateCcw className="w-3.5 h-3.5" />
            Reset
          </ActionButton>

          <div className="flex items-center gap-2 ml-auto">
            <ToggleButton
              pressed={mode === 'compressible'}
              onPressedChange={() => {
                setMode('compressible');
                reset();
              }}
              size="default"
            >
              Compressible
            </ToggleButton>
            <ToggleButton
              pressed={mode === 'incompressible'}
              onPressedChange={() => {
                setMode('incompressible');
                reset();
              }}
              size="default"
            >
              Incompressible
            </ToggleButton>
          </div>
        </div>

        <p className="text-xs text-muted-foreground">
          In <strong>compressible</strong> flow, a pressure disturbance travels at a finite
          wave speed (sound speed) &mdash; you can see the compression front move through
          the tube. In <strong>incompressible</strong> flow, pressure changes propagate
          instantaneously &mdash; all particles respond at once.
        </p>
      </div>
    </div>
  );
}
