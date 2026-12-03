'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { ChevronDown, RotateCcw } from 'lucide-react';
import { ActionButton, RangeInput } from '@/components/shared/DemoControls';
import { fillMathText } from '@/lib/math-text';

interface TracerParticle {
  x: number;
  y: number;
}

type ShapeType =
  | 'flat-parallel'
  | 'flat-perpendicular'
  | 'cylinder'
  | 'streamlined'
  | 'airfoil';

interface ShapeOption {
  value: ShapeType;
  label: string;
}

const SHAPES: ShapeOption[] = [
  { value: 'flat-parallel', label: 'Flat Plate (parallel)' },
  { value: 'flat-perpendicular', label: 'Flat Plate (perpendicular)' },
  { value: 'cylinder', label: 'Cylinder' },
  { value: 'streamlined', label: 'Streamlined Body' },
  { value: 'airfoil', label: 'Airfoil' },
];

const CANVAS_W = 700;
const CANVAS_H = 350;
const SHAPE_CX = 320;
const SHAPE_CY = 175;
const PARTICLE_COUNT = 60;
const BAR_CHART_H = 120;

// Drag data for each shape at reference Re
// { frictionDrag, pressureDrag } as fraction of total
interface DragData {
  friction: number;
  pressure: number;
  cd: number;
  description: string;
}

function getDragData(shape: ShapeType, re: number): DragData {
  // Re affects the relative contributions
  const reNorm = Math.log10(Math.max(re, 100)) / 6; // 0..1 for Re 100..1e6

  switch (shape) {
    case 'flat-parallel': {
      // Mostly friction drag, very little pressure drag
      const cd = 1.328 / Math.sqrt(Math.max(re, 100));
      return {
        friction: 0.95 - reNorm * 0.05,
        pressure: 0.05 + reNorm * 0.05,
        cd,
        description: 'Nearly all skin friction. No separation for aligned flow.',
      };
    }
    case 'flat-perpendicular': {
      // Almost all pressure drag
      const cd = 1.98 - reNorm * 0.1;
      return {
        friction: 0.02 + reNorm * 0.03,
        pressure: 0.98 - reNorm * 0.03,
        cd,
        description: 'Massive separation. Almost entirely pressure (form) drag.',
      };
    }
    case 'cylinder': {
      // Significant pressure drag from separation
      const cd = 1.2 - reNorm * 0.5;
      return {
        friction: 0.1 + reNorm * 0.15,
        pressure: 0.9 - reNorm * 0.15,
        cd: Math.max(cd, 0.3),
        description: 'Large wake behind cylinder. Pressure drag dominates.',
      };
    }
    case 'streamlined': {
      // Mostly friction drag
      const cd = 0.04 + (1 - reNorm) * 0.02;
      return {
        friction: 0.8 - reNorm * 0.1,
        pressure: 0.2 + reNorm * 0.1,
        cd,
        description: 'Streamlining minimizes separation. Mostly friction drag.',
      };
    }
    case 'airfoil': {
      // Low total drag, mostly friction
      const cd = 0.008 + (1 - reNorm) * 0.015;
      return {
        friction: 0.75 - reNorm * 0.05,
        pressure: 0.25 + reNorm * 0.05,
        cd,
        description: 'Optimized shape. Thin wake, very low drag coefficient.',
      };
    }
  }
}

/**
 * Drag Components — comparison of skin friction drag vs pressure (form) drag
 * for different shapes. Shows flow with tracer particles and bar charts for
 * the relative contribution of each drag type.
 */
