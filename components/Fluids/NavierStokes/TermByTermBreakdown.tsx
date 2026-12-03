'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';

type TermKey = 'all' | 'advection' | 'pressure' | 'viscosity' | 'force';

const TERM_COLORS: Record<Exclude<TermKey, 'all'>, string> = {
  advection: '#f97316',
  pressure: '#3b82f6',
  viscosity: '#22c55e',
  force: '#ef4444',
};

const TERM_LABELS: Record<TermKey, string> = {
  all: 'All Terms',
  advection: 'Advection (v\u00B7\u2207)v',
  pressure: 'Pressure -\u2207p',
  viscosity: 'Viscosity \u03BC\u2207\u00B2v',
  force: 'External Force f',
};

const WIDTH = 700;
const HEIGHT = 400;
const GRID_COLS = 20;
const GRID_ROWS = 12;

/**
 * Interactive term-by-term breakdown of the Navier-Stokes equation.
 * Shows each term's contribution to the velocity field as colored arrows.
 */
export function TermByTermBreakdown() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const timeRef = useRef(0);
  const [selectedTerm, setSelectedTerm] = useState<TermKey>('all');

  // Base velocity field: shear flow with a vortex
  const baseVelocity = useCallback((x: number, y: number): [number, number] => {
    // Shear flow component
    const shearU = 0.3 * (y - 0.5);
    const shearV = 0;

    // Vortex centered at (0.5, 0.5)
    const cx = 0.5, cy = 0.5;
    const dx = x - cx, dy = y - cy;
    const r = Math.sqrt(dx * dx + dy * dy) + 0.001;
    const strength = 0.4 * Math.exp(-r * r / 0.04);
    const vortU = -dy * strength / r;
    const vortV = dx * strength / r;

    return [shearU + vortU, shearV + vortV];
  }, []);

  // Compute advection term: (v dot nabla)v using finite differences
  const advectionTerm = useCallback((x: number, y: number): [number, number] => {
    const eps = 0.01;
    const [u, v] = baseVelocity(x, y);
    const [ux1] = baseVelocity(x + eps, y);
    const [ux0] = baseVelocity(x - eps, y);
    const [, uy1] = baseVelocity(x, y + eps);
    const [, uy0] = baseVelocity(x, y - eps);
    const [vx1] = baseVelocity(x + eps, y);
    const [vx0] = baseVelocity(x - eps, y);

    const dudx = (ux1 - ux0) / (2 * eps);
    const dudy = (baseVelocity(x, y + eps)[0] - baseVelocity(x, y - eps)[0]) / (2 * eps);
    const dvdx = (vx1 - vx0) / (2 * eps);
    const dvdy = (uy1 - uy0) / (2 * eps);

    return [
      -(u * dudx + v * dudy),
      -(u * dvdx + v * dvdy),
    ];
  }, [baseVelocity]);

  // Pressure gradient term: -nabla p
  // Approximate pressure from velocity field (higher speed = lower pressure, Bernoulli-like)
  const pressureTerm = useCallback((x: number, y: number): [number, number] => {
    const eps = 0.01;
    const pressure = (px: number, py: number) => {
      const [u, v] = baseVelocity(px, py);
      return -0.5 * (u * u + v * v);
    };
    const dpdx = (pressure(x + eps, y) - pressure(x - eps, y)) / (2 * eps);
    const dpdy = (pressure(x, y + eps) - pressure(x, y - eps)) / (2 * eps);
    return [-dpdx, -dpdy];
  }, [baseVelocity]);

  // Viscosity term: mu * nabla^2 v (Laplacian of velocity)
  const viscosityTerm = useCallback((x: number, y: number): [number, number] => {
    const eps = 0.015;
    const mu = 0.3;
    const [uc] = baseVelocity(x, y);
    const [ur] = baseVelocity(x + eps, y);
    const [ul] = baseVelocity(x - eps, y);
    const [uu] = baseVelocity(x, y + eps);
    const [ud] = baseVelocity(x, y - eps);

    const laplacianU = (ur + ul + uu + ud - 4 * uc) / (eps * eps);

    const vc = baseVelocity(x, y)[1];
    const vr = baseVelocity(x + eps, y)[1];
    const vl = baseVelocity(x - eps, y)[1];
    const vu = baseVelocity(x, y + eps)[1];
    const vd = baseVelocity(x, y - eps)[1];

    const laplacianV = (vr + vl + vu + vd - 4 * vc) / (eps * eps);

    return [mu * laplacianU, mu * laplacianV];
  }, [baseVelocity]);

  // External force: gravity-like downward force with slight rightward push
  const forceTerm = useCallback((_x: number, _y: number, t: number): [number, number] => {
    return [0.05 * Math.sin(t * 0.5), -0.12];
  }, []);

  const drawArrow = useCallback(
    (ctx: CanvasRenderingContext2D, x: number, y: number, dx: number, dy: number, color: string, scale: number) => {
      const mag = Math.sqrt(dx * dx + dy * dy);
      if (mag < 0.001) return;

      const maxLen = scale;
      const len = Math.min(mag * scale * 40, maxLen);
      const angle = Math.atan2(dy, dx);

      const ex = x + len * Math.cos(angle);
      const ey = y - len * Math.sin(angle); // canvas y is flipped

      ctx.strokeStyle = color;
      ctx.fillStyle = color;
      ctx.lineWidth = 1.5;

      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(ex, ey);
      ctx.stroke();

      // Arrowhead
      const headLen = Math.min(6, len * 0.4);
      ctx.beginPath();
      ctx.moveTo(ex, ey);
      ctx.lineTo(
        ex - headLen * Math.cos(angle - Math.PI / 6),
        ey + headLen * Math.sin(angle - Math.PI / 6)
      );
      ctx.lineTo(
        ex - headLen * Math.cos(angle + Math.PI / 6),
        ey + headLen * Math.sin(angle + Math.PI / 6)
      );
      ctx.closePath();
      ctx.fill();
    },
    []
  );

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const t = timeRef.current;

    // Background
    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    // Grid background
    ctx.strokeStyle = '#1a1a2e';
    ctx.lineWidth = 0.5;
    const cellW = WIDTH / GRID_COLS;
    const cellH = HEIGHT / GRID_ROWS;

    for (let i = 0; i <= GRID_COLS; i++) {
      ctx.beginPath();
      ctx.moveTo(i * cellW, 0);
      ctx.lineTo(i * cellW, HEIGHT);
      ctx.stroke();
    }
    for (let j = 0; j <= GRID_ROWS; j++) {
      ctx.beginPath();
      ctx.moveTo(0, j * cellH);
      ctx.lineTo(WIDTH, j * cellH);
      ctx.stroke();
    }

    // Draw arrows at each grid point
    const arrowScale = Math.min(cellW, cellH) * 0.6;

    for (let i = 1; i < GRID_COLS; i++) {
      for (let j = 1; j < GRID_ROWS; j++) {
        const px = i * cellW;
        const py = j * cellH;
        const nx = i / GRID_COLS;
        const ny = j / GRID_ROWS;

        if (selectedTerm === 'all') {
          // Draw all terms combined
          const [au, av] = advectionTerm(nx, ny);
          const [pu, pv] = pressureTerm(nx, ny);
          const [vu2, vv] = viscosityTerm(nx, ny);
          const [fu, fv] = forceTerm(nx, ny, t);
          const totalU = au + pu + vu2 + fu;
          const totalV = av + pv + vv + fv;
          drawArrow(ctx, px, py, totalU, totalV, '#e2e8f0', arrowScale);
        } else {
          let du = 0, dv = 0;
          let color = '#ffffff';
          switch (selectedTerm) {
            case 'advection': {
              const [a, b] = advectionTerm(nx, ny);
              du = a; dv = b;
              color = TERM_COLORS.advection;
              break;
            }
            case 'pressure': {
              const [a, b] = pressureTerm(nx, ny);
              du = a; dv = b;
              color = TERM_COLORS.pressure;
              break;
            }
            case 'viscosity': {
              const [a, b] = viscosityTerm(nx, ny);
              du = a; dv = b;
              color = TERM_COLORS.viscosity;
              break;
            }
            case 'force': {
              const [a, b] = forceTerm(nx, ny, t);
              du = a; dv = b;
              color = TERM_COLORS.force;
              break;
            }
          }
          drawArrow(ctx, px, py, du, dv, color, arrowScale);
        }
      }
    }

    // Vortex center indicator
    const vcx = 0.5 * WIDTH;
    const vcy = 0.5 * HEIGHT;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.15)';
    ctx.lineWidth = 1;
    ctx.setLineDash([3, 3]);
    ctx.beginPath();
    ctx.arc(vcx, vcy, 60, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // Legend
    ctx.fillStyle = '#64748b';
    ctx.font = '10px monospace';
    ctx.fillText('Vortex + Shear Flow', 10, HEIGHT - 10);
  }, [selectedTerm, advectionTerm, pressureTerm, viscosityTerm, forceTerm, drawArrow]);

  useEffect(() => {
    const loop = () => {
      timeRef.current += 0.016;
      draw();
      animRef.current = requestAnimationFrame(loop);
    };
    animRef.current = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animRef.current);
  }, [draw]);

  const terms: TermKey[] = ['all', 'advection', 'pressure', 'viscosity', 'force'];

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      {/* Equation display */}
      <div className="p-4 border-b border-border bg-muted/50">
        <div className="font-mono text-base md:text-lg text-center leading-relaxed tracking-wide">
          <span className="text-muted-foreground">&rho;</span>
          <span className="text-muted-foreground">(</span>
          <span className="text-muted-foreground">&part;v/&part;t</span>
          <span className="text-muted-foreground"> + </span>
          <span
            className={`font-bold transition-colors duration-200 ${
              selectedTerm === 'advection'
                ? 'text-orange-500'
                : 'text-muted-foreground'
            }`}
          >
            (v&middot;&nabla;)v
          </span>
          <span className="text-muted-foreground">)</span>
          <span className="text-muted-foreground"> = </span>
          <span
            className={`font-bold transition-colors duration-200 ${
              selectedTerm === 'pressure'
                ? 'text-blue-500'
                : 'text-muted-foreground'
            }`}
          >
            &minus;&nabla;p
          </span>
          <span className="text-muted-foreground"> + </span>
          <span
            className={`font-bold transition-colors duration-200 ${
              selectedTerm === 'viscosity'
                ? 'text-green-500'
                : 'text-muted-foreground'
            }`}
          >
            &mu;&nabla;&sup2;v
          </span>
          <span className="text-muted-foreground"> + </span>
          <span
            className={`font-bold transition-colors duration-200 ${
              selectedTerm === 'force'
                ? 'text-red-500'
                : 'text-muted-foreground'
            }`}
          >
            f
          </span>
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

      {/* Term selector buttons */}
      <div className="p-4 border-t border-border">
        <div className="flex flex-wrap gap-2">
          {terms.map((term) => {
            const isActive = selectedTerm === term;
            const color = term === 'all' ? undefined : TERM_COLORS[term];
            return (
              <button
                key={term}
                onClick={() => setSelectedTerm(term)}
                className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                  isActive
                    ? 'text-white'
                    : 'bg-secondary text-muted-foreground hover:bg-gray-200 dark:hover:bg-gray-700'
                }`}
                style={
                  isActive
                    ? {
                        backgroundColor: color || '#475569',
                      }
                    : undefined
                }
              >
                {TERM_LABELS[term]}
              </button>
            );
          })}
        </div>
        <p className="mt-3 text-sm text-muted-foreground">
          Select a term to isolate its contribution to the total acceleration field.
          The base flow is a shear layer with an embedded vortex, so each term produces a distinct pattern.
        </p>
      </div>
    </div>
  );
}
