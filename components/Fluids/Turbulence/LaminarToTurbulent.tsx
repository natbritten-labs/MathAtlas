'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { Play, Pause, RotateCcw } from 'lucide-react';
import { ActionButton, RangeInput } from '@/components/shared/DemoControls';

interface Particle {
  x: number;
  y: number;
  baseY: number;
  isDye: boolean;
}

const WIDTH = 700;
const HEIGHT = 350;
const PIPE_TOP = 60;
const PIPE_BOTTOM = HEIGHT - 60;
const PIPE_CENTER = (PIPE_TOP + PIPE_BOTTOM) / 2;
const PIPE_RADIUS = (PIPE_BOTTOM - PIPE_TOP) / 2;
const PARTICLE_COUNT = 200;
const DYE_COUNT = 60;

/**
 * Laminar-to-Turbulent transition visualization in pipe flow.
 *
 * At low Reynolds numbers the dye streak is perfectly straight (laminar,
 * parabolic velocity profile). As Re increases past the critical range
 * (~2300), intermittent wobbles appear. Above ~4000 the flow is fully
 * turbulent and the dye disperses chaotically.
 */
export function LaminarToTurbulent() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const particlesRef = useRef<Particle[]>([]);
  const timeRef = useRef(0);

  const [reynolds, setReynolds] = useState(1000);
  const [playing, setPlaying] = useState(true);

  const initParticles = useCallback(() => {
    const particles: Particle[] = [];
    // Dye particles: clustered near the pipe centerline
    for (let i = 0; i < DYE_COUNT; i++) {
      const baseY = PIPE_CENTER + (Math.random() - 0.5) * 8;
      particles.push({
        x: Math.random() * WIDTH,
        y: baseY,
        baseY,
        isDye: true,
      });
    }
    // Background particles: distributed across the pipe cross-section
    for (let i = 0; i < PARTICLE_COUNT - DYE_COUNT; i++) {
      const baseY = PIPE_TOP + 10 + Math.random() * (PIPE_BOTTOM - PIPE_TOP - 20);
      particles.push({
        x: Math.random() * WIDTH,
        y: baseY,
        baseY,
        isDye: false,
      });
    }
    particlesRef.current = particles;
    timeRef.current = 0;
  }, []);

  useEffect(() => {
    initParticles();
  }, [initParticles]);

  const getReynoldsColor = useCallback((re: number): string => {
    if (re < 2300) return '#22c55e';
    if (re < 4000) return '#eab308';
    return '#ef4444';
  }, []);

  const getReynoldsLabel = useCallback((re: number): string => {
    if (re < 2300) return 'Laminar';
    if (re < 4000) return 'Transitional';
    return 'Turbulent';
  }, []);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const t = timeRef.current;
    const particles = particlesRef.current;

    // Turbulence intensity factor
    const turbulence = Math.max(0, (reynolds - 2000) / 4000);
    // Intermittency factor for transitional regime
    const intermittency = reynolds < 2300 ? 0 : reynolds < 4000 ? (reynolds - 2300) / 1700 : 1;

    // Maximum centerline velocity (arbitrary units for visualization)
    const Umax = 3.5;

    // Update particles
    for (const p of particles) {
      // Normalized radial position: 0 at center, 1 at wall
      const r = (p.y - PIPE_CENTER) / PIPE_RADIUS;
      const rClamped = Math.max(-1, Math.min(1, r));

      // Laminar parabolic profile: u(r) = Umax * (1 - r^2)
      const uLaminar = Umax * (1 - rClamped * rClamped);

      // Turbulent perturbations
      let pertX = 0;
      let pertY = 0;
      if (turbulence > 0) {
        // Intermittent bursts in the transitional regime
        const burstActive =
          intermittency >= 1 ||
          Math.sin(t * 0.7 + p.baseY * 0.1) > 1 - intermittency * 2;

        if (burstActive) {
          const scale = turbulence * 1.8;
          pertX = (Math.random() - 0.5) * scale;
          pertY = (Math.random() - 0.5) * scale * 1.5;
        }
      }

      p.x += uLaminar + pertX;
      p.y += pertY;

      // Clamp y within pipe walls (with a small margin)
      if (p.y < PIPE_TOP + 4) p.y = PIPE_TOP + 4;
      if (p.y > PIPE_BOTTOM - 4) p.y = PIPE_BOTTOM - 4;

      // Wrap horizontally
      if (p.x > WIDTH + 10) {
        p.x = -10;
        // Reset dye particles to center; others to their baseline
        p.y = p.isDye ? PIPE_CENTER + (Math.random() - 0.5) * 6 : p.baseY;
      }
    }

    // --- Drawing ---

    // Background
    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    // Pipe walls
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, PIPE_TOP);
    ctx.lineTo(WIDTH, PIPE_TOP);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, PIPE_BOTTOM);
    ctx.lineTo(WIDTH, PIPE_BOTTOM);
    ctx.stroke();

    // Pipe wall labels
    ctx.fillStyle = '#475569';
    ctx.font = '10px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('wall', WIDTH / 2, PIPE_TOP - 8);
    ctx.fillText('wall', WIDTH / 2, PIPE_BOTTOM + 16);

    // Pipe interior fill
    ctx.fillStyle = 'rgba(30, 41, 59, 0.4)';
    ctx.fillRect(0, PIPE_TOP + 2, WIDTH, PIPE_BOTTOM - PIPE_TOP - 4);

    // Dye injector on the left
    ctx.fillStyle = '#06b6d4';
    ctx.beginPath();
    ctx.arc(8, PIPE_CENTER, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0e7490';
    ctx.fillRect(0, PIPE_CENTER - 2, 12, 4);

    // Draw particles
    for (const p of particles) {
      if (p.isDye) {
        ctx.fillStyle = 'rgba(6, 182, 212, 0.85)';
        ctx.beginPath();
        ctx.arc(p.x, p.y, 2.5, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillStyle = 'rgba(100, 116, 139, 0.25)';
        ctx.beginPath();
        ctx.arc(p.x, p.y, 1.8, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Draw velocity profile indicator on the left
    ctx.strokeStyle = 'rgba(251, 191, 36, 0.6)';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    for (let y = PIPE_TOP + 5; y <= PIPE_BOTTOM - 5; y += 2) {
      const r = (y - PIPE_CENTER) / PIPE_RADIUS;
      const u = Umax * (1 - r * r);
      const profileX = 30 + u * 12;
      if (y === PIPE_TOP + 5) {
        ctx.moveTo(profileX, y);
      } else {
        ctx.lineTo(profileX, y);
      }
    }
    ctx.stroke();
    ctx.setLineDash([]);

    // Reynolds number display
    const reColor = getReynoldsColor(reynolds);
    const reLabel = getReynoldsLabel(reynolds);

    ctx.fillStyle = 'rgba(15, 23, 42, 0.8)';
    ctx.fillRect(WIDTH - 200, 8, 192, 42);
    ctx.strokeStyle = reColor;
    ctx.lineWidth = 1;
    ctx.strokeRect(WIDTH - 200, 8, 192, 42);

    ctx.font = 'bold 18px monospace';
    ctx.fillStyle = reColor;
    ctx.textAlign = 'right';
    ctx.fillText(`Re = ${reynolds}`, WIDTH - 16, 30);

    ctx.font = '12px monospace';
    ctx.fillStyle = reColor;
    ctx.fillText(reLabel, WIDTH - 16, 44);

    // Flow direction arrow
    ctx.fillStyle = '#94a3b8';
    ctx.font = '11px monospace';
    ctx.textAlign = 'left';
    ctx.fillText('flow \u2192', 20, HEIGHT - 14);
  }, [reynolds, getReynoldsColor, getReynoldsLabel]);

  useEffect(() => {
    if (!playing) return;
    const loop = () => {
      timeRef.current += 0.016;
      draw();
      animRef.current = requestAnimationFrame(loop);
    };
    animRef.current = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animRef.current);
  }, [draw, playing]);

  // Draw one frame when paused so slider changes are visible
  useEffect(() => {
    if (!playing) draw();
  }, [playing, reynolds, draw]);

  const handleReset = useCallback(() => {
    initParticles();
  }, [initParticles]);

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
        {/* Reynolds number slider */}
        <div className="flex items-center gap-3">
          <div className="flex-1">
            <label className="block text-sm font-medium text-foreground/80 mb-1">
              Reynolds Number (Re):{' '}
              <span style={{ color: getReynoldsColor(reynolds) }} className="font-mono">
                {reynolds}
              </span>
            </label>
            <RangeInput
              min={500}
              max={10000}
              step={100}
              value={reynolds}
              onChange={(e) => setReynolds(Number(e.target.value))}
              className="w-full"
            />
            <div className="flex justify-between text-xs text-muted-foreground mt-0.5">
              <span>500 (Laminar)</span>
              <span>2300</span>
              <span>4000</span>
              <span>10000 (Turbulent)</span>
            </div>
          </div>
        </div>

        {/* Controls */}
        <div className="flex items-center gap-2">
          <ActionButton onClick={() => setPlaying(!playing)} size="default" className="gap-1.5">
            {playing ? (
              <>
                <Pause className="w-3.5 h-3.5" /> Pause
              </>
            ) : (
              <>
                <Play className="w-3.5 h-3.5" /> Play
              </>
            )}
          </ActionButton>
          <ActionButton onClick={handleReset} size="default" className="gap-1.5">
            <RotateCcw className="w-3.5 h-3.5" /> Reset
          </ActionButton>
        </div>

        <p className="text-xs text-muted-foreground">
          The cyan dye streak is injected at the pipe center. At low Re the parabolic velocity
          profile keeps the streak straight. Above Re &asymp; 2300 intermittent bursts appear.
          Above Re &asymp; 4000 the flow is fully turbulent and the dye disperses across
          the pipe.
        </p>
      </div>
    </div>
  );
}
