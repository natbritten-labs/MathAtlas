'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { ZoomIn, ZoomOut } from 'lucide-react';
import { RangeInput } from '@/components/shared/DemoControls';

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
}

/**
 * Continuum Explorer — demonstrates how individual molecules at the micro
 * scale average out to a smooth continuum velocity field at the macro scale.
 *
 * A slider controls "zoom level":
 *   - Molecular: ~200 particles doing Brownian motion, colored by velocity
 *   - Continuum: smooth vector field arrows derived from averaged motion
 *   - Intermediate: blended view of both
 */
export function ContinuumExplorer() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const particlesRef = useRef<Particle[]>([]);
  const timeRef = useRef(0);

  const [zoom, setZoom] = useState(0); // 0 = molecular, 1 = continuum

  const WIDTH = 700;
  const HEIGHT = 400;
  const PARTICLE_COUNT = 200;
  const GRID_COLS = 14;
  const GRID_ROWS = 8;
  const CELL_W = WIDTH / GRID_COLS;
  const CELL_H = HEIGHT / GRID_ROWS;

  // Initialize particles
  const initParticles = useCallback(() => {
    const particles: Particle[] = [];
    for (let i = 0; i < PARTICLE_COUNT; i++) {
      particles.push({
        x: Math.random() * WIDTH,
        y: Math.random() * HEIGHT,
        vx: (Math.random() - 0.5) * 2,
        vy: (Math.random() - 0.5) * 2,
      });
    }
    particlesRef.current = particles;
  }, []);

  useEffect(() => {
    initParticles();
  }, [initParticles]);

  // Background flow field — a gentle swirling pattern
  const getFlowVelocity = useCallback(
    (x: number, y: number, t: number): [number, number] => {
      const nx = x / WIDTH;
      const ny = y / HEIGHT;
      const vx =
        Math.sin(ny * Math.PI * 2 + t * 0.3) * 1.2 +
        Math.cos((nx + ny) * Math.PI + t * 0.2) * 0.5;
      const vy =
        Math.cos(nx * Math.PI * 2 - t * 0.25) * 1.0 +
        Math.sin((nx - ny) * Math.PI * 1.5 + t * 0.15) * 0.4;
      return [vx, vy];
    },
    []
  );

  // Speed-to-color mapping
  const speedToColor = useCallback(
    (vx: number, vy: number, alpha: number): string => {
      const speed = Math.sqrt(vx * vx + vy * vy);
      const normalized = Math.min(speed / 3, 1);
      // Blue (slow) -> Cyan -> Green -> Yellow -> Red (fast)
      const r = Math.floor(normalized < 0.5 ? 0 : (normalized - 0.5) * 2 * 255);
      const g = Math.floor(
        normalized < 0.5 ? normalized * 2 * 255 : (1 - (normalized - 0.5) * 2) * 200
      );
      const b = Math.floor(normalized < 0.5 ? (1 - normalized * 2) * 255 : 0);
      return `rgba(${r}, ${g}, ${b}, ${alpha})`;
    },
    []
  );

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const t = timeRef.current;
    timeRef.current += 0.016;

    const particles = particlesRef.current;

    // Update particles: follow flow field + Brownian noise
    for (const p of particles) {
      const [fx, fy] = getFlowVelocity(p.x, p.y, t);
      // Brownian noise
      const brownian = 1.5;
      p.vx = fx + (Math.random() - 0.5) * brownian;
      p.vy = fy + (Math.random() - 0.5) * brownian;

      p.x += p.vx * 0.8;
      p.y += p.vy * 0.8;

      // Wrap around
      if (p.x < 0) p.x += WIDTH;
      if (p.x > WIDTH) p.x -= WIDTH;
      if (p.y < 0) p.y += HEIGHT;
      if (p.y > HEIGHT) p.y -= HEIGHT;
    }

    // Clear
    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    const molecularAlpha = 1 - zoom;
    const continuumAlpha = zoom;

    // ---- Molecular view (particles) ----
    if (molecularAlpha > 0.01) {
      for (const p of particles) {
        const radius = 2.5 + (1 - zoom) * 1.5;
        ctx.fillStyle = speedToColor(p.vx, p.vy, molecularAlpha * 0.9);
        ctx.beginPath();
        ctx.arc(p.x, p.y, radius, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // ---- Continuum view (averaged vector field arrows) ----
    if (continuumAlpha > 0.01) {
      // Compute average velocity per grid cell
      const cellVx: number[][] = [];
      const cellVy: number[][] = [];
      const cellCount: number[][] = [];

      for (let r = 0; r < GRID_ROWS; r++) {
        cellVx[r] = new Array(GRID_COLS).fill(0);
        cellVy[r] = new Array(GRID_COLS).fill(0);
        cellCount[r] = new Array(GRID_COLS).fill(0);
      }

      for (const p of particles) {
        const col = Math.floor(p.x / CELL_W);
        const row = Math.floor(p.y / CELL_H);
        if (col >= 0 && col < GRID_COLS && row >= 0 && row < GRID_ROWS) {
          cellVx[row][col] += p.vx;
          cellVy[row][col] += p.vy;
          cellCount[row][col] += 1;
        }
      }

      // Draw grid cell shading and arrows
      for (let r = 0; r < GRID_ROWS; r++) {
        for (let c = 0; c < GRID_COLS; c++) {
          const cx = (c + 0.5) * CELL_W;
          const cy = (r + 0.5) * CELL_H;

          let avgVx: number;
          let avgVy: number;

          if (cellCount[r][c] > 0) {
            avgVx = cellVx[r][c] / cellCount[r][c];
            avgVy = cellVy[r][c] / cellCount[r][c];
          } else {
            // Fallback to flow field
            [avgVx, avgVy] = getFlowVelocity(cx, cy, t);
          }

          const speed = Math.sqrt(avgVx * avgVx + avgVy * avgVy);

          // Cell background shading
          ctx.fillStyle = speedToColor(avgVx, avgVy, continuumAlpha * 0.15);
          ctx.fillRect(c * CELL_W, r * CELL_H, CELL_W, CELL_H);

          // Arrow
          if (speed > 0.05) {
            const arrowLen = Math.min(speed * 12, CELL_W * 0.4);
            const angle = Math.atan2(avgVy, avgVx);
            const headLen = 5;

            ctx.strokeStyle = speedToColor(avgVx, avgVy, continuumAlpha * 0.9);
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.moveTo(cx - Math.cos(angle) * arrowLen, cy - Math.sin(angle) * arrowLen);
            ctx.lineTo(cx + Math.cos(angle) * arrowLen, cy + Math.sin(angle) * arrowLen);
            ctx.stroke();

            // Arrowhead
            const tipX = cx + Math.cos(angle) * arrowLen;
            const tipY = cy + Math.sin(angle) * arrowLen;
            ctx.fillStyle = speedToColor(avgVx, avgVy, continuumAlpha * 0.9);
            ctx.beginPath();
            ctx.moveTo(tipX, tipY);
            ctx.lineTo(
              tipX - headLen * Math.cos(angle - 0.5),
              tipY - headLen * Math.sin(angle - 0.5)
            );
            ctx.lineTo(
              tipX - headLen * Math.cos(angle + 0.5),
              tipY - headLen * Math.sin(angle + 0.5)
            );
            ctx.closePath();
            ctx.fill();
          }
        }
      }

      // Grid lines for continuum view
      ctx.strokeStyle = `rgba(100, 116, 139, ${continuumAlpha * 0.2})`;
      ctx.lineWidth = 0.5;
      for (let r = 0; r <= GRID_ROWS; r++) {
        ctx.beginPath();
        ctx.moveTo(0, r * CELL_H);
        ctx.lineTo(WIDTH, r * CELL_H);
        ctx.stroke();
      }
      for (let c = 0; c <= GRID_COLS; c++) {
        ctx.beginPath();
        ctx.moveTo(c * CELL_W, 0);
        ctx.lineTo(c * CELL_W, HEIGHT);
        ctx.stroke();
      }
    }

    // Labels
    ctx.font = 'bold 12px monospace';
    ctx.textAlign = 'left';
    if (zoom < 0.3) {
      ctx.fillStyle = 'rgba(148, 163, 184, 0.8)';
      ctx.fillText('Molecular scale — individual particles', 10, 22);
    } else if (zoom > 0.7) {
      ctx.fillStyle = 'rgba(148, 163, 184, 0.8)';
      ctx.fillText('Continuum scale — averaged velocity field', 10, 22);
    } else {
      ctx.fillStyle = 'rgba(148, 163, 184, 0.8)';
      ctx.fillText('Transition — both views blended', 10, 22);
    }
  }, [zoom, getFlowVelocity, speedToColor, CELL_H, CELL_W]);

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
        <div className="flex items-center gap-3">
          <ZoomIn className="w-4 h-4 text-muted-foreground flex-shrink-0" />
          <div className="flex-1">
            <label className="block text-sm font-medium text-foreground/80 mb-1">
              Scale: {zoom < 0.3 ? 'Molecular' : zoom > 0.7 ? 'Continuum' : 'Transitioning'}
            </label>
            <RangeInput
              min={0}
              max={1}
              step={0.01}
              value={zoom}
              onChange={(e) => setZoom(Number(e.target.value))}
              className="w-full"
            />
            <div className="flex justify-between text-xs text-muted-foreground mt-0.5">
              <span>Molecular</span>
              <span>Continuum</span>
            </div>
          </div>
          <ZoomOut className="w-4 h-4 text-muted-foreground flex-shrink-0" />
        </div>

        <p className="text-xs text-muted-foreground">
          At the molecular scale, each dot is a &ldquo;molecule&rdquo; with random (Brownian) motion
          superimposed on the flow. Zoom out to the continuum scale to see the same motion
          described as a smooth velocity field — the foundation of fluid dynamics.
        </p>
      </div>
    </div>
  );
}
