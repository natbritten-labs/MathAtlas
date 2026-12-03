'use client';

import React, { useRef, useEffect, useState } from 'react';
import { RangeInput } from '@/components/shared/DemoControls';

/**
 * Orthogonality Constraints — visualize the progressive restriction from
 * GL(2,R) down to SO(2) as constraints are layered on. Translucent layers
 * peel away; animated particles trace the constraint surfaces.
 */
export function OrthogonalityConstraints() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const [constraintLevel, setConstraintLevel] = useState(0);
  const [showLabels, setShowLabels] = useState(true);

  // constraintLevel 0 = GL(2,R), 1 = GL (det≠0 shown), 2 = O(2), 3 = SO(2)
  const WIDTH = 600;
  const HEIGHT = 400;
  const CX = WIDTH / 2;
  const CY = HEIGHT / 2;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let time = 0;

    // Persistent particles
    const particles: { angle: number; speed: number; radius: number; phase: number }[] = [];
    for (let i = 0; i < 40; i++) {
      particles.push({
        angle: (i / 40) * 2 * Math.PI,
        speed: 0.3 + Math.random() * 0.4,
        radius: 0.5 + Math.random() * 0.5,
        phase: Math.random() * 2 * Math.PI,
      });
    }

    const draw = () => {
      time += 0.012;
      ctx.clearRect(0, 0, WIDTH, HEIGHT);

      // Background
      ctx.fillStyle = '#0a0a1a';
      ctx.fillRect(0, 0, WIDTH, HEIGHT);

      const baseRadius = 130;

      // === Layer 0: GL(2,R) — full plane of matrices (the outer blob) ===
      const gl2Alpha = constraintLevel === 0 ? 0.25 : Math.max(0.04, 0.25 - constraintLevel * 0.07);

      // Draw the full "space" as a large filled region
      ctx.fillStyle = `rgba(96, 165, 250, ${gl2Alpha})`;
      ctx.beginPath();
      ctx.ellipse(CX, CY, baseRadius * 1.3, baseRadius * 1.1, 0, 0, 2 * Math.PI);
      ctx.fill();
      ctx.strokeStyle = `rgba(96, 165, 250, ${gl2Alpha + 0.1})`;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.ellipse(CX, CY, baseRadius * 1.3, baseRadius * 1.1, 0, 0, 2 * Math.PI);
      ctx.stroke();

      // === Constraint 1: det ≠ 0 (remove the det=0 locus) ===
      if (constraintLevel >= 1) {
        // The det=0 locus appears as a line/cross through the origin
        // Show it fading in as a forbidden region
        const fadeIn = Math.min(1, constraintLevel >= 1 ? 1 : 0);

        // Draw the det=0 "cut" — a hyperbola-like region through center
        ctx.strokeStyle = `rgba(255, 140, 50, ${0.5 * fadeIn})`;
        ctx.lineWidth = 3;
        ctx.setLineDash([6, 4]);

        // Horizontal forbidden line
        ctx.beginPath();
        ctx.moveTo(CX - baseRadius * 1.3, CY);
        ctx.lineTo(CX + baseRadius * 1.3, CY);
        ctx.stroke();

        // The cross/X pattern representing det=0 surface
        ctx.beginPath();
        ctx.moveTo(CX - baseRadius, CY - baseRadius * 0.8);
        ctx.lineTo(CX + baseRadius, CY + baseRadius * 0.8);
        ctx.stroke();

        ctx.setLineDash([]);

        // "Removed" glow along det=0
        const pulseAlpha = 0.15 + 0.1 * Math.sin(time * 2);
        ctx.strokeStyle = `rgba(255, 100, 30, ${pulseAlpha * fadeIn})`;
        ctx.lineWidth = 12;
        ctx.beginPath();
        ctx.moveTo(CX - baseRadius * 1.3, CY);
        ctx.lineTo(CX + baseRadius * 1.3, CY);
        ctx.stroke();
        ctx.lineWidth = 1;

        if (showLabels) {
          ctx.fillStyle = `rgba(255, 160, 50, ${0.7 * fadeIn})`;
          ctx.font = '11px monospace';
          ctx.fillText('det = 0 (removed)', CX + baseRadius * 0.5, CY - 10);
        }
      }

      // === Constraint 2: A^T A = I (restrict to orthogonal matrices) ===
      if (constraintLevel >= 2) {
        // The orthogonal group O(2) is a circle (rotations) plus a reflected copy
        const fadeIn2 = Math.min(1, constraintLevel >= 2 ? 1 : 0);

        // Dim the outer region
        ctx.fillStyle = `rgba(10, 10, 26, ${0.6 * fadeIn2})`;
        ctx.beginPath();
        ctx.rect(0, 0, WIDTH, HEIGHT);
        ctx.fill();

        // Re-draw O(2) circle (rotations component)
        const oRadius = baseRadius * 0.65;
        ctx.strokeStyle = `rgba(244, 63, 94, ${0.6 * fadeIn2})`;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(CX, CY, oRadius, 0, 2 * Math.PI);
        ctx.stroke();

        // Glow on the circle
        for (let i = 0; i < 36; i++) {
          const a = (i / 36) * 2 * Math.PI;
          const gx = CX + oRadius * Math.cos(a);
          const gy = CY - oRadius * Math.sin(a);
          const grd = ctx.createRadialGradient(gx, gy, 0, gx, gy, 8);
          grd.addColorStop(0, `rgba(244, 63, 94, ${0.15 * fadeIn2})`);
          grd.addColorStop(1, 'rgba(244, 63, 94, 0)');
          ctx.fillStyle = grd;
          ctx.beginPath();
          ctx.arc(gx, gy, 8, 0, 2 * Math.PI);
          ctx.fill();
        }

        // Reflected component (det=-1) as discrete points / mirror circle
        ctx.strokeStyle = `rgba(245, 158, 11, ${0.35 * fadeIn2})`;
        ctx.lineWidth = 2;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.arc(CX, CY, oRadius, 0, 2 * Math.PI);
        ctx.stroke();
        ctx.setLineDash([]);

        // Show det=-1 reflection points
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * 2 * Math.PI + time * 0.2;
          const rx = CX + oRadius * Math.cos(a);
          const ry = CY - oRadius * Math.sin(a);
          ctx.fillStyle = `rgba(245, 158, 11, ${0.3 * fadeIn2})`;
          ctx.beginPath();
          ctx.arc(rx, ry, 3, 0, 2 * Math.PI);
          ctx.fill();
        }

        // Animated particles orbiting on the O(2) circle
        for (let i = 0; i < 12; i++) {
          const p = particles[i];
          const pa = p.angle + time * p.speed;
          const px = CX + oRadius * Math.cos(pa);
          const py = CY - oRadius * Math.sin(pa);

          const pGrd = ctx.createRadialGradient(px, py, 0, px, py, 6);
          pGrd.addColorStop(0, `rgba(244, 63, 94, ${0.5 * fadeIn2})`);
          pGrd.addColorStop(1, 'rgba(244, 63, 94, 0)');
          ctx.fillStyle = pGrd;
          ctx.beginPath();
          ctx.arc(px, py, 6, 0, 2 * Math.PI);
          ctx.fill();

          ctx.fillStyle = `rgba(244, 63, 94, ${0.8 * fadeIn2})`;
          ctx.beginPath();
          ctx.arc(px, py, 2, 0, 2 * Math.PI);
          ctx.fill();
        }

        if (showLabels) {
          ctx.fillStyle = `rgba(244, 63, 94, ${0.7 * fadeIn2})`;
          ctx.font = '11px monospace';
          ctx.fillText('O(2): A\u1D40A = I', CX + oRadius + 10, CY - oRadius * 0.5);
          ctx.fillStyle = `rgba(245, 158, 11, ${0.5 * fadeIn2})`;
          ctx.fillText('det = \u22121 component', CX + oRadius + 10, CY - oRadius * 0.5 + 16);
        }
      }

      // === Constraint 3: det = 1 (restrict to SO(2)) ===
      if (constraintLevel >= 3) {
        const fadeIn3 = Math.min(1, constraintLevel >= 3 ? 1 : 0);
        const oRadius = baseRadius * 0.65;

        // Further dim: remove det=-1 component
        ctx.fillStyle = `rgba(10, 10, 26, ${0.5 * fadeIn3})`;
        ctx.beginPath();
        ctx.rect(0, 0, WIDTH, HEIGHT);
        ctx.fill();

        // Bright SO(2) circle
        ctx.strokeStyle = `rgba(244, 63, 94, ${0.8 * fadeIn3})`;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(CX, CY, oRadius, 0, 2 * Math.PI);
        ctx.stroke();

        // Strong glow
        for (let layer = 15; layer >= 0; layer--) {
          const r = oRadius + layer * 1.5;
          ctx.strokeStyle = `rgba(244, 63, 94, ${0.03 * fadeIn3})`;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(CX, CY, r, 0, 2 * Math.PI);
          ctx.stroke();
        }

        // Single bright rotating point
        const soAngle = time * 1.0;
        const sx = CX + oRadius * Math.cos(soAngle);
        const sy = CY - oRadius * Math.sin(soAngle);

        // Phosphorescent trail
        for (let i = 0; i < 25; i++) {
          const ta = soAngle - i * 0.12;
          const tx = CX + oRadius * Math.cos(ta);
          const ty = CY - oRadius * Math.sin(ta);
          const alpha = (1 - i / 25) * 0.4 * fadeIn3;
          ctx.fillStyle = `rgba(244, 63, 94, ${alpha})`;
          ctx.beginPath();
          ctx.arc(tx, ty, 4 - i * 0.12, 0, 2 * Math.PI);
          ctx.fill();
        }

        // Main point glow
        const grd = ctx.createRadialGradient(sx, sy, 0, sx, sy, 18);
        grd.addColorStop(0, `rgba(244, 63, 94, ${0.7 * fadeIn3})`);
        grd.addColorStop(1, 'rgba(244, 63, 94, 0)');
        ctx.fillStyle = grd;
        ctx.beginPath();
        ctx.arc(sx, sy, 18, 0, 2 * Math.PI);
        ctx.fill();

        ctx.fillStyle = `rgba(255, 255, 255, ${0.9 * fadeIn3})`;
        ctx.beginPath();
        ctx.arc(sx, sy, 4, 0, 2 * Math.PI);
        ctx.fill();

        if (showLabels) {
          ctx.fillStyle = `rgba(244, 63, 94, ${0.9 * fadeIn3})`;
          ctx.font = 'bold 12px monospace';
          ctx.fillText('SO(2): det = 1, A\u1D40A = I', CX + oRadius + 10, CY);
          ctx.fillStyle = `rgba(255, 255, 255, ${0.5 * fadeIn3})`;
          ctx.font = '11px sans-serif';
          ctx.fillText('Topologically S\u00B9', CX + oRadius + 10, CY + 18);
        }
      }

      // === Particles floating in GL(2,R) region (when unconstrained) ===
      if (constraintLevel < 2) {
        for (let i = 0; i < 20; i++) {
          const p = particles[i + 20];
          if (!p) continue;
          const spread = baseRadius * 1.1 * p.radius;
          const px = CX + spread * Math.cos(p.angle + time * p.speed * 0.3);
          const py = CY + spread * 0.85 * Math.sin(p.angle + time * p.speed * 0.3 + p.phase);

          ctx.fillStyle = `rgba(96, 165, 250, ${0.2 + 0.1 * Math.sin(time + p.phase)})`;
          ctx.beginPath();
          ctx.arc(px, py, 2.5, 0, 2 * Math.PI);
          ctx.fill();
        }
      }

      // === Constraint level indicator ===
      const levelNames = ['GL(2,\u211D)', 'GL(2,\u211D): det \u2260 0', 'O(2): A\u1D40A = I', 'SO(2): det = 1'];
      ctx.fillStyle = 'rgba(244, 63, 94, 0.8)';
      ctx.font = 'bold 14px sans-serif';
      ctx.fillText(levelNames[constraintLevel], 15, 25);

      // Dimension annotation
      const dims = ['dim = 4', 'dim = 4 (open)', 'dim = 1', 'dim = 1'];
      ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
      ctx.font = '11px monospace';
      ctx.fillText(dims[constraintLevel], 15, 43);

      // Constraint chain at bottom
      ctx.fillStyle = 'rgba(255, 255, 255, 0.3)';
      ctx.font = '10px monospace';
      const chain = 'SO(2) \u2282 O(2) \u2282 GL(2,\u211D) \u2282 M\u2082(\u211D)';
      ctx.textAlign = 'center';
      ctx.fillText(chain, CX, HEIGHT - 10);
      ctx.textAlign = 'left';

      animRef.current = requestAnimationFrame(draw);
    };

    draw();
    return () => cancelAnimationFrame(animRef.current);
  }, [constraintLevel, showLabels]);

  return (
    <div className="bg-gray-900 rounded-lg overflow-hidden">
      <canvas ref={canvasRef} width={WIDTH} height={HEIGHT} className="w-full" />
      <div className="p-3 space-y-2 text-sm">
        <div className="flex items-center gap-4">
          <label className="text-gray-300 flex-1">
            <span className="block mb-1">
              Constraints: {['None', 'det \u2260 0', 'A\u1D40A = I', 'det = 1'][constraintLevel]}
            </span>
            <RangeInput
              min={0}
              max={3}
              step={1}
              value={constraintLevel}
              onChange={(e) => setConstraintLevel(parseInt(e.target.value))}
              className="w-full"
            />
          </label>
          <label className="flex items-center gap-2 text-gray-300">
            <input
              type="checkbox"
              checked={showLabels}
              onChange={(e) => setShowLabels(e.target.checked)}
              className="rounded"
            />
            Labels
          </label>
        </div>
        <div className="flex gap-1 text-xs text-gray-500">
          <span className="px-2 py-0.5 rounded bg-gray-800">0: Full space</span>
          <span className="px-2 py-0.5 rounded bg-gray-800">1: Invertible</span>
          <span className="px-2 py-0.5 rounded bg-gray-800">2: Orthogonal</span>
          <span className="px-2 py-0.5 rounded bg-gray-800">3: Special orthogonal</span>
        </div>
      </div>
    </div>
  );
}
