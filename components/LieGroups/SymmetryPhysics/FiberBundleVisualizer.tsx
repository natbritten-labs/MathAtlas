'use client';

import React, { useRef, useEffect, useState } from 'react';
import { RangeInput } from '@/components/shared/DemoControls';
import { fillMathText } from '@/lib/math-text';

/**
 * Fiber Bundle Visualizer — U(1) bundle over a 1D base (line segment).
 * Base as horizontal line, fibers as vertical circles at each point.
 * Parallel transport along the base, holonomy shown as total phase rotation.
 */
export function FiberBundleVisualizer() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const [curvature, setCurvature] = useState(0.5);
  const [showTransport, setShowTransport] = useState(true);

  const WIDTH = 600;
  const HEIGHT = 400;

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

      const baseY = HEIGHT / 2 + 60;
      const baseStartX = 80;
      const baseEndX = WIDTH - 80;
      const baseLen = baseEndX - baseStartX;
      const fiberRadius = 35;
      const fiberCount = 12;

      // Title
      ctx.fillStyle = 'rgba(244, 63, 94, 0.9)';
      ctx.font = 'bold 15px sans-serif';
      ctx.fillText('U(1) Fiber Bundle', 16, 28);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
      ctx.font = '12px sans-serif';
      ctx.fillText('Parallel transport & holonomy over a 1D base', 16, 48);

      // Base space (horizontal line)
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(baseStartX, baseY);
      ctx.lineTo(baseEndX, baseY);
      ctx.stroke();

      ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
      ctx.font = '11px monospace';
      ctx.fillText('Base space M', baseStartX, baseY + 22);

      // Draw fibers (circles at each point along the base)
      const fiberCenterY = baseY - 100;

      for (let i = 0; i < fiberCount; i++) {
        const t = i / (fiberCount - 1);
        const fx = baseStartX + t * baseLen;

        // Vertical connection line (base to fiber)
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(fx, baseY);
        ctx.lineTo(fx, fiberCenterY + fiberRadius + 5);
        ctx.stroke();

        // Fiber circle (U(1))
        ctx.strokeStyle = 'rgba(96, 165, 250, 0.2)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(fx, fiberCenterY, fiberRadius, 0, 2 * Math.PI);
        ctx.stroke();

        // Phase accumulated at this fiber position
        // Phase varies linearly with curvature
        const phase = curvature * t * 2 * Math.PI;

        // Mark a point on each fiber showing the section
        const sectionX = fx + fiberRadius * Math.cos(phase);
        const sectionY = fiberCenterY - fiberRadius * Math.sin(phase);

        ctx.fillStyle = 'rgba(96, 165, 250, 0.3)';
        ctx.beginPath();
        ctx.arc(sectionX, sectionY, 3, 0, 2 * Math.PI);
        ctx.fill();
      }

      // Label fiber
      ctx.fillStyle = 'rgba(96, 165, 250, 0.5)';
      ctx.font = '10px monospace';
      ctx.fillText('Fiber U(1)', baseStartX - 10, fiberCenterY - fiberRadius - 8);

      // Parallel transport path
      if (showTransport) {
        const transportT = (time * 0.3) % 1; // cycles 0 to 1
        const transportX = baseStartX + transportT * baseLen;
        const transportPhase = curvature * transportT * 2 * Math.PI;

        // Draw the section (parallel transported curve) across all fibers
        ctx.strokeStyle = 'rgba(244, 63, 94, 0.6)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        const pathSteps = 80;
        for (let i = 0; i <= pathSteps; i++) {
          const s = i / pathSteps;
          const px = baseStartX + s * baseLen;
          const phase = curvature * s * 2 * Math.PI;
          const sx = px + fiberRadius * Math.cos(phase);
          const sy = fiberCenterY - fiberRadius * Math.sin(phase);
          if (i === 0) ctx.moveTo(sx, sy);
          else ctx.lineTo(sx, sy);
        }
        ctx.stroke();

        // Transport particle on the base
        const particleBaseGlow = ctx.createRadialGradient(transportX, baseY, 0, transportX, baseY, 12);
        particleBaseGlow.addColorStop(0, 'rgba(74, 222, 128, 0.6)');
        particleBaseGlow.addColorStop(1, 'rgba(74, 222, 128, 0)');
        ctx.fillStyle = particleBaseGlow;
        ctx.beginPath();
        ctx.arc(transportX, baseY, 12, 0, 2 * Math.PI);
        ctx.fill();

        ctx.fillStyle = '#4ade80';
        ctx.beginPath();
        ctx.arc(transportX, baseY, 4, 0, 2 * Math.PI);
        ctx.fill();

        // Transport particle on the fiber
        const fiberPx = transportX + fiberRadius * Math.cos(transportPhase);
        const fiberPy = fiberCenterY - fiberRadius * Math.sin(transportPhase);

        const fiberGlow = ctx.createRadialGradient(fiberPx, fiberPy, 0, fiberPx, fiberPy, 14);
        fiberGlow.addColorStop(0, 'rgba(244, 63, 94, 0.7)');
        fiberGlow.addColorStop(1, 'rgba(244, 63, 94, 0)');
        ctx.fillStyle = fiberGlow;
        ctx.beginPath();
        ctx.arc(fiberPx, fiberPy, 14, 0, 2 * Math.PI);
        ctx.fill();

        ctx.fillStyle = '#f43f5e';
        ctx.beginPath();
        ctx.arc(fiberPx, fiberPy, 5, 0, 2 * Math.PI);
        ctx.fill();

        // Connection line
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.15)';
        ctx.lineWidth = 1;
        ctx.setLineDash([3, 3]);
        ctx.beginPath();
        ctx.moveTo(transportX, baseY);
        ctx.lineTo(fiberPx, fiberPy);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // Holonomy display
      const totalPhase = curvature * 2 * Math.PI;
      const holonomyX = WIDTH - 140;
      const holonomyY = HEIGHT - 100;
      const holR = 30;

      ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
      ctx.font = '11px monospace';
      ctx.fillText('Holonomy:', holonomyX - 10, holonomyY - 45);

      // Holonomy circle
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(holonomyX + holR, holonomyY, holR, 0, 2 * Math.PI);
      ctx.stroke();

      // Start point
      ctx.fillStyle = '#60a5fa';
      ctx.beginPath();
      ctx.arc(holonomyX + holR + holR, holonomyY, 4, 0, 2 * Math.PI);
      ctx.fill();

      // End point (after holonomy)
      const endPx = holonomyX + holR + holR * Math.cos(totalPhase);
      const endPy = holonomyY - holR * Math.sin(totalPhase);
      ctx.fillStyle = '#f43f5e';
      ctx.beginPath();
      ctx.arc(endPx, endPy, 4, 0, 2 * Math.PI);
      ctx.fill();

      // Arc showing holonomy
      if (Math.abs(totalPhase) > 0.01) {
        ctx.strokeStyle = 'rgba(244, 63, 94, 0.6)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(holonomyX + holR, holonomyY, holR, 0, -totalPhase, totalPhase > 0);
        ctx.stroke();
      }

      ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
      ctx.font = '10px monospace';
      ctx.fillText(`\u0394\u03b8 = ${(totalPhase * 180 / Math.PI).toFixed(0)}\u00b0`, holonomyX - 5, holonomyY + 50);
      ctx.fillText(`= ${totalPhase.toFixed(2)} rad`, holonomyX - 5, holonomyY + 64);

      // Formula
      ctx.fillStyle = 'rgba(244, 63, 94, 0.6)';
      ctx.font = '11px monospace';
      fillMathText(ctx, 'Hol = exp(\u222bA) = e^{i\u0394\u03b8}', 16, HEIGHT - 14);

      animRef.current = requestAnimationFrame(draw);
    };

    draw();
    return () => cancelAnimationFrame(animRef.current);
  }, [curvature, showTransport]);

  return (
    <div className="bg-gray-900 rounded-lg overflow-hidden">
      <canvas ref={canvasRef} width={WIDTH} height={HEIGHT} className="w-full" />
      <div className="p-3 space-y-2 text-sm">
        <label className="text-gray-300 flex items-center gap-2">
          <span className="w-28">Curvature F</span>
          <RangeInput
            min={0}
            max={3}
            step={0.05}
            value={curvature}
            onChange={(e) => setCurvature(parseFloat(e.target.value))}
            className="w-48"
          />
          <span className="text-gray-500 w-14 font-mono">{curvature.toFixed(2)}</span>
        </label>
        <label className="flex items-center gap-2 text-gray-300">
          <input
            type="checkbox"
            checked={showTransport}
            onChange={(e) => setShowTransport(e.target.checked)}
            className="rounded"
          />
          Show parallel transport
        </label>
      </div>
    </div>
  );
}
