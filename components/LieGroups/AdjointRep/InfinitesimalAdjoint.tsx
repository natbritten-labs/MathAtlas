'use client';

import React, { useRef, useEffect, useState } from 'react';
import { ToggleButton } from '@/components/shared/DemoControls';

/**
 * Infinitesimal Adjoint — Pick a basis vector X (e1, e2, or e3).
 * Show flow lines of ad(X)(Y) = [X,Y] = X cross Y. For SO(3) these are
 * circles around the X axis. Animated flowing particles forming circles.
 * Particles colored by which basis vector they started near.
 */
export function InfinitesimalAdjoint() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const [selectedBasis, setSelectedBasis] = useState<0 | 1 | 2>(2); // e3 by default

  const WIDTH = 550;
  const HEIGHT = 400;
  const CX = WIDTH / 2;
  const CY = HEIGHT / 2 + 10;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let time = 0;

    // Particles for flow visualization
    type Particle = {
      angle: number;    // angle around the flow circle
      radius: number;   // distance from axis (flow circle radius)
      elevation: number; // position along the axis direction
      phase: number;     // initial phase
      colorIdx: number;  // which basis color
    };

    const particles: Particle[] = [];
    const numParticles = 200;
    for (let i = 0; i < numParticles; i++) {
      const r = 20 + Math.random() * 130;
      const elev = (Math.random() - 0.5) * 200;
      particles.push({
        angle: Math.random() * Math.PI * 2,
        radius: r,
        elevation: elev,
        phase: Math.random() * Math.PI * 2,
        colorIdx: r < 60 ? 0 : (r < 100 ? 1 : 2),
      });
    }

    const basisColors = ['#ef4444', '#4ade80', '#60a5fa'];

    // Axis directions in 2D projection
    // e1 = horizontal, e2 = into screen (foreshortened), e3 = vertical
    const axisDirs = [
      { dx: 1, dy: 0 },    // e1: horizontal
      { dx: 0.4, dy: 0.3 }, // e2: oblique (into screen)
      { dx: 0, dy: -1 },   // e3: vertical
    ];

    const draw = () => {
      time += 0.016;
      ctx.clearRect(0, 0, WIDTH, HEIGHT);

      // Background
      ctx.fillStyle = '#0a0a1a';
      ctx.fillRect(0, 0, WIDTH, HEIGHT);

      // Title
      ctx.fillStyle = 'rgba(244, 63, 94, 0.9)';
      ctx.font = 'bold 14px sans-serif';
      ctx.fillText('Infinitesimal Adjoint: ad(X)', 14, 24);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
      ctx.font = '11px monospace';
      ctx.fillText(`ad(${['e1', 'e2', 'e3'][selectedBasis]})(Y) = [${['e1', 'e2', 'e3'][selectedBasis]}, Y] = ${['e1', 'e2', 'e3'][selectedBasis]} x Y`, 14, 42);

      const axDir = axisDirs[selectedBasis];

      // Draw the selected axis
      const axisLen = 160;
      ctx.strokeStyle = basisColors[selectedBasis];
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(CX - axDir.dx * axisLen, CY - axDir.dy * axisLen);
      ctx.lineTo(CX + axDir.dx * axisLen, CY + axDir.dy * axisLen);
      ctx.stroke();

      // Arrowhead on positive direction
      const ahl = 12;
      const aAngle = Math.atan2(axDir.dy, axDir.dx);
      const tipX = CX + axDir.dx * axisLen;
      const tipY = CY + axDir.dy * axisLen;
      ctx.fillStyle = basisColors[selectedBasis];
      ctx.beginPath();
      ctx.moveTo(tipX, tipY);
      ctx.lineTo(tipX - ahl * Math.cos(aAngle - 0.35), tipY - ahl * Math.sin(aAngle - 0.35));
      ctx.lineTo(tipX - ahl * Math.cos(aAngle + 0.35), tipY - ahl * Math.sin(aAngle + 0.35));
      ctx.closePath();
      ctx.fill();

      // Axis label
      ctx.fillStyle = basisColors[selectedBasis];
      ctx.font = 'bold 12px monospace';
      ctx.fillText(['e1', 'e2', 'e3'][selectedBasis], tipX + 8, tipY - 4);

      // Draw flow circles (orbits of ad(X))
      // For SO(3), ad(e_k) generates rotations around the k-th axis
      // In 2D projection, these appear as ellipses perpendicular to the axis

      // Perpendicular directions to the axis
      const perpA = { dx: -axDir.dy, dy: axDir.dx };
      const perpB = selectedBasis === 2
        ? { dx: 1, dy: 0 }
        : selectedBasis === 0
          ? { dx: 0, dy: -1 }
          : { dx: -0.3, dy: 0.4 };

      // For perspective: one perp is full, other is foreshortened
      const foreshorten = selectedBasis === 1 ? 0.6 : 0.8;

      // Draw a few guide circles
      for (let r = 30; r <= 140; r += 35) {
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.05)';
        ctx.lineWidth = 0.5;
        ctx.beginPath();
        for (let a = 0; a <= Math.PI * 2; a += 0.05) {
          const px = CX + perpA.dx * r * Math.cos(a) + perpB.dx * r * foreshorten * Math.sin(a);
          const py = CY + perpA.dy * r * Math.cos(a) + perpB.dy * r * foreshorten * Math.sin(a);
          if (a === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.stroke();
      }

      // Animate and draw particles
      const flowSpeed = 0.8;
      const colors = ['rgba(239, 68, 68,', 'rgba(74, 222, 128,', 'rgba(96, 165, 250,'];

      particles.forEach((p) => {
        // Advance angle (flowing around the axis)
        p.angle += flowSpeed * 0.016 * (1 + 0.2 * Math.sin(p.phase + time * 0.5));

        // Project particle position
        const circleR = p.radius * 0.7; // scale down for display
        const offsetAlongAxis = p.elevation * 0.15;

        const px = CX
          + perpA.dx * circleR * Math.cos(p.angle)
          + perpB.dx * circleR * foreshorten * Math.sin(p.angle)
          + axDir.dx * offsetAlongAxis;
        const py = CY
          + perpA.dy * circleR * Math.cos(p.angle)
          + perpB.dy * circleR * foreshorten * Math.sin(p.angle)
          + axDir.dy * offsetAlongAxis;

        // Depth-based alpha (front particles brighter)
        const depth = Math.sin(p.angle); // crude depth
        const alpha = 0.3 + 0.5 * (0.5 + 0.5 * depth);

        // Glow
        const glowR = 6;
        const glow = ctx.createRadialGradient(px, py, 0, px, py, glowR);
        glow.addColorStop(0, `${colors[p.colorIdx]} ${alpha})`);
        glow.addColorStop(1, `${colors[p.colorIdx]} 0)`);
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(px, py, glowR, 0, 2 * Math.PI);
        ctx.fill();

        // Core dot
        ctx.fillStyle = `${colors[p.colorIdx]} ${alpha * 0.8})`;
        ctx.beginPath();
        ctx.arc(px, py, 1.5, 0, 2 * Math.PI);
        ctx.fill();
      });

      // Legend
      ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
      ctx.font = '11px sans-serif';
      ctx.fillText('Particles flow in circles around the chosen axis', 14, HEIGHT - 16);
      ctx.fillText('ad(X)(Y) = [X,Y] generates rotation in the algebra', 14, HEIGHT - 34);

      // Color legend
      const legX = WIDTH - 120;
      const legY = 20;
      ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
      ctx.font = '10px monospace';
      ctx.fillText('Particle color:', legX, legY);
      ['near e1', 'mid range', 'near e3'].forEach((label, idx) => {
        ctx.fillStyle = basisColors[idx];
        ctx.beginPath();
        ctx.arc(legX + 6, legY + 14 + idx * 16, 4, 0, 2 * Math.PI);
        ctx.fill();
        ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
        ctx.fillText(label, legX + 16, legY + 18 + idx * 16);
      });

      animRef.current = requestAnimationFrame(draw);
    };

    draw();
    return () => cancelAnimationFrame(animRef.current);
  }, [selectedBasis]);

  return (
    <div className="bg-gray-900 rounded-lg overflow-hidden">
      <canvas ref={canvasRef} width={WIDTH} height={HEIGHT} className="w-full" />
      <div className="p-3 flex items-center gap-4 text-sm">
        <span className="text-gray-300">Basis vector X:</span>
        {[0, 1, 2].map((idx) => (
          <ToggleButton
            pressed={selectedBasis === idx}
            onPressedChange={() => setSelectedBasis(idx as 0 | 1 | 2)}
            size="default"
            key={idx}
            className="font-mono"
          >
            e{idx + 1}
          </ToggleButton>
        ))}
        <span className="text-gray-500 text-xs">Flow of ad(X) in the algebra</span>
      </div>
    </div>
  );
}
