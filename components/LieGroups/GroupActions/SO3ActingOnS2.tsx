'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { ActionButton } from '@/components/shared/DemoControls';

/**
 * SO(3) Acting on S2 — circle (sphere in 2D projection).
 * Click to pick a point; orbit fills the sphere with color wave.
 * Stabilizer SO(2) as glowing ring with orbiting particles.
 * S2 = SO(3)/SO(2).
 */
export function SO3ActingOnS2() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const [selectedPoint, setSelectedPoint] = useState<{ x: number; y: number } | null>(null);
  const [orbitProgress, setOrbitProgress] = useState(0);
  const [showStabilizer, setShowStabilizer] = useState(true);

  const WIDTH = 600;
  const HEIGHT = 420;
  const CX = WIDTH / 2;
  const CY = HEIGHT / 2;
  const SPHERE_R = 140;

  const handleClick = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      const sx = WIDTH / rect.width;
      const sy = HEIGHT / rect.height;
      const mx = (e.clientX - rect.left) * sx;
      const my = (e.clientY - rect.top) * sy;

      const dx = mx - CX;
      const dy = my - CY;
      const dist = Math.hypot(dx, dy);
      if (dist <= SPHERE_R) {
        // Normalize to sphere surface
        const nx = dx / SPHERE_R;
        const ny = dy / SPHERE_R;
        setSelectedPoint({ x: nx, y: ny });
        setOrbitProgress(0);
      }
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

      // Advance orbit fill
      if (selectedPoint && orbitProgress < 1) {
        setOrbitProgress((p) => Math.min(p + 0.012, 1));
      }

      // Title
      ctx.fillStyle = 'rgba(244, 63, 94, 0.9)';
      ctx.font = 'bold 15px sans-serif';
      ctx.fillText('SO(3) Acting on S\u00b2', 16, 28);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
      ctx.font = '12px sans-serif';
      ctx.fillText('Click sphere to select a point', 16, 48);

      // Sphere background gradient
      const sphereGrad = ctx.createRadialGradient(CX - 30, CY - 30, 10, CX, CY, SPHERE_R);
      sphereGrad.addColorStop(0, 'rgba(30, 30, 60, 0.8)');
      sphereGrad.addColorStop(0.8, 'rgba(15, 15, 40, 0.6)');
      sphereGrad.addColorStop(1, 'rgba(10, 10, 30, 0.3)');
      ctx.fillStyle = sphereGrad;
      ctx.beginPath();
      ctx.arc(CX, CY, SPHERE_R, 0, 2 * Math.PI);
      ctx.fill();

      // Sphere outline
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(CX, CY, SPHERE_R, 0, 2 * Math.PI);
      ctx.stroke();

      // Latitude/longitude grid
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.06)';
      ctx.lineWidth = 0.5;
      for (let lat = -60; lat <= 60; lat += 30) {
        const r = SPHERE_R * Math.cos((lat * Math.PI) / 180);
        const y = CY + SPHERE_R * Math.sin((lat * Math.PI) / 180);
        ctx.beginPath();
        ctx.ellipse(CX, y, r, r * 0.3, 0, 0, 2 * Math.PI);
        ctx.stroke();
      }
      for (let lon = 0; lon < 180; lon += 30) {
        ctx.beginPath();
        ctx.ellipse(CX, CY, SPHERE_R * Math.sin((lon * Math.PI) / 180), SPHERE_R, 0, 0, 2 * Math.PI);
        ctx.stroke();
      }

      // Orbit fill animation (color wave spreading from selected point)
      if (selectedPoint && orbitProgress > 0) {
        const fillRadius = orbitProgress * SPHERE_R * 2;

        // The orbit of any point under SO(3) is the entire sphere
        // Visualize as expanding color from the selected point
        const px = CX + selectedPoint.x * SPHERE_R;
        const py = CY + selectedPoint.y * SPHERE_R;

        // Save and clip to sphere
        ctx.save();
        ctx.beginPath();
        ctx.arc(CX, CY, SPHERE_R - 1, 0, 2 * Math.PI);
        ctx.clip();

        const orbitGrad = ctx.createRadialGradient(px, py, 0, px, py, fillRadius);
        orbitGrad.addColorStop(0, 'rgba(244, 63, 94, 0.25)');
        orbitGrad.addColorStop(0.5, 'rgba(244, 63, 94, 0.12)');
        orbitGrad.addColorStop(0.8, 'rgba(244, 63, 94, 0.05)');
        orbitGrad.addColorStop(1, 'rgba(244, 63, 94, 0)');
        ctx.fillStyle = orbitGrad;
        ctx.beginPath();
        ctx.arc(px, py, fillRadius, 0, 2 * Math.PI);
        ctx.fill();

        ctx.restore();

        // Expanding ring edge
        if (orbitProgress < 0.95) {
          ctx.save();
          ctx.beginPath();
          ctx.arc(CX, CY, SPHERE_R - 1, 0, 2 * Math.PI);
          ctx.clip();

          ctx.strokeStyle = `rgba(244, 63, 94, ${(1 - orbitProgress) * 0.5})`;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(px, py, fillRadius, 0, 2 * Math.PI);
          ctx.stroke();

          ctx.restore();
        }
      }

      // Selected point
      if (selectedPoint) {
        const px = CX + selectedPoint.x * SPHERE_R;
        const py = CY + selectedPoint.y * SPHERE_R;

        // Glow
        const ptGlow = ctx.createRadialGradient(px, py, 0, px, py, 16);
        ptGlow.addColorStop(0, 'rgba(74, 222, 128, 0.7)');
        ptGlow.addColorStop(1, 'rgba(74, 222, 128, 0)');
        ctx.fillStyle = ptGlow;
        ctx.beginPath();
        ctx.arc(px, py, 16, 0, 2 * Math.PI);
        ctx.fill();

        ctx.fillStyle = '#4ade80';
        ctx.beginPath();
        ctx.arc(px, py, 5, 0, 2 * Math.PI);
        ctx.fill();

        ctx.fillStyle = '#4ade80';
        ctx.font = '11px monospace';
        ctx.fillText('p', px + 10, py - 8);

        // Stabilizer: SO(2) rotation ring through selected point
        if (showStabilizer) {
          // The stabilizer of a point on S2 under SO(3) is SO(2) - rotations about the axis through p
          // Visualize as a ring (small circle on the sphere through p)

          const stabRadius = SPHERE_R * 0.4;

          // Draw stabilizer ring
          ctx.strokeStyle = 'rgba(96, 165, 250, 0.5)';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.ellipse(px, py, stabRadius, stabRadius * 0.35, Math.atan2(selectedPoint.y, selectedPoint.x), 0, 2 * Math.PI);
          ctx.stroke();

          // Glow on ring
          ctx.strokeStyle = 'rgba(96, 165, 250, 0.15)';
          ctx.lineWidth = 6;
          ctx.beginPath();
          ctx.ellipse(px, py, stabRadius, stabRadius * 0.35, Math.atan2(selectedPoint.y, selectedPoint.x), 0, 2 * Math.PI);
          ctx.stroke();

          // Orbiting particles on stabilizer ring
          const particleCount = 4;
          for (let i = 0; i < particleCount; i++) {
            const pAngle = time * 1.5 + (i * 2 * Math.PI) / particleCount;
            const tiltAngle = Math.atan2(selectedPoint.y, selectedPoint.x);
            const orbX = px + stabRadius * Math.cos(pAngle) * Math.cos(tiltAngle) - stabRadius * 0.35 * Math.sin(pAngle) * Math.sin(tiltAngle);
            const orbY = py + stabRadius * Math.cos(pAngle) * Math.sin(tiltAngle) + stabRadius * 0.35 * Math.sin(pAngle) * Math.cos(tiltAngle);

            const pGlow = ctx.createRadialGradient(orbX, orbY, 0, orbX, orbY, 8);
            pGlow.addColorStop(0, 'rgba(96, 165, 250, 0.7)');
            pGlow.addColorStop(1, 'rgba(96, 165, 250, 0)');
            ctx.fillStyle = pGlow;
            ctx.beginPath();
            ctx.arc(orbX, orbY, 8, 0, 2 * Math.PI);
            ctx.fill();

            ctx.fillStyle = '#60a5fa';
            ctx.beginPath();
            ctx.arc(orbX, orbY, 3, 0, 2 * Math.PI);
            ctx.fill();
          }

          // Label
          ctx.fillStyle = 'rgba(96, 165, 250, 0.7)';
          ctx.font = '10px monospace';
          ctx.fillText('Stab(p) \u2245 SO(2)', px + stabRadius + 5, py);
        }
      }

      // Quotient formula
      ctx.fillStyle = 'rgba(244, 63, 94, 0.15)';
      ctx.fillRect(16, HEIGHT - 80, 220, 55);
      ctx.strokeStyle = 'rgba(244, 63, 94, 0.3)';
      ctx.strokeRect(16, HEIGHT - 80, 220, 55);

      ctx.fillStyle = '#f43f5e';
      ctx.font = 'bold 14px monospace';
      ctx.fillText('S\u00b2 \u2245 SO(3) / SO(2)', 28, HEIGHT - 55);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
      ctx.font = '10px sans-serif';
      ctx.fillText('Orbit = full sphere (dim 2)', 28, HEIGHT - 38);

      // Dimension info
      ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
      ctx.font = '11px monospace';
      ctx.fillText('dim SO(3) = 3', WIDTH - 150, HEIGHT - 55);
      ctx.fillText('dim Orbit = 2', WIDTH - 150, HEIGHT - 38);
      ctx.fillText('dim Stab = 1', WIDTH - 150, HEIGHT - 21);
      ctx.fillText('3 = 2 + 1', WIDTH - 150, HEIGHT - 4);

      animRef.current = requestAnimationFrame(draw);
    };

    draw();
    return () => cancelAnimationFrame(animRef.current);
  }, [selectedPoint, orbitProgress, showStabilizer]);

  return (
    <div className="bg-gray-900 rounded-lg overflow-hidden">
      <canvas
        ref={canvasRef}
        width={WIDTH}
        height={HEIGHT}
        className="w-full cursor-pointer"
        onClick={handleClick}
      />
      <div className="p-3 flex items-center gap-4 text-sm">
        <label className="flex items-center gap-2 text-gray-300">
          <input
            type="checkbox"
            checked={showStabilizer}
            onChange={(e) => setShowStabilizer(e.target.checked)}
            className="rounded"
          />
          Show stabilizer SO(2)
        </label>
        <ActionButton
          onClick={() => {
            setSelectedPoint(null);
            setOrbitProgress(0);
          }}
        >
          Reset
        </ActionButton>
      </div>
    </div>
  );
}
