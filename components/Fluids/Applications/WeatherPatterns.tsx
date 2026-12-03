'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { RotateCcw } from 'lucide-react';
import { ActionButton, RangeInput, ToggleButton } from '@/components/shared/DemoControls';

interface Particle {
  x: number;
  y: number;
  age: number;
  maxAge: number;
}

const CW = 700;
const CH = 500;
const CX = CW / 2;
const CY = CH / 2;
const PARTICLE_COUNT = 150;

/**
 * WeatherPatterns -- large-scale atmospheric flow with Coriolis effect.
 *
 * Top-down polar view showing how the Coriolis force deflects wind
 * around pressure systems, producing cyclonic / anticyclonic rotation.
 */
export function WeatherPatterns() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const particlesRef = useRef<Particle[]>([]);

  const [coriolisRate, setCoriolisRate] = useState(0.6);
  const [isLowPressure, setIsLowPressure] = useState(true);

  // ---------- particle init ----------

  const initParticles = useCallback((): Particle[] => {
    const particles: Particle[] = [];
    for (let i = 0; i < PARTICLE_COUNT; i++) {
      const angle = Math.random() * Math.PI * 2;
      const rMin = 40;
      const rMax = 220;
      const r = rMin + Math.random() * (rMax - rMin);
      particles.push({
        x: CX + Math.cos(angle) * r,
        y: CY + Math.sin(angle) * r,
        age: Math.floor(Math.random() * 300),
        maxAge: 200 + Math.floor(Math.random() * 200),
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

  // Reset particles when mode changes
  useEffect(() => {
    resetParticles();
  }, [isLowPressure, resetParticles]);

  // ---------- flow field ----------

  /**
   * Compute velocity at (px, py) given Coriolis parameter and pressure type.
   *
   * Pressure gradient force points radially inward (low) or outward (high).
   * Coriolis deflects the velocity to the right (Northern Hemisphere).
   * The balance produces cyclonic (CCW around low) or anticyclonic (CW around high).
   */
  const getVelocity = useCallback(
    (px: number, py: number): [number, number] => {
      const dx = px - CX;
      const dy = py - CY;
      const r = Math.sqrt(dx * dx + dy * dy);
      if (r < 5) return [0, 0];

      const nx = dx / r;
      const ny = dy / r;

      // Pressure gradient force magnitude (stronger near center, falls off)
      const pgfStrength = 2.5 / (1 + r * 0.008);

      // Radial component: inward for low, outward for high
      const radialSign = isLowPressure ? -1 : 1;
      let vx = nx * pgfStrength * radialSign;
      let vy = ny * pgfStrength * radialSign;

      // Coriolis deflection: rotate velocity 90 degrees to the right (* coriolisRate)
      // Right-deflection on a y-down canvas: (vx, vy) -> (-vy, vx)
      const corFactor = coriolisRate * 3.0;
      const cvx = -vy * corFactor;
      const cvy = vx * corFactor;

      vx += cvx;
      vy += cvy;

      // Dampen very close to center
      const damp = Math.min(r / 40, 1);
      vx *= damp;
      vy *= damp;

      return [vx, vy];
    },
    [coriolisRate, isLowPressure]
  );

  // ---------- speed color ----------

  const speedColor = useCallback(
    (spd: number): string => {
      const t = Math.min(spd / 5, 1);
      // Cyan to white to yellow
      if (t < 0.5) {
        const s = t / 0.5;
        const r = Math.floor(100 + s * 155);
        const g = Math.floor(200 + s * 55);
        const b = Math.floor(255 - s * 50);
        return `rgb(${r},${g},${b})`;
      }
      const s = (t - 0.5) / 0.5;
      const r = 255;
      const g = Math.floor(255 - s * 40);
      const b = Math.floor(205 - s * 175);
      return `rgb(${r},${g},${b})`;
    },
    []
  );

  // ---------- draw ----------

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Background
    ctx.fillStyle = '#070b14';
    ctx.fillRect(0, 0, CW, CH);

    // Latitude lines (concentric circles)
    ctx.strokeStyle = 'rgba(100, 130, 180, 0.12)';
    ctx.lineWidth = 1;
    for (let r = 50; r <= 300; r += 50) {
      ctx.beginPath();
      ctx.arc(CX, CY, r, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Radial lines
    for (let a = 0; a < Math.PI * 2; a += Math.PI / 6) {
      ctx.beginPath();
      ctx.moveTo(CX, CY);
      ctx.lineTo(CX + Math.cos(a) * 300, CY + Math.sin(a) * 300);
      ctx.stroke();
    }

    // Pressure contours (dashed circles)
    ctx.setLineDash([6, 4]);
    const contourColors = isLowPressure
      ? ['rgba(239,68,68,0.35)', 'rgba(239,68,68,0.25)', 'rgba(239,68,68,0.15)']
      : ['rgba(59,130,246,0.35)', 'rgba(59,130,246,0.25)', 'rgba(59,130,246,0.15)'];

    const contourRadii = [50, 100, 160];
    contourRadii.forEach((r, i) => {
      ctx.strokeStyle = contourColors[i];
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(CX, CY, r, 0, Math.PI * 2);
      ctx.stroke();
    });
    ctx.setLineDash([]);

    // Pressure center marker
    const centerLabel = isLowPressure ? 'L' : 'H';
    const centerColor = isLowPressure ? '#ef4444' : '#3b82f6';
    ctx.fillStyle = centerColor;
    ctx.font = 'bold 28px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(centerLabel, CX, CY);

    // Small circle around label
    ctx.strokeStyle = centerColor;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(CX, CY, 20, 0, Math.PI * 2);
    ctx.stroke();

    // Update and draw particles
    for (const p of particlesRef.current) {
      const [vx, vy] = getVelocity(p.x, p.y);
      p.x += vx * 0.5;
      p.y += vy * 0.5;
      p.age++;

      const dist = Math.sqrt((p.x - CX) ** 2 + (p.y - CY) ** 2);

      // Recycle particle if too old, too far, too close, or out of bounds
      if (
        p.age > p.maxAge ||
        dist > 280 ||
        dist < 15 ||
        p.x < 0 ||
        p.x > CW ||
        p.y < 0 ||
        p.y > CH
      ) {
        // Re-spawn at random radius and angle
        const angle = Math.random() * Math.PI * 2;
        const rr = 40 + Math.random() * 200;
        p.x = CX + Math.cos(angle) * rr;
        p.y = CY + Math.sin(angle) * rr;
        p.age = 0;
        p.maxAge = 200 + Math.floor(Math.random() * 200);
        continue;
      }

      // Fade in/out based on age
      const fadeIn = Math.min(p.age / 20, 1);
      const fadeOut = Math.min((p.maxAge - p.age) / 30, 1);
      const alpha = fadeIn * fadeOut;

      const spd = Math.sqrt(vx * vx + vy * vy);
      const col = speedColor(spd);

      ctx.globalAlpha = alpha * 0.9;
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Legend
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(8, CH - 48, 200, 40);
    ctx.fillStyle = '#94a3b8';
    ctx.font = '11px monospace';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    const rotLabel = isLowPressure ? 'CCW (cyclonic)' : 'CW (anticyclonic)';
    ctx.fillText(`Rotation: ${rotLabel}`, 16, CH - 28);
    ctx.fillText(`Coriolis: ${coriolisRate.toFixed(2)}`, 16, CH - 14);

    animRef.current = requestAnimationFrame(draw);
  }, [coriolisRate, isLowPressure, getVelocity, speedColor]);

  useEffect(() => {
    animRef.current = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(animRef.current);
  }, [draw]);

  return (
    <div className="space-y-4">
      <div className="relative rounded-xl overflow-hidden border border-border bg-gray-900">
        <canvas
          ref={canvasRef}
          width={CW}
          height={CH}
          className="w-full"
          style={{ aspectRatio: `${CW}/${CH}` }}
        />
        <div className="absolute top-3 left-3 px-2 py-1 bg-black/50 rounded text-xs text-white/70 pointer-events-none">
          Northern Hemisphere &middot; top-down polar view
        </div>
      </div>

      <div className="flex flex-wrap gap-4 items-end bg-card rounded-xl border border-border p-4">
        {/* Pressure toggle */}
        <div>
          <label className="block text-xs font-medium text-muted-foreground mb-1">
            Pressure Center
          </label>
          <div className="flex rounded-lg overflow-hidden border border-border">
            <ToggleButton
              pressed={isLowPressure}
              onPressedChange={() => setIsLowPressure(true)}
              tone="rose"
              size="default"
            >
              Low Pressure
            </ToggleButton>
            <ToggleButton
              pressed={!isLowPressure}
              onPressedChange={() => setIsLowPressure(false)}
              size="default"
            >
              High Pressure
            </ToggleButton>
          </div>
        </div>

        {/* Coriolis slider */}
        <div className="flex-1 min-w-[200px]">
          <div className="flex justify-between text-xs mb-1">
            <span className="text-muted-foreground">
              Rotation Rate (Coriolis)
            </span>
            <span className="text-gray-500 font-mono">
              {coriolisRate.toFixed(2)}
            </span>
          </div>
          <RangeInput
            min={0}
            max={1.5}
            step={0.01}
            value={coriolisRate}
            onChange={(e) => setCoriolisRate(parseFloat(e.target.value))}
            className="w-full"
          />
          <div className="flex justify-between text-[10px] text-muted-foreground mt-0.5">
            <span>No rotation (straight flow)</span>
            <span>Strong (geostrophic)</span>
          </div>
        </div>

        {/* Reset */}
        <ActionButton onClick={resetParticles} size="default" className="gap-1.5">
          <RotateCcw className="w-3.5 h-3.5" />
          Reset
        </ActionButton>
      </div>
    </div>
  );
}
