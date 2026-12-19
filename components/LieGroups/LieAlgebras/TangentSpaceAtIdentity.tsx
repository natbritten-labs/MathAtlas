'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { fillMathText } from '@/lib/math-text';
import { useTouchAsMouse } from '@/hooks/useTouchDrag';

/**
 * Tangent Space at Identity — show SO(3) as a 2D-projected ball with a
 * glowing tangent disc at the identity (center). Drag vectors on the tangent
 * plane; each casts a "shadow curve" (one-parameter subgroup) onto the ball
 * manifold via the exponential map. 2-3 draggable vectors with matching colors.
 */
export function TangentSpaceAtIdentity() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);

  const WIDTH = 600;
  const HEIGHT = 420;
  const CX = WIDTH / 2;
  const CY = HEIGHT / 2 + 10;
  const BALL_RADIUS = 140;

  // Three draggable tangent vectors (angle, magnitude) in tangent plane
  const [vectors, setVectors] = useState([
    { angle: -0.3, mag: 0.7, color: '#60a5fa', label: 'v1' },
    { angle: 1.2, mag: 0.55, color: '#4ade80', label: 'v2' },
    { angle: 2.6, mag: 0.4, color: '#c084fc', label: 'v3' },
  ]);
  const [dragging, setDragging] = useState<number | null>(null);

  const TANGENT_SCALE = 80; // pixels per unit magnitude

  const getCanvasPos = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    const scaleX = WIDTH / rect.width;
    const scaleY = HEIGHT / rect.height;
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
    };
  }, []);

  const handleMouseDown = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    const pos = getCanvasPos(e);
    // Check which vector tip is closest
    let bestDist = 20;
    let bestIdx = -1;
    vectors.forEach((v, i) => {
      const tipX = CX + Math.cos(v.angle) * v.mag * TANGENT_SCALE;
      const tipY = CY + Math.sin(v.angle) * v.mag * TANGENT_SCALE;
      const d = Math.hypot(pos.x - tipX, pos.y - tipY);
      if (d < bestDist) {
        bestDist = d;
        bestIdx = i;
      }
    });
    if (bestIdx >= 0) setDragging(bestIdx);
  }, [vectors, getCanvasPos]);

  const handleMouseMove = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    if (dragging === null) return;
    const pos = getCanvasPos(e);
    const dx = pos.x - CX;
    const dy = pos.y - CY;
    const mag = Math.min(1.2, Math.hypot(dx, dy) / TANGENT_SCALE);
    const angle = Math.atan2(dy, dx);
    setVectors(prev => prev.map((v, i) =>
      i === dragging ? { ...v, angle, mag: Math.max(0.05, mag) } : v
    ));
  }, [dragging, getCanvasPos]);

  useTouchAsMouse(canvasRef, { held: () => dragging !== null });

  const handleMouseUp = useCallback(() => setDragging(null), []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let time = 0;

    const draw = () => {
      time += 0.016;
      ctx.clearRect(0, 0, WIDTH, HEIGHT);

      // Background
      ctx.fillStyle = '#0a0a1a';
      ctx.fillRect(0, 0, WIDTH, HEIGHT);

      // Title
      ctx.fillStyle = 'rgba(244, 63, 94, 0.9)';
      ctx.font = 'bold 14px sans-serif';
      ctx.fillText('Tangent Space at Identity', 14, 24);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
      ctx.font = '11px monospace';
      ctx.fillText('SO(3) ball with tangent disc at e', 14, 42);

      // Draw SO(3) ball (filled circle with subtle shading)
      const ballGrad = ctx.createRadialGradient(CX - 30, CY - 30, 10, CX, CY, BALL_RADIUS);
      ballGrad.addColorStop(0, 'rgba(40, 40, 70, 0.6)');
      ballGrad.addColorStop(0.7, 'rgba(20, 20, 40, 0.4)');
      ballGrad.addColorStop(1, 'rgba(10, 10, 26, 0.2)');
      ctx.fillStyle = ballGrad;
      ctx.beginPath();
      ctx.arc(CX, CY, BALL_RADIUS, 0, 2 * Math.PI);
      ctx.fill();

      // Ball outline
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.15)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(CX, CY, BALL_RADIUS, 0, 2 * Math.PI);
      ctx.stroke();

      // "Equator" ellipse for 3D feel
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.ellipse(CX, CY, BALL_RADIUS, BALL_RADIUS * 0.3, 0, 0, 2 * Math.PI);
      ctx.stroke();

      // Tangent disc glow at identity (center)
      const discPulse = 0.7 + 0.3 * Math.sin(time * 1.5);
      const discGrad = ctx.createRadialGradient(CX, CY, 0, CX, CY, TANGENT_SCALE * 1.3);
      discGrad.addColorStop(0, `rgba(244, 63, 94, ${0.15 * discPulse})`);
      discGrad.addColorStop(0.5, `rgba(244, 63, 94, ${0.06 * discPulse})`);
      discGrad.addColorStop(1, 'rgba(244, 63, 94, 0)');
      ctx.fillStyle = discGrad;
      ctx.beginPath();
      ctx.arc(CX, CY, TANGENT_SCALE * 1.3, 0, 2 * Math.PI);
      ctx.fill();

      // Tangent disc outline
      ctx.strokeStyle = `rgba(244, 63, 94, ${0.3 * discPulse})`;
      ctx.lineWidth = 1;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.arc(CX, CY, TANGENT_SCALE * 1.2, 0, 2 * Math.PI);
      ctx.stroke();
      ctx.setLineDash([]);

      // Identity point
      ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
      ctx.beginPath();
      ctx.arc(CX, CY, 4, 0, 2 * Math.PI);
      ctx.fill();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
      ctx.font = '10px monospace';
      ctx.fillText('e (identity)', CX + 8, CY - 8);

      // Draw each vector and its exponential curve
      vectors.forEach((v) => {
        const vx = Math.cos(v.angle) * v.mag;
        const vy = Math.sin(v.angle) * v.mag;
        const tipX = CX + vx * TANGENT_SCALE;
        const tipY = CY + vy * TANGENT_SCALE;

        // --- Exponential curve (one-parameter subgroup) ---
        // For SO(3), exp(tX) traces a great circle on the ball
        // We simulate this as a curve that leaves the center along the vector
        // direction and curves around the ball (geodesic)
        const speed = v.mag;
        ctx.strokeStyle = v.color;
        ctx.lineWidth = 2;
        ctx.globalAlpha = 0.5;
        ctx.beginPath();
        const steps = 120;
        for (let i = 0; i <= steps; i++) {
          const t = (i / steps) * Math.PI * 2 * speed;
          // Parametric great circle starting from center moving in direction (vx, vy)
          // Mapped: distance from center = R * sin(t), along the direction v
          const norm = Math.hypot(vx, vy);
          if (norm < 0.001) break;
          const dirX = vx / norm;
          const dirY = vy / norm;
          // Perpendicular direction for the "wrapping"
          const perpX = -dirY;
          const perpY = dirX;

          const r = BALL_RADIUS * Math.sin(t);
          const depth = BALL_RADIUS * Math.cos(t);
          // Only draw front-facing portion (depth > -BALL_RADIUS * 0.3)
          if (depth < -BALL_RADIUS * 0.3) {
            if (i > 0) ctx.moveTo(CX + dirX * r + perpX * 0, CY + dirY * r + perpY * 0);
            continue;
          }
          const px = CX + dirX * r;
          const py = CY + dirY * r;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();
        ctx.globalAlpha = 1.0;

        // Animated particle on the curve
        const paramT = (time * 0.8 * speed) % (Math.PI * 2);
        const norm2 = Math.hypot(vx, vy);
        if (norm2 > 0.001) {
          const dX = vx / norm2;
          const dY = vy / norm2;
          const rP = BALL_RADIUS * Math.sin(paramT);
          const pxP = CX + dX * rP;
          const pyP = CY + dY * rP;

          const particleGlow = ctx.createRadialGradient(pxP, pyP, 0, pxP, pyP, 12);
          particleGlow.addColorStop(0, v.color + 'b3');
          particleGlow.addColorStop(1, v.color + '00');
          ctx.fillStyle = particleGlow;
          ctx.beginPath();
          ctx.arc(pxP, pyP, 12, 0, 2 * Math.PI);
          ctx.fill();

          ctx.fillStyle = v.color;
          ctx.beginPath();
          ctx.arc(pxP, pyP, 4, 0, 2 * Math.PI);
          ctx.fill();
        }

        // --- Tangent vector arrow ---
        ctx.strokeStyle = v.color;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(CX, CY);
        ctx.lineTo(tipX, tipY);
        ctx.stroke();

        // Arrowhead
        const headLen = 10;
        const headAngle = Math.atan2(tipY - CY, tipX - CX);
        ctx.fillStyle = v.color;
        ctx.beginPath();
        ctx.moveTo(tipX, tipY);
        ctx.lineTo(tipX - headLen * Math.cos(headAngle - 0.35), tipY - headLen * Math.sin(headAngle - 0.35));
        ctx.lineTo(tipX - headLen * Math.cos(headAngle + 0.35), tipY - headLen * Math.sin(headAngle + 0.35));
        ctx.closePath();
        ctx.fill();

        // Draggable handle glow
        const handleGlow = ctx.createRadialGradient(tipX, tipY, 0, tipX, tipY, 14);
        handleGlow.addColorStop(0, v.color + '66');
        handleGlow.addColorStop(1, v.color + '00');
        ctx.fillStyle = handleGlow;
        ctx.beginPath();
        ctx.arc(tipX, tipY, 14, 0, 2 * Math.PI);
        ctx.fill();

        // Label
        ctx.fillStyle = v.color;
        ctx.font = '12px monospace';
        ctx.fillText(v.label, tipX + 12, tipY - 6);
      });

      // Legend
      ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
      ctx.font = '11px sans-serif';
      ctx.fillText('Drag arrow tips to move tangent vectors', 14, HEIGHT - 16);
      ctx.fillText('Curves = one-parameter subgroups via exp map', 14, HEIGHT - 32);

      // Label tangent disc
      ctx.fillStyle = 'rgba(244, 63, 94, 0.7)';
      ctx.font = 'italic 11px serif';
      fillMathText(ctx, 'T_e SO(3)', CX + TANGENT_SCALE * 0.8, CY - TANGENT_SCALE * 0.9);

      animRef.current = requestAnimationFrame(draw);
    };

    draw();
    return () => cancelAnimationFrame(animRef.current);
  }, [vectors]);

  return (
    <div className="bg-gray-900 rounded-lg overflow-hidden">
      <canvas
        ref={canvasRef}
        width={WIDTH}
        height={HEIGHT}
        className="w-full cursor-pointer"
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
      />
      <div className="p-3 flex items-center gap-4 text-sm">
        <span className="text-gray-500">Drag the colored arrow tips to reposition tangent vectors</span>
      </div>
    </div>
  );
}
