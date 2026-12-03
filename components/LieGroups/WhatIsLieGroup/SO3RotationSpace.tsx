'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { RangeInput } from '@/components/shared/DemoControls';

/**
 * SO(3) Rotation Space
 * Visualizes the ball of rotations (axis-angle parameterization).
 * Points in the ball correspond to rotations; hover to see the rotation
 * applied to a reference frame. Volume rendered with cool→rose gradient.
 */
export function SO3RotationSpace() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const [hoverAngle, setHoverAngle] = useState(0);
  const [hoverAxis, setHoverAxis] = useState<[number, number, number]>([0, 0, 1]);
  const [cameraAngle, setCameraAngle] = useState(0);
  const [isHovering, setIsHovering] = useState(false);

  const WIDTH = 700;
  const HEIGHT = 500;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let time = 0;

    const draw = () => {
      time += 0.008;
      const autoAngle = cameraAngle + time;
      ctx.clearRect(0, 0, WIDTH, HEIGHT);

      // Background
      ctx.fillStyle = '#0a0a1a';
      ctx.fillRect(0, 0, WIDTH, HEIGHT);

      const ballCX = WIDTH * 0.38;
      const ballCY = HEIGHT * 0.5;
      const ballR = 160;

      // Draw the SO(3) ball — axis-angle representation
      // The ball has radius π; antipodal points on boundary are identified

      // Depth layers for volume rendering
      for (let layer = 30; layer >= 0; layer--) {
        const r = (layer / 30) * ballR;
        const normalizedR = layer / 30; // 0=center, 1=boundary

        // cool→rose gradient based on distance from identity
        const red = Math.floor(30 + normalizedR * 200);
        const green = Math.floor(50 + (1 - normalizedR) * 100 - normalizedR * 30);
        const blue = Math.floor(80 + (1 - normalizedR) * 120);
        const alpha = 0.04 + normalizedR * 0.02;

        ctx.fillStyle = `rgba(${red}, ${green}, ${blue}, ${alpha})`;
        ctx.beginPath();
        ctx.arc(ballCX, ballCY, r, 0, 2 * Math.PI);
        ctx.fill();
      }

      // Ball outline
      ctx.strokeStyle = 'rgba(244, 63, 94, 0.4)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(ballCX, ballCY, ballR, 0, 2 * Math.PI);
      ctx.stroke();

      // Antipodal shimmer on boundary
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI + time * 0.5;
        const shimmerX = ballCX + ballR * Math.cos(a);
        const shimmerY = ballCY + ballR * Math.sin(a);
        const grd = ctx.createRadialGradient(shimmerX, shimmerY, 0, shimmerX, shimmerY, 15);
        grd.addColorStop(0, `rgba(244, 63, 94, ${0.3 + 0.2 * Math.sin(time * 2 + i)})`);
        grd.addColorStop(1, 'rgba(244, 63, 94, 0)');
        ctx.fillStyle = grd;
        ctx.beginPath();
        ctx.arc(shimmerX, shimmerY, 15, 0, 2 * Math.PI);
        ctx.fill();

        // Matching antipodal point
        const antiX = ballCX - ballR * Math.cos(a);
        const antiY = ballCY - ballR * Math.sin(a);
        ctx.fillStyle = `rgba(244, 63, 94, ${0.15 + 0.1 * Math.sin(time * 2 + i)})`;
        ctx.beginPath();
        ctx.arc(antiX, antiY, 8, 0, 2 * Math.PI);
        ctx.fill();

        // Portal connection line
        ctx.strokeStyle = `rgba(244, 63, 94, ${0.05 + 0.03 * Math.sin(time * 2 + i)})`;
        ctx.setLineDash([4, 8]);
        ctx.beginPath();
        ctx.moveTo(shimmerX, shimmerY);
        ctx.lineTo(antiX, antiY);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // Identity point (center)
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.arc(ballCX, ballCY, 5, 0, 2 * Math.PI);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.6)';
      ctx.font = '11px monospace';
      ctx.fillText('I (identity)', ballCX + 10, ballCY - 5);

      // Sample rotation points
      const samples = [
        { angle: Math.PI / 4, ax: [1, 0, 0] as [number, number, number], label: 'π/4 about x', color: '#60a5fa' },
        { angle: Math.PI / 2, ax: [0, 1, 0] as [number, number, number], label: 'π/2 about y', color: '#4ade80' },
        { angle: Math.PI, ax: [0, 0, 1] as [number, number, number], label: 'π about z', color: '#f59e0b' },
        { angle: 2, ax: [1, 1, 0] as [number, number, number], label: '2 rad about (1,1,0)', color: '#c084fc' },
      ];

      for (const s of samples) {
        const norm = Math.sqrt(s.ax[0] ** 2 + s.ax[1] ** 2 + s.ax[2] ** 2);
        const projX = ballCX + (s.angle / Math.PI) * ballR * (s.ax[0] * Math.cos(autoAngle) + s.ax[1] * Math.sin(autoAngle)) / norm;
        const projY = ballCY - (s.angle / Math.PI) * ballR * s.ax[2] / norm;

        ctx.fillStyle = s.color;
        ctx.beginPath();
        ctx.arc(projX, projY, 6, 0, 2 * Math.PI);
        ctx.fill();

        ctx.fillStyle = s.color;
        ctx.font = '10px monospace';
        ctx.fillText(s.label, projX + 10, projY + 3);
      }

      // Right panel: reference frame showing the hovered rotation
      const frameCX = WIDTH * 0.75;
      const frameCY = HEIGHT * 0.5;
      const frameR = 100;

      ctx.strokeStyle = 'rgba(255,255,255,0.2)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(frameCX, frameCY, frameR + 10, 0, 2 * Math.PI);
      ctx.stroke();

      // Draw reference frame axes (rotated by hover)
      const drawAxis = (dx: number, dy: number, color: string, label: string) => {
        const ca = Math.cos(hoverAngle * hoverAxis[2]);
        const sa = Math.sin(hoverAngle * hoverAxis[2]);
        const rx = dx * ca - dy * sa;
        const ry = dx * sa + dy * ca;

        ctx.strokeStyle = color;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(frameCX, frameCY);
        ctx.lineTo(frameCX + rx * frameR, frameCY - ry * frameR);
        ctx.stroke();

        ctx.fillStyle = color;
        ctx.font = '12px monospace';
        ctx.fillText(label, frameCX + rx * frameR + 5, frameCY - ry * frameR);
      };

      drawAxis(1, 0, '#f43f5e', 'x');
      drawAxis(0, 1, '#4ade80', 'y');

      // Label
      ctx.fillStyle = 'rgba(255,255,255,0.5)';
      ctx.font = '11px sans-serif';
      ctx.fillText('Rotated frame', frameCX - 40, frameCY + frameR + 30);

      // Title annotations
      ctx.fillStyle = 'rgba(244, 63, 94, 0.8)';
      ctx.font = 'bold 14px sans-serif';
      ctx.fillText('SO(3) Ball of Rotations', ballCX - 85, 25);
      ctx.fillStyle = 'rgba(255,255,255,0.4)';
      ctx.font = '11px sans-serif';
      ctx.fillText('Radius = angle, Direction = axis', ballCX - 95, 42);
      ctx.fillText('Antipodal boundary points are identified', ballCX - 115, 57);

      animRef.current = requestAnimationFrame(draw);
    };

    draw();
    return () => cancelAnimationFrame(animRef.current);
  }, [hoverAngle, hoverAxis, cameraAngle, isHovering]);

  const handleMouseMove = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const scaleX = WIDTH / rect.width;
    const scaleY = HEIGHT / rect.height;
    const x = (e.clientX - rect.left) * scaleX;
    const y = (e.clientY - rect.top) * scaleY;

    const ballCX = WIDTH * 0.38;
    const ballCY = HEIGHT * 0.5;
    const ballR = 160;

    const dx = x - ballCX;
    const dy = y - ballCY;
    const dist = Math.sqrt(dx * dx + dy * dy);

    if (dist < ballR) {
      setIsHovering(true);
      const normalizedDist = dist / ballR;
      setHoverAngle(normalizedDist * Math.PI);
      if (dist > 1) {
        setHoverAxis([dx / dist, 0, -dy / dist]);
      }
    } else {
      setIsHovering(false);
    }
  }, []);

  return (
    <div className="bg-gray-900 rounded-lg overflow-hidden">
      <canvas
        ref={canvasRef}
        width={WIDTH}
        height={HEIGHT}
        className="w-full cursor-crosshair"
        onMouseMove={handleMouseMove}
        onMouseLeave={() => setIsHovering(false)}
      />
      <div className="p-3 flex items-center justify-between text-sm">
        <span className="text-gray-400">Hover over the ball to see rotations applied to the frame</span>
        <div className="flex items-center gap-2">
          <label className="text-gray-400">Camera:</label>
          <RangeInput
            min={0}
            max={6.28}
            step={0.01}
            value={cameraAngle}
            onChange={(e) => setCameraAngle(parseFloat(e.target.value))}
            className="w-24"
          />
        </div>
      </div>
    </div>
  );
}
