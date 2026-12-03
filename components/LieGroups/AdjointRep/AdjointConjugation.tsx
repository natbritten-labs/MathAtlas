'use client';

import React, { useRef, useEffect, useState } from 'react';
import { RangeInput } from '@/components/shared/DemoControls';
import { fillMathText } from '@/lib/math-text';

/**
 * Adjoint Conjugation — Pick g in SO(3) via angle slider. Show the entire
 * algebra as a grid of arrows (basis vectors). Ad(g) rotates all arrows
 * collectively. For SO(3), Ad(g) = g itself, so arrows rotate by chosen angle.
 * Smooth animation of the transformation.
 */
export function AdjointConjugation() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const [targetAngle, setTargetAngle] = useState(0);

  const WIDTH = 600;
  const HEIGHT = 420;
  const CX = WIDTH / 2;
  const CY = HEIGHT / 2 + 20;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let time = 0;
    let currentAngle = 0;
    const animSpeed = 0.04;

    const draw = () => {
      time += 0.016;

      // Smoothly animate towards target angle
      const diff = targetAngle - currentAngle;
      if (Math.abs(diff) > 0.005) {
        currentAngle += diff * animSpeed * 3;
      } else {
        currentAngle = targetAngle;
      }

      ctx.clearRect(0, 0, WIDTH, HEIGHT);

      // Background
      ctx.fillStyle = '#0a0a1a';
      ctx.fillRect(0, 0, WIDTH, HEIGHT);

      // Title
      ctx.fillStyle = 'rgba(244, 63, 94, 0.9)';
      ctx.font = 'bold 14px sans-serif';
      ctx.fillText('Adjoint Conjugation: Ad(g) on so(3)', 14, 24);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
      ctx.font = '11px monospace';
      fillMathText(ctx, 'Ad(g)(X) = gXg^{-1}    For SO(3): Ad(g) = g', 14, 42);

      // Draw a grid of arrows representing the algebra
      const gridSize = 9;
      const spacing = 40;
      const arrowLen = 14;

      const gridStartX = CX - ((gridSize - 1) / 2) * spacing;
      const gridStartY = CY - ((gridSize - 1) / 2) * spacing;

      // Subtle grid background
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.03)';
      ctx.lineWidth = 0.5;
      for (let i = 0; i <= gridSize; i++) {
        ctx.beginPath();
        ctx.moveTo(gridStartX + i * spacing - spacing / 2, gridStartY - spacing / 2);
        ctx.lineTo(gridStartX + i * spacing - spacing / 2, gridStartY + (gridSize - 1) * spacing + spacing / 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(gridStartX - spacing / 2, gridStartY + i * spacing - spacing / 2);
        ctx.lineTo(gridStartX + (gridSize - 1) * spacing + spacing / 2, gridStartY + i * spacing - spacing / 2);
        ctx.stroke();
      }

      const pulse = 0.85 + 0.15 * Math.sin(time * 1.2);

      for (let row = 0; row < gridSize; row++) {
        for (let col = 0; col < gridSize; col++) {
          const ax = gridStartX + col * spacing;
          const ay = gridStartY + row * spacing;

          // Base direction: each arrow has an initial orientation based on position
          // Create a pattern where arrows point in varying directions
          const baseAngle = Math.atan2(ay - CY, ax - CX) + Math.PI / 2;

          // Apply Ad(g) rotation = rotate by currentAngle
          const rotatedAngle = baseAngle + currentAngle;

          const endX = ax + arrowLen * Math.cos(rotatedAngle);
          const endY = ay + arrowLen * Math.sin(rotatedAngle);

          // Distance from center for coloring
          const dist = Math.hypot(ax - CX, ay - CY);
          const maxDist = Math.hypot((gridSize / 2) * spacing, (gridSize / 2) * spacing);
          const t = dist / maxDist;

          // Color interpolation: blue center -> green edges
          const r = Math.floor(40 + 60 * t);
          const g = Math.floor(120 + 100 * (1 - t));
          const b = Math.floor(250 - 100 * t);
          const color = `rgba(${r}, ${g}, ${b}, ${0.7 * pulse})`;

          // Arrow shaft
          ctx.strokeStyle = color;
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.moveTo(ax, ay);
          ctx.lineTo(endX, endY);
          ctx.stroke();

          // Arrowhead
          const headLen = 5;
          ctx.fillStyle = color;
          ctx.beginPath();
          ctx.moveTo(endX, endY);
          ctx.lineTo(
            endX - headLen * Math.cos(rotatedAngle - 0.5),
            endY - headLen * Math.sin(rotatedAngle - 0.5)
          );
          ctx.lineTo(
            endX - headLen * Math.cos(rotatedAngle + 0.5),
            endY - headLen * Math.sin(rotatedAngle + 0.5)
          );
          ctx.closePath();
          ctx.fill();

          // Base dot
          ctx.fillStyle = `rgba(255, 255, 255, 0.15)`;
          ctx.beginPath();
          ctx.arc(ax, ay, 1.5, 0, 2 * Math.PI);
          ctx.fill();
        }
      }

      // Draw basis vectors at center (e1, e2, e3 projected)
      const basisLen = 30;
      const basisColors = ['#ef4444', '#4ade80', '#60a5fa'];
      const basisLabels = ['e1', 'e2', 'e3'];
      const basisDirs = [0, Math.PI / 2, Math.PI / 4]; // initial directions for 2D projection

      basisDirs.forEach((dir, idx) => {
        const rotDir = dir + currentAngle;
        const bx = CX + basisLen * Math.cos(rotDir);
        const by = CY + basisLen * Math.sin(rotDir);

        // Glow
        const glow = ctx.createRadialGradient(bx, by, 0, bx, by, 10);
        glow.addColorStop(0, basisColors[idx] + '80');
        glow.addColorStop(1, basisColors[idx] + '00');

        ctx.strokeStyle = basisColors[idx];
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(CX, CY);
        ctx.lineTo(bx, by);
        ctx.stroke();

        // Arrowhead
        const hl = 8;
        ctx.fillStyle = basisColors[idx];
        ctx.beginPath();
        ctx.moveTo(bx, by);
        ctx.lineTo(bx - hl * Math.cos(rotDir - 0.4), by - hl * Math.sin(rotDir - 0.4));
        ctx.lineTo(bx - hl * Math.cos(rotDir + 0.4), by - hl * Math.sin(rotDir + 0.4));
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = basisColors[idx];
        ctx.font = 'bold 12px monospace';
        ctx.fillText(basisLabels[idx], bx + 8, by - 4);
      });

      // Center label
      ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
      ctx.font = '10px monospace';
      ctx.fillText('origin', CX + 6, CY + 16);

      // Angle indicator
      ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
      ctx.font = '12px monospace';
      ctx.fillText(`g = rotation by ${(currentAngle * 180 / Math.PI).toFixed(1)} deg`, 14, HEIGHT - 16);
      ctx.fillText(`Ad(g) rotates all of so(3) by the same angle`, 14, HEIGHT - 34);

      animRef.current = requestAnimationFrame(draw);
    };

    draw();
    return () => cancelAnimationFrame(animRef.current);
  }, [targetAngle]);

  return (
    <div className="bg-gray-900 rounded-lg overflow-hidden">
      <canvas ref={canvasRef} width={WIDTH} height={HEIGHT} className="w-full" />
      <div className="p-3 flex items-center gap-4 text-sm">
        <label className="text-gray-300 flex items-center gap-2">
          <span>Rotation angle g</span>
          <RangeInput
            min={-Math.PI}
            max={Math.PI}
            step={0.01}
            value={targetAngle}
            onChange={(e) => setTargetAngle(parseFloat(e.target.value))}
            className="w-48"
          />
          <span className="text-gray-400 w-16 font-mono">{(targetAngle * 180 / Math.PI).toFixed(1)} deg</span>
        </label>
        <span className="text-gray-500 text-xs">Arrows rotate collectively under Ad(g)</span>
      </div>
    </div>
  );
}
