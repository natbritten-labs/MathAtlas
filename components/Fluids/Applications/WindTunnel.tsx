'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { RotateCcw, ChevronDown } from 'lucide-react';
import { ActionButton, RangeInput } from '@/components/shared/DemoControls';
import { fillMathText } from '@/lib/math-text';

type ShapeType = 'circle' | 'square' | 'flat-plate' | 'airfoil' | 'car-profile';

interface ShapeOption {
  value: ShapeType;
  label: string;
  dragCoeff: number;
}

const SHAPES: ShapeOption[] = [
  { value: 'circle', label: 'Circle', dragCoeff: 1.0 },
  { value: 'square', label: 'Square', dragCoeff: 2.1 },
  { value: 'flat-plate', label: 'Flat Plate', dragCoeff: 2.0 },
  { value: 'airfoil', label: 'Airfoil', dragCoeff: 0.04 },
  { value: 'car-profile', label: 'Car Profile', dragCoeff: 0.35 },
];

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  inWake: boolean;
}

const CW = 700;
const CH = 400;
const PARTICLE_COUNT = 300;
const SHAPE_CX = CW * 0.38;
const SHAPE_CY = CH / 2;
const SHAPE_R = 30;

/**
 * WindTunnel -- simplified 2D wind tunnel with particle-based flow viz.
 *
 * Particles flow left-to-right, deflect around a central shape using
 * simplified potential-flow calculations, and form a wake downstream.
 */
