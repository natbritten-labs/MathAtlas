'use client';

import React, { useRef, useEffect, useState } from 'react';
import { RangeInput } from '@/components/shared/DemoControls';
import { fillMathText } from '@/lib/math-text';

/**
 * Exponential Flow on SO(2) — a particle flows from the tangent line
 * (Lie algebra) onto the circle group, wrapping around with a
 * phosphorescent trail. Angular velocity ω controls speed.
 */
export function ExpFlowSO2() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const [omega, setOmega] = useState(1.0);

  const WIDTH = 550;
  const HEIGHT = 400;
  const CX = WIDTH / 2;
  const CY = HEIGHT / 2;
  const RADIUS = 120;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let time = 0;
    const trailLength = 80;
    const trail: { x: number; y: number; age: number }[] = [];

    const draw = () => {
      time += 0.016;
      ctx.clearRect(0, 0, WIDTH, HEIGHT);

      // Background
      ctx.fillStyle = '#0a0a1a';
      ctx.fillRect(0, 0, WIDTH, HEIGHT);

      const identityX = CX + RADIUS;
      const identityY = CY;

      // --- Lie algebra: tangent line at identity (1,0) ---
      // The tangent space at (1,0) on S^1 is the vertical direction
      const tangentLen = 150;
      ctx.strokeStyle = 'rgba(96, 165, 250, 0.3)';
      ctx.lineWidth = 1;
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      ctx.moveTo(identityX, identityY - tangentLen);
      ctx.lineTo(identityX, identityY + tangentLen);
      ctx.stroke();
      ctx.setLineDash([]);

      // Label the tangent line
      ctx.fillStyle = 'rgba(96, 165, 250, 0.7)';
      ctx.font = '11px monospace';
      fillMathText(ctx, 'T_e SO(2) ≅ ℝ', identityX + 8, identityY - tangentLen + 15);
      ctx.fillText('(Lie algebra)', identityX + 8, identityY - tangentLen + 30);

      // Show the algebra element ω on the tangent line
      const algebraY = identityY - omega * 40;
      ctx.strokeStyle = 'rgba(96, 165, 250, 0.6)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(identityX, identityY);
      ctx.lineTo(identityX, algebraY);
      ctx.stroke();

      // Arrowhead on algebra vector
      ctx.fillStyle = '#60a5fa';
      ctx.beginPath();
      ctx.moveTo(identityX, algebraY);
      ctx.lineTo(identityX - 5, algebraY + 10 * Math.sign(omega));
      ctx.lineTo(identityX + 5, algebraY + 10 * Math.sign(omega));
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#60a5fa';
      ctx.font = '12px monospace';
      ctx.fillText(`ω = ${omega.toFixed(2)}`, identityX + 12, algebraY + 4);

      // --- SO(2) circle ---
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(CX, CY, RADIUS, 0, 2 * Math.PI);
      ctx.stroke();

      // Tick marks at cardinal angles
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * 2 * Math.PI;
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.15)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(CX + (RADIUS - 4) * Math.cos(a), CY - (RADIUS - 4) * Math.sin(a));
        ctx.lineTo(CX + (RADIUS + 4) * Math.cos(a), CY - (RADIUS + 4) * Math.sin(a));
        ctx.stroke();
      }

      // Identity point
      ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
      ctx.beginPath();
      ctx.arc(identityX, identityY, 5, 0, 2 * Math.PI);
      ctx.fill();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
      ctx.font = '11px monospace';
      ctx.fillText('e = (1,0)', identityX + 10, identityY + 18);

      // --- Exponential map flow: particle on the circle ---
      const currentAngle = omega * time;
      const particleX = CX + RADIUS * Math.cos(currentAngle);
      const particleY = CY - RADIUS * Math.sin(currentAngle);

      // Update trail
      trail.unshift({ x: particleX, y: particleY, age: 0 });
      if (trail.length > trailLength) trail.pop();
      for (let i = 0; i < trail.length; i++) {
        trail[i].age += 0.016;
      }

      // Draw trail with phosphorescent glow
      for (let i = trail.length - 1; i >= 0; i--) {
        const t = trail[i];
        const fade = 1 - i / trailLength;
        const alpha = fade * 0.6;

        // Outer glow
        const glowR = 12 * fade;
        const grd = ctx.createRadialGradient(t.x, t.y, 0, t.x, t.y, glowR);
        grd.addColorStop(0, `rgba(74, 222, 128, ${alpha * 0.5})`);
        grd.addColorStop(0.6, `rgba(74, 222, 128, ${alpha * 0.15})`);
        grd.addColorStop(1, 'rgba(74, 222, 128, 0)');
        ctx.fillStyle = grd;
        ctx.beginPath();
        ctx.arc(t.x, t.y, glowR, 0, 2 * Math.PI);
        ctx.fill();

        // Core dot
        ctx.fillStyle = `rgba(74, 222, 128, ${alpha})`;
        ctx.beginPath();
        ctx.arc(t.x, t.y, 2 * fade, 0, 2 * Math.PI);
        ctx.fill();
      }

      // Main particle
      const particleGlow = ctx.createRadialGradient(particleX, particleY, 0, particleX, particleY, 20);
      particleGlow.addColorStop(0, 'rgba(74, 222, 128, 0.8)');
      particleGlow.addColorStop(0.4, 'rgba(74, 222, 128, 0.3)');
      particleGlow.addColorStop(1, 'rgba(74, 222, 128, 0)');
      ctx.fillStyle = particleGlow;
      ctx.beginPath();
      ctx.arc(particleX, particleY, 20, 0, 2 * Math.PI);
      ctx.fill();

      ctx.fillStyle = '#4ade80';
      ctx.beginPath();
      ctx.arc(particleX, particleY, 6, 0, 2 * Math.PI);
      ctx.fill();

      // --- Connecting arrow: from tangent line to circle (the exp map) ---
      const arrowMidX = identityX + 40;
      const arrowMidY = identityY - 60;
      ctx.strokeStyle = 'rgba(244, 63, 94, 0.5)';
      ctx.lineWidth = 1;
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.moveTo(identityX + 4, algebraY);
      ctx.quadraticCurveTo(arrowMidX + 30, arrowMidY, particleX, particleY);
      ctx.stroke();
      ctx.setLineDash([]);

      // "exp" label on the arrow
      ctx.fillStyle = 'rgba(244, 63, 94, 0.7)';
      ctx.font = 'italic 12px serif';
      ctx.fillText('exp', arrowMidX + 20, arrowMidY - 5);

      // --- Swept arc from identity to current angle ---
      if (Math.abs(currentAngle % (2 * Math.PI)) > 0.01) {
        ctx.strokeStyle = 'rgba(74, 222, 128, 0.25)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        const normalizedAngle = currentAngle % (2 * Math.PI);
        if (normalizedAngle >= 0) {
          ctx.arc(CX, CY, RADIUS * 0.85, 0, -normalizedAngle, true);
        } else {
          ctx.arc(CX, CY, RADIUS * 0.85, 0, -normalizedAngle, false);
        }
        ctx.stroke();
      }

      // --- Annotation ---
      ctx.fillStyle = 'rgba(244, 63, 94, 0.9)';
      ctx.font = 'bold 14px sans-serif';
      ctx.fillText('Exponential Flow on SO(2)', 14, 24);

      ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
      ctx.font = '13px monospace';
      fillMathText(ctx, `exp(ωt) = e^{iωt}`, 14, 48);

      ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
      ctx.font = '11px monospace';
      const angleDeg = ((currentAngle * 180 / Math.PI) % 360).toFixed(1);
      ctx.fillText(`θ(t) = ωt = ${(omega * time).toFixed(2)} rad  (${angleDeg}°)`, 14, 68);

      // Wrapping count
      const wraps = Math.floor(Math.abs(omega * time) / (2 * Math.PI));
      if (wraps > 0) {
        ctx.fillStyle = 'rgba(74, 222, 128, 0.5)';
        ctx.fillText(`Wraps: ${wraps}`, 14, 88);
      }

      animRef.current = requestAnimationFrame(draw);
    };

    draw();
    return () => cancelAnimationFrame(animRef.current);
  }, [omega]);

  return (
    <div className="bg-gray-900 rounded-lg overflow-hidden">
      <canvas ref={canvasRef} width={WIDTH} height={HEIGHT} className="w-full" />
      <div className="p-3 flex items-center gap-4 text-sm">
        <label className="text-gray-300 flex items-center gap-2">
          <span>Angular velocity ω</span>
          <RangeInput
            min={-3}
            max={3}
            step={0.05}
            value={omega}
            onChange={(e) => setOmega(parseFloat(e.target.value))}
            className="w-40"
          />
          <span className="text-gray-400 w-12 font-mono">{omega.toFixed(2)}</span>
        </label>
        <span className="text-gray-500 text-xs">ω &gt; 0 counterclockwise, ω &lt; 0 clockwise</span>
      </div>
    </div>
  );
}
