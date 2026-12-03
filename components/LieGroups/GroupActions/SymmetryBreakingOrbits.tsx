'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { ActionButton } from '@/components/shared/DemoControls';

/**
 * Symmetry Breaking Orbits — SO(2) acting on R2.
 * Origin has full stabilizer (dim=1), elsewhere trivial (dim=0).
 * Heatmap of orbit dimension, animated particle flow along circular orbits,
 * special orbits glow.
 */
export function SymmetryBreakingOrbits() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const [showHeatmap, setShowHeatmap] = useState(true);
  const [showParticles, setShowParticles] = useState(true);
  const [selectedPoint, setSelectedPoint] = useState<{ x: number; y: number } | null>(null);

  const WIDTH = 550;
  const HEIGHT = 380;
  const CX = WIDTH / 2;
  const CY = HEIGHT / 2;

  const handleClick = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      const sx = WIDTH / rect.width;
      const sy = HEIGHT / rect.height;
      const mx = (e.clientX - rect.left) * sx;
      const my = (e.clientY - rect.top) * sy;
      setSelectedPoint({ x: mx, y: my });
    },
    []
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let time = 0;
    const draw = () => {
      time += 0.016;
      ctx.clearRect(0, 0, WIDTH, HEIGHT);
      ctx.fillStyle = '#0a0a1a';
      ctx.fillRect(0, 0, WIDTH, HEIGHT);

      // Title
      ctx.fillStyle = 'rgba(244, 63, 94, 0.9)';
      ctx.font = 'bold 14px sans-serif';
      ctx.fillText('Symmetry Breaking: SO(2) on R\u00b2', 16, 24);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
      ctx.font = '11px sans-serif';
      ctx.fillText('Origin: special orbit (fixed point) | Elsewhere: circular orbits', 16, 42);

      // Heatmap: orbit dimension across the plane
      // Origin = 0 (special), everywhere else = 1
      if (showHeatmap) {
        const gridSize = 8;
        for (let gx = 0; gx < WIDTH; gx += gridSize) {
          for (let gy = 60; gy < HEIGHT - 30; gy += gridSize) {
            const dx = gx - CX;
            const dy = gy - CY;
            const dist = Math.hypot(dx, dy);

            // Orbit dimension: 0 at origin, 1 elsewhere
            // Color: origin region = blue (special), elsewhere = rose
            const t = Math.min(dist / 30, 1); // transition zone

            if (t < 0.3) {
              // Special orbit region (origin)
              const alpha = 0.15 * (1 - t / 0.3);
              ctx.fillStyle = `rgba(96, 165, 250, ${alpha})`;
            } else {
              // Generic orbit
              const alpha = 0.04 + 0.02 * Math.sin(dist * 0.05 + time);
              ctx.fillStyle = `rgba(244, 63, 94, ${alpha})`;
            }
            ctx.fillRect(gx, gy, gridSize, gridSize);
          }
        }
      }

      // Concentric circle orbits
      const orbitCount = 8;
      for (let i = 1; i <= orbitCount; i++) {
        const r = i * 25 + 10;
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(CX, CY, r, 0, 2 * Math.PI);
        ctx.stroke();
      }

      // Animated particles flowing along circular orbits
      if (showParticles) {
        const particlesPerOrbit = 6;
        for (let ring = 1; ring <= orbitCount; ring++) {
          const r = ring * 25 + 10;
          const speed = 0.5 + 0.1 * ring;
          for (let j = 0; j < particlesPerOrbit; j++) {
            const angle = time * speed + (j / particlesPerOrbit) * 2 * Math.PI;
            const px = CX + r * Math.cos(angle);
            const py = CY + r * Math.sin(angle);

            // Glow
            const glow = ctx.createRadialGradient(px, py, 0, px, py, 6);
            glow.addColorStop(0, 'rgba(244, 63, 94, 0.5)');
            glow.addColorStop(1, 'rgba(244, 63, 94, 0)');
            ctx.fillStyle = glow;
            ctx.beginPath();
            ctx.arc(px, py, 6, 0, 2 * Math.PI);
            ctx.fill();

            // Dot
            ctx.fillStyle = '#f43f5e';
            ctx.beginPath();
            ctx.arc(px, py, 2, 0, 2 * Math.PI);
            ctx.fill();
          }
        }
      }

      // Origin: special fixed point (dim 0 orbit)
      const originGlow = ctx.createRadialGradient(CX, CY, 0, CX, CY, 25);
      originGlow.addColorStop(0, `rgba(96, 165, 250, ${0.5 + 0.2 * Math.sin(time * 2)})`);
      originGlow.addColorStop(0.5, 'rgba(96, 165, 250, 0.15)');
      originGlow.addColorStop(1, 'rgba(96, 165, 250, 0)');
      ctx.fillStyle = originGlow;
      ctx.beginPath();
      ctx.arc(CX, CY, 25, 0, 2 * Math.PI);
      ctx.fill();

      ctx.fillStyle = '#60a5fa';
      ctx.beginPath();
      ctx.arc(CX, CY, 5, 0, 2 * Math.PI);
      ctx.fill();

      ctx.fillStyle = '#60a5fa';
      ctx.font = '10px monospace';
      ctx.fillText('0 (fixed)', CX + 10, CY - 10);
      ctx.fillText('Stab = SO(2)', CX + 10, CY + 4);
      ctx.fillText('dim orbit = 0', CX + 10, CY + 16);

      // Selected point orbit highlight
      if (selectedPoint) {
        const dx = selectedPoint.x - CX;
        const dy = selectedPoint.y - CY;
        const dist = Math.hypot(dx, dy);

        if (dist > 8) {
          // Draw the orbit (circle) through this point
          ctx.strokeStyle = 'rgba(74, 222, 128, 0.6)';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(CX, CY, dist, 0, 2 * Math.PI);
          ctx.stroke();

          // Glow on orbit
          ctx.strokeStyle = 'rgba(74, 222, 128, 0.15)';
          ctx.lineWidth = 8;
          ctx.beginPath();
          ctx.arc(CX, CY, dist, 0, 2 * Math.PI);
          ctx.stroke();

          // Selected point
          const pGlow = ctx.createRadialGradient(selectedPoint.x, selectedPoint.y, 0, selectedPoint.x, selectedPoint.y, 12);
          pGlow.addColorStop(0, 'rgba(74, 222, 128, 0.8)');
          pGlow.addColorStop(1, 'rgba(74, 222, 128, 0)');
          ctx.fillStyle = pGlow;
          ctx.beginPath();
          ctx.arc(selectedPoint.x, selectedPoint.y, 12, 0, 2 * Math.PI);
          ctx.fill();

          ctx.fillStyle = '#4ade80';
          ctx.beginPath();
          ctx.arc(selectedPoint.x, selectedPoint.y, 4, 0, 2 * Math.PI);
          ctx.fill();

          // Info
          ctx.fillStyle = '#4ade80';
          ctx.font = '10px monospace';
          ctx.fillText('Stab = {e}', selectedPoint.x + 12, selectedPoint.y - 4);
          ctx.fillText('dim orbit = 1', selectedPoint.x + 12, selectedPoint.y + 10);
        } else {
          // Near origin
          ctx.fillStyle = '#60a5fa';
          ctx.font = '11px monospace';
          ctx.fillText('At origin: full stabilizer!', 16, HEIGHT - 42);
        }
      }

      // Legend boxes
      const legX = 16;
      const legY = HEIGHT - 78;

      ctx.fillStyle = 'rgba(96, 165, 250, 0.2)';
      ctx.fillRect(legX, legY, 12, 12);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
      ctx.font = '10px monospace';
      ctx.fillText('dim(orbit) = 0  (origin, fixed)', legX + 18, legY + 10);

      ctx.fillStyle = 'rgba(244, 63, 94, 0.2)';
      ctx.fillRect(legX, legY + 18, 12, 12);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
      ctx.fillText('dim(orbit) = 1  (circles)', legX + 18, legY + 28);

      // Dimension formula
      ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
      ctx.font = '11px monospace';
      ctx.fillText('dim SO(2) = 1 = dim(orbit) + dim(stab)', 16, HEIGHT - 10);

      animRef.current = requestAnimationFrame(draw);
    };

    draw();
    return () => cancelAnimationFrame(animRef.current);
  }, [showHeatmap, showParticles, selectedPoint]);

  return (
    <div className="bg-gray-900 rounded-lg overflow-hidden">
      <canvas
        ref={canvasRef}
        width={WIDTH}
        height={HEIGHT}
        className="w-full cursor-crosshair"
        onClick={handleClick}
      />
      <div className="p-3 flex items-center gap-4 text-sm flex-wrap">
        <label className="flex items-center gap-2 text-gray-300">
          <input
            type="checkbox"
            checked={showHeatmap}
            onChange={(e) => setShowHeatmap(e.target.checked)}
            className="rounded"
          />
          Orbit dimension heatmap
        </label>
        <label className="flex items-center gap-2 text-gray-300">
          <input
            type="checkbox"
            checked={showParticles}
            onChange={(e) => setShowParticles(e.target.checked)}
            className="rounded"
          />
          Particle flow
        </label>
        <ActionButton onClick={() => setSelectedPoint(null)}>
          Clear selection
        </ActionButton>
      </div>
    </div>
  );
}