export function DragComponents() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const particlesRef = useRef<TracerParticle[]>([]);
  const timeRef = useRef(0);

  const [shape, setShape] = useState<ShapeType>('cylinder');
  const [reynoldsExp, setReynoldsExp] = useState(4); // 10^reynoldsExp
  const reynolds = Math.pow(10, reynoldsExp);

  const dragData = getDragData(shape, reynolds);

  // Shape drawing and collision
  const isInsideShape = useCallback(
    (x: number, y: number): boolean => {
      const dx = x - SHAPE_CX;
      const dy = y - SHAPE_CY;

      switch (shape) {
        case 'flat-parallel': {
          // Thin horizontal plate
          return Math.abs(dy) < 3 && Math.abs(dx) < 80;
        }
        case 'flat-perpendicular': {
          // Thin vertical plate
          return Math.abs(dx) < 3 && Math.abs(dy) < 50;
        }
        case 'cylinder': {
          const r = 40;
          return dx * dx + dy * dy < r * r;
        }
        case 'streamlined': {
          // Elongated ellipse
          const a = 80, b = 25;
          return (dx * dx) / (a * a) + (dy * dy) / (b * b) < 1;
        }
        case 'airfoil': {
          // Approximate airfoil shape
          const chord = 100;
          const localX = (dx + chord * 0.4) / chord;
          if (localX < 0 || localX > 1) return false;
          // NACA-like thickness distribution
          const thick = 12 * (
            0.2969 * Math.sqrt(Math.max(localX, 0))
            - 0.126 * localX
            - 0.3516 * localX * localX
            + 0.2843 * localX * localX * localX
            - 0.1015 * localX * localX * localX * localX
          );
          return Math.abs(dy) < Math.max(thick, 1);
        }
      }
    },
    [shape]
  );

  // Flow velocity around the shape
  const getVelocity = useCallback(
    (x: number, y: number): [number, number] => {
      const U = 2.5;
      const dx = x - SHAPE_CX;
      const dy = y - SHAPE_CY;

      if (isInsideShape(x, y)) return [0, 0];

      // Base freestream
      let vx = U;
      let vy = 0;

      switch (shape) {
        case 'flat-parallel': {
          // Flow over a flat plate (parallel) — slight acceleration above/below
          if (Math.abs(dy) < 20 && dx > -80 && dx < 80) {
            const dist = Math.max(Math.abs(dy), 3);
            vx = U * (1 + 3 / dist * 0.3);
          }
          break;
        }
        case 'flat-perpendicular': {
          // Massive deflection around a perpendicular plate
          const dist = Math.sqrt(dx * dx + dy * dy);
          if (dist < 120) {
            if (dx < 0) {
              // Upstream: deceleration
              vx = U * Math.max(0.1, dx / -120 + 0.5);
              vy = dy > 0 ? U * 0.8 : -U * 0.8;
            } else {
              // Downstream: wake
              const wakeDecay = Math.min(dx / 150, 1);
              vx = U * (-0.3 + wakeDecay * 1.3);
              vy = dy * 0.02 * (1 - wakeDecay);
            }
          }
          break;
        }
        case 'cylinder': {
          const r = 40;
          const dist2 = dx * dx + dy * dy;
          const dist = Math.sqrt(dist2);
          if (dist < r * 4) {
            // Potential flow + wake
            if (dx < 0 || dist > r * 1.2) {
              // Upstream / sides: potential flow deflection
              const r2OverD2 = (r * r) / Math.max(dist2, r * r * 1.01);
              vx = U * (1 - r2OverD2 * (1 - 2 * dy * dy / Math.max(dist2, 1)));
              vy = U * (-2 * r2OverD2 * dx * dy / Math.max(dist2, 1));
            }
            if (dx > 0 && Math.abs(dy) < r * 1.5) {
              // Wake region
              const wakeFactor = Math.exp(-dx / (r * 3));
              const wakeProfile = Math.exp(-(dy * dy) / (r * r * 0.5));
              vx -= U * 0.6 * wakeFactor * wakeProfile;
            }
          }
          break;
        }
        case 'streamlined': {
          const a = 80, b = 25;
          const dist2 = (dx * dx) / (a * a) + (dy * dy) / (b * b);
          if (dist2 < 4) {
            // Smooth deflection
            const dist = Math.sqrt(dist2);
            if (dist > 1) {
              const deflection = 1 / (dist * dist);
              vx = U * (1 + deflection * 0.3);
              vy = -dy * deflection * U * 0.2 / Math.max(Math.abs(dx) / a, 0.1);
            }
          }
          break;
        }
        case 'airfoil': {
          const chord = 100;
          const dist = Math.sqrt(dx * dx + dy * dy);
          if (dist < chord * 1.5) {
            // Approximate airfoil circulation + deflection
            const localX = (dx + chord * 0.4) / chord;
            if (localX > -0.2 && localX < 1.5) {
              // Acceleration over top, deceleration below
              const circ = dy > 0 ? 0.3 : -0.2;
              const speedup = Math.exp(-(dy * dy) / 2000) * 0.5;
              vx = U * (1 + speedup);
              vy = circ * U * Math.exp(-dist / 80);
            }
            // Thin wake behind trailing edge
            if (dx > chord * 0.5 && Math.abs(dy) < 15) {
              const wakeFactor = Math.exp(-(dx - chord * 0.5) / 100);
              vx -= U * 0.15 * wakeFactor * Math.exp(-(dy * dy) / 100);
            }
          }
          break;
        }
      }

      return [vx, vy];
    },
    [shape, isInsideShape]
  );

  // Initialize particles
  const initParticles = useCallback((): TracerParticle[] => {
    const particles: TracerParticle[] = [];
    for (let i = 0; i < PARTICLE_COUNT; i++) {
      particles.push({
        x: Math.random() * CANVAS_W,
        y: 20 + Math.random() * (CANVAS_H - 40),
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

  // Reset particles when shape changes
  useEffect(() => {
    resetParticles();
  }, [shape, resetParticles]);

  // Draw the shape
  const drawShape = useCallback(
    (ctx: CanvasRenderingContext2D) => {
      ctx.fillStyle = '#475569';
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 2;

      switch (shape) {
        case 'flat-parallel': {
          ctx.fillRect(SHAPE_CX - 80, SHAPE_CY - 2, 160, 4);
          ctx.strokeRect(SHAPE_CX - 80, SHAPE_CY - 2, 160, 4);
          break;
        }
        case 'flat-perpendicular': {
          ctx.fillRect(SHAPE_CX - 2, SHAPE_CY - 50, 4, 100);
          ctx.strokeRect(SHAPE_CX - 2, SHAPE_CY - 50, 4, 100);
          break;
        }
        case 'cylinder': {
          ctx.beginPath();
          ctx.arc(SHAPE_CX, SHAPE_CY, 40, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          break;
        }
        case 'streamlined': {
          ctx.beginPath();
          ctx.ellipse(SHAPE_CX, SHAPE_CY, 80, 25, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          break;
        }
        case 'airfoil': {
          const chord = 100;
          ctx.beginPath();
          // Upper surface
          for (let t = 0; t <= 1; t += 0.02) {
            const thick = 12 * (
              0.2969 * Math.sqrt(t) - 0.126 * t - 0.3516 * t * t
              + 0.2843 * t * t * t - 0.1015 * t * t * t * t
            );
            const px = SHAPE_CX - chord * 0.4 + t * chord;
            const py = SHAPE_CY - thick;
            if (t === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          // Lower surface (reverse)
          for (let t = 1; t >= 0; t -= 0.02) {
            const thick = 12 * (
              0.2969 * Math.sqrt(Math.max(t, 0)) - 0.126 * t - 0.3516 * t * t
              + 0.2843 * t * t * t - 0.1015 * t * t * t * t
            );
            const px = SHAPE_CX - chord * 0.4 + t * chord;
            const py = SHAPE_CY + thick;
            ctx.lineTo(px, py);
          }
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          break;
        }
      }
    },
    [shape]
  );

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    timeRef.current += 0.016;

    // Background
    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

    // Flow direction arrows
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.2)';
    ctx.lineWidth = 1;
    for (let ay = 30; ay < CANVAS_H - 20; ay += 40) {
      for (let ax = 20; ax < 80; ax += 40) {
        ctx.beginPath();
        ctx.moveTo(ax, ay);
        ctx.lineTo(ax + 18, ay);
        ctx.stroke();
        ctx.fillStyle = 'rgba(148, 163, 184, 0.2)';
        ctx.beginPath();
        ctx.moveTo(ax + 18, ay);
        ctx.lineTo(ax + 14, ay - 3);
        ctx.lineTo(ax + 14, ay + 3);
        ctx.closePath();
        ctx.fill();
      }
    }

    // Draw shape
    drawShape(ctx);

    // Update and draw particles
    const particles = particlesRef.current;
    for (const p of particles) {
      const [vx, vy] = getVelocity(p.x, p.y);
      p.x += vx * 0.7;
      p.y += vy * 0.7;

      // Reset out-of-bounds particles
      if (p.x > CANVAS_W + 10 || p.x < -30 || p.y < -10 || p.y > CANVAS_H + 10) {
        p.x = -5;
        p.y = 20 + Math.random() * (CANVAS_H - 40);
      }

      // Push particles out of shape
      if (isInsideShape(p.x, p.y)) {
        p.x = -5;
        p.y = 20 + Math.random() * (CANVAS_H - 40);
      }

      // Color by speed
      const speed = Math.sqrt(vx * vx + vy * vy);
      const norm = Math.min(speed / 4, 1);
      const r = Math.floor(norm < 0.5 ? norm * 2 * 80 : 50 + norm * 205);
      const g = Math.floor(
        norm < 0.5 ? 80 + norm * 2 * 175 : 255 * (1 - (norm - 0.5) * 1.2)
      );
      const b = Math.floor(norm < 0.5 ? 255 * (1 - norm * 1.5) : 0);
      ctx.fillStyle = `rgb(${Math.min(r, 255)}, ${Math.min(g, 255)}, ${Math.max(b, 0)})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Shape label
    ctx.fillStyle = 'rgba(148, 163, 184, 0.5)';
    ctx.font = '10px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('flow \u2192', 50, 16);
  }, [drawShape, getVelocity, isInsideShape]);

  // Animation loop
  useEffect(() => {
    const loop = () => {
      draw();
      animRef.current = requestAnimationFrame(loop);
    };
    animRef.current = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animRef.current);
  }, [draw]);

  // Draw bar chart on a separate canvas
  const barCanvasRef = useRef<HTMLCanvasElement>(null);

  const drawBars = useCallback(() => {
    const canvas = barCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = CANVAS_W;
    const h = BAR_CHART_H;

    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, w, h);

    const barWidth = 120;
    const maxBarH = h - 45;
    const gap = 80;
    const startX = w / 2 - barWidth - gap / 2;

    // Friction drag bar (green)
    const frictionH = dragData.friction * maxBarH;
    const frictionX = startX;
    const frictionY = h - 25 - frictionH;

    ctx.fillStyle = '#22c55e';
    ctx.beginPath();
    const fR = 4;
    ctx.moveTo(frictionX + fR, frictionY);
    ctx.lineTo(frictionX + barWidth - fR, frictionY);
    ctx.quadraticCurveTo(frictionX + barWidth, frictionY, frictionX + barWidth, frictionY + fR);
    ctx.lineTo(frictionX + barWidth, frictionY + frictionH);
    ctx.lineTo(frictionX, frictionY + frictionH);
    ctx.lineTo(frictionX, frictionY + fR);
    ctx.quadraticCurveTo(frictionX, frictionY, frictionX + fR, frictionY);
    ctx.closePath();
    ctx.fill();

    // Label
    ctx.fillStyle = '#86efac';
    ctx.font = 'bold 11px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('Skin Friction', frictionX + barWidth / 2, h - 8);
    ctx.fillStyle = '#22c55e';
    ctx.font = 'bold 13px monospace';
    ctx.fillText(
      `${(dragData.friction * 100).toFixed(0)}%`,
      frictionX + barWidth / 2,
      frictionY - 6
    );

    // Pressure drag bar (red)
    const pressureH = dragData.pressure * maxBarH;
    const pressureX = startX + barWidth + gap;
    const pressureY = h - 25 - pressureH;

    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    const pR = 4;
    ctx.moveTo(pressureX + pR, pressureY);
    ctx.lineTo(pressureX + barWidth - pR, pressureY);
    ctx.quadraticCurveTo(pressureX + barWidth, pressureY, pressureX + barWidth, pressureY + pR);
    ctx.lineTo(pressureX + barWidth, pressureY + pressureH);
    ctx.lineTo(pressureX, pressureY + pressureH);
    ctx.lineTo(pressureX, pressureY + pR);
    ctx.quadraticCurveTo(pressureX, pressureY, pressureX + pR, pressureY);
    ctx.closePath();
    ctx.fill();

    // Label
    ctx.fillStyle = '#fca5a5';
    ctx.font = 'bold 11px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('Pressure (Form)', pressureX + barWidth / 2, h - 8);
    ctx.fillStyle = '#ef4444';
    ctx.font = 'bold 13px monospace';
    ctx.fillText(
      `${(dragData.pressure * 100).toFixed(0)}%`,
      pressureX + barWidth / 2,
      pressureY - 6
    );

    // Total Cd
    ctx.fillStyle = '#e2e8f0';
    ctx.font = 'bold 14px monospace';
    ctx.textAlign = 'right';
    fillMathText(ctx, `C_d = ${dragData.cd.toFixed(4)}`, w - 20, 22);

    // Description
    ctx.fillStyle = '#94a3b8';
    ctx.font = '10px monospace';
    ctx.textAlign = 'left';
    ctx.fillText(dragData.description, 15, 18);
  }, [dragData]);

  useEffect(() => {
    drawBars();
  }, [drawBars]);

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      {/* Flow canvas */}
      <canvas
        ref={canvasRef}
        width={CANVAS_W}
        height={CANVAS_H}
        className="w-full"
        style={{ maxWidth: CANVAS_W }}
      />

      {/* Bar chart canvas */}
      <div className="border-t border-border">
        <canvas
          ref={barCanvasRef}
          width={CANVAS_W}
          height={BAR_CHART_H}
          className="w-full"
          style={{ maxWidth: CANVAS_W }}
        />
      </div>

      {/* Controls */}
      <div className="p-4 border-t border-border space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Shape selector */}
          <div>
            <label className="block text-sm font-medium text-foreground/80 mb-1">
              Shape
            </label>
            <div className="relative">
              <select
                value={shape}
                onChange={(e) => setShape(e.target.value as ShapeType)}
                className="appearance-none w-full pl-3 pr-8 py-1.5 rounded-lg bg-secondary text-sm text-foreground border-none cursor-pointer focus:ring-2 focus:ring-blue-500 outline-none"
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

          {/* Reynolds number slider */}
          <div>
            <label className="block text-sm font-medium text-foreground/80 mb-1">
              Reynolds Number: Re = 10<sup>{reynoldsExp.toFixed(1)}</sup> = {reynolds.toExponential(1)}
            </label>
            <RangeInput
              min={2}
              max={6}
              step={0.1}
              value={reynoldsExp}
              onChange={(e) => setReynoldsExp(Number(e.target.value))}
              className="w-full"
            />
            <div className="flex justify-between text-xs text-muted-foreground mt-0.5">
              <span>10&sup2; (laminar)</span>
              <span>10⁶ (turbulent)</span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <ActionButton onClick={resetParticles} size="default" className="gap-1.5">
            <RotateCcw className="w-3.5 h-3.5" />
            Reset Particles
          </ActionButton>
          <span className="text-xs text-muted-foreground">
            <span className="text-green-400">Green bar</span> = skin friction &nbsp;|&nbsp;
            <span className="text-red-400">Red bar</span> = pressure drag &nbsp;|&nbsp;
            Total C<sub>d</sub> shown at top right
          </span>
        </div>
      </div>
    </div>
  );
}