export function WindTunnel() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const particlesRef = useRef<Particle[]>([]);

  const [shape, setShape] = useState<ShapeType>('circle');
  const [windSpeed, setWindSpeed] = useState(3);

  // ---------- shape geometry helpers ----------

  const shapeInfo = SHAPES.find((s) => s.value === shape)!;

  /** Return signed distance to shape surface (negative = inside). */
  const shapeSDF = useCallback(
    (px: number, py: number): number => {
      const dx = px - SHAPE_CX;
      const dy = py - SHAPE_CY;

      switch (shape) {
        case 'circle':
          return Math.sqrt(dx * dx + dy * dy) - SHAPE_R;
        case 'square': {
          const half = SHAPE_R * 0.85;
          const ax = Math.abs(dx) - half;
          const ay = Math.abs(dy) - half;
          const outsideDist = Math.sqrt(
            Math.max(ax, 0) ** 2 + Math.max(ay, 0) ** 2
          );
          const insideDist = Math.min(Math.max(ax, ay), 0);
          return outsideDist + insideDist;
        }
        case 'flat-plate': {
          const halfW = 4;
          const halfH = SHAPE_R * 1.1;
          const ax = Math.abs(dx) - halfW;
          const ay = Math.abs(dy) - halfH;
          const outsideDist = Math.sqrt(
            Math.max(ax, 0) ** 2 + Math.max(ay, 0) ** 2
          );
          const insideDist = Math.min(Math.max(ax, ay), 0);
          return outsideDist + insideDist;
        }
        case 'airfoil': {
          // Approximate airfoil as an elongated ellipse
          const a = SHAPE_R * 2.0; // semi-major (streamwise)
          const b = SHAPE_R * 0.35; // semi-minor (vertical)
          const ellipseVal = (dx * dx) / (a * a) + (dy * dy) / (b * b);
          // Approximate SDF for ellipse
          return (Math.sqrt(ellipseVal) - 1) * Math.min(a, b);
        }
        case 'car-profile': {
          // Approximate car as rounded rectangle with a slanted back
          const halfW = SHAPE_R * 1.3;
          const halfH = SHAPE_R * 0.6;
          // Shift front a bit
          const localDx = dx + SHAPE_R * 0.2;
          const ax = Math.abs(localDx) - halfW;
          const ay = Math.abs(dy) - halfH;
          const outsideDist = Math.sqrt(
            Math.max(ax, 0) ** 2 + Math.max(ay, 0) ** 2
          );
          const insideDist = Math.min(Math.max(ax, ay), 0);
          return outsideDist + insideDist - 5; // round corners
        }
      }
    },
    [shape]
  );

  /** Draw the shape on the canvas. */
  const drawShape = useCallback(
    (ctx: CanvasRenderingContext2D) => {
      ctx.fillStyle = '#475569';
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 1.5;

      switch (shape) {
        case 'circle':
          ctx.beginPath();
          ctx.arc(SHAPE_CX, SHAPE_CY, SHAPE_R, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          break;
        case 'square': {
          const half = SHAPE_R * 0.85;
          ctx.fillRect(SHAPE_CX - half, SHAPE_CY - half, half * 2, half * 2);
          ctx.strokeRect(SHAPE_CX - half, SHAPE_CY - half, half * 2, half * 2);
          break;
        }
        case 'flat-plate': {
          const halfW = 4;
          const halfH = SHAPE_R * 1.1;
          ctx.fillRect(
            SHAPE_CX - halfW,
            SHAPE_CY - halfH,
            halfW * 2,
            halfH * 2
          );
          ctx.strokeRect(
            SHAPE_CX - halfW,
            SHAPE_CY - halfH,
            halfW * 2,
            halfH * 2
          );
          break;
        }
        case 'airfoil': {
          const a = SHAPE_R * 2.0;
          const b = SHAPE_R * 0.35;
          ctx.beginPath();
          ctx.ellipse(SHAPE_CX, SHAPE_CY, a, b, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          // Trailing edge accent
          ctx.beginPath();
          ctx.moveTo(SHAPE_CX + a, SHAPE_CY);
          ctx.lineTo(SHAPE_CX + a + 6, SHAPE_CY);
          ctx.strokeStyle = '#94a3b8';
          ctx.lineWidth = 1;
          ctx.stroke();
          break;
        }
        case 'car-profile': {
          const halfW = SHAPE_R * 1.3;
          const halfH = SHAPE_R * 0.6;
          const cx = SHAPE_CX - SHAPE_R * 0.2;
          const r = 5;
          ctx.beginPath();
          ctx.moveTo(cx - halfW + r, SHAPE_CY - halfH);
          ctx.lineTo(cx + halfW - r, SHAPE_CY - halfH);
          ctx.quadraticCurveTo(
            cx + halfW,
            SHAPE_CY - halfH,
            cx + halfW,
            SHAPE_CY - halfH + r
          );
          ctx.lineTo(cx + halfW, SHAPE_CY + halfH - r);
          ctx.quadraticCurveTo(
            cx + halfW,
            SHAPE_CY + halfH,
            cx + halfW - r,
            SHAPE_CY + halfH
          );
          ctx.lineTo(cx - halfW + r, SHAPE_CY + halfH);
          ctx.quadraticCurveTo(
            cx - halfW,
            SHAPE_CY + halfH,
            cx - halfW,
            SHAPE_CY + halfH - r
          );
          ctx.lineTo(cx - halfW, SHAPE_CY - halfH + r);
          ctx.quadraticCurveTo(
            cx - halfW,
            SHAPE_CY - halfH,
            cx - halfW + r,
            SHAPE_CY - halfH
          );
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          // Windshield
          ctx.beginPath();
          ctx.moveTo(cx - halfW * 0.3, SHAPE_CY - halfH);
          ctx.lineTo(cx - halfW * 0.6, SHAPE_CY - halfH - 12);
          ctx.lineTo(cx + halfW * 0.2, SHAPE_CY - halfH - 12);
          ctx.lineTo(cx + halfW * 0.35, SHAPE_CY - halfH);
          ctx.closePath();
          ctx.fillStyle = '#334155';
          ctx.fill();
          ctx.strokeStyle = '#64748b';
          ctx.stroke();
          break;
        }
      }
    },
    [shape]
  );

  // ---------- particle logic ----------

  const initParticles = useCallback((): Particle[] => {
    const particles: Particle[] = [];
    for (let i = 0; i < PARTICLE_COUNT; i++) {
      particles.push({
        x: Math.random() * CW,
        y: 20 + Math.random() * (CH - 40),
        vx: 0,
        vy: 0,
        inWake: false,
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

  // ---------- flow field ----------

  const getFlowVelocity = useCallback(
    (
      px: number,
      py: number,
      speed: number,
      currentShape: ShapeType
    ): [number, number] => {
      const dx = px - SHAPE_CX;
      const dy = py - SHAPE_CY;
      const r2 = dx * dx + dy * dy;
      const r = Math.sqrt(r2);
      const U = speed;

      if (currentShape === 'circle' && r > SHAPE_R + 2) {
        // Potential flow around circle: uniform + doublet
        const a2 = SHAPE_R * SHAPE_R;
        const cos = dx / r;
        const sin = dy / r;
        const ur = U * cos * (1 - a2 / r2);
        const ut = -U * sin * (1 + a2 / r2);
        const vx = ur * cos - ut * sin;
        const vy = ur * sin + ut * cos;
        return [vx, vy];
      }

      // For other shapes: repulsion from surface
      const dist = r; // approximate distance
      const influence = Math.max(SHAPE_R * 3.5, 1);

      if (dist < influence) {
        const t = 1 - Math.min(dist / influence, 1);
        const strength = t * t * U * 2.5;
        const nx = dx / (r + 0.01);
        const ny = dy / (r + 0.01);
        // Deflection: push away from center + push along flow direction
        const deflectVx = U + nx * strength;
        const deflectVy = ny * strength;
        return [deflectVx, deflectVy];
      }

      return [U, 0];
    },
    []
  );

  // ---------- speed color ----------

  const speedColor = useCallback(
    (spd: number, maxSpeed: number): string => {
      const t = Math.min(spd / Math.max(maxSpeed, 0.5), 1);
      if (t < 0.4) {
        // blue to white
        const s = t / 0.4;
        const r = Math.floor(80 + s * 175);
        const g = Math.floor(120 + s * 135);
        const b = 255;
        return `rgb(${r},${g},${b})`;
      }
      // white to red
      const s = (t - 0.4) / 0.6;
      const r = 255;
      const g = Math.floor(255 * (1 - s));
      const b = Math.floor(255 * (1 - s));
      return `rgb(${r},${g},${b})`;
    },
    []
  );

  // ---------- animation ----------

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Background
    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, CW, CH);

    // Tunnel walls
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(0, 0, CW, 16);
    ctx.fillRect(0, CH - 16, CW, 16);
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, 16);
    ctx.lineTo(CW, 16);
    ctx.moveTo(0, CH - 16);
    ctx.lineTo(CW, CH - 16);
    ctx.stroke();

    // Draw shape
    drawShape(ctx);

    // Update and draw particles
    const U = windSpeed;
    const maxSpeed = U * 2.2;

    for (const p of particlesRef.current) {
      const dist = shapeSDF(p.x, p.y);

      // Wake region: behind the shape
      const behindShape = p.x > SHAPE_CX + SHAPE_R;
      const inWakeZone =
        behindShape &&
        Math.abs(p.y - SHAPE_CY) < SHAPE_R * 2.5 &&
        p.x < SHAPE_CX + SHAPE_R * 8;

      if (dist < -2) {
        // Inside shape, recycle
        p.x = 0;
        p.y = 20 + Math.random() * (CH - 40);
        p.inWake = false;
        continue;
      }

      const [fvx, fvy] = getFlowVelocity(p.x, p.y, U, shape);

      if (inWakeZone) {
        // Turbulent wake: reduced speed + random perturbation
        const wakeDecay =
          1 - 0.7 * Math.exp(-(p.x - SHAPE_CX - SHAPE_R) / (SHAPE_R * 4));
        p.vx = fvx * wakeDecay * 0.5 + (Math.random() - 0.5) * U * 0.6;
        p.vy = fvy + (Math.random() - 0.5) * U * 0.8;
        p.inWake = true;
      } else {
        p.vx = fvx;
        p.vy = fvy;
        p.inWake = false;
      }

      p.x += p.vx * 0.7;
      p.y += p.vy * 0.7;

      // Recycle at edges
      if (p.x > CW + 5) {
        p.x = -2;
        p.y = 20 + Math.random() * (CH - 40);
        p.inWake = false;
      }
      if (p.x < -10) {
        p.x = -2;
        p.y = 20 + Math.random() * (CH - 40);
      }
      if (p.y < 18) p.y = 18;
      if (p.y > CH - 18) p.y = CH - 18;

      // Draw
      const spd = Math.sqrt(p.vx * p.vx + p.vy * p.vy);
      ctx.fillStyle = speedColor(spd, maxSpeed);
      ctx.beginPath();
      ctx.arc(p.x, p.y, 2, 0, Math.PI * 2);
      ctx.fill();
    }

    // Drag force display
    const dragForce = (
      0.5 *
      1.225 *
      U *
      U *
      shapeInfo.dragCoeff *
      (SHAPE_R * 2 * 0.01)
    ).toFixed(2);

    ctx.fillStyle = 'rgba(0,0,0,0.6)';
    ctx.fillRect(CW - 175, CH - 56, 168, 42);
    ctx.fillStyle = '#94a3b8';
    ctx.font = '11px monospace';
    ctx.textAlign = 'left';
    fillMathText(ctx, `C_d = ${shapeInfo.dragCoeff.toFixed(2)}`, CW - 165, CH - 38);
    fillMathText(ctx, `F_drag ~ ${dragForce} N/m`, CW - 165, CH - 22);

    // Flow direction indicator
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.4)';
    ctx.lineWidth = 1;
    for (let y = 40; y < CH - 40; y += 50) {
      ctx.beginPath();
      ctx.moveTo(12, y);
      ctx.lineTo(30, y);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(30, y);
      ctx.lineTo(25, y - 3);
      ctx.moveTo(30, y);
      ctx.lineTo(25, y + 3);
      ctx.stroke();
    }

    animRef.current = requestAnimationFrame(draw);
  }, [windSpeed, shape, drawShape, shapeSDF, getFlowVelocity, speedColor, shapeInfo]);

  useEffect(() => {
    animRef.current = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(animRef.current);
  }, [draw]);

  // Reset particles when shape changes
  useEffect(() => {
    resetParticles();
  }, [shape, resetParticles]);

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
          Particle color: blue = slow &middot; white = medium &middot; red = fast
        </div>
      </div>

      <div className="flex flex-wrap gap-4 items-end bg-card rounded-xl border border-border p-4">
        {/* Shape selector */}
        <div>
          <label className="block text-xs font-medium text-muted-foreground mb-1">
            Shape
          </label>
          <div className="relative">
            <select
              value={shape}
              onChange={(e) => setShape(e.target.value as ShapeType)}
              className="appearance-none pl-3 pr-8 py-1.5 rounded-lg bg-secondary text-sm text-foreground border-none cursor-pointer focus:ring-2 focus:ring-blue-500 outline-none"
            >
              {SHAPES.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </select>
            <ChevronDown className="absolute right-2 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400 pointer-events-none" />
          </div>
        </div>

        {/* Wind speed slider */}
        <div className="flex-1 min-w-[180px]">
          <div className="flex justify-between text-xs mb-1">
            <span className="text-muted-foreground">Wind Speed</span>
            <span className="text-gray-500 font-mono">{windSpeed.toFixed(1)} m/s</span>
          </div>
          <RangeInput
            min={0.5}
            max={8}
            step={0.1}
            value={windSpeed}
            onChange={(e) => setWindSpeed(parseFloat(e.target.value))}
            className="w-full"
          />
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
