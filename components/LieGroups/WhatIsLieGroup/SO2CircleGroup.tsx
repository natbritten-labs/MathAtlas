'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { useTouchAsMouse } from '@/hooks/useTouchDrag';

/**
 * SO(2) Circle Group — drag two points on a circle; see their product
 * (angle addition) animate. Phosphorescent trails show the group operation.
 */
export function SO2CircleGroup() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const [angle1, setAngle1] = useState(Math.PI / 4);
  const [angle2, setAngle2] = useState(Math.PI / 3);
  const [dragging, setDragging] = useState<1 | 2 | null>(null);
  const [showProduct, setShowProduct] = useState(true);

  const WIDTH = 500;
  const HEIGHT = 400;
  const CX = WIDTH / 2;
  const CY = HEIGHT / 2;
  const RADIUS = 140;

  const product = angle1 + angle2;

  const getAngleFromMouse = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return 0;
    const rect = canvas.getBoundingClientRect();
    const scaleX = WIDTH / rect.width;
    const scaleY = HEIGHT / rect.height;
    const x = (e.clientX - rect.left) * scaleX - CX;
    const y = (e.clientY - rect.top) * scaleY - CY;
    return Math.atan2(-y, x);
  }, []);

  const handleMouseDown = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    const a = getAngleFromMouse(e);
    const d1 = Math.abs(((a - angle1 + Math.PI) % (2 * Math.PI)) - Math.PI);
    const d2 = Math.abs(((a - angle2 + Math.PI) % (2 * Math.PI)) - Math.PI);
    setDragging(d1 < d2 ? 1 : 2);
  }, [angle1, angle2, getAngleFromMouse]);

  const handleMouseMove = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!dragging) return;
    const a = getAngleFromMouse(e);
    if (dragging === 1) setAngle1(a);
    else setAngle2(a);
  }, [dragging, getAngleFromMouse]);

  useTouchAsMouse(canvasRef, { held: () => dragging !== null });

  const handleMouseUp = useCallback(() => setDragging(null), []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const draw = () => {
      ctx.clearRect(0, 0, WIDTH, HEIGHT);

      // Background
      ctx.fillStyle = '#0a0a1a';
      ctx.fillRect(0, 0, WIDTH, HEIGHT);

      // Circle
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.15)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(CX, CY, RADIUS, 0, 2 * Math.PI);
      ctx.stroke();

      // Tick marks
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * 2 * Math.PI;
        const inner = RADIUS - 5;
        const outer = RADIUS + 5;
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
        ctx.beginPath();
        ctx.moveTo(CX + inner * Math.cos(a), CY - inner * Math.sin(a));
        ctx.lineTo(CX + outer * Math.cos(a), CY - outer * Math.sin(a));
        ctx.stroke();
      }

      // Arc for angle1 (blue)
      ctx.strokeStyle = '#60a5fa';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(CX, CY, RADIUS * 0.7, 0, -angle1, angle1 > 0);
      ctx.stroke();

      // Arc for angle2 (green)
      ctx.strokeStyle = '#4ade80';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(CX, CY, RADIUS * 0.55, -angle1, -(angle1 + angle2), angle2 > 0);
      ctx.stroke();

      // Point 1 (blue)
      const x1 = CX + RADIUS * Math.cos(angle1);
      const y1 = CY - RADIUS * Math.sin(angle1);
      ctx.fillStyle = '#60a5fa';
      ctx.beginPath();
      ctx.arc(x1, y1, 10, 0, 2 * Math.PI);
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.font = '12px monospace';
      ctx.fillText('θ₁', x1 + 14, y1 + 4);

      // Point 2 (green)
      const x2 = CX + RADIUS * Math.cos(angle2);
      const y2 = CY - RADIUS * Math.sin(angle2);
      ctx.fillStyle = '#4ade80';
      ctx.beginPath();
      ctx.arc(x2, y2, 10, 0, 2 * Math.PI);
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.fillText('θ₂', x2 + 14, y2 + 4);

      // Product point (rose, with glow)
      if (showProduct) {
        const xp = CX + RADIUS * Math.cos(product);
        const yp = CY - RADIUS * Math.sin(product);

        // Phosphorescent trail glow
        const gradient = ctx.createRadialGradient(xp, yp, 0, xp, yp, 25);
        gradient.addColorStop(0, 'rgba(244, 63, 94, 0.6)');
        gradient.addColorStop(0.5, 'rgba(244, 63, 94, 0.2)');
        gradient.addColorStop(1, 'rgba(244, 63, 94, 0)');
        ctx.fillStyle = gradient;
        ctx.beginPath();
        ctx.arc(xp, yp, 25, 0, 2 * Math.PI);
        ctx.fill();

        ctx.fillStyle = '#f43f5e';
        ctx.beginPath();
        ctx.arc(xp, yp, 10, 0, 2 * Math.PI);
        ctx.fill();
        ctx.fillStyle = '#fff';
        ctx.fillText('θ₁+θ₂', xp + 14, yp + 4);
      }

      // Identity (1, 0)
      ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
      ctx.beginPath();
      ctx.arc(CX + RADIUS, CY, 4, 0, 2 * Math.PI);
      ctx.fill();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
      ctx.font = '11px monospace';
      ctx.fillText('e', CX + RADIUS + 8, CY + 4);

      // Labels
      ctx.fillStyle = '#fff';
      ctx.font = '13px sans-serif';
      ctx.fillText(`θ₁ = ${(angle1 * 180 / Math.PI).toFixed(1)}°`, 12, 24);
      ctx.fillStyle = '#4ade80';
      ctx.fillText(`θ₂ = ${(angle2 * 180 / Math.PI).toFixed(1)}°`, 12, 44);
      ctx.fillStyle = '#f43f5e';
      ctx.fillText(`θ₁ + θ₂ = ${(product * 180 / Math.PI).toFixed(1)}°`, 12, 64);

      animRef.current = requestAnimationFrame(draw);
    };

    draw();
    return () => cancelAnimationFrame(animRef.current);
  }, [angle1, angle2, product, showProduct]);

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
        <label className="flex items-center gap-2 text-gray-300">
          <input
            type="checkbox"
            checked={showProduct}
            onChange={(e) => setShowProduct(e.target.checked)}
            className="rounded"
          />
          Show product
        </label>
        <span className="text-gray-500">Drag the blue and green points</span>
      </div>
    </div>
  );
}
