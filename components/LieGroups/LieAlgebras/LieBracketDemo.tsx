'use client';

import React, { useRef, useEffect, useState } from 'react';
import { RangeInput } from '@/components/shared/DemoControls';
import { fillMathText } from '@/lib/math-text';

/**
 * Lie Bracket Demo — Demonstrate [X,Y] as the commutator of infinitesimal flows.
 * Show the parallelogram that fails to close: flow X for epsilon, then Y for epsilon,
 * then -X for epsilon, then -Y for epsilon. The gap is proportional to epsilon^2 [X,Y].
 * Epsilon slider shows gap shrinking. Gap direction shown as a rose arrow.
 */
export function LieBracketDemo() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const [epsilon, setEpsilon] = useState(0.6);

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

    // Define two non-commuting vector fields X and Y
    // For SO(3), use rotations about x-axis and y-axis
    // In 2D projection, the commutator creates a rotation about z
    // We model this as: X = (1, 0.2) flow, Y = (0.3, 1) flow
    // The bracket [X,Y] ~ perpendicular gap

    const draw = () => {
      time += 0.016;
      ctx.clearRect(0, 0, WIDTH, HEIGHT);

      // Background
      ctx.fillStyle = '#0a0a1a';
      ctx.fillRect(0, 0, WIDTH, HEIGHT);

      // Title
      ctx.fillStyle = 'rgba(244, 63, 94, 0.9)';
      ctx.font = 'bold 14px sans-serif';
      ctx.fillText('Lie Bracket: The Commutator Gap', 14, 24);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
      ctx.font = '11px monospace';
      fillMathText(ctx, '[X, Y] = lim (1/ε²)(flow gap)', 14, 42);

      const scale = 200; // pixels per unit flow
      const eps = epsilon;

      // Vector field directions (non-commuting on the manifold)
      // We simulate curvature: flowing X then Y differs from Y then X
      // The gap arises from the non-commutativity
      const Xdir = { x: 1.0, y: 0.15 };
      const Ydir = { x: 0.2, y: 1.0 };

      // Start point
      const startX = CX - eps * scale * 0.5;
      const startY = CY + eps * scale * 0.3;

      // For curved flows, add a curvature term that produces the bracket
      // bracket direction (perpendicular to both, like cross product)
      const bracketX = 0.3;
      const bracketY = -0.4;

      // Step 1: Flow along X for eps (red)
      const p1x = startX + Xdir.x * eps * scale;
      const p1y = startY - Xdir.y * eps * scale;

      // Step 2: Flow along Y for eps (green), with slight curvature
      const p2x = p1x + Ydir.x * eps * scale + bracketX * eps * eps * scale * 0.5;
      const p2y = p1y - Ydir.y * eps * scale + bracketY * eps * eps * scale * 0.5;

      // Step 3: Flow along -X for eps (blue), with curvature
      const p3x = p2x - Xdir.x * eps * scale + bracketX * eps * eps * scale * 0.5;
      const p3y = p2y + Xdir.y * eps * scale + bracketY * eps * eps * scale * 0.5;

      // Step 4: Flow along -Y for eps (orange), SHOULD return to start if commutative
      const p4x = p3x - Ydir.x * eps * scale;
      const p4y = p3y + Ydir.y * eps * scale;

      // The gap = p4 - start, which is ~ eps^2 * [X,Y]
      const gapX = p4x - startX;
      const gapY = p4y - startY;
      const gapMag = Math.hypot(gapX, gapY);

      // Animated pulse
      const pulse = 0.8 + 0.2 * Math.sin(time * 2.0);

      // --- Draw the parallelogram path ---

      // Helper: draw arrow
      const drawArrow = (fromX: number, fromY: number, toX: number, toY: number, color: string, label: string) => {
        ctx.strokeStyle = color;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(fromX, fromY);
        ctx.lineTo(toX, toY);
        ctx.stroke();

        // Arrowhead
        const angle = Math.atan2(toY - fromY, toX - fromX);
        const headLen = 10;
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.moveTo(toX, toY);
        ctx.lineTo(toX - headLen * Math.cos(angle - 0.35), toY - headLen * Math.sin(angle - 0.35));
        ctx.lineTo(toX - headLen * Math.cos(angle + 0.35), toY - headLen * Math.sin(angle + 0.35));
        ctx.closePath();
        ctx.fill();

        // Label at midpoint
        const mx = (fromX + toX) / 2;
        const my = (fromY + toY) / 2;
        ctx.fillStyle = color;
        ctx.font = '12px monospace';
        const offsetX = -Math.sin(angle) * 16;
        const offsetY = Math.cos(angle) * 16;
        ctx.fillText(label, mx + offsetX, my + offsetY);
      };

      // If parallelogram were to close perfectly, draw ghost line
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
      ctx.lineWidth = 1;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(p4x, p4y);
      ctx.lineTo(startX, startY);
      ctx.stroke();
      ctx.setLineDash([]);

      // Step 1: X (red)
      drawArrow(startX, startY, p1x, p1y, '#ef4444', '+X');
      // Step 2: Y (green)
      drawArrow(p1x, p1y, p2x, p2y, '#4ade80', '+Y');
      // Step 3: -X (blue)
      drawArrow(p2x, p2y, p3x, p3y, '#60a5fa', '-X');
      // Step 4: -Y (orange)
      drawArrow(p3x, p3y, p4x, p4y, '#fb923c', '-Y');

      // Start point marker
      ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
      ctx.beginPath();
      ctx.arc(startX, startY, 5, 0, 2 * Math.PI);
      ctx.fill();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
      ctx.font = '11px monospace';
      ctx.fillText('start', startX - 24, startY + 18);

      // End point marker
      ctx.fillStyle = `rgba(244, 63, 94, ${0.9 * pulse})`;
      ctx.beginPath();
      ctx.arc(p4x, p4y, 5, 0, 2 * Math.PI);
      ctx.fill();
      ctx.fillStyle = 'rgba(244, 63, 94, 0.6)';
      ctx.fillText('end', p4x + 8, p4y + 4);

      // --- The gap arrow (rose/pink) = [X,Y] direction ---
      if (gapMag > 1) {
        // Gap glow
        const gapGlow = ctx.createRadialGradient(
          (startX + p4x) / 2, (startY + p4y) / 2, 0,
          (startX + p4x) / 2, (startY + p4y) / 2, gapMag * 0.6
        );
        gapGlow.addColorStop(0, `rgba(244, 63, 94, ${0.25 * pulse})`);
        gapGlow.addColorStop(1, 'rgba(244, 63, 94, 0)');
        ctx.fillStyle = gapGlow;
        ctx.beginPath();
        ctx.arc((startX + p4x) / 2, (startY + p4y) / 2, gapMag * 0.6, 0, 2 * Math.PI);
        ctx.fill();

        // Gap arrow
        ctx.strokeStyle = `rgba(244, 63, 94, ${0.9 * pulse})`;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(startX, startY);
        ctx.lineTo(p4x, p4y);
        ctx.stroke();

        // Arrowhead for gap
        const gAngle = Math.atan2(gapY, gapX);
        const gHead = 12;
        ctx.fillStyle = `rgba(244, 63, 94, ${0.9 * pulse})`;
        ctx.beginPath();
        ctx.moveTo(p4x, p4y);
        ctx.lineTo(p4x - gHead * Math.cos(gAngle - 0.35), p4y - gHead * Math.sin(gAngle - 0.35));
        ctx.lineTo(p4x - gHead * Math.cos(gAngle + 0.35), p4y - gHead * Math.sin(gAngle + 0.35));
        ctx.closePath();
        ctx.fill();

        // Label
        ctx.fillStyle = `rgba(244, 63, 94, ${0.9 * pulse})`;
        ctx.font = 'bold 12px monospace';
        const labelX = (startX + p4x) / 2;
        const labelY = (startY + p4y) / 2;
        ctx.fillText('[X,Y]', labelX - 30, labelY - 12);
      }

      // Info panel
      ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
      ctx.font = '12px monospace';
      const infoX = 14;
      const infoY = HEIGHT - 80;
      ctx.fillText(`ε = ${eps.toFixed(3)}`, infoX, infoY);
      ctx.fillText(`gap = ${gapMag.toFixed(2)} px`, infoX, infoY + 18);
      fillMathText(ctx, `gap / ε² = ${(gapMag / (eps * eps + 0.001)).toFixed(2)} (-> const)`, infoX, infoY + 36);

      // Explanation
      ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
      ctx.font = '11px sans-serif';
      fillMathText(ctx, 'The gap is proportional to ε² · [X,Y]', infoX, infoY + 56);

      animRef.current = requestAnimationFrame(draw);
    };

    draw();
    return () => cancelAnimationFrame(animRef.current);
  }, [epsilon]);

  return (
    <div className="bg-gray-900 rounded-lg overflow-hidden">
      <canvas ref={canvasRef} width={WIDTH} height={HEIGHT} className="w-full" />
      <div className="p-3 flex items-center gap-4 text-sm">
        <label className="text-gray-300 flex items-center gap-2">
          <span>Epsilon</span>
          <RangeInput
            min={0.05}
            max={1.0}
            step={0.01}
            value={epsilon}
            onChange={(e) => setEpsilon(parseFloat(e.target.value))}
            className="w-48"
          />
          <span className="text-gray-400 w-12 font-mono">{epsilon.toFixed(2)}</span>
        </label>
        <span className="text-gray-500 text-xs">Shrink ε to see gap ~ ε<sup>2</sup></span>
      </div>
    </div>
  );
}
